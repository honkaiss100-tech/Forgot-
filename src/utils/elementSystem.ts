import { ElementType } from '../types/game';

export interface ElementMeta {
  id: ElementType;
  labelEn: string;
  labelTh: string;
  shortTh: string;
  iconSrc: string;
  colorHex: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  glowClass: string;
  strongAgainst: ElementType[];
  weakAgainst: ElementType[];
  specialNoteTh?: string;
  descTh: string;
}

export const ELEMENTS: ElementType[] = [
  'Fire',
  'Lightning',
  'Earth',
  'Wind',
  'Water',
  'Light',
  'Shadow',
  'Psychic',
];

export const ELEMENT_META: Record<ElementType, ElementMeta> = {
  Fire: {
    id: 'Fire',
    labelEn: 'FIRE',
    labelTh: 'ไฟ',
    shortTh: 'ไฟ',
    iconSrc: '/assets/elements/fire.png',
    colorHex: '#F97316',
    textClass: 'text-orange-300',
    bgClass: 'bg-orange-950/65',
    borderClass: 'border-orange-500/70',
    glowClass: 'drop-shadow-[0_0_5px_rgba(249,115,22,0.55)]',
    strongAgainst: ['Wind'],
    weakAgainst: ['Water'],
    descTh: 'ธาตุแห่งเปลวเพลิง ชนะทางธาตุลม (+50%) แต่แพ้ทางธาตุน้ำ (-25%)',
  },
  Lightning: {
    id: 'Lightning',
    labelEn: 'LIGHTNING',
    labelTh: 'สายฟ้า',
    shortTh: 'สายฟ้า',
    iconSrc: '/assets/elements/lightning.png',
    colorHex: '#60A5FA',
    textClass: 'text-sky-300',
    bgClass: 'bg-indigo-950/65',
    borderClass: 'border-sky-400/70',
    glowClass: 'drop-shadow-[0_0_5px_rgba(96,165,250,0.55)]',
    strongAgainst: ['Water'],
    weakAgainst: ['Earth'],
    descTh: 'ธาตุแห่งสายฟ้า ชนะทางธาตุน้ำ (+50%) แต่แพ้ทางธาตุดิน (-25%)',
  },
  Earth: {
    id: 'Earth',
    labelEn: 'EARTH',
    labelTh: 'ดิน',
    shortTh: 'ดิน',
    iconSrc: '/assets/elements/earth.png',
    colorHex: '#B45309',
    textClass: 'text-amber-300',
    bgClass: 'bg-amber-950/65',
    borderClass: 'border-amber-600/75',
    glowClass: 'drop-shadow-[0_0_5px_rgba(217,119,6,0.5)]',
    strongAgainst: ['Lightning'],
    weakAgainst: ['Wind'],
    descTh: 'ธาตุแห่งผืนปฐพี ชนะทางสายฟ้า (+50%) แต่แพ้ทางธาตุลม (-25%)',
  },
  Wind: {
    id: 'Wind',
    labelEn: 'WIND',
    labelTh: 'ลม',
    shortTh: 'ลม',
    iconSrc: '/assets/elements/wind.png',
    colorHex: '#5EEAD4',
    textClass: 'text-teal-200',
    bgClass: 'bg-teal-950/65',
    borderClass: 'border-teal-400/70',
    glowClass: 'drop-shadow-[0_0_5px_rgba(94,234,212,0.5)]',
    strongAgainst: ['Earth'],
    weakAgainst: ['Fire'],
    descTh: 'ธาตุแห่งสายลม ชนะทางธาตุดิน (+50%) แต่แพ้ทางธาตุไฟ (-25%)',
  },
  Water: {
    id: 'Water',
    labelEn: 'WATER',
    labelTh: 'น้ำ',
    shortTh: 'น้ำ',
    iconSrc: '/assets/elements/water.png',
    colorHex: '#38BDF8',
    textClass: 'text-cyan-300',
    bgClass: 'bg-sky-950/65',
    borderClass: 'border-cyan-400/70',
    glowClass: 'drop-shadow-[0_0_5px_rgba(56,189,248,0.55)]',
    strongAgainst: ['Fire'],
    weakAgainst: ['Lightning'],
    descTh: 'ธาตุแห่งวารี ชนะทางธาตุไฟ (+50%) แต่แพ้ทางสายฟ้า (-25%)',
  },
  Light: {
    id: 'Light',
    labelEn: 'LIGHT',
    labelTh: 'แสง',
    shortTh: 'แสง',
    iconSrc: '/assets/elements/light.png',
    colorHex: '#FACC15',
    textClass: 'text-yellow-200',
    bgClass: 'bg-yellow-950/60',
    borderClass: 'border-yellow-400/80',
    glowClass: 'drop-shadow-[0_0_6px_rgba(250,204,21,0.65)]',
    strongAgainst: ['Shadow'],
    weakAgainst: ['Shadow'],
    specialNoteTh: 'แสง ↔ เงา ทำดาเมจ ×2.0 ใส่กันและกัน',
    descTh: 'ธาตุแห่งแสงสว่าง ตรงข้ามกับเงา — ทำและรับดาเมจ ×2.0 ต่อกัน!',
  },
  Shadow: {
    id: 'Shadow',
    labelEn: 'SHADOW',
    labelTh: 'เงา',
    shortTh: 'เงา',
    iconSrc: '/assets/elements/shadow.png',
    colorHex: '#A855F7',
    textClass: 'text-purple-300',
    bgClass: 'bg-purple-950/70',
    borderClass: 'border-purple-500/70',
    glowClass: 'drop-shadow-[0_0_6px_rgba(168,85,247,0.6)]',
    strongAgainst: ['Light'],
    weakAgainst: ['Light', 'Psychic'],
    specialNoteTh: 'แสง ↔ เงา ×2.0 · แพ้ทางพลังจิต (-25% / ถูกตี ×1.5)',
    descTh: 'ธาตุแห่งความมืด ตรงข้ามกับแสง (×2.0 ต่อกัน) และแพ้ทางพลังจิต',
  },
  Psychic: {
    id: 'Psychic',
    labelEn: 'PSYCHIC',
    labelTh: 'พลังจิต',
    shortTh: 'พลังจิต',
    iconSrc: '/assets/elements/psychic.png',
    colorHex: '#E879F9',
    textClass: 'text-fuchsia-300',
    bgClass: 'bg-fuchsia-950/65',
    borderClass: 'border-fuchsia-400/75',
    glowClass: 'drop-shadow-[0_0_6px_rgba(232,121,249,0.6)]',
    strongAgainst: ['Shadow'],
    weakAgainst: [],
    specialNoteTh: 'ข้ามพลังป้องกัน 20% (Ignore 20% DEF) · ปกติกับ 5 ธาตุหลัก',
    descTh: 'ธาตุพลังจิต ไม่แพ้ 5 ธาตุหลัก ชนะทางเงา (+50%) และโจมตีทะลุ DEF 20%',
  },
};

