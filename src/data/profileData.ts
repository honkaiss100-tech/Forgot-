import { STAGE_BACKGROUNDS } from './stageBackgrounds';
import { PlayerSaveState } from '../types/game';
import { getCommanderProgress } from '../utils/gameLogic';

export interface ProfileBannerDef {
  id: string;
  name: string;
  subtitle: string;
  imageUrl: string | null;
  gradientClass: string;
  accentColor: string;
}

export interface ProfileFrameDef {
  id: string;
  name: string;
  badge: string;
  borderClass: string;
  glowClass: string;
  badgeBgClass: string;
  requiresArenaCosmeticId?: string;
}

export interface ProfileTitleDef {
  id: string;
  label: string;
  desc: string;
  colorClass: string;
  isUnlocked: (save: PlayerSaveState) => boolean;
}

export const PROFILE_BANNERS: ProfileBannerDef[] = [
  {
    id: 'banner-cyber-grid',
    name: 'Cyber Horizon',
    subtitle: 'Default Command Deck',
    imageUrl: null,
    gradientClass: 'from-[#0D132B] via-[#13244A] to-[#0B0F1E]',
    accentColor: '#38BDF8',
  },
  {
    id: 'banner-kuuga',
    name: 'Kuuga Ancient Ruins',
    subtitle: 'Arcle Awakening',
    imageUrl: STAGE_BACKGROUNDS.kuugaRuins,
    gradientClass: 'from-rose-950/80 via-[#151828]/80 to-[#0B0E1A]',
    accentColor: '#F43F5E',
  },
  {
    id: 'banner-ryuki',
    name: 'Mirror World',
    subtitle: 'Advent Contract',
    imageUrl: STAGE_BACKGROUNDS.ryukiMirror,
    gradientClass: 'from-cyan-950/80 via-[#11192E]/80 to-[#0B0E1A]',
    accentColor: '#22D3EE',
  },
  {
    id: 'banner-kabuto',
    name: 'Shibuya Meteor Crater',
    subtitle: 'Clock Up Zone',
    imageUrl: STAGE_BACKGROUNDS.kabutoCrater,
    gradientClass: 'from-sky-950/80 via-[#141A2E]/80 to-[#0B0E1A]',
    accentColor: '#60A5FA',
  },
  {
    id: 'banner-fuuto',
    name: 'Fuuto Windy City',
    subtitle: 'Half-Boiled Detective',
    imageUrl: STAGE_BACKGROUNDS.fuutoCity,
    gradientClass: 'from-emerald-950/80 via-[#111C2A]/80 to-[#0B0E1A]',
    accentColor: '#34D399',
  },
  {
    id: 'banner-helheim',
    name: 'Helheim Forest',
    subtitle: 'Lockseed Overlord',
    imageUrl: STAGE_BACKGROUNDS.helheimForest,
    gradientClass: 'from-amber-950/80 via-[#141B29]/80 to-[#0B0E1A]',
    accentColor: '#FBBF24',
  },
  {
    id: 'banner-exaid',
    name: 'CR Game Area',
    subtitle: 'Hyper Muteki Stage',
    imageUrl: STAGE_BACKGROUNDS.exaidGame,
    gradientClass: 'from-fuchsia-950/80 via-[#191433]/80 to-[#0B0E1A]',
    accentColor: '#F472B6',
  },
  {
    id: 'banner-build',
    name: 'Pandora Skywall',
    subtitle: 'Best Match Lab',
    imageUrl: STAGE_BACKGROUNDS.buildPandora,
    gradientClass: 'from-indigo-950/80 via-[#141932]/80 to-[#0B0E1A]',
    accentColor: '#818CF8',
  },
  {
    id: 'banner-zio',
    name: 'Chronicle Clocktower',
    subtitle: 'King of Time',
    imageUrl: STAGE_BACKGROUNDS.zioClock,
    gradientClass: 'from-amber-950/85 via-[#1C142B]/80 to-[#0B0E1A]',
    accentColor: '#F59E0B',
  },
  {
    id: 'banner-zeroone',
    name: 'Hiden Ark Core',
    subtitle: 'Satellite Zea Uplink',
    imageUrl: STAGE_BACKGROUNDS.zeroOneArk,
    gradientClass: 'from-lime-950/80 via-[#101E28]/80 to-[#0B0E1A]',
    accentColor: '#A3E635',
  },
  {
    id: 'banner-geats',
    name: 'Desire Grand Prix',
    subtitle: 'Star of the Stars',
    imageUrl: STAGE_BACKGROUNDS.geatsDgp,
    gradientClass: 'from-orange-950/80 via-[#1C1224]/80 to-[#0B0E1A]',
    accentColor: '#FB923C',
  },
];

