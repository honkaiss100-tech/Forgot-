import { EquipSlot, Rarity, RelicSetId } from '../types/game';
import oooHeadImg from '../assets/relics/ooo_head.png';
import oooArmorImg from '../assets/relics/ooo_armor.png';
import oooGlovesImg from '../assets/relics/ooo_gloves.png';
import oooBootsImg from '../assets/relics/ooo_boots.png';
import kivaHeadImg from '../assets/relics/kiva_head.png';
import kivaArmorImg from '../assets/relics/kiva_armor.png';
import kivaGlovesImg from '../assets/relics/kiva_gloves.png';
import kivaBootsImg from '../assets/relics/kiva_boots.png';
import kuugaHeadImg from '../assets/relics/kuuga_head.png';
import kuugaArmorImg from '../assets/relics/kuuga_armor.png';
import kuugaGlovesImg from '../assets/relics/kuuga_gloves.png';
import kuugaBootsImg from '../assets/relics/kuuga_boots.png';
import agitoHeadImg from '../assets/relics/agito_head.png';
import agitoArmorImg from '../assets/relics/agito_armor.png';
import agitoGlovesImg from '../assets/relics/agito_gloves.png';
import agitoBootsImg from '../assets/relics/agito_boots.png';
import bladeHeadImg from '../assets/relics/blade_head.png';
import bladeArmorImg from '../assets/relics/blade_armor.png';
import bladeGlovesImg from '../assets/relics/blade_gloves.png';
import bladeBootsImg from '../assets/relics/blade_boots.png';
import ryukiHeadImg from '../assets/relics/ryuki_head.png';
import ryukiArmorImg from '../assets/relics/ryuki_armor.png';
import ryukiGlovesImg from '../assets/relics/ryuki_gloves.png';
import ryukiBootsImg from '../assets/relics/ryuki_boots.png';
import faizHeadImg from '../assets/relics/faiz_head.png';
import faizArmorImg from '../assets/relics/faiz_armor.png';
import faizGlovesImg from '../assets/relics/faiz_gloves.png';
import faizBootsImg from '../assets/relics/faiz_boots.png';
import hibikiHeadImg from '../assets/relics/hibiki_head.png';
import hibikiArmorImg from '../assets/relics/hibiki_armor.png';
import hibikiGlovesImg from '../assets/relics/hibiki_gloves.png';
import hibikiBootsImg from '../assets/relics/hibiki_boots.png';
import denoHeadImg from '../assets/relics/deno_head.png';
import denoArmorImg from '../assets/relics/deno_armor.png';
import denoGlovesImg from '../assets/relics/deno_gloves.png';
import denoBootsImg from '../assets/relics/deno_boots.png';
import kabutoHeadImg from '../assets/relics/kabuto_head.png';
import kabutoArmorImg from '../assets/relics/kabuto_armor.png';
import kabutoGlovesImg from '../assets/relics/kabuto_gloves.png';
import kabutoBootsImg from '../assets/relics/kabuto_boots.png';
import decadeHeadImg from '../assets/relics/decade_head.png';
import decadeArmorImg from '../assets/relics/decade_armor.png';
import decadeGlovesImg from '../assets/relics/decade_gloves.png';
import decadeBootsImg from '../assets/relics/decade_boots.png';
import wHeadImg from '../assets/relics/w_head.png';
import wArmorImg from '../assets/relics/w_armor.png';
import wGlovesImg from '../assets/relics/w_gloves.png';
import wBootsImg from '../assets/relics/w_boots.png';
import fourzeHeadImg from '../assets/relics/fourze_head.png';
import fourzeArmorImg from '../assets/relics/fourze_armor.png';
import fourzeGlovesImg from '../assets/relics/fourze_gloves.png';
import fourzeBootsImg from '../assets/relics/fourze_boots.png';
import wizardHeadImg from '../assets/relics/wizard_head.png';
import wizardArmorImg from '../assets/relics/wizard_armor.png';
import wizardGlovesImg from '../assets/relics/wizard_gloves.png';
import wizardBootsImg from '../assets/relics/wizard_boots.png';
import gaimHeadImg from '../assets/relics/gaim_head.png';
import gaimArmorImg from '../assets/relics/gaim_armor.png';
import gaimGlovesImg from '../assets/relics/gaim_gloves.png';
import gaimBootsImg from '../assets/relics/gaim_boots.png';
import driveHeadImg from '../assets/relics/drive_head.png';
import driveArmorImg from '../assets/relics/drive_armor.png';
import driveGlovesImg from '../assets/relics/drive_gloves.png';
import driveBootsImg from '../assets/relics/drive_boots.png';
import ghostHeadImg from '../assets/relics/ghost_head.png';
import ghostArmorImg from '../assets/relics/ghost_armor.png';
import ghostGlovesImg from '../assets/relics/ghost_gloves.png';
import ghostBootsImg from '../assets/relics/ghost_boots.png';
import exaidHeadImg from '../assets/relics/exaid_head.png';
import exaidArmorImg from '../assets/relics/exaid_armor.png';
import exaidGlovesImg from '../assets/relics/exaid_gloves.png';
import exaidBootsImg from '../assets/relics/exaid_boots.png';
import buildHeadImg from '../assets/relics/build_head.png';
import buildArmorImg from '../assets/relics/build_armor.png';
import buildGlovesImg from '../assets/relics/build_gloves.png';
import buildBootsImg from '../assets/relics/build_boots.png';
import zioHeadImg from '../assets/relics/zio_head.png';
import zioArmorImg from '../assets/relics/zio_armor.png';
import zioGlovesImg from '../assets/relics/zio_gloves.png';
import zioBootsImg from '../assets/relics/zio_boots.png';

const HIGH_DETAIL_RELIC_SPRITES: Partial<Record<RelicSetId, Record<EquipSlot, string>>> = {
  'kuuga-arcle': {
    helm: kuugaHeadImg,
    armor: kuugaArmorImg,
    weapon: kuugaGlovesImg,
    relic: kuugaBootsImg,
  },
  'agito-flame': {
    helm: agitoHeadImg,
    armor: agitoArmorImg,
    weapon: agitoGlovesImg,
    relic: agitoBootsImg,
  },
  'ryuki-dragvisor': {
    helm: ryukiHeadImg,
    armor: ryukiArmorImg,
    weapon: ryukiGlovesImg,
    relic: ryukiBootsImg,
  },
  'faiz-smartbrain': {
    helm: faizHeadImg,
    armor: faizArmorImg,
    weapon: faizGlovesImg,
    relic: faizBootsImg,
  },
  'blade-rouzer': {
    helm: bladeHeadImg,
    armor: bladeArmorImg,
    weapon: bladeGlovesImg,
    relic: bladeBootsImg,
  },
  'hibiki-ongekibou': {
    helm: hibikiHeadImg,
    armor: hibikiArmorImg,
    weapon: hibikiGlovesImg,
    relic: hibikiBootsImg,
  },
  'kabuto-zecter': {
    helm: kabutoHeadImg,
    armor: kabutoArmorImg,
    weapon: kabutoGlovesImg,
    relic: kabutoBootsImg,
  },
  'deno-dengasher': {
    helm: denoHeadImg,
    armor: denoArmorImg,
    weapon: denoGlovesImg,
    relic: denoBootsImg,
  },
  'kiva-zanvat': {
    helm: kivaHeadImg,
    armor: kivaArmorImg,
    weapon: kivaGlovesImg,
    relic: kivaBootsImg,
  },
  'decade-booker': {
    helm: decadeHeadImg,
    armor: decadeArmorImg,
    weapon: decadeGlovesImg,
    relic: decadeBootsImg,
  },
  'w-trigger': {
    helm: wHeadImg,
    armor: wArmorImg,
    weapon: wGlovesImg,
    relic: wBootsImg,
  },
  'ooo-medajalibur': {
    helm: oooHeadImg,
    armor: oooArmorImg,
    weapon: oooGlovesImg,
    relic: oooBootsImg,
  },
  'fourze-barizun': {
    helm: fourzeHeadImg,
    armor: fourzeArmorImg,
    weapon: fourzeGlovesImg,
    relic: fourzeBootsImg,
  },
  'wizard-swordgun': {
    helm: wizardHeadImg,
    armor: wizardArmorImg,
    weapon: wizardGlovesImg,
    relic: wizardBootsImg,
  },
  'gaim-musou': {
    helm: gaimHeadImg,
    armor: gaimArmorImg,
    weapon: gaimGlovesImg,
    relic: gaimBootsImg,
  },
  'drive-handle': {
    helm: driveHeadImg,
    armor: driveArmorImg,
    weapon: driveGlovesImg,
    relic: driveBootsImg,
  },
  'ghost-gangun': {
    helm: ghostHeadImg,
    armor: ghostArmorImg,
    weapon: ghostGlovesImg,
    relic: ghostBootsImg,
  },
  'exaid-gashacon': {
    helm: exaidHeadImg,
    armor: exaidArmorImg,
    weapon: exaidGlovesImg,
    relic: exaidBootsImg,
  },
  'build-pandora': {
    helm: buildHeadImg,
    armor: buildArmorImg,
    weapon: buildGlovesImg,
    relic: buildBootsImg,
  },
  'zio-chronicle': {
    helm: zioHeadImg,
    armor: zioArmorImg,
    weapon: zioGlovesImg,
    relic: zioBootsImg,
  },
};

