export interface VoxelAnimal {
  index: number;
  id: string;
  name: string;
  tagline: string;
  defaultExpr: string;
  primaryColor: string;
  secondaryColor: string;
  detailColor: string;
  bgTint: string;
}

export const VOXEL_ANIMALS: readonly VoxelAnimal[] = [
  {
    index: 0,
    id: 'fox',
    name: 'Fox',
    tagline: 'Quick & Clever',
    defaultExpr: 'happy',
    primaryColor: '#FF6B1A',
    secondaryColor: '#FFF4E6',
    detailColor: '#3A2A2E',
    bgTint: '#C2410C',
  },
  {
    index: 1,
    id: 'penguin',
    name: 'Penguin',
    tagline: 'Chill Sprinter',
    defaultExpr: 'surprised',
    primaryColor: '#1F2F6B',
    secondaryColor: '#F5F7FF',
    detailColor: '#FF9F1C',
    bgTint: '#1E40AF',
  },
  {
    index: 2,
    id: 'duck',
    name: 'Duck',
    tagline: 'Sunny Dasher',
    defaultExpr: 'wink',
    primaryColor: '#FFD23F',
    secondaryColor: '#F2B705',
    detailColor: '#FF7A1A',
    bgTint: '#B45309',
  },
  {
    index: 3,
    id: 'elephant',
    name: 'Elephant',
    tagline: 'Big & Mighty',
    defaultExpr: 'neutral',
    primaryColor: '#8C7CF0',
    secondaryColor: '#FF8FC7',
    detailColor: '#6E5FD6',
    bgTint: '#5B21B6',
  },
  {
    index: 4,
    id: 'frog',
    name: 'Frog',
    tagline: 'Springy Hopper',
    defaultExpr: 'happy',
    primaryColor: '#4CC94C',
    secondaryColor: '#C8F27A',
    detailColor: '#1E6B2E',
    bgTint: '#15803D',
  },
  {
    index: 5,
    id: 'pig',
    name: 'Pig',
    tagline: 'Cozy Powerhouse',
    defaultExpr: 'sleepy',
    primaryColor: '#FF8DB4',
    secondaryColor: '#E5578A',
    detailColor: '#8E3B5A',
    bgTint: '#BE185D',
  },
  {
    index: 6,
    id: 'turtle',
    name: 'Turtle',
    tagline: 'Armored Cool',
    defaultExpr: 'cool',
    primaryColor: '#A3D94A',
    secondaryColor: '#14B8A6',
    detailColor: '#0B7A70',
    bgTint: '#0F766E',
  },
  {
    index: 7,
    id: 'lion',
    name: 'Lion',
    tagline: 'Fierce Captain',
    defaultExpr: 'angry',
    primaryColor: '#F2A93B',
    secondaryColor: '#C2410C',
    detailColor: '#FFE7B8',
    bgTint: '#9A3412',
  },
  {
    index: 8,
    id: 'rabbit',
    name: 'Rabbit',
    tagline: 'Turbo Jumper',
    defaultExpr: 'surprised',
    primaryColor: '#F6E1EE',
    secondaryColor: '#FF8FB8',
    detailColor: '#D9BFD0',
    bgTint: '#9D174D',
  },
  {
    index: 9,
    id: 'bear',
    name: 'Bear',
    tagline: 'Steady Bruiser',
    defaultExpr: 'happy',
    primaryColor: '#7A4A2E',
    secondaryColor: '#D9A066',
    detailColor: '#22191F',
    bgTint: '#78350F',
  },
];

export interface CharacterSelection {
  p1Animal: number;
  p2Animal: number;
}

export const DEFAULT_CHARACTER_SELECTION: CharacterSelection = {
  p1Animal: 0,
  p2Animal: 1,
};

const STORAGE_KEY = 'voxel_party_characters_v1';

function isValidAnimalIndex(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value < VOXEL_ANIMALS.length
  );
}

export function normalizeCharacterSelection(raw: unknown): CharacterSelection {
  const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const p1 = isValidAnimalIndex(input.p1Animal)
    ? input.p1Animal
    : DEFAULT_CHARACTER_SELECTION.p1Animal;
  let p2 = isValidAnimalIndex(input.p2Animal)
    ? input.p2Animal
    : DEFAULT_CHARACTER_SELECTION.p2Animal;

  if (p2 === p1) {
    p2 = (p1 + 1) % VOXEL_ANIMALS.length;
  }

  return { p1Animal: p1, p2Animal: p2 };
}

export function assignPlayerCharacter(
  current: CharacterSelection,
  player: 1 | 2,
  animalIndex: number
): CharacterSelection {
  if (!isValidAnimalIndex(animalIndex)) return current;

  if (player === 1) {
    if (animalIndex === current.p2Animal) {
      return current;
    }
    return { ...current, p1Animal: animalIndex };
  }

  if (animalIndex === current.p1Animal) {
    return current;
  }
  return { ...current, p2Animal: animalIndex };
}

export function swapPlayerCharacters(current: CharacterSelection): CharacterSelection {
  return normalizeCharacterSelection({
    p1Animal: current.p2Animal,
    p2Animal: current.p1Animal,
  });
}

export function loadCharacterSelection(): CharacterSelection {
  if (typeof window === 'undefined') return DEFAULT_CHARACTER_SELECTION;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CHARACTER_SELECTION;
    return normalizeCharacterSelection(JSON.parse(raw));
  } catch {
    return DEFAULT_CHARACTER_SELECTION;
  }
}

export function saveCharacterSelection(selection: CharacterSelection): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function pickRandomAvailableAnimal(
  takenIndex: number,
  currentIndex: number
): number {
  const candidates = VOXEL_ANIMALS.filter(
    (a) => a.index !== takenIndex && a.index !== currentIndex
  );
  if (candidates.length === 0) {
    const fallback = VOXEL_ANIMALS.find((a) => a.index !== takenIndex);
    return fallback ? fallback.index : currentIndex;
  }
  return candidates[Math.floor(Math.random() * candidates.length)].index;
}