export type ElementalRelation = 'OPPOSITE' | 'STRONG' | 'SAME' | 'NEUTRAL' | 'WEAK';

export interface ElementalMatchup {
  multiplier: number;
  relation: ElementalRelation;
  label: string;
  labelTh: string;
  ignoreDefBonusPct: number;
}

/**
 * Safely maps legacy element strings (Steel/Physical) if encountered at runtime.
 */
export function normalizeElement(raw?: string | null): ElementType {
  if (raw === 'Fire' || raw === 'Lightning' || raw === 'Earth' || raw === 'Wind' || raw === 'Water' || raw === 'Light' || raw === 'Shadow' || raw === 'Psychic') {
    return raw;
  }
  if (raw === 'Steel') return 'Earth';
  if (raw === 'Physical') return 'Psychic';
  return 'Fire';
}

/**
 * Computes elemental matchup & damage multiplier per Pixel Rider's Elemental Combat Guide:
 * - Light ↔ Shadow (Opposite): ×2.0 Double Damage
 * - Core 5 Cycle (Fire > Wind > Earth > Lightning > Water > Fire) & Psychic > Shadow: ×1.5 (+50%)
 * - Weak (Reverse of strong): ×0.75 (-25%)
 * - Same Element (STAB): ×1.2 (+20%)
 * - Neutral: ×1.0
 * - Psychic Attacker Bonus: Ignore 20% DEF
 */