/**
 * Pixel-art Relic model generator (32×32 crisp 16-bit style sprites)
 * Inspired by the Heisei Kamen Rider Equipment Sets reference sheets:
 *  - helm   -> HEAD   (หัว / Rider Helmet)
 *  - armor  -> ARMOR  (ชุด / Chestplate + Driver Belt)
 *  - weapon -> GLOVES (ถุงมือ / Gauntlets & Claws)
 *  - relic  -> BOOTS  (รองเท้า / Greaves & Boots)
 */

export type RiderHelmetStyle =
  | 'kuuga'
  | 'agito'
  | 'ryuki'
  | 'faiz'
  | 'blade'
  | 'hibiki'
  | 'kabuto'
  | 'deno'
  | 'kiva'
  | 'decade'
  | 'w'
  | 'ooo'
  | 'fourze'
  | 'wizard'
  | 'gaim'
  | 'drive'
  | 'ghost'
  | 'exaid'
  | 'build'
  | 'zio'
  | 'geats'
  | 'evolto';

export interface RiderRelicVisualSpec {
  style: RiderHelmetStyle;
  // Core helmet/body colors
  primary: string;
  primaryDark: string;
  primaryHi: string;
  secondary: string;
  secondaryDark: string;
  // Eyes / visor
  eye: string;
  eyeDark: string;
  eyeHi: string;
  eyeRight?: string; // Split-color riders (W, Build)
  eyeRightDark?: string;
  eyeRightHi?: string;
  // Accents / trim / belt
  accent: string;
  accentDark: string;
  accentHi: string;
  // Optional split-side overrides (W, Build)
  splitRight?: string;
  splitRightDark?: string;
  splitRightHi?: string;
  // Gloves & Boots overrides (e.g. OOO golden Tora Claws & green Batta Boots)
  glovePrimary?: string;
  gloveDark?: string;
  gloveHi?: string;
  gloveAccent?: string;
  bootPrimary?: string;
  bootDark?: string;
  bootHi?: string;
  bootAccent?: string;
  // Themed showcase frame colors (inspired by IMG_3030)
  frameBorder: string;
  frameBgTop: string;
  frameBgBottom: string;
  frameGlow: string;
  badgeText: string;
}