export const PROFILE_FRAMES: ProfileFrameDef[] = [
  {
    id: 'frame-default',
    name: 'Standard Cadet Frame',
    badge: 'CADET',
    borderClass: 'border-slate-500',
    glowClass: 'shadow-[0_0_16px_rgba(148,163,184,0.2)]',
    badgeBgClass: 'bg-slate-800 border-slate-500 text-slate-200',
  },
  {
    id: 'frame-cyber-cyan',
    name: 'Zea Cyber Matrix',
    badge: 'CYBER',
    borderClass: 'border-cyan-400',
    glowClass: 'shadow-[0_0_20px_rgba(34,211,238,0.3)]',
    badgeBgClass: 'bg-cyan-950 border-cyan-400 text-cyan-200',
  },
  {
    id: 'frame-emerald-wind',
    name: 'Cyclone Wind Crest',
    badge: 'CYCLONE',
    borderClass: 'border-emerald-400',
    glowClass: 'shadow-[0_0_20px_rgba(52,211,153,0.3)]',
    badgeBgClass: 'bg-emerald-950 border-emerald-400 text-emerald-200',
  },
  {
    id: 'frame-neon-myth',
    name: 'My-th Prism Halo',
    badge: 'MY-TH',
    borderClass: 'border-fuchsia-400',
    glowClass: 'shadow-[0_0_22px_rgba(232,121,249,0.35)]',
    badgeBgClass: 'bg-fuchsia-950 border-fuchsia-400 text-fuchsia-200',
  },
  {
    id: 'frame-crimson',
    name: 'Crimson Rider Crest',
    badge: 'CRIMSON',
    borderClass: 'border-rose-500',
    glowClass: 'shadow-[0_0_22px_rgba(244,63,94,0.38)]',
    badgeBgClass: 'bg-rose-950 border-rose-400 text-rose-200',
    requiresArenaCosmeticId: 'frame-crimson',
  },
  {
    id: 'frame-golden',
    name: 'Golden Mighty Halo',
    badge: 'MIGHTY',
    borderClass: 'border-amber-400',
    glowClass: 'shadow-[0_0_24px_rgba(251,191,36,0.42)]',
    badgeBgClass: 'bg-amber-950 border-amber-400 text-amber-200',
    requiresArenaCosmeticId: 'frame-golden',
  },
  {
    id: 'frame-blackhole',
    name: 'Evolto Singularity Aura',
    badge: 'SINGULARITY',
    borderClass: 'border-violet-400',
    glowClass: 'shadow-[0_0_26px_rgba(167,139,250,0.45)]',
    badgeBgClass: 'bg-violet-950 border-violet-400 text-violet-200',
    requiresArenaCosmeticId: 'frame-blackhole',
  },
];

export const PROFILE_TITLES: ProfileTitleDef[] = [
  {
    id: 'title-rookie',
    label: 'Pixel Rider Commander',
    desc: 'ฉายาเริ่มต้นของนักรบผู้บัญชาการ',
    colorClass: 'bg-sky-950/80 border-sky-400/60 text-sky-200',
    isUnlocked: () => true,
  },
  {
    id: 'title-heisei',
    label: 'Heisei Chronicle Keeper',
    desc: 'สะสมไรเดอร์ปลดล็อกครบ 5 ตัวขึ้นไป',
    colorClass: 'bg-amber-950/80 border-amber-400/60 text-amber-200',
    isUnlocked: (save) => Object.values(save.heroes).filter((h) => h.unlocked).length >= 5,
  },
  {
    id: 'title-infinite',
    label: 'Infinite Rift Runner',
    desc: 'ผ่านด่าน Infinite ตั้งแต่ชั้น 10 ขึ้นไป',
    colorClass: 'bg-orange-950/80 border-orange-400/60 text-orange-200',
    isUnlocked: (save) => (save.infiniteBestFloor || 0) >= 10,
  },
  {
    id: 'title-arena',
    label: 'Arena Tactician',
    desc: 'ชนะ Arena PvP อย่างน้อย 1 ครั้ง หรือ Rating >= 1,100',
    colorClass: 'bg-rose-950/80 border-rose-400/60 text-rose-200',
    isUnlocked: (save) => (save.arena.wins || 0) >= 1 || (save.arena.rating || 1000) >= 1100,
  },
  {
    id: 'title-tower',
    label: 'Tower Climber',
    desc: 'พิชิตหอคอย Rider Tower ตั้งแต่ชั้น 5 ขึ้นไป',
    colorClass: 'bg-emerald-950/80 border-emerald-400/60 text-emerald-200',
    isUnlocked: (save) => (save.tower.highestFloor || 0) >= 5,
  },
  {
    id: 'title-veteran',
    label: 'Grand Sovereign Ace',
    desc: 'Commander Level 15 ขึ้นไป',
    colorClass: 'bg-violet-950/80 border-violet-400/60 text-violet-200',
    isUnlocked: (save) => getCommanderProgress(save).level >= 15,
  },
];

export function getProfileBanner(bannerId?: string): ProfileBannerDef {
  return PROFILE_BANNERS.find((b) => b.id === bannerId) || PROFILE_BANNERS[0];
}

export function getProfileFrame(frameId?: string): ProfileFrameDef {
  return PROFILE_FRAMES.find((f) => f.id === frameId) || PROFILE_FRAMES[0];
}

export function isProfileFrameUnlocked(frame: ProfileFrameDef, save: PlayerSaveState): boolean {
  if (!frame.requiresArenaCosmeticId) return true;
  return (save.arena?.unlockedCosmetics || []).includes(frame.requiresArenaCosmeticId);
}

export function getProfileTitleDef(titleLabelOrId?: string): ProfileTitleDef {
  return (
    PROFILE_TITLES.find((t) => t.id === titleLabelOrId || t.label === titleLabelOrId) ||
    PROFILE_TITLES[0]
  );
}