export function getElementalMatchup(
  attackerRaw?: string | null,
  defenderRaw?: string | null
): ElementalMatchup {
  const attacker = normalizeElement(attackerRaw);
  const defender = normalizeElement(defenderRaw);
  const ignoreDefBonusPct = attacker === 'Psychic' ? 20 : 0;

  if (!attackerRaw || !defenderRaw) {
    return {
      multiplier: 1.0,
      relation: 'NEUTRAL',
      label: '',
      labelTh: 'ปกติ ×1.0',
      ignoreDefBonusPct,
    };
  }

  // Opposite pair: Light <-> Shadow deal 2.0x to each other
  if (
    (attacker === 'Light' && defender === 'Shadow') ||
    (attacker === 'Shadow' && defender === 'Light')
  ) {
    return {
      multiplier: 2.0,
      relation: 'OPPOSITE',
      label: 'COUNTER ×2!',
      labelTh: 'ตรงข้าม ×2.0!',
      ignoreDefBonusPct,
    };
  }

  // Strong matchup (+50%)
  if (ELEMENT_META[attacker].strongAgainst.includes(defender)) {
    return {
      multiplier: 1.5,
      relation: 'STRONG',
      label: 'WEAK! ×1.5',
      labelTh: 'ชนะทาง ×1.5',
      ignoreDefBonusPct,
    };
  }

  // Weak matchup (-25%)
  if (ELEMENT_META[attacker].weakAgainst.includes(defender)) {
    return {
      multiplier: 0.75,
      relation: 'WEAK',
      label: 'RESIST ×0.75',
      labelTh: 'แพ้ทาง ×0.75',
      ignoreDefBonusPct,
    };
  }

  // Same element bonus (STAB +20%)
  if (attacker === defender) {
    return {
      multiplier: 1.2,
      relation: 'SAME',
      label: 'STAB ×1.2',
      labelTh: 'ธาตุเดียวกัน ×1.2',
      ignoreDefBonusPct,
    };
  }

  return {
    multiplier: 1.0,
    relation: 'NEUTRAL',
    label: '',
    labelTh: 'ปกติ ×1.0',
    ignoreDefBonusPct,
  };
}

/**
 * Returns elements that deal bonus damage (×1.5 or ×2.0) against the target defender element.
 */
export function getCountersForElement(defender: ElementType): Array<{ element: ElementType; multiplier: number }> {
  const result: Array<{ element: ElementType; multiplier: number }> = [];
  for (const el of ELEMENTS) {
    const m = getElementalMatchup(el, defender);
    if (m.multiplier >= 1.5) {
      result.push({ element: el, multiplier: m.multiplier });
    }
  }
  return result.sort((a, b) => b.multiplier - a.multiplier);
}

export interface ElementalDamageParams {
  atk: number;
  skillMult: number;
  defenderDef: number;
  defDebuffPct?: number;
  ignoreDefPct?: number;
  attackerElement?: string | null;
  defenderElement?: string | null;
  critMult?: number;
  extraMult?: number; // conditional skills + relic 2pc + skill scaling etc.
  variance?: number; // defaults to random 0.94..1.06
  minDamageFloor?: number;
}

export interface ElementalDamageResult {
  damage: number;
  matchup: ElementalMatchup;
  effectiveDef: number;
  totalIgnoreDefPct: number;
  variance: number;
  rawBaseBeforeMult: number;
}

/**
 * Official damage formula from Elemental Combat Guide:
 * FINAL DAMAGE = ( ATK × Skill% - DEF ) × Element_Multiplier × Crit_Mult × Variance
 * With a safe minimum floor (15% of ATK×Skill%) so high-DEF bosses still take readable chip damage.
 * Psychic attackers automatically add +20% DEF ignore.
 */
export function computeFinalElementalDamage(params: ElementalDamageParams): ElementalDamageResult {
  const matchup = getElementalMatchup(params.attackerElement, params.defenderElement);
  const totalIgnoreDefPct = Math.min(
    90,
    (params.ignoreDefPct || 0) + matchup.ignoreDefBonusPct
  );
  const effectiveDef = Math.max(
    0,
    params.defenderDef *
      Math.max(0, 1 - (params.defDebuffPct || 0) / 100) *
      Math.max(0, 1 - totalIgnoreDefPct / 100)
  );

  const skillPower = Math.max(0, params.atk * params.skillMult);
  const rawBaseBeforeMult = Math.max(
    Math.max(params.minDamageFloor ?? 15, skillPower * 0.15),
    skillPower - effectiveDef
  );

  const variance =
    typeof params.variance === 'number'
      ? params.variance
      : 0.94 + Math.random() * 0.12;

  const damage = Math.max(
    params.minDamageFloor ?? 15,
    Math.round(
      rawBaseBeforeMult *
        (params.extraMult ?? 1) *
        matchup.multiplier *
        (params.critMult ?? 1) *
        variance
    )
  );

  return {
    damage,
    matchup,
    effectiveDef,
    totalIgnoreDefPct,
    variance,
    rawBaseBeforeMult,
  };
}