export const RIDER_RELIC_VISUALS: Record<RelicSetId, RiderRelicVisualSpec> = {
  'kuuga-arcle': {
    style: 'kuuga',
    primary: '#C92434',
    primaryDark: '#7C111E',
    primaryHi: '#F05363',
    secondary: '#262936',
    secondaryDark: '#13151F',
    eye: '#E63946',
    eyeDark: '#8F1522',
    eyeHi: '#FF9EAA',
    accent: '#E9B949',
    accentDark: '#9A6C19',
    accentHi: '#FFF0A8',
    frameBorder: '#D49E48',
    frameBgTop: '#4B281B',
    frameBgBottom: '#211410',
    frameGlow: '#F59E0B',
    badgeText: 'KUUGA',
  },
  'agito-flame': {
    style: 'agito',
    primary: '#E0AA3E',
    primaryDark: '#8C6214',
    primaryHi: '#FFE184',
    secondary: '#1F2330',
    secondaryDark: '#10121C',
    eye: '#DF2935',
    eyeDark: '#82101A',
    eyeHi: '#FF7D85',
    accent: '#F5C451',
    accentDark: '#9C7016',
    accentHi: '#FFF4C2',
    frameBorder: '#E5B952',
    frameBgTop: '#4E3714',
    frameBgBottom: '#1F180D',
    frameGlow: '#FBBF24',
    badgeText: 'AGITO',
  },
  'ryuki-dragvisor': {
    style: 'ryuki',
    primary: '#B91C1C',
    primaryDark: '#6B1010',
    primaryHi: '#EF4444',
    secondary: '#C7CDD8',
    secondaryDark: '#6E7789',
    eye: '#EF233C',
    eyeDark: '#8D0E20',
    eyeHi: '#FF8FA3',
    accent: '#D8DEE9',
    accentDark: '#7C8596',
    accentHi: '#FFFFFF',
    frameBorder: '#C79244',
    frameBgTop: '#561820',
    frameBgBottom: '#210B10',
    frameGlow: '#EF4444',
    badgeText: 'RYUKI',
  },
  'faiz-smartbrain': {
    style: 'faiz',
    primary: '#232733',
    primaryDark: '#11131A',
    primaryHi: '#454C60',
    secondary: '#CFD5E2',
    secondaryDark: '#7B8498',
    eye: '#FACC15',
    eyeDark: '#A16207',
    eyeHi: '#FEF08A',
    accent: '#EF4444',
    accentDark: '#991B1B',
    accentHi: '#FCA5A5',
    frameBorder: '#94A3B8',
    frameBgTop: '#321419',
    frameBgBottom: '#120C10',
    frameGlow: '#F43F5E',
    badgeText: 'FAIZ',
  },
  'blade-rouzer': {
    style: 'blade',
    primary: '#2E56A8',
    primaryDark: '#182F63',
    primaryHi: '#628DE0',
    secondary: '#D9DFE8',
    secondaryDark: '#7E8A9E',
    eye: '#E63946',
    eyeDark: '#8B1522',
    eyeHi: '#FF9EAA',
    accent: '#E2E8F0',
    accentDark: '#64748B',
    accentHi: '#FFFFFF',
    frameBorder: '#93C5FD',
    frameBgTop: '#1E3156',
    frameBgBottom: '#0F182D',
    frameGlow: '#3B82F6',
    badgeText: 'BLADE',
  },
  'hibiki-ongekibou': {
    style: 'hibiki',
    primary: '#6D3D8C',
    primaryDark: '#3A1C4F',
    primaryHi: '#A26DC4',
    secondary: '#261C30',
    secondaryDark: '#120D18',
    eye: '#C026D3',
    eyeDark: '#6B0F7A',
    eyeHi: '#F0ABFC',
    accent: '#F59E0B',
    accentDark: '#9A440C',
    accentHi: '#FDE68A',
    frameBorder: '#A855F7',
    frameBgTop: '#3B1A4F',
    frameBgBottom: '#180B24',
    frameGlow: '#C084FC',
    badgeText: 'HIBIKI',
  },
  'kabuto-zecter': {
    style: 'kabuto',
    primary: '#C81E2B',
    primaryDark: '#730F18',
    primaryHi: '#F44B57',
    secondary: '#1F2430',
    secondaryDark: '#0F1219',
    eye: '#38BDF8',
    eyeDark: '#0369A1',
    eyeHi: '#BAE6FD',
    accent: '#CBD5E1',
    accentDark: '#64748B',
    accentHi: '#FFFFFF',
    frameBorder: '#F87171',
    frameBgTop: '#4A1822',
    frameBgBottom: '#190C12',
    frameGlow: '#38BDF8',
    badgeText: 'KABUTO',
  },
  'deno-dengasher': {
    style: 'deno',
    primary: '#D1262E',
    primaryDark: '#7A1217',
    primaryHi: '#F55B62',
    secondary: '#E5E7EB',
    secondaryDark: '#8A93A2',
    eye: '#EF4444',
    eyeDark: '#8F1313',
    eyeHi: '#FCA5A5',
    accent: '#F8FAFC',
    accentDark: '#94A3B8',
    accentHi: '#FFFFFF',
    frameBorder: '#D4A574',
    frameBgTop: '#4A2C22',
    frameBgBottom: '#211512',
    frameGlow: '#EF4444',
    badgeText: 'DEN-O',
  },
  'kiva-zanvat': {
    style: 'kiva',
    primary: '#A81C2E',
    primaryDark: '#590C16',
    primaryHi: '#E03E52',
    secondary: '#1B1C24',
    secondaryDark: '#0C0D12',
    eye: '#FACC15',
    eyeDark: '#9A6F08',
    eyeHi: '#FEF08A',
    accent: '#D4A13B',
    accentDark: '#7D5813',
    accentHi: '#FDE68A',
    frameBorder: '#BE123C',
    frameBgTop: '#3E111E',
    frameBgBottom: '#16080E',
    frameGlow: '#FACC15',
    badgeText: 'KIVA',
  },
  'decade-booker': {
    style: 'decade',
    primary: '#D9267A',
    primaryDark: '#7A1245',
    primaryHi: '#F472B6',
    secondary: '#1D1E28',
    secondaryDark: '#0C0D12',
    eye: '#4ADE80',
    eyeDark: '#15803D',
    eyeHi: '#BBF7D0',
    accent: '#F472B6',
    accentDark: '#9D174D',
    accentHi: '#FBCFE8',
    frameBorder: '#EC4899',
    frameBgTop: '#3E1432',
    frameBgBottom: '#11101C',
    frameGlow: '#4ADE80',
    badgeText: 'DECADE',
  },
  'w-trigger': {
    style: 'w',
    primary: '#2F9E44',
    primaryDark: '#1A5E28',
    primaryHi: '#69DB7C',
    secondary: '#222430',
    secondaryDark: '#101218',
    splitRight: '#3B2C59',
    splitRightDark: '#1C142B',
    splitRightHi: '#7C62B0',
    eye: '#E03131',
    eyeDark: '#821414',
    eyeHi: '#FF8787',
    accent: '#D8DFE8',
    accentDark: '#6E788A',
    accentHi: '#FFFFFF',
    glovePrimary: '#232632',
    gloveDark: '#101219',
    gloveHi: '#4D556B',
    gloveAccent: '#4ADE80',
    bootPrimary: '#2F9E44',
    bootDark: '#175424',
    bootHi: '#69DB7C',
    bootAccent: '#9D79D6',
    frameBorder: '#4ADE80',
    frameBgTop: '#163B28',
    frameBgBottom: '#1B1430',
    frameGlow: '#4ADE80',
    badgeText: 'W',
  },
  'ooo-medajalibur': {
    style: 'ooo',
    // Exact palette inspired by IMG_3028_e064bccb.png (Taka Red / Tora Gold / Batta Green)
    primary: '#D1262F',
    primaryDark: '#7C1118',
    primaryHi: '#F55D5D',
    secondary: '#20242C',
    secondaryDark: '#0F1218',
    eye: '#34D058',
    eyeDark: '#127A2C',
    eyeHi: '#8DF2A3',
    accent: '#EBB734',
    accentDark: '#9A6C10',
    accentHi: '#FFEA85',
    glovePrimary: '#EBB734',
    gloveDark: '#9A6B12',
    gloveHi: '#FFE678',
    gloveAccent: '#23262E',
    bootPrimary: '#2EB856',
    bootDark: '#146E2F',
    bootHi: '#73E892',
    bootAccent: '#EBB734',
    frameBorder: '#E8B949',
    frameBgTop: '#3E2A1A',
    frameBgBottom: '#13261E',
    frameGlow: '#34D058',
    badgeText: 'OOO',
  },
  'fourze-barizun': {
    style: 'fourze',
    primary: '#E8EDF5',
    primaryDark: '#94A3B8',
    primaryHi: '#FFFFFF',
    secondary: '#1E2430',
    secondaryDark: '#0F131A',
    eye: '#F97316',
    eyeDark: '#9A3412',
    eyeHi: '#FDBA74',
    accent: '#38BDF8',
    accentDark: '#0369A1',
    accentHi: '#BAE6FD',
    frameBorder: '#60A5FA',
    frameBgTop: '#1E3156',
    frameBgBottom: '#11192A',
    frameGlow: '#F97316',
    badgeText: 'FOURZE',
  },
  'wizard-swordgun': {
    style: 'wizard',
    primary: '#C91D2F',
    primaryDark: '#6B0D18',
    primaryHi: '#F45063',
    secondary: '#1B1D24',
    secondaryDark: '#0C0D12',
    eye: '#EF4444',
    eyeDark: '#8F1515',
    eyeHi: '#FCA5A5',
    accent: '#D8DEE9',
    accentDark: '#6D7788',
    accentHi: '#FFFFFF',
    frameBorder: '#F59E0B',
    frameBgTop: '#4A1822',
    frameBgBottom: '#1A1024',
    frameGlow: '#EF4444',
    badgeText: 'WIZARD',
  },
  'gaim-musou': {
    style: 'gaim',
    primary: '#F97316',
    primaryDark: '#9A3412',
    primaryHi: '#FDBA74',
    secondary: '#1E325C',
    secondaryDark: '#0F1930',
    eye: '#38BDF8',
    eyeDark: '#0369A1',
    eyeHi: '#BAE6FD',
    accent: '#FACC15',
    accentDark: '#A16207',
    accentHi: '#FEF08A',
    frameBorder: '#FB923C',
    frameBgTop: '#4A2B14',
    frameBgBottom: '#14203B',
    frameGlow: '#F97316',
    badgeText: 'GAIM',
  },
  'drive-handle': {
    style: 'drive',
    primary: '#DC2626',
    primaryDark: '#7F1D1D',
    primaryHi: '#F87171',
    secondary: '#D1D5DB',
    secondaryDark: '#6B7280',
    eye: '#38BDF8',
    eyeDark: '#0284C7',
    eyeHi: '#E0F2FE',
    accent: '#1F242E',
    accentDark: '#0E1117',
    accentHi: '#4B5563',
    frameBorder: '#EF4444',
    frameBgTop: '#4A181E',
    frameBgBottom: '#171C28',
    frameGlow: '#38BDF8',
    badgeText: 'DRIVE',
  },
  'ghost-gangun': {
    style: 'ghost',
    primary: '#1E2028',
    primaryDark: '#0D0E14',
    primaryHi: '#3E4354',
    secondary: '#F97316',
    secondaryDark: '#9A3412',
    eye: '#FB923C',
    eyeDark: '#C2410C',
    eyeHi: '#FFEDD5',
    accent: '#F59E0B',
    accentDark: '#9A3412',
    accentHi: '#FEF08A',
    frameBorder: '#FB923C',
    frameBgTop: '#2E1E16',
    frameBgBottom: '#111018',
    frameGlow: '#F97316',
    badgeText: 'GHOST',
  },
  'exaid-gashacon': {
    style: 'exaid',
    primary: '#EC4899',
    primaryDark: '#9D174D',
    primaryHi: '#F9A8D4',
    secondary: '#E5E7EB',
    secondaryDark: '#94A3B8',
    eye: '#22D3EE',
    eyeDark: '#0E7490',
    eyeHi: '#CFFAFE',
    accent: '#4ADE80',
    accentDark: '#15803D',
    accentHi: '#BBF7D0',
    glovePrimary: '#EC4899',
    gloveDark: '#831843',
    gloveHi: '#F9A8D4',
    gloveAccent: '#4ADE80',
    bootPrimary: '#4ADE80',
    bootDark: '#15803D',
    bootHi: '#BBF7D0',
    bootAccent: '#EC4899',
    frameBorder: '#4ADE80',
    frameBgTop: '#361942',
    frameBgBottom: '#112636',
    frameGlow: '#EC4899',
    badgeText: 'EX-AID',
  },
  'build-pandora': {
    style: 'build',
    primary: '#DC2626',
    primaryDark: '#7F1D1D',
    primaryHi: '#F87171',
    secondary: '#1F2330',
    secondaryDark: '#0F121B',
    splitRight: '#2563EB',
    splitRightDark: '#1E3A8A',
    splitRightHi: '#60A5FA',
    eye: '#F87171',
    eyeDark: '#991B1B',
    eyeHi: '#FECACA',
    eyeRight: '#60A5FA',
    eyeRightDark: '#1D4ED8',
    eyeRightHi: '#DBEAFE',
    accent: '#E2E8F0',
    accentDark: '#64748B',
    accentHi: '#FFFFFF',
    frameBorder: '#60A5FA',
    frameBgTop: '#421B28',
    frameBgBottom: '#142447',
    frameGlow: '#60A5FA',
    badgeText: 'BUILD',
  },
  'zio-chronicle': {
    style: 'zio',
    primary: '#1E202E',
    primaryDark: '#0D0E16',
    primaryHi: '#424763',
    secondary: '#D9468F',
    secondaryDark: '#831843',
    eye: '#F472B6',
    eyeDark: '#9D174D',
    eyeHi: '#FBCFE8',
    accent: '#E2E8F0',
    accentDark: '#64748B',
    accentHi: '#FFFFFF',
    frameBorder: '#C084FC',
    frameBgTop: '#361D42',
    frameBgBottom: '#141524',
    frameGlow: '#F472B6',
    badgeText: 'ZI-O',
  },
  'geats-desire': {
    style: 'geats',
    primary: '#F1F5F9',
    primaryDark: '#94A3B8',
    primaryHi: '#FFFFFF',
    secondary: '#1E2230',
    secondaryDark: '#0E1018',
    eye: '#FB923C',
    eyeDark: '#C2410C',
    eyeHi: '#FED7AA',
    accent: '#EF4444',
    accentDark: '#991B1B',
    accentHi: '#FCA5A5',
    frameBorder: '#F97316',
    frameBgTop: '#3B201E',
    frameBgBottom: '#121520',
    frameGlow: '#FB923C',
    badgeText: 'GEATS',
  },
  'evolto-blackhole': {
    style: 'evolto',
    primary: '#171226',
    primaryDark: '#090612',
    primaryHi: '#3A285E',
    secondary: '#E879F9',
    secondaryDark: '#86198F',
    eye: '#F0ABFC',
    eyeDark: '#A21CAF',
    eyeHi: '#FFFFFF',
    accent: '#FACC15',
    accentDark: '#A16207',
    accentHi: '#FEF08A',
    frameBorder: '#E879F9',
    frameBgTop: '#380D4A',
    frameBgBottom: '#0A0614',
    frameGlow: '#E879F9',
    badgeText: 'EVOL',
  },
  'hypermuteki-golden': {
    style: 'exaid',
    primary: '#FACC15',
    primaryDark: '#A16207',
    primaryHi: '#FEF08A',
    secondary: '#FFFFFF',
    secondaryDark: '#CBD5E1',
    eye: '#38BDF8',
    eyeDark: '#0369A1',
    eyeHi: '#E0F2FE',
    accent: '#F59E0B',
    accentDark: '#92400E',
    accentHi: '#FFFBEB',
    frameBorder: '#FDE047',
    frameBgTop: '#4A360B',
    frameBgBottom: '#1C1406',
    frameGlow: '#FACC15',
    badgeText: 'MUTEKI',
  },
  'mao-crystal': {
    style: 'wizard',
    primary: '#67E8F9',
    primaryDark: '#0E7490',
    primaryHi: '#ECFEFF',
    secondary: '#1E3A5F',
    secondaryDark: '#0F1F38',
    eye: '#A5F3FC',
    eyeDark: '#0891B2',
    eyeHi: '#FFFFFF',
    accent: '#E0F2FE',
    accentDark: '#38BDF8',
    accentHi: '#FFFFFF',
    frameBorder: '#67E8F9',
    frameBgTop: '#163A4D',
    frameBgBottom: '#0A1926',
    frameGlow: '#22D3EE',
    badgeText: 'MAO',
  },
  'zeroone-rising': {
    style: 'kabuto',
    primary: '#A3E635',
    primaryDark: '#4D7C0F',
    primaryHi: '#ECFCCB',
    secondary: '#18181B',
    secondaryDark: '#09090B',
    eye: '#EF4444',
    eyeDark: '#991B1B',
    eyeHi: '#FCA5A5',
    accent: '#BEF264',
    accentDark: '#65A30D',
    accentHi: '#F7FEE7',
    frameBorder: '#A3E635',
    frameBgTop: '#243B10',
    frameBgBottom: '#0F170A',
    frameGlow: '#84CC16',
    badgeText: '01',
  },
  'myth-chronicle': {
    style: 'agito',
    primary: '#E2E8F0',
    primaryDark: '#64748B',
    primaryHi: '#FFFFFF',
    secondary: '#1E293B',
    secondaryDark: '#0F172A',
    eye: '#FBBF24',
    eyeDark: '#B45309',
    eyeHi: '#FEF3C7',
    accent: '#FDE68A',
    accentDark: '#92400E',
    accentHi: '#FFFFFF',
    frameBorder: '#FCD34D',
    frameBgTop: '#333128',
    frameBgBottom: '#131622',
    frameGlow: '#FDE68A',
    badgeText: 'MY-TH',
  },
  'zeztz-dream': {
    style: 'faiz',
    primary: '#1E293B',
    primaryDark: '#0F172A',
    primaryHi: '#475569',
    secondary: '#8B5CF6',
    secondaryDark: '#4C1D95',
    eye: '#F43F5E',
    eyeDark: '#9F1239',
    eyeHi: '#FDA4AF',
    accent: '#38BDF8',
    accentDark: '#0369A1',
    accentHi: '#BAE6FD',
    frameBorder: '#818CF8',
    frameBgTop: '#241B46',
    frameBgBottom: '#0D0E1F',
    frameGlow: '#8B5CF6',
    badgeText: 'ZEZTZ',
  },
  'rid-breaker': {
    style: 'blade',
    primary: '#334155',
    primaryDark: '#0F172A',
    primaryHi: '#64748B',
    secondary: '#0EA5E9',
    secondaryDark: '#0369A1',
    eye: '#38BDF8',
    eyeDark: '#075985',
    eyeHi: '#E0F2FE',
    accent: '#F87171',
    accentDark: '#991B1B',
    accentHi: '#FECACA',
    frameBorder: '#38BDF8',
    frameBgTop: '#16293D',
    frameBgBottom: '#0A121C',
    frameGlow: '#0EA5E9',
    badgeText: 'RID',
  },
  'saber-rekka': {
    style: 'kuuga',
    primary: '#DC2626',
    primaryDark: '#7F1D1D',
    primaryHi: '#FCA5A5',
    secondary: '#1F2937',
    secondaryDark: '#111827',
    eye: '#FBBF24',
    eyeDark: '#B45309',
    eyeHi: '#FEF3C7',
    accent: '#F59E0B',
    accentDark: '#92400E',
    accentHi: '#FEF08A',
    frameBorder: '#F97316',
    frameBgTop: '#4A1812',
    frameBgBottom: '#1C0D0C',
    frameGlow: '#EF4444',
    badgeText: 'SABER',
  },
  'revi-vistamp': {
    style: 'decade',
    primary: '#EC4899',
    primaryDark: '#9D174D',
    primaryHi: '#FBCFE8',
    secondary: '#22D3EE',
    secondaryDark: '#0E7490',
    eye: '#06B6D4',
    eyeDark: '#155E75',
    eyeHi: '#CFFAFE',
    accent: '#F472B6',
    accentDark: '#831843',
    accentHi: '#FFFFFF',
    frameBorder: '#F472B6',
    frameBgTop: '#3E1C3D',
    frameBgBottom: '#102430',
    frameGlow: '#22D3EE',
    badgeText: 'REVI',
  },
  'gavv-gochizo': {
    style: 'gaim',
    primary: '#A855F7',
    primaryDark: '#6B21A8',
    primaryHi: '#E9D5FF',
    secondary: '#F472B6',
    secondaryDark: '#9D174D',
    eye: '#FDE047',
    eyeDark: '#A16207',
    eyeHi: '#FEF9C3',
    accent: '#FB7185',
    accentDark: '#9F1239',
    accentHi: '#FFE4E6',
    frameBorder: '#C084FC',
    frameBgTop: '#3B1952',
    frameBgBottom: '#180E29',
    frameGlow: '#A855F7',
    badgeText: 'GAVV',
  },
  'gotchard-alchemy': {
    style: 'build',
    primary: '#06B6D4',
    primaryDark: '#155E75',
    primaryHi: '#A5F3FC',
    secondary: '#1E293B',
    secondaryDark: '#0F172A',
    eye: '#F97316',
    eyeDark: '#9A3412',
    eyeHi: '#FFEDD5',
    accent: '#38BDF8',
    accentDark: '#0369A1',
    accentHi: '#E0F2FE',
    frameBorder: '#22D3EE',
    frameBgTop: '#113344',
    frameBgBottom: '#0B1624',
    frameGlow: '#06B6D4',
    badgeText: 'GOTCH',
  },
};

