import { useEffect, useRef, useState } from 'react';
import { VoxelAvatar } from './VoxelAvatar';
import { VOXEL_ANIMALS } from '../utils/characters';
import {
  buildVoxelActor,
  createActorResources,
  disposeActorResources,
  loadVoxelEngine,
  type ThreeRuntime,
  type VoxelActorRig,
  type VoxelSharedRuntime,
} from '../utils/voxelEngine';

interface VoxelCharacterStageProps {
  p1Animal: number;
  p2Animal: number;
  activePlayer: 1 | 2;
  isCompact?: boolean;
  onFocusPlayer?: (player: 1 | 2) => void;
  onCharacterHop?: () => void;
}

interface SlotState {
  player: 1 | 2;
  animalIndex: number;
  rig: VoxelActorRig | null;
  anim: Record<string, number> | null;
  pedGroup: ThreeRuntime;
  curX: number;
  curZ: number;
  curScale: number;
  yaw: number;
  hopY: number;
  hopVel: number;
  blinkTimer: number;
  blinkLeft: number;
}

export function VoxelCharacterStage({
  p1Animal,
  p2Animal,
  activePlayer,
  isCompact = false,
  onFocusPlayer,
  onCharacterHop,
}: VoxelCharacterStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    p1Animal,
    p2Animal,
    activePlayer,
    onFocusPlayer,
    onCharacterHop,
  });
  propsRef.current = {
    p1Animal,
    p2Animal,
    activePlayer,
    onFocusPlayer,
    onCharacterHop,
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let resizeRafId = 0;
    let renderer: ThreeRuntime = null;
    let scene: ThreeRuntime = null;
    let resizeObserver: ResizeObserver | null = null;
    let cleanupDom = () => {};
    let cleanupResources = () => {};

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    void loadVoxelEngine()
      .then(({ THREE, VS }: { THREE: ThreeRuntime; VS: VoxelSharedRuntime }) => {
        if (disposed) return;

        const isSw = VS.detectSoftwareGl(true);
        const canvas = document.createElement('canvas');
        canvas.className =
          'block h-full w-full touch-none select-none cursor-grab active:cursor-grabbing';
        container.innerHTML = '';
        container.appendChild(canvas);

        try {
          renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: !isSw,
            powerPreference: 'high-performance',
          });
        } catch {
          setStatus('fallback');
          return;
        }

        renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000000, 0);

        scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 160);
        camera.position.set(0, 8.2, 23.5);
        camera.lookAt(0, 4.4, 0);

        // Three-point studio lighting + hero spotlight
        scene.add(new THREE.AmbientLight(0xffffff, 0.36));
        scene.add(new THREE.HemisphereLight(0xdbeafe, 0x091638, 0.92));

        const keyLight = new THREE.DirectionalLight(0xfff7ed, 0.95);
        keyLight.position.set(-14, 30, 22);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
        rimLight.position.set(18, 16, -20);
        scene.add(rimLight);

        const spot = new THREE.SpotLight(0xffe066, 1.15, 70, 0.48, 0.7, 1.0);
        spot.position.set(0, 22, 11);
        const spotTarget = new THREE.Object3D();
        spotTarget.position.set(0, 3.6, 2.2);
        scene.add(spot, spotTarget);
        spot.target = spotTarget;

        const actorRes = createActorResources(THREE);
        const extraGeos: ThreeRuntime[] = [];
        const extraMats: ThreeRuntime[] = [];

        const makeMat = (hex: number, emissive = 0x000000, emissiveIntensity = 0) => {
          const mat = new THREE.MeshStandardMaterial({
            color: hex,
            roughness: 0.42,
            metalness: emissive ? 0.25 : 0.1,
            emissive,
            emissiveIntensity,
          });
          extraMats.push(mat);
          return mat;
        };

        // Studio floor disc
        const floorGeo = new THREE.CylinderGeometry(11.5, 12.2, 0.45, 32);
        extraGeos.push(floorGeo);
        const floorMesh = new THREE.Mesh(
          floorGeo,
          makeMat(0x082368, 0x0b369c, 0.2)
        );
        floorMesh.position.set(0, -0.25, -0.4);
        scene.add(floorMesh);

        const floorTrimGeo = new THREE.TorusGeometry(11.6, 0.18, 8, 48);
        extraGeos.push(floorTrimGeo);
        const floorTrim = new THREE.Mesh(
          floorTrimGeo,
          makeMat(0x38bdf8, 0x0ea5e9, 0.35)
        );
        floorTrim.rotation.x = Math.PI / 2;
        floorTrim.position.set(0, 0.0, -0.4);
        scene.add(floorTrim);

        const buildPedestal = (trimHex: number, emissiveHex: number) => {
          const grp = new THREE.Group();
          const cylBaseGeo = new THREE.BoxGeometry(5.6, 0.65, 5.6);
          const colGeo = new THREE.BoxGeometry(4.8, 0.9, 4.8);
          const ringGeo = new THREE.BoxGeometry(5.3, 0.32, 5.3);
          const capGeo = new THREE.BoxGeometry(4.9, 0.18, 4.9);
          extraGeos.push(cylBaseGeo, colGeo, ringGeo, capGeo);

          const base = new THREE.Mesh(cylBaseGeo, makeMat(0x07194a));
          base.position.y = 0.32;
          const col = new THREE.Mesh(colGeo, makeMat(0x1641b5));
          col.position.y = 0.95;
          const ring = new THREE.Mesh(ringGeo, makeMat(trimHex, emissiveHex, 0.35));
          ring.position.y = 1.42;
          const cap = new THREE.Mesh(capGeo, makeMat(0x1e3a8a));
          cap.position.y = 1.62;

          grp.add(base, col, ring, cap);
          scene.add(grp);
          return grp;
        };

        const syncSlotAnimal = (slot: SlotState, animalIndex: number, bounce: boolean) => {
          const safeIdx =
            ((animalIndex % VS.ANIMALS.length) + VS.ANIMALS.length) % VS.ANIMALS.length;
          if (slot.animalIndex === safeIdx && slot.rig) return;

          if (slot.rig) {
            scene.remove(slot.rig.root);
            slot.rig.dispose();
          }

          const rig = buildVoxelActor(THREE, VS, actorRes, safeIdx, slot.player * 31);
          rig.setExpr('neutral');
          rig.root.scale.setScalar(slot.curScale);
          rig.root.position.set(slot.curX, 1.7 + slot.hopY, slot.curZ);
          rig.root.rotation.y = slot.yaw;
          scene.add(rig.root);

          slot.animalIndex = safeIdx;
          slot.rig = rig;
          slot.anim = VS.createRigAnim(slot.player * 1.9);

          if (bounce && !reduceMotion) {
            slot.hopY = 1.4;
            slot.hopVel = 8.5;
          }
        };

        const createSlot = (player: 1 | 2, initialAnimal: number): SlotState => {
          const isP1 = player === 1;
          const pedGroup = buildPedestal(
            isP1 ? 0xffd426 : 0x4ade80,
            isP1 ? 0xb45309 : 0x15803d
          );
          const isFocused = propsRef.current.activePlayer === player;
          const initX = isFocused ? 0 : isP1 ? -6.2 : 6.2;
          const initZ = isFocused ? 2.4 : -3.8;
          const initScale = isFocused ? 0.44 : 0.3;

          const slot: SlotState = {
            player,
            animalIndex: -1,
            rig: null,
            anim: null,
            pedGroup,
            curX: initX,
            curZ: initZ,
            curScale: initScale,
            yaw: isFocused ? 0.24 : isP1 ? 0.32 : -0.32,
            hopY: 0,
            hopVel: 0,
            blinkTimer: 1.8 + Math.random() * 2.4,
            blinkLeft: 0,
          };

          syncSlotAnimal(slot, initialAnimal, false);
          return slot;
        };

        const slot1 = createSlot(1, propsRef.current.p1Animal);
        const slot2 = createSlot(2, propsRef.current.p2Animal);
        const slots: [SlotState, SlotState] = [slot1, slot2];

        // Drag-to-rotate + Tap-to-focus / hop
        let dragging = false;
        let pointerId: number | null = null;
        let lastX = 0;
        let totalDragPx = 0;
        let dragVelocity = 0;
        const projVec = new THREE.Vector3();

        const onPointerDown = (e: PointerEvent) => {
          dragging = true;
          pointerId = e.pointerId;
          lastX = e.clientX;
          totalDragPx = 0;
          dragVelocity = 0;
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {
            // Ignore capture failures
          }
        };

        const onPointerMove = (e: PointerEvent) => {
          if (!dragging || e.pointerId !== pointerId) return;
          const dx = e.clientX - lastX;
          lastX = e.clientX;
          totalDragPx += Math.abs(dx);
          const active = propsRef.current.activePlayer === 1 ? slot1 : slot2;
          active.yaw += dx * 0.014;
          dragVelocity = dx * 0.42;
        };

        const onPointerUp = (e: PointerEvent) => {
          if (!dragging || e.pointerId !== pointerId) return;
          dragging = false;
          pointerId = null;
          try {
            if (canvas.hasPointerCapture(e.pointerId)) {
              canvas.releasePointerCapture(e.pointerId);
            }
          } catch {
            // Ignore capture failures
          }

          if (totalDragPx < 7) {
            const rect = canvas.getBoundingClientRect();
            const tapX = e.clientX - rect.left;
            const other = propsRef.current.activePlayer === 1 ? slot2 : slot1;
            const active = propsRef.current.activePlayer === 1 ? slot1 : slot2;

            projVec.set(other.curX, 4.4, other.curZ).project(camera);
            const otherScreenX = (projVec.x + 1) * 0.5 * rect.width;
            projVec.set(active.curX, 4.4, active.curZ).project(camera);
            const activeScreenX = (projVec.x + 1) * 0.5 * rect.width;

            if (
              propsRef.current.onFocusPlayer &&
              Math.abs(tapX - otherScreenX) < rect.width * 0.19 &&
              Math.abs(tapX - otherScreenX) < Math.abs(tapX - activeScreenX)
            ) {
              propsRef.current.onFocusPlayer(other.player);
            } else {
              if (!reduceMotion) {
                active.hopVel = 10.5;
              }
              propsRef.current.onCharacterHop?.();
            }
          }
        };

        const onContextLost = (e: Event) => {
          e.preventDefault();
          setContextLost(true);
        };
        const onContextRestored = () => {
          setContextLost(false);
        };

        canvas.addEventListener('pointerdown', onPointerDown);
        canvas.addEventListener('pointermove', onPointerMove);
        canvas.addEventListener('pointerup', onPointerUp);
        canvas.addEventListener('pointercancel', onPointerUp);
        canvas.addEventListener('webglcontextlost', onContextLost);
        canvas.addEventListener('webglcontextrestored', onContextRestored);

        let lastW = 0;
        let lastH = 0;

        const updateSize = () => {
          if (disposed) return;
          const w = Math.max(container.clientWidth, 120);
          const h = Math.max(container.clientHeight, 120);
          if (w === lastW && h === lastH) return;
          lastW = w;
          lastH = h;
          camera.aspect = w / h;
          camera.fov = w / h < 1.15 ? 39 : 34;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        };

        const scheduleSizeUpdate = () => {
          if (disposed || resizeRafId) return;
          resizeRafId = requestAnimationFrame(() => {
            resizeRafId = 0;
            updateSize();
          });
        };

        updateSize();

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(scheduleSizeUpdate);
          resizeObserver.observe(container);
        } else {
          window.addEventListener('resize', scheduleSizeUpdate);
        }

        cleanupDom = () => {
          if (resizeRafId) {
            cancelAnimationFrame(resizeRafId);
            resizeRafId = 0;
          }
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerup', onPointerUp);
          canvas.removeEventListener('pointercancel', onPointerUp);
          canvas.removeEventListener('webglcontextlost', onContextLost);
          canvas.removeEventListener('webglcontextrestored', onContextRestored);
          if (!resizeObserver) {
            window.removeEventListener('resize', scheduleSizeUpdate);
          }
        };

        cleanupResources = () => {
          slot1.rig?.dispose();
          slot2.rig?.dispose();
          disposeActorResources(actorRes);
          extraGeos.forEach((g) => g?.dispose?.());
          extraMats.forEach((m) => m?.dispose?.());
        };

        setStatus('ready');

        let lastMs = performance.now();
        let prevActive = propsRef.current.activePlayer;

        const tick = (nowMs: number) => {
          if (disposed) return;
          const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
          lastMs = nowMs;
          const t = nowMs / 1000;

          const {
            p1Animal: curP1,
            p2Animal: curP2,
            activePlayer: curActive,
          } = propsRef.current;

          syncSlotAnimal(slot1, curP1, true);
          syncSlotAnimal(slot2, curP2, true);

          if (curActive !== prevActive) {
            prevActive = curActive;
            dragVelocity = 0;
            const newlyActive = curActive === 1 ? slot1 : slot2;
            if (!reduceMotion) {
              newlyActive.hopVel = 8.0;
            }
          }

          for (const slot of slots) {
            const isFocus = slot.player === curActive;
            const targetX = isFocus ? 0 : slot.player === 1 ? -6.2 : 6.2;
            const targetZ = isFocus ? 2.4 : -3.8;
            const targetScale = isFocus ? 0.44 : 0.3;

            const k = 1 - Math.exp(-9 * dt);
            slot.curX += (targetX - slot.curX) * k;
            slot.curZ += (targetZ - slot.curZ) * k;
            slot.curScale += (targetScale - slot.curScale) * k;

            if (slot.hopY > 0 || slot.hopVel > 0) {
              slot.hopY += slot.hopVel * dt;
              slot.hopVel -= 38 * dt;
              if (slot.hopY <= 0) {
                slot.hopY = 0;
                slot.hopVel = 0;
              }
            }

            if (isFocus) {
              if (!dragging) {
                if (Math.abs(dragVelocity) > 0.01) {
                  slot.yaw += dragVelocity * dt;
                  dragVelocity *= Math.exp(-5.5 * dt);
                } else if (!reduceMotion) {
                  slot.yaw += dt * 0.42;
                }
              }
            } else {
              const restYaw = slot.player === 1 ? 0.34 : -0.34;
              slot.yaw += (restYaw - slot.yaw) * Math.min(1, 5 * dt);
            }

            slot.pedGroup.position.set(slot.curX, 0, slot.curZ);
            const pedScale = isFocus ? 1.0 : 0.78;
            slot.pedGroup.scale.setScalar(
              slot.pedGroup.scale.x + (pedScale - slot.pedGroup.scale.x) * k
            );

            if (slot.rig && slot.anim) {
              if (slot.rig.currentExpr !== 'neutral') {
                slot.rig.setExpr('neutral');
              }

              // Consistent friendly blink
              if (!reduceMotion) {
                if (slot.blinkLeft > 0) {
                  slot.blinkLeft -= dt;
                  if (slot.blinkLeft <= 0) slot.rig.setBlink(false);
                } else {
                  slot.blinkTimer -= dt;
                  if (slot.blinkTimer <= 0) {
                    slot.blinkTimer = 2.2 + Math.random() * 2.8;
                    slot.blinkLeft = 0.12;
                    slot.rig.setBlink(true);
                  }
                }
              }

              const out = VS.defaultPoseTarget();
              if (!reduceMotion) {
                VS.poseIdle(slot.anim, out, t, dt, {
                  breathAmp: isFocus ? 0.22 : 0.15,
                  lookAmp: isFocus ? 0.26 : 0.16,
                });
              } else {
                out.armL_z = 0.55;
                out.armR_z = 0.55;
              }

              VS.stepRigAnim(slot.anim, slot.rig.parts, out, dt, 16);

              const pedTopY = 1.7 * (isFocus ? 1.0 : 0.78);
              slot.rig.root.scale.setScalar(slot.curScale);
              slot.rig.root.position.set(slot.curX, pedTopY + slot.hopY, slot.curZ);
              slot.rig.root.rotation.y = slot.yaw;
            }
          }

          const activeSlot = curActive === 1 ? slot1 : slot2;
          spot.color.setHex(curActive === 1 ? 0xffe066 : 0x6ee7b7);
          spotTarget.position.set(activeSlot.curX, 4.0, activeSlot.curZ);

          renderer.render(scene, camera);
          rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
      })
      .catch(() => {
        if (!disposed) setStatus('fallback');
      });

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      cleanupDom();
      cleanupResources();
      if (scene || renderer) {
        try {
          window.VoxelShared?.disposeThree(scene, renderer);
        } catch {
          // Ignore teardown errors
        }
      }
    };
  }, []);

  const activeAnimal =
    VOXEL_ANIMALS[activePlayer === 1 ? p1Animal : p2Animal] ?? VOXEL_ANIMALS[0];

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label={`3D preview of ${activeAnimal.name}`}
      />

      {(status !== 'ready' || contextLost) && (
        <div className="absolute inset-0 flex items-center justify-center bg-radial from-[#1D4ED8]/60 via-[#08256D]/85 to-[#04133D]">
          <VoxelAvatar
            animalIndex={activeAnimal.index}
            prefer3D={status !== 'fallback'}
            className={isCompact ? 'h-20 w-20' : 'h-32 w-32'}
          />
        </div>
      )}
    </div>
  );
}
