import { useEffect, useState } from 'react';
import { VOXEL_ANIMALS } from '../utils/characters';
import {
  generateAnimalPortraits,
  getCachedAnimalPortraits,
} from '../utils/voxelEngine';

interface VoxelAvatarProps {
  animalIndex: number;
  className?: string;
  prefer3D?: boolean;
}

export function VoxelAvatar({
  animalIndex,
  className = 'h-12 w-12',
  prefer3D = true,
}: VoxelAvatarProps) {
  const safeIndex =
    ((animalIndex % VOXEL_ANIMALS.length) + VOXEL_ANIMALS.length) %
    VOXEL_ANIMALS.length;
  const animal = VOXEL_ANIMALS[safeIndex] ?? VOXEL_ANIMALS[0];
  const [portraits, setPortraits] = useState<string[] | null>(() =>
    prefer3D ? getCachedAnimalPortraits() : null
  );

  useEffect(() => {
    if (!prefer3D || portraits) return;
    let active = true;
    void generateAnimalPortraits().then((urls) => {
      if (active && urls) {
        setPortraits(urls);
      }
    });
    return () => {
      active = false;
    };
  }, [prefer3D, portraits]);

  const portraitUrl = prefer3D && portraits ? portraits[safeIndex] : null;

  if (portraitUrl) {
    return (
      <img
        src={portraitUrl}
        alt=""
        aria-hidden="true"
        draggable={false}
        referrerPolicy="no-referrer"
        className={`object-contain select-none drop-shadow-[0_3px_0_rgba(7,25,61,0.45)] ${className}`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
    >
      {/* Ears / Crest / Mane behind head */}
      {animal.id === 'lion' && (
        <rect x="8" y="10" width="48" height="44" rx="6" fill={animal.secondaryColor} stroke="#07193D" strokeWidth="3.5" />
      )}
      {animal.id === 'elephant' && (
        <>
          <rect x="4" y="18" width="14" height="24" rx="4" fill={animal.primaryColor} stroke="#07193D" strokeWidth="3" />
          <rect x="46" y="18" width="14" height="24" rx="4" fill={animal.primaryColor} stroke="#07193D" strokeWidth="3" />
          <rect x="8" y="22" width="7" height="15" rx="2" fill={animal.secondaryColor} />
          <rect x="49" y="22" width="7" height="15" rx="2" fill={animal.secondaryColor} />
        </>
      )}
      {animal.id === 'rabbit' && (
        <>
          <rect x="16" y="4" width="11" height="19" rx="3" fill={animal.primaryColor} stroke="#07193D" strokeWidth="3" />
          <rect x="37" y="4" width="11" height="19" rx="3" fill={animal.primaryColor} stroke="#07193D" strokeWidth="3" />
          <rect x="19" y="8" width="5" height="11" fill={animal.secondaryColor} />
          <rect x="40" y="8" width="5" height="11" fill={animal.secondaryColor} />
        </>
      )}
      {(animal.id === 'fox' || animal.id === 'bear' || animal.id === 'pig') && (
        <>
          <rect x="13" y="8" width="12" height="12" rx="2" fill={animal.primaryColor} stroke="#07193D" strokeWidth="3" />
          <rect x="39" y="8" width="12" height="12" rx="2" fill={animal.primaryColor} stroke="#07193D" strokeWidth="3" />
          <rect x="16" y="11" width="6" height="6" fill={animal.secondaryColor} />
          <rect x="42" y="11" width="6" height="6" fill={animal.secondaryColor} />
        </>
      )}
      {animal.id === 'frog' && (
        <>
          <rect x="13" y="10" width="14" height="12" rx="3" fill={animal.primaryColor} stroke="#07193D" strokeWidth="3" />
          <rect x="37" y="10" width="14" height="12" rx="3" fill={animal.primaryColor} stroke="#07193D" strokeWidth="3" />
        </>
      )}
      {animal.id === 'duck' && (
        <rect x="26" y="7" width="12" height="9" rx="2" fill={animal.primaryColor} stroke="#07193D" strokeWidth="3" />
      )}

      {/* Main Voxel Head */}
      <rect
        x="12"
        y="15"
        width="40"
        height="38"
        rx="6"
        fill={animal.primaryColor}
        stroke="#07193D"
        strokeWidth="3.5"
      />

      {/* Top Gloss */}
      <rect x="16" y="18" width="32" height="6" rx="2" fill="rgba(255,255,255,0.28)" />

      {/* Penguin / Fox Cheeks */}
      {animal.id === 'penguin' && (
        <rect x="17" y="21" width="30" height="28" rx="4" fill={animal.secondaryColor} />
      )}
      {animal.id === 'fox' && (
        <rect x="15" y="34" width="34" height="16" rx="3" fill={animal.secondaryColor} />
      )}

      {/* Eyes */}
      {animal.id === 'frog' ? (
        <>
          <rect x="16" y="13" width="8" height="8" rx="2" fill="#FFFFFF" stroke="#07193D" strokeWidth="2" />
          <rect x="40" y="13" width="8" height="8" rx="2" fill="#FFFFFF" stroke="#07193D" strokeWidth="2" />
          <rect x="19" y="15" width="4" height="4" fill="#07193D" />
          <rect x="41" y="15" width="4" height="4" fill="#07193D" />
        </>
      ) : (
        <>
          <rect x="18" y="25" width="7" height="8" rx="1.5" fill="#07193D" />
          <rect x="39" y="25" width="7" height="8" rx="1.5" fill="#07193D" />
          <rect x="19" y="26" width="2.5" height="2.5" fill="#FFFFFF" />
          <rect x="40" y="26" width="2.5" height="2.5" fill="#FFFFFF" />
        </>
      )}

      {/* Snout / Beak / Trunk / Nose */}
      {(animal.id === 'duck' || animal.id === 'penguin') && (
        <rect
          x="23"
          y="34"
          width="18"
          height="10"
          rx="3"
          fill={animal.detailColor}
          stroke="#07193D"
          strokeWidth="2.5"
        />
      )}
      {animal.id === 'pig' && (
        <>
          <rect x="21" y="34" width="22" height="12" rx="4" fill={animal.secondaryColor} stroke="#07193D" strokeWidth="2.5" />
          <rect x="25" y="38" width="4" height="5" rx="1" fill={animal.detailColor} />
          <rect x="35" y="38" width="4" height="5" rx="1" fill={animal.detailColor} />
        </>
      )}
      {animal.id === 'elephant' && (
        <rect x="26" y="33" width="12" height="18" rx="4" fill={animal.detailColor} stroke="#07193D" strokeWidth="2.5" />
      )}
      {(animal.id === 'bear' || animal.id === 'fox' || animal.id === 'lion') && (
        <>
          <rect
            x="22"
            y="34"
            width="20"
            height="12"
            rx="3"
            fill={animal.id === 'lion' ? animal.detailColor : animal.secondaryColor}
            stroke="#07193D"
            strokeWidth="2"
          />
          <rect x="29" y="35" width="6" height="5" rx="1.5" fill="#07193D" />
        </>
      )}
      {animal.id === 'rabbit' && (
        <rect x="28" y="35" width="8" height="6" rx="2" fill={animal.secondaryColor} stroke="#07193D" strokeWidth="2" />
      )}
      {(animal.id === 'frog' || animal.id === 'turtle') && (
        <rect x="23" y="38" width="18" height="5" rx="2" fill={animal.detailColor} />
      )}
    </svg>
  );
}