export interface RarityFrameStyle {
  outer: string;
  inner: string;
  cornerGem: string;
  cornerHi: string;
  bgClass: string;
  glowStyle: string;
  labelClass: string;
  label: string;
}

export const RELIC_RARITY_FRAMES: Record<Rarity, RarityFrameStyle> = {
  R: {
    outer: '#64748B',
    inner: '#CBD5E1',
    cornerGem: '#93C5FD',
    cornerHi: '#EFF6FF',
    bgClass: 'bg-gradient-to-br from-[#1E314A] via-[#132036] to-[#0B1220]',
    glowStyle: 'shadow-[inset_0_0_10px_rgba(147,197,253,0.28)]',
    labelClass: 'text-slate-200',
    label: 'R',
  },
  SR: {
    outer: '#7E22CE',
    inner: '#C084FC',
    cornerGem: '#E879F9',
    cornerHi: '#FAE8FF',
    bgClass: 'bg-gradient-to-br from-[#3B1760] via-[#261042] to-[#130824]',
    glowStyle: 'shadow-[0_0_10px_rgba(168,85,247,0.35),inset_0_0_12px_rgba(216,180,254,0.32)]',
    labelClass: 'text-purple-200',
    label: 'SR',
  },
  SSR: {
    outer: '#B45309',
    inner: '#FCD34D',
    cornerGem: '#38BDF8',
    cornerHi: '#E0F2FE',
    bgClass: 'bg-gradient-to-br from-[#5C4112] via-[#3B280C] to-[#1D1408]',
    glowStyle: 'shadow-[0_0_12px_rgba(251,191,36,0.42),inset_0_0_14px_rgba(253,224,71,0.38)]',
    labelClass: 'text-amber-200',
    label: 'SSR',
  },
  UR: {
    outer: '#991B1B',
    inner: '#F59E0B',
    cornerGem: '#FB7185',
    cornerHi: '#FFE4E6',
    bgClass: 'bg-gradient-to-br from-[#61131B] via-[#3D0D14] to-[#1A080C]',
    glowStyle: 'shadow-[0_0_14px_rgba(244,63,94,0.48),inset_0_0_16px_rgba(251,146,60,0.42)]',
    labelClass: 'text-rose-200',
    label: 'UR',
  },
  SECRET: {
    outer: '#A855F7',
    inner: '#FDE047',
    cornerGem: '#67E8F9',
    cornerHi: '#FFFFFF',
    bgClass: 'bg-gradient-to-br from-[#3B1854] via-[#1C2A5E] to-[#3B1540]',
    glowStyle: 'shadow-[0_0_16px_rgba(232,121,249,0.58),inset_0_0_16px_rgba(103,232,249,0.42)]',
    labelClass: 'text-fuchsia-200',
    label: 'SEC',
  },
};

