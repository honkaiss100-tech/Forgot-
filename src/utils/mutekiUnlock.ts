import { PlayerSaveState } from '../types/game';

export interface MutekiConditionItem {
  id: string;
  label: string;
  currentText: string;
  met: boolean;
}

export interface MutekiUnlockStatus {
  alreadyUnlocked: boolean;
  allMet: boolean;
  conditions: MutekiConditionItem[];
}

export const MUTEKI_ASSETS = {
  spriteSheetImage: `${import.meta.env.BASE_URL}assets/aistudio/IMG_2656_27ffdad7.jpeg`,
  sequenceSheetImage: `${import.meta.env.BASE_URL}assets/aistudio/IMG_2665_f61c8862.jpeg`,
  cutinPosterImage: `${import.meta.env.BASE_URL}assets/aistudio/IMG_2658_b1d7a1fc.jpeg`,
  finisherRefImage: `${import.meta.env.BASE_URL}assets/aistudio/IMG_2657_974a7cae.jpeg`,
  henshinAudio: `${import.meta.env.BASE_URL}assets/aistudio/Y2Mate.is_-_Hyper_Muteki__Henshin_Sound_Final_Ver___Kamen_Rider_Ex-Aid_1b37311e.mp3`,
  henshinStages: {
    gashatMuteki: `${import.meta.env.BASE_URL}assets/muteki/gashat_muteki.png`,
    gashatMaximum: `${import.meta.env.BASE_URL}assets/muteki/gashat_maximum.png`,
    lv99Driver: `${import.meta.env.BASE_URL}assets/muteki/lv99_driver.png`,
    dockedGashat: `${import.meta.env.BASE_URL}assets/muteki/docked_gashat.png`,
    leverBurst: `${import.meta.env.BASE_URL}assets/muteki/lever_burst.png`,
    levelMaxPose: `${import.meta.env.BASE_URL}assets/muteki/muteki_level_max.png`,
  },
};

export const MUTEKI_CHAR_ID = 'PR-020M';
export const EXAID_BASE_CHAR_ID = 'PR-020';

export function getConflictingTeamHeroId(charId: string): string | null {
  if (charId === EXAID_BASE_CHAR_ID) return MUTEKI_CHAR_ID;
  if (charId === MUTEKI_CHAR_ID) return EXAID_BASE_CHAR_ID;
  return null;
}

export function sanitizeTeamMutualExclusion(
  teamIds: (string | null)[],
  preferredId?: string
): (string | null)[] {
  const hasExAid = teamIds.includes(EXAID_BASE_CHAR_ID);
  const hasMuteki = teamIds.includes(MUTEKI_CHAR_ID);
  if (!hasExAid || !hasMuteki) return teamIds;

  // Keep preferredId (or Muteki by default) and clear the conflicting twin
  const dropId =
    preferredId === EXAID_BASE_CHAR_ID ? MUTEKI_CHAR_ID : EXAID_BASE_CHAR_ID;
  return teamIds.map((id) => (id === dropId ? null : id));
}

export function evaluateMutekiUnlock(save: PlayerSaveState): MutekiUnlockStatus {
  const baseExAid = save.heroes[EXAID_BASE_CHAR_ID];
  const mutekiUnit = save.heroes[MUTEKI_CHAR_ID];
  const alreadyUnlocked = Boolean(mutekiUnit?.unlocked);

  const hasBase = Boolean(baseExAid?.unlocked);
  const level = baseExAid?.level || 0;
  const hasMaxGashat = (save.materials?.maximumMightyXGashat || 0) >= 1;
  const hasMutekiGashat = (save.materials?.hyperMutekiGashat || 0) >= 1;

  const conditions: MutekiConditionItem[] = [
    {
      id: 'own-exaid',
      label: 'ครอบครอง Kamen Rider Ex-Aid (PR-020)',
      currentText: hasBase ? 'ปลดล็อกแล้ว' : 'ยังไม่ได้ครอบครอง',
      met: hasBase,
    },
    {
      id: 'exaid-level',
      label: 'อัปเลเวล Ex-Aid (PR-020) ถึง Lv.100',
      currentText: `Lv.${level}/100`,
      met: hasBase && level >= 100,
    },
    {
      id: 'gashat-maximum',
      label: 'Maximum Mighty X Gashat (ผ่าน Rider Chess รอบ 1)',
      currentText: `${hasMaxGashat ? 1 : 0}/1 ชิ้น`,
      met: hasMaxGashat,
    },
    {
      id: 'gashat-muteki',
      label: 'Hyper Muteki Gashat (ผ่าน Rider Chess รอบ 2)',
      currentText: `${hasMutekiGashat ? 1 : 0}/1 ชิ้น`,
      met: hasMutekiGashat,
    },
  ];

  return {
    alreadyUnlocked,
    allMet: conditions.every((c) => c.met),
    conditions,
  };
}
