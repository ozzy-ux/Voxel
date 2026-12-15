import { publicUrl } from '../platform/publicUrl';

export interface VoxelSharedRuntime {
  DARK: number;
  WHITE: number;
  ZCOL: number;
  PIVOT: Record<string, [number, number, number]>;
  PARENT: Record<string, string | null>;
  PART_NAMES: string[];
  ZPX: [number, number][];
  ANIMALS: Array<{
    name: string;
    expr: string;
    pal: Record<string, number>;
    face?: { ey?: number; ez?: number; my?: number; mz?: number };
    make: unknown;
  }>;
  EXPR_LABELS: [string, string][];
  BLINKS: Record<string, number>;
  buildRig: (make: unknown, pal: Record<string, number>) => Record<string, Map<string, number>>;
  eyesFor: (expr: string, ey: number) => [number, number, number][];
  mouthFor: (expr: string, my: number) => [number, number, number][];
  fxFor: (expr: string, ey: number, my: number) => [number, number, number][];
  hash3: (x: number, y: number, z: number) => number;
  detectSoftwareGl: (fallbackOnMissing?: boolean) => boolean;
  disposeThree: (scene: unknown, renderer: unknown) => void;
  createRigAnim: (seed?: number) => Record<string, number>;
  defaultPoseTarget: () => Record<string, number>;
  poseIdle: (
    anim: Record<string, number>,
    out: Record<string, number>,
    t: number,
    dt: number,
    opts?: Record<string, number>
  ) => Record<string, number>;
  poseRun: (
    anim: Record<string, number>,
    out: Record<string, number>,
    t: number,
    dt: number,
    opts?: Record<string, number>
  ) => Record<string, number>;
  poseStun: (
    anim: Record<string, number>,
    out: Record<string, number>,
    t: number
  ) => Record<string, number>;
  poseWin: (
    anim: Record<string, number>,
    out: Record<string, number>,
    t: number
  ) => Record<string, number>;
  stepRigAnim: (
    anim: Record<string, number>,
    parts: Record<string, unknown>,
    target: Record<string, number>,
    dt: number,
    rate?: number
  ) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ThreeRuntime = any;

declare global {
  interface Window {
    THREE?: ThreeRuntime;
    VoxelShared?: VoxelSharedRuntime;
  }
}

export interface VoxelEngineBundle {
  THREE: ThreeRuntime;
  VS: VoxelSharedRuntime;
}

let enginePromise: Promise<VoxelEngineBundle> | null = null;

function injectScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('DOM unavailable'));
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-voxel-src="${src}"]`
    );
    if (existing) {
      if (existing.dataset.loaded === '1') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.voxelSrc = src;
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = '1';
        resolve();
      },
      { once: true }
    );
    script.addEventListener(
      'error',
      () => reject(new Error(`Failed to load ${src}`)),
      { once: true }
    );
    document.head.appendChild(script);
  });
}

export function loadVoxelEngine(): Promise<VoxelEngineBundle> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.THREE && window.VoxelShared) {
    return Promise.resolve({ THREE: window.THREE, VS: window.VoxelShared });
  }
  if (!enginePromise) {
    enginePromise = (async () => {
      if (!window.THREE) {
        await injectScript(publicUrl('vendor/three.min.js'));
      }
      if (!window.VoxelShared) {
        await injectScript(publicUrl('voxel-shared.js'));
      }
      if (!window.THREE || !window.VoxelShared) {
        throw new Error('3D engine failed to initialize');
      }
      return { THREE: window.THREE, VS: window.VoxelShared };
    })().catch((err) => {
      enginePromise = null;
      throw err;
    });
  }
  return enginePromise;
}

export interface VoxelActorResources {
  cubeGeo: ThreeRuntime;
  plateGeo: ThreeRuntime;
  zGeo: ThreeRuntime;
  instMat: ThreeRuntime;
}

export function createActorResources(THREE: ThreeRuntime): VoxelActorResources {
  return {
    cubeGeo: new THREE.BoxGeometry(1, 1, 1),
    plateGeo: new THREE.BoxGeometry(1, 1, 0.28),
    zGeo: new THREE.BoxGeometry(0.92, 0.92, 0.92),
    instMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.05,
    }),
  };
}

export function disposeActorResources(res: VoxelActorResources): void {
  res.cubeGeo?.dispose?.();
  res.plateGeo?.dispose?.();
  res.zGeo?.dispose?.();
  res.instMat?.dispose?.();
}

export interface VoxelActorRig {
  animalIndex: number;
  defaultExpr: string;
  currentExpr: string;
  root: ThreeRuntime;
  parts: Record<string, ThreeRuntime>;
  eyes: Record<string, ThreeRuntime>;
  mouth: Record<string, ThreeRuntime>;
  fx: Record<string, ThreeRuntime>;
  zz: ThreeRuntime | null;
  setExpr: (expr: string) => void;
  setBlink: (blinking: boolean) => void;
  dispose: () => void;
}

export function buildVoxelActor(
  THREE: ThreeRuntime,
  VS: VoxelSharedRuntime,
  res: VoxelActorResources,
  animalIndex: number,
  seedOffset = 0
): VoxelActorRig {
  const ai = Math.abs(animalIndex) % VS.ANIMALS.length;
  const animal = VS.ANIMALS[ai];
  const cellsByPart = VS.buildRig(animal.make, animal.pal);

  const root = new THREE.Group();
  root.rotation.order = 'YXZ';

  const M4 = new THREE.Matrix4();
  const COL = new THREE.Color();

  const partMesh = (cells: Map<string, number>, pv: [number, number, number], seed: number) => {
    const list: [number, number, number, number][] = [];
    cells.forEach((c, k) => {
      const [x, y, z] = k.split(',').map(Number);
      const hidden =
        cells.has(`${x + 1},${y},${z}`) &&
        cells.has(`${x - 1},${y},${z}`) &&
        cells.has(`${x},${y + 1},${z}`) &&
        cells.has(`${x},${y - 1},${z}`) &&
        cells.has(`${x},${y},${z + 1}`) &&
        cells.has(`${x},${y},${z - 1}`);
      if (!hidden) list.push([x, y, z, c]);
    });
    const mesh = new THREE.InstancedMesh(res.cubeGeo, res.instMat, list.length);
    list.forEach(([x, y, z, c], j) => {
      M4.makeTranslation(x + 0.5 - pv[0], y + 0.5 - pv[1], z + 0.5 - pv[2]);
      mesh.setMatrixAt(j, M4);
      COL.setHex(c).multiplyScalar(0.94 + VS.hash3(x + seed, y, z) * 0.08);
      mesh.setColorAt(j, COL);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  };

  const plateMesh = (px: [number, number, number][], zLayer: number) => {
    const pv = VS.PIVOT.head;
    const mesh = new THREE.InstancedMesh(res.plateGeo, res.instMat, px.length);
    px.forEach(([x, y, c], j) => {
      M4.makeTranslation(x + 0.5 - pv[0], y + 0.5 - pv[1], zLayer + 1 + 0.14 - pv[2]);
      mesh.setMatrixAt(j, M4);
      COL.setHex(c);
      mesh.setColorAt(j, COL);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.visible = false;
    return mesh;
  };

  const parts: Record<string, ThreeRuntime> = {};
  VS.PART_NAMES.forEach((name) => {
    const grp = new THREE.Group();
    if (cellsByPart[name]) {
      grp.add(partMesh(cellsByPart[name], VS.PIVOT[name], ai * 97 + seedOffset));
    }
    parts[name] = grp;
  });

  VS.PART_NAMES.forEach((name) => {
    const par = VS.PARENT[name];
    const pv = VS.PIVOT[name];
    if (par) {
      const pp = VS.PIVOT[par];
      parts[name].position.set(pv[0] - pp[0], pv[1] - pp[1], pv[2] - pp[2]);
      parts[par].add(parts[name]);
    } else {
      parts[name].position.set(pv[0], pv[1], pv[2]);
      root.add(parts[name]);
    }
    parts[name].userData.base = parts[name].position.clone();
  });

  const faceCfg = Object.assign({ ey: 14, my: 10, ez: 3, mz: 3 }, animal.face || {});
  const eyes: Record<string, ThreeRuntime> = {};
  const mouth: Record<string, ThreeRuntime> = {};
  const fx: Record<string, ThreeRuntime> = {};

  VS.EXPR_LABELS.concat([['blink', 'Blink']]).forEach(([exprKey]) => {
    eyes[exprKey] = plateMesh(VS.eyesFor(exprKey, faceCfg.ey), faceCfg.ez);
    parts.head.add(eyes[exprKey]);
    if (exprKey !== 'blink') {
      mouth[exprKey] = plateMesh(VS.mouthFor(exprKey, faceCfg.my), faceCfg.mz);
      parts.head.add(mouth[exprKey]);
      const fxPixels = VS.fxFor(exprKey, faceCfg.ey, faceCfg.my);
      if (fxPixels.length) {
        fx[exprKey] = plateMesh(fxPixels, 3);
        parts.head.add(fx[exprKey]);
      }
    }
  });

  let zz: ThreeRuntime | null = null;
  if (animal.expr === 'sleepy') {
    const zMesh = new THREE.InstancedMesh(res.zGeo, res.instMat, VS.ZPX.length);
    VS.ZPX.forEach(([x, y], j) => {
      M4.makeTranslation(x - 1.5, y - 1.5, 0);
      zMesh.setMatrixAt(j, M4);
      COL.setHex(VS.ZCOL);
      zMesh.setColorAt(j, COL);
    });
    if (zMesh.instanceColor) zMesh.instanceColor.needsUpdate = true;
    zz = new THREE.Group();
    zz.add(zMesh);
    zz.position.set(5.5, 9.2, 2.5);
    zz.scale.setScalar(0.32);
    parts.head.add(zz);
  }

  const rig: VoxelActorRig = {
    animalIndex: ai,
    defaultExpr: animal.expr,
    currentExpr: '',
    root,
    parts,
    eyes,
    mouth,
    fx,
    zz,
    setExpr(expr: string) {
      const targetExpr = eyes[expr] ? expr : animal.expr;
      if (rig.currentExpr) {
        if (eyes[rig.currentExpr]) eyes[rig.currentExpr].visible = false;
        if (mouth[rig.currentExpr]) mouth[rig.currentExpr].visible = false;
        if (fx[rig.currentExpr]) fx[rig.currentExpr].visible = false;
      }
      if (eyes.blink) eyes.blink.visible = false;
      rig.currentExpr = targetExpr;
      if (eyes[targetExpr]) eyes[targetExpr].visible = true;
      if (mouth[targetExpr]) mouth[targetExpr].visible = true;
      if (fx[targetExpr]) fx[targetExpr].visible = true;
      if (zz) zz.visible = targetExpr === 'sleepy';
    },
    setBlink(blinking: boolean) {
      const cur = rig.currentExpr || animal.expr;
      if (!eyes[cur] || !eyes.blink) return;
      eyes[cur].visible = !blinking;
      eyes.blink.visible = blinking;
    },
    dispose() {
      root.traverse((obj: ThreeRuntime) => {
        if (obj.isInstancedMesh && typeof obj.dispose === 'function') {
          obj.dispose();
        }
      });
    },
  };

  rig.setExpr(animal.expr);
  return rig;
}

/* ---------- Cached 3D Portrait Snapshot Generator ---------- */

let portraitCache: string[] | null = null;
let portraitPromise: Promise<string[] | null> | null = null;

export function getCachedAnimalPortraits(): string[] | null {
  return portraitCache;
}

export async function generateAnimalPortraits(): Promise<string[] | null> {
  if (portraitCache) return portraitCache;
  if (portraitPromise) return portraitPromise;

  portraitPromise = (async () => {
    try {
      const { THREE, VS } = await loadVoxelEngine();
      const canvas = document.createElement('canvas');
      canvas.width = 180;
      canvas.height = 180;

      let renderer: ThreeRuntime;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
        });
      } catch {
        return null;
      }

      renderer.setPixelRatio(1);
      renderer.setSize(180, 180, false);
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 1, 200);
      camera.position.set(10.5, 15.5, 38.5);
      camera.lookAt(0, 11.0, 0);

      scene.add(new THREE.AmbientLight(0xffffff, 0.35));
      scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.95));
      const key = new THREE.DirectionalLight(0xfff7ed, 0.95);
      key.position.set(-18, 42, 34);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x38bdf8, 0.45);
      rim.position.set(22, 22, -28);
      scene.add(rim);

      const res = createActorResources(THREE);
      const urls: string[] = [];

      for (let i = 0; i < VS.ANIMALS.length; i++) {
        const rig = buildVoxelActor(THREE, VS, res, i, 7);
        rig.setExpr('neutral');
        rig.root.rotation.y = 0.08;
        // Friendly idle arm stance for portrait silhouette
        const anim = VS.createRigAnim(i * 0.7);
        const pose = VS.defaultPoseTarget();
        pose.armL_z = 0.52;
        pose.armR_z = 0.52;
        pose.armL_x = -0.14;
        pose.armR_x = 0.14;
        pose.headYaw = 0.1;
        VS.stepRigAnim(anim, rig.parts, pose, 1, 100);

        scene.add(rig.root);
        renderer.render(scene, camera);
        urls.push(canvas.toDataURL('image/png'));
        scene.remove(rig.root);
        rig.dispose();
      }

      disposeActorResources(res);
      VS.disposeThree(scene, renderer);
      portraitCache = urls;
      return urls;
    } catch {
      return null;
    } finally {
      portraitPromise = null;
    }
  })();

  return portraitPromise;
}