const W = 32;
const H = 32;
const OUTLINE = '#090B12';

class PixelGrid {
  readonly data: (string | null)[][];

  constructor() {
    this.data = Array.from({ length: H }, () => Array<string | null>(W).fill(null));
  }

  px(x: number, y: number, color: string | null) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
    this.data[iy][ix] = color;
  }

  symPx(x: number, y: number, color: string, rightColor?: string) {
    this.px(x, y, color);
    this.px(W - 1 - x, y, rightColor ?? color);
  }

  rect(x: number, y: number, w: number, h: number, color: string) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.px(x + dx, y + dy, color);
      }
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string, splitColor?: string) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1.0) {
          this.px(x, y, splitColor && x >= W / 2 ? splitColor : color);
        }
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string) {
    let dx = Math.abs(x1 - x0);
    let dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let x = x0;
    let y = y0;
    while (true) {
      this.px(x, y, color);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
    }
  }

  applyOutline(outlineColor = OUTLINE) {
    const toOutline: [number, number][] = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (this.data[y][x] !== null) continue;
        const neighbors = [
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
          [x, y + 1],
        ];
        if (neighbors.some(([nx, ny]) => nx >= 0 && nx < W && ny >= 0 && ny < H && this.data[ny][nx] !== null)) {
          toOutline.push([x, y]);
        }
      }
    }
    toOutline.forEach(([x, y]) => {
      this.data[y][x] = outlineColor;
    });
  }

  toDataUrl(): string {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = this.data[y][x];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return canvas.toDataURL('image/png');
  }
}

function drawCompoundEye(
  g: PixelGrid,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  base: string,
  dark: string,
  hi: string,
  tilt = 0
) {
  for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++) {
    for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
      const dx = x - cx;
      const dy = y - cy - dx * tilt;
      const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (d <= 1.0) {
        const checker = (x + y) % 2 === 0;
        let col = checker ? base : dark;
        if (d > 0.72) col = dark;
        else if (dx < -rx * 0.15 && dy < -ry * 0.15 && checker) col = hi;
        g.px(x, y, col);
      }
    }
  }
}

function drawHelmet(g: PixelGrid, v: RiderRelicVisualSpec) {
  const rightBase = v.splitRight || v.primary;
  const rightDark = v.splitRightDark || v.primaryDark;
  const rightHi = v.splitRightHi || v.primaryHi;

  // Base dome & jaw
  for (let y = 8; y <= 26; y++) {
    const t = (y - 8) / 18;
    const halfW = y < 13 ? 5 + (y - 8) : y < 20 ? 9 : Math.max(4, Math.round(9 - (y - 19) * 0.75));
    for (let x = 16 - halfW; x < 16 + halfW; x++) {
      const isRight = x >= 16;
      const distEdge = Math.min(x - (16 - halfW), 16 + halfW - 1 - x);
      let col = isRight ? rightBase : v.primary;
      if (distEdge <= 1 || y >= 24) col = isRight ? rightDark : v.primaryDark;
      else if (y <= 12 && distEdge >= 2 && distEdge <= 4) col = isRight ? rightHi : v.primaryHi;
      if (t > 0.65 && (x === 16 - halfW || x === 16 + halfW - 1)) col = v.secondaryDark;
      g.px(x, y, col);
    }
  }

  // Dark mouth/chin vent plate
  for (let y = 19; y <= 26; y++) {
    const hw = Math.max(2, 5 - Math.floor((y - 19) / 2));
    for (let x = 16 - hw; x < 16 + hw; x++) {
      const isEdge = x === 16 - hw || x === 16 + hw - 1 || y === 26;
      g.px(x, y, isEdge ? v.secondaryDark : v.secondary);
    }
  }
  // Mouth ridges
  g.rect(14, 21, 4, 1, v.secondaryDark);
  g.rect(14, 23, 4, 1, v.secondaryDark);
  g.rect(15, 25, 2, 1, v.primaryDark);

  // Compound eyes (left & right)
  const rEye = v.eyeRight || v.eye;
  const rEyeDark = v.eyeRightDark || v.eyeDark;
  const rEyeHi = v.eyeRightHi || v.eyeHi;

  if (v.style === 'ooo') {
    // OOO iconic black face mask + red feathered Taka crest + bright green grid eyes
    for (let y = 8; y <= 26; y++) {
      const hw = y < 12 ? 5 + (y - 8) : y < 20 ? 8 : Math.max(4, Math.round(8 - (y - 19) * 0.7));
      for (let x = 16 - hw; x < 16 + hw; x++) {
        g.px(x, y, y > 23 ? '#0F1218' : '#1E222A');
      }
    }
    // Red Taka swept wing-crest around forehead & cheeks
    for (let i = 0; i < 6; i++) {
      g.symPx(15 - i, 12 - i, v.primary);
      g.symPx(14 - i, 12 - i, v.primaryHi);
      g.symPx(13 - i, 11 - i, v.primaryDark);
      g.symPx(7 + Math.floor(i / 2), 8 + i, v.primary);
      g.symPx(8 + Math.floor(i / 2), 9 + i, v.primaryHi);
    }
    // Red feathered cheeks & nose beak
    g.rect(14, 13, 4, 12, v.primary);
    g.rect(15, 14, 2, 10, v.primaryHi);
    g.rect(14, 24, 4, 2, v.primaryDark);
    g.symPx(8, 19, v.primary);
    g.symPx(9, 20, v.primary);
    g.symPx(10, 21, v.primary);
    g.symPx(11, 22, v.primaryDark);
    // Gold forehead diamond jewel
    g.px(15, 10, v.accentHi);
    g.px(16, 10, v.accentHi);
    g.px(15, 11, v.accent);
    g.px(16, 11, v.accent);
    g.px(15, 9, v.accentDark);
    g.px(16, 9, v.accentDark);
    // Iconic green faceted compound eyes
    drawCompoundEye(g, 11, 17, 3.2, 3.3, v.eye, v.eyeDark, v.eyeHi, 0.25);
    drawCompoundEye(g, 20, 17, 3.2, 3.3, v.eye, v.eyeDark, v.eyeHi, -0.25);
    return;
  }

  // Standard compound eyes
  drawCompoundEye(g, 11.5, 17, 3.1, 2.6, v.eye, v.eyeDark, v.eyeHi, 0.18);
  drawCompoundEye(g, 19.5, 17, 3.1, 2.6, rEye, rEyeDark, rEyeHi, -0.18);

  // Per-rider iconic helmet features
  switch (v.style) {
    case 'kuuga':
      // Twin curved golden Linto horns
      g.line(15, 12, 10, 5, v.accent);
      g.line(16, 12, 21, 5, v.accent);
      g.symPx(10, 5, v.accentHi);
      g.symPx(9, 7, v.accentHi);
      g.symPx(11, 9, v.accentDark);
      g.rect(14, 12, 4, 2, v.accent);
      g.rect(15, 12, 2, 1, v.accentHi);
      break;
    case 'agito':
      // 3-pronged golden Cross Horns
      g.line(15, 11, 8, 4, v.accent);
      g.line(16, 11, 23, 4, v.accent);
      g.line(15, 10, 11, 7, v.accentHi);
      g.line(16, 10, 20, 7, v.accentHi);
      g.rect(15, 7, 2, 5, v.accentHi);
      g.symPx(8, 4, v.accentHi);
      break;
    case 'ryuki':
      // Silver slotted dragon visor across eyes
      for (let x = 9; x <= 22; x++) {
        g.px(x, 14, v.accent);
        g.px(x, 16, v.accentDark);
        g.px(x, 18, v.accent);
        g.px(x, 20, v.accentDark);
      }
      g.line(15, 13, 12, 6, v.accentHi);
      g.line(16, 13, 19, 6, v.accentHi);
      g.rect(14, 9, 4, 4, v.secondary);
      g.px(15, 10, v.eyeHi);
      g.px(16, 10, v.eyeHi);
      break;
    case 'faiz':
      // Black mask + glowing yellow curved eyes + red photon stream lines
      g.line(15, 14, 8, 7, v.accentHi);
      g.line(16, 14, 23, 7, v.accentHi);
      g.rect(15, 8, 2, 11, v.secondary);
      g.symPx(8, 19, v.accent);
      g.symPx(9, 20, v.accent);
      g.symPx(12, 22, v.accentHi);
      g.symPx(13, 21, v.accent);
      break;
    case 'blade':
      // Metallic silver spade shield face + upright blade horn
      for (let y = 10; y <= 24; y++) {
        const hw = y < 14 ? y - 9 : Math.max(2, 7 - Math.floor((y - 14) / 2));
        g.symPx(15 - hw, y, v.accent);
      }
      g.rect(15, 3, 2, 9, v.accentHi);
      g.px(15, 4, '#FFFFFF');
      g.rect(14, 12, 4, 2, v.primaryHi);
      break;
    case 'hibiki':
      // Purple Oni face with twin golden horns + forehead symbol
      g.line(12, 10, 9, 4, v.accent);
      g.line(19, 10, 22, 4, v.accent);
      g.symPx(9, 4, v.accentHi);
      g.rect(15, 10, 2, 4, v.accentHi);
      g.rect(14, 11, 4, 2, v.accent);
      break;
    case 'kabuto':
      // Tall crimson rhinoceros beetle horn sweeping upward
      g.rect(14, 9, 4, 4, v.primary);
      g.rect(15, 3, 2, 7, v.primaryHi);
      g.rect(14, 4, 4, 2, v.primary);
      g.px(15, 2, v.accentHi);
      g.px(16, 2, v.accentHi);
      g.symPx(9, 13, v.accent);
      break;
    case 'deno':
      // White railway visor band & peach-leaf red eyes
      g.rect(15, 9, 2, 16, v.accentHi);
      g.line(15, 11, 10, 7, v.accentHi);
      g.line(16, 11, 21, 7, v.accentHi);
      g.rect(14, 10, 4, 2, v.accent);
      break;
    case 'kiva':
      // Golden winged crest & glowing yellow bat eyes
      g.rect(14, 10, 4, 3, v.accent);
      g.symPx(11, 11, v.accentHi);
      g.symPx(12, 12, v.accent);
      g.symPx(9, 9, v.primaryHi);
      g.symPx(8, 10, v.primary);
      g.rect(14, 19, 4, 2, v.accentDark);
      break;
    case 'decade':
      // Iconic vertical magenta barcode plates across black forehead
      for (let i = 0; i < 4; i++) {
        g.rect(10 + i * 3, 4, 2, 9, v.primary);
        g.px(10 + i * 3, 5, v.primaryHi);
      }
      g.rect(15, 9, 2, 5, v.eyeHi);
      g.rect(10, 11, 12, 2, v.secondaryDark);
      break;
    case 'w':
      // Center silver V-seam & twin antenna horn
      g.rect(15, 8, 2, 18, v.accent);
      g.line(15, 11, 9, 4, v.accentHi);
      g.line(16, 11, 22, 4, v.accentHi);
      g.symPx(9, 4, '#FFFFFF');
      break;
    case 'fourze':
      // Pointed white space-rocket cone top + black face window
      for (let y = 3; y <= 9; y++) {
        const hw = Math.max(1, Math.floor((y - 2) * 0.8));
        g.rect(16 - hw, y, hw * 2, 1, y < 5 ? v.primaryHi : v.primary);
      }
      g.rect(9, 13, 14, 9, v.secondary);
      drawCompoundEye(g, 11.5, 17, 2.7, 2.3, v.eye, v.eyeDark, v.eyeHi, 0.15);
      drawCompoundEye(g, 19.5, 17, 2.7, 2.3, v.eye, v.eyeDark, v.eyeHi, -0.15);
      g.rect(14, 12, 4, 2, v.accent);
      break;
    case 'wizard':
      // Giant faceted crimson jewel faceplate
      g.rect(15, 9, 2, 14, v.accentHi);
      g.symPx(11, 11, v.primaryHi);
      g.symPx(12, 12, v.accent);
      g.symPx(10, 21, v.accent);
      g.rect(12, 13, 8, 1, v.accent);
      break;
    case 'gaim':
      // Crescent gold samurai kabuto horn & orange segmented brow
      g.rect(14, 10, 4, 3, v.accent);
      g.line(15, 10, 7, 4, v.accentHi);
      g.line(16, 10, 24, 4, v.accentHi);
      g.symPx(7, 4, '#FFFFFF');
      g.symPx(8, 6, v.accent);
      break;
    case 'drive':
      // Bold white car-fin spoiler crest & black grille face
      g.line(15, 11, 11, 4, v.secondary);
      g.line(16, 11, 20, 4, v.secondary);
      g.rect(13, 11, 6, 3, v.secondary);
      g.rect(14, 12, 4, 1, v.accent);
      g.rect(13, 21, 6, 3, v.accent);
      break;
    case 'ghost':
      // Hooded black silhouette wrapping fiery orange single-visor face
      for (let y = 7; y <= 24; y++) {
        g.symPx(7, y, v.primaryDark);
        g.symPx(8, y, v.primary);
      }
      g.rect(10, 12, 12, 9, v.secondaryDark);
      g.rect(11, 13, 10, 7, v.eye);
      g.rect(12, 14, 8, 3, v.eyeHi);
      g.rect(15, 5, 2, 5, v.accent);
      g.px(15, 4, v.accentHi);
      break;
    case 'exaid':
      // Neon magenta spiky gamer hair + white visor goggles
      g.line(14, 10, 8, 4, v.primaryHi);
      g.line(15, 9, 13, 3, v.primary);
      g.line(17, 9, 20, 3, v.primaryHi);
      g.line(19, 10, 24, 5, v.primary);
      g.rect(9, 14, 14, 6, '#F8FAFC');
      g.rect(10, 15, 5, 4, v.eye);
      g.rect(17, 15, 5, 4, v.eye);
      g.px(11, 16, '#FFFFFF');
      g.px(18, 16, '#FFFFFF');
      g.rect(14, 21, 4, 2, v.accent);
      break;
    case 'build':
      // Rabbit ear (left red) & Tank visor (right blue)
      g.line(12, 11, 9, 4, v.primaryHi);
      g.line(13, 11, 11, 5, v.primary);
      g.line(19, 11, 22, 5, v.splitRightHi || v.primaryHi);
      g.rect(15, 9, 2, 15, v.accent);
      break;
    case 'zio':
      // Twin watch-hand antennas + magenta visor band
      g.line(15, 11, 11, 3, v.accentHi);
      g.line(16, 11, 22, 7, v.accent);
      g.rect(9, 15, 14, 4, v.secondaryDark);
      g.rect(10, 16, 12, 2, v.eye);
      g.px(11, 16, v.eyeHi);
      g.px(15, 16, v.eyeHi);
      g.px(19, 16, v.eyeHi);
      break;
    case 'geats':
      // Tall white fox ears with glowing red inner trim
      g.line(11, 11, 8, 3, v.primaryHi);
      g.line(10, 11, 8, 4, v.primary);
      g.line(12, 11, 10, 5, v.accent);
      g.line(20, 11, 23, 3, v.primaryHi);
      g.line(21, 11, 23, 4, v.primary);
      g.line(19, 11, 21, 5, v.accent);
      g.rect(13, 12, 6, 2, v.accent);
      break;
    case 'evolto':
      // Cosmic singularity crown + glowing star crest
      g.line(15, 10, 8, 4, v.secondary);
      g.line(16, 10, 23, 4, v.secondary);
      g.rect(15, 3, 2, 7, v.accentHi);
      g.rect(13, 10, 6, 2, v.accent);
      g.px(10, 12, '#FFFFFF');
      g.px(21, 12, '#FFFFFF');
      break;
  }
}

function drawArmor(g: PixelGrid, v: RiderRelicVisualSpec) {
  const rightBase = v.splitRight || v.primary;
  const rightDark = v.splitRightDark || v.primaryDark;
  const rightHi = v.splitRightHi || v.primaryHi;

  // Neck collar
  g.rect(12, 4, 8, 3, v.secondaryDark);
  g.rect(13, 5, 6, 2, v.secondary);

  // Shoulders (rounded pauldrons)
  g.ellipse(7, 10, 4.5, 4.2, v.primary, undefined);
  g.ellipse(24, 10, 4.5, 4.2, rightBase, undefined);
  g.symPx(6, 8, v.primaryHi, rightHi);
  g.symPx(7, 8, v.primaryHi, rightHi);
  g.rect(4, 12, 5, 2, v.accent);
  g.rect(23, 12, 5, 2, v.accent);

  // Torso chestplate & abdomen
  for (let y = 7; y <= 24; y++) {
    const hw = y < 14 ? 7 : Math.max(5, 7 - Math.floor((y - 14) / 4));
    for (let x = 16 - hw; x < 16 + hw; x++) {
      const isRight = x >= 16;
      const isEdge = x === 16 - hw || x === 16 + hw - 1;
      let col = isRight ? rightBase : v.primary;
      if (y >= 17) col = isRight ? v.secondaryDark : v.secondary;
      if (isEdge) col = isRight ? rightDark : v.primaryDark;
      else if (y <= 9 && Math.abs(x - 16) >= 2 && Math.abs(x - 16) <= 4) col = isRight ? rightHi : v.primaryHi;
      g.px(x, y, col);
    }
  }

  // Signature chest emblem
  if (v.style === 'ooo') {
    // OOO black Tora armor with circular Taka/Tora/Batta medal chestplate!
    for (let y = 7; y <= 23; y++) {
      const hw = y < 15 ? 7 : 6;
      for (let x = 16 - hw; x < 16 + hw; x++) {
        g.px(x, y, y > 18 ? '#151820' : '#232833');
      }
    }
    g.ellipse(16, 13, 5, 5, v.accentDark);
    g.ellipse(16, 13, 4, 4, '#181B22');
    // Top Red Taka segment
    g.rect(14, 10, 4, 2, '#EF4444');
    // Mid Gold Tora stripes
    g.rect(13, 12, 6, 2, v.accentHi);
    g.px(14, 13, '#181B22');
    g.px(17, 13, '#181B22');
    // Bottom Green Batta segment
    g.rect(14, 15, 4, 2, '#34D058');
  } else if (v.style === 'w' || v.style === 'build') {
    // Bold vertical seam divider
    g.rect(15, 7, 2, 16, v.accent);
    g.rect(14, 10, 4, 4, v.accentHi);
  } else if (v.style === 'decade') {
    // Magenta diagonal stripes + barcode chest
    for (let i = 0; i < 6; i++) {
      g.rect(11 + i, 10 + i, 2, 2, v.primary);
    }
    g.rect(14, 11, 4, 4, v.eye);
  } else if (v.style === 'exaid') {
    // White gamer armor with colorful neon HUD buttons
    g.rect(11, 9, 10, 7, '#F8FAFC');
    g.rect(12, 10, 3, 2, v.primary);
    g.rect(16, 10, 3, 2, v.accent);
    g.rect(13, 13, 5, 2, v.eye);
  } else {
    // Clean V/diamond Rider chest crest
    g.rect(12, 10, 8, 5, v.accentDark);
    g.rect(13, 11, 6, 3, v.accent);
    g.rect(15, 11, 2, 3, v.eyeHi);
  }

  // Signature Rider Driver Belt (waist)
  g.rect(8, 22, 16, 4, '#CBD5E1');
  g.rect(8, 25, 16, 1, '#64748B');
  if (v.style === 'ooo') {
    // Slanted 3-medal OOO Driver (Red / Yellow / Green)
    g.rect(11, 21, 10, 5, '#1E242E');
    g.rect(12, 22, 2, 3, '#EF4444');
    g.rect(15, 22, 2, 3, '#FACC15');
    g.rect(18, 22, 2, 3, '#34D058');
  } else {
    g.rect(12, 21, 8, 5, v.secondaryDark);
    g.rect(13, 22, 6, 3, v.accent);
    g.rect(15, 22, 2, 3, v.eyeHi);
  }
}

function drawGloves(g: PixelGrid, v: RiderRelicVisualSpec) {
  const base = v.glovePrimary || v.primary;
  const dark = v.gloveDark || v.primaryDark;
  const hi = v.gloveHi || v.primaryHi;
  const acc = v.gloveAccent || v.accent;

  const drawOne = (ox: number, flip: boolean) => {
    // Gauntlet forearm cuff
    for (let y = 7; y <= 18; y++) {
      const w = y < 12 ? 6 : 5;
      const sx = ox + (flip ? 6 - w : 0);
      for (let x = sx; x < sx + w; x++) {
        const edge = x === sx || x === sx + w - 1;
        g.px(x, y, edge ? dark : x === sx + 1 ? hi : base);
      }
    }
    // Diagonal trim bands (signature claw stripes)
    g.rect(ox, 11, 5, 1, acc);
    g.rect(ox, 13, 5, 1, dark);
    g.rect(ox, 17, 5, 2, v.secondary);
    // Spiky Tora-Claw blades for OOO / sharp blades for riders
    if (v.style === 'ooo') {
      g.line(ox + (flip ? 5 : 0), 7, ox + (flip ? 6 : -1), 4, hi);
      g.line(ox + (flip ? 3 : 2), 7, ox + (flip ? 4 : 1), 3, hi);
      g.line(ox + (flip ? 1 : 4), 7, ox + (flip ? 2 : 3), 4, acc);
    }
    // Hand palm + fingers
    for (let y = 19; y <= 24; y++) {
      for (let x = ox; x < ox + 6; x++) {
        const isGap = y >= 22 && (x === ox + 2 || x === ox + 4);
        if (isGap) continue;
        g.px(x, y, y === 24 ? dark : y === 20 ? v.secondary : base);
      }
    }
    // Knuckle plate
    g.rect(ox + 1, 19, 4, 2, hi);
  };

  drawOne(7, false);
  drawOne(19, true);
}

function drawBoots(g: PixelGrid, v: RiderRelicVisualSpec) {
  const base = v.bootPrimary || v.primary;
  const dark = v.bootDark || v.primaryDark;
  const hi = v.bootHi || v.primaryHi;
  const acc = v.bootAccent || v.accent;

  const drawOne = (ox: number, dir: -1 | 1) => {
    // Knee guard & shin greave
    for (let y = 5; y <= 21; y++) {
      const w = y < 9 ? 6 : 5;
      for (let x = ox; x < ox + w; x++) {
        const isEdge = x === ox || x === ox + w - 1;
        g.px(x, y, isEdge ? dark : x === ox + 1 ? hi : base);
      }
    }
    // Knee cap plate
    g.rect(ox + 1, 5, 4, 3, hi);
    g.rect(ox + 1, 8, 4, 1, dark);
    // Horizontal armor ridges
    g.rect(ox + 1, 12, 3, 1, dark);
    g.rect(ox + 1, 16, 3, 1, hi);
    // Signature ankle ring (gold on OOO Batta Boots)
    g.rect(ox, 19, 6, 3, acc);
    g.rect(ox + 1, 20, 3, 1, '#FFFFFF');
    // Foot toe boot
    const toeX = dir === -1 ? ox - 3 : ox;
    for (let y = 22; y <= 26; y++) {
      for (let x = toeX; x < toeX + 8; x++) {
        const col = y === 26 ? '#11131A' : y === 25 ? v.secondaryDark : y === 22 ? hi : base;
        g.px(x, y, col);
      }
    }
    // Heel accent
    g.px(dir === -1 ? toeX + 6 : toeX + 1, 24, dark);
  };

  drawOne(8, -1);
  drawOne(18, 1);
}

const cache = new Map<string, string>();

export function getRelicPixelDataUrl(setId: RelicSetId, slot: EquipSlot): string {
  const highDetail = HIGH_DETAIL_RELIC_SPRITES[setId]?.[slot];
  if (highDetail) return highDetail;
  const key = `${setId}:${slot}`;
  const cached = cache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';

  const spec = RIDER_RELIC_VISUALS[setId] || RIDER_RELIC_VISUALS['kuuga-arcle'];
  const g = new PixelGrid();

  if (slot === 'helm') drawHelmet(g, spec);
  else if (slot === 'armor') drawArmor(g, spec);
  else if (slot === 'weapon') drawGloves(g, spec);
  else drawBoots(g, spec);

  g.applyOutline(OUTLINE);
  const url = g.toDataUrl();
  cache.set(key, url);
  return url;
}
