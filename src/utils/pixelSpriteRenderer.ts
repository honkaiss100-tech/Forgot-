import { EVOLTO_BOSS_HEIGHT, EVOLTO_BOSS_SPRITE, EVOLTO_BOSS_WIDTH } from '../data/bossSprites';
import {
  DECADE_ANIM_SPRITES,
  DecadeAnimPose,
  isDecadeBaseHero,
  mapAnimStateToDecadePose,
} from '../data/decadeAnimSprites';
import {
  EVOLTO_POSE_META,
  EvoltoAnimPose,
  getEvoltoPoseCanvases,
  isEvoltoBlackHoleBoss,
  mapAnimStateToEvoltoPose,
} from '../data/evoltoAnimSprites';
import {
  GHOST_COMBAT_POSE_ASSETS,
  GHOST_VFX_ASSETS,
  GhostVfxKey,
  getGhostPoseCanvases,
  getGhostVfxCanvas,
  mapAnimStateToGhostPose,
} from '../data/ghostSpriteAssets';
import {
  DRIVE_POSE_ASSETS,
  DRIVE_VFX_ASSETS,
  DriveVfxKey,
  getDrivePoseCanvases,
  getDriveVfxCanvas,
  mapAnimStateToDrivePose,
} from '../data/driveSpriteAssets';
import { MONSTER_SPRITES, MonsterModelId } from '../data/monsterSprites';
import { MYTHIC_SPRITES } from '../data/mythicEventData';
import { REIWA_SPRITES } from '../data/reiwaSprites';
import { RIDER_FINAL_SPRITES } from '../data/riderFinalSprites';
import { getRiderFormDef } from '../data/riderForms';
import { RIDER_SPRITE_HEIGHT, RIDER_SPRITE_WIDTH, RIDER_SPRITES } from '../data/riderSprites';
import { BUILD_ANIM_SPRITES, BuildAnimPose } from '../data/buildAnimSprites';
import { EX_AID_ANIM_SPRITES, ExAidAnimPose } from '../data/exAidAnimSprites';
import { AGITO_ANIM_SPRITES, AgitoAnimPose } from '../data/agitoAnimSprites';
import { BLADE_ANIM_SPRITES, BladeAnimPose } from '../data/bladeAnimSprites';
import {
  getBladeBattleImage,
  mapAnimStateToBladeBattlePose,
} from '../data/bladeHdAssets';
import { HIBIKI_ANIM_SPRITES, HibikiAnimPose } from '../data/hibikiAnimSprites';
import {
  KABUTO_ANIM_SPRITES,
  KABUTO_CAST_OFF_PLATES,
  KabutoAnimPose,
} from '../data/kabutoAnimSprites';
import { DENO_ANIM_SPRITES, DenOAnimPose } from '../data/denoAnimSprites';
import {
  KIVA_ANIM_SPRITES,
  KIVA_CATENA_CHAIN,
  KivaAnimPose,
} from '../data/kivaAnimSprites';
import { FAIZ_ANIM_SPRITES, FaizAnimPose } from '../data/faizAnimSprites';
import { KUUGA_ANIM_SPRITES, KuugaAnimPose } from '../data/kuugaAnimSprites';
import { RYUKI_ANIM_SPRITES, RyukiAnimPose } from '../data/ryukiAnimSprites';
import { OOO_ANIM_SPRITES, OooAnimPose } from '../data/oooAnimSprites';
import { ZEZTZ_ANIM_SPRITES, ZeztzAnimPose } from '../data/zeztzAnimSprites';
import { W_ANIM_SPRITES, WAnimPose } from '../data/wAnimSprites';
import { getWCjBattleFrame, W_CJ_POSE } from '../data/wCjAssets';
import {
  W_FINISHER_SPRITES,
  W_FX_SPRITES,
  WFinisherPose,
  WFxSpriteKey,
} from '../data/wFinisherSprites';
import { WIZARD_ANIM_SPRITES, WizardAnimPose } from '../data/wizardAnimSprites';
import {
  WIZARD_FX_SPRITES,
  WIZARD_INBETWEEN_FRAMES,
  WIZARD_KEY_POSES,
  WIZARD_STRIKE_TIMELINE,
  WizardFxSpriteKey,
  WizardKeyPoseId,
} from '../data/wizardFinisherSprites';
import { FOURZE_ANIM_SPRITES, FourzeAnimPose } from '../data/fourzeAnimSprites';
import {
  FOURZE_FINISHER_TIMELINE,
  FOURZE_FX_SPRITES,
  FOURZE_INBETWEEN_FRAMES,
  FourzeFxSpriteKey,
} from '../data/fourzeFinisherSprites';
import {
  FOURZE_ALL_FRAMES,
  FOURZE_SPRITE_BASE_HEIGHT,
  getFourzeFrameCanvases,
  mapAnimStateToFourzeFrame,
} from '../data/fourzeSpriteAssets';
import { GAIM_ANIM_SPRITES, GaimAnimPose } from '../data/gaimAnimSprites';
import {
  GAIM_FINISHER_TIMELINE,
  GAIM_FX_SPRITES,
  GAIM_INBETWEEN_FRAMES,
  GaimFxSpriteKey,
} from '../data/gaimFinisherSprites';
import { ZIO_ANIM_SPRITES, ZioAnimPose } from '../data/zioAnimSprites';
import {
  ZIO_FINISHER_TIMELINE,
  ZIO_FX_SPRITES,
  ZIO_INBETWEEN_FRAMES,
  ZioFxSpriteKey,
} from '../data/zioFinisherSprites';
import {
  ZIO_ALL_POSE_ASSETS,
  ZIO_SPRITE_BASE_HEIGHT,
  getZioPoseCanvases,
  mapAnimStateToZioPose,
} from '../data/zioSpriteAssets';
import { AnimState, CharacterDefinition, EnemyDefinition, RiderFormMode, SpriteMode } from '../types/game';
import { drawHyperMutekiPixelFrame } from './mutekiSpriteRenderer';

function normalizeHex(hex: string): string {
  return hex.trim().toUpperCase();
}

function blendHex(baseHex: string, targetHex: string, ratio: number): string {
  const b = baseHex.replace('#', '');
  const t = targetHex.replace('#', '');
  if (b.length !== 6 || t.length !== 6) return targetHex;
  const br = parseInt(b.slice(0, 2), 16);
  const bg = parseInt(b.slice(2, 4), 16);
  const bb = parseInt(b.slice(4, 6), 16);
  const tr = parseInt(t.slice(0, 2), 16);
  const tg = parseInt(t.slice(2, 4), 16);
  const tb = parseInt(t.slice(4, 6), 16);
  const r = Math.round(br + (tr - br) * ratio);
  const g = Math.round(bg + (tg - bg) * ratio);
  const bl = Math.round(bb + (tb - bb) * ratio);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

interface CachedSpritePair {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
  tint: HTMLCanvasElement;
  width: number;
  height: number;
  bottomGapPx?: number;
}

const monsterCanvasCache = new Map<string, CachedSpritePair>();
const riderCanvasCache = new Map<string, CachedSpritePair>();
const zeztzAnimCache = new Map<ZeztzAnimPose, CachedSpritePair>();
const exAidAnimCache = new Map<ExAidAnimPose, CachedSpritePair>();
const agitoAnimCache = new Map<AgitoAnimPose, CachedSpritePair>();
const bladeAnimCache = new Map<BladeAnimPose, CachedSpritePair>();
const hibikiAnimCache = new Map<HibikiAnimPose, CachedSpritePair>();
const kabutoAnimCache = new Map<KabutoAnimPose, CachedSpritePair>();
const kabutoPlateCache = new Map<keyof typeof KABUTO_CAST_OFF_PLATES, HTMLCanvasElement>();
const denOAnimCache = new Map<DenOAnimPose, CachedSpritePair>();
const kivaAnimCache = new Map<KivaAnimPose, CachedSpritePair>();
let kivaChainCanvas: HTMLCanvasElement | null = null;
const faizAnimCache = new Map<FaizAnimPose, CachedSpritePair>();
const kuugaAnimCache = new Map<KuugaAnimPose, CachedSpritePair>();
const ryukiAnimCache = new Map<RyukiAnimPose, CachedSpritePair>();
const buildAnimCache = new Map<BuildAnimPose, CachedSpritePair>();
const decadeAnimCache = new Map<DecadeAnimPose, CachedSpritePair>();
const oooAnimCache = new Map<OooAnimPose, CachedSpritePair>();
const wAnimCache = new Map<WAnimPose, CachedSpritePair>();
const wFinisherCache = new Map<WFinisherPose, CachedSpritePair>();
const wFxCache = new Map<WFxSpriteKey, HTMLCanvasElement>();
const wizardAnimCache = new Map<WizardAnimPose, CachedSpritePair>();
const wizardFrameCache = new Map<string, CachedSpritePair>();
const wizardFxCache = new Map<WizardFxSpriteKey, HTMLCanvasElement>();
const fourzeAnimCache = new Map<FourzeAnimPose, CachedSpritePair>();
const fourzeFrameCache = new Map<string, CachedSpritePair>();
const fourzeFxCache = new Map<FourzeFxSpriteKey, HTMLCanvasElement>();
const gaimAnimCache = new Map<GaimAnimPose, CachedSpritePair>();
const gaimFrameCache = new Map<string, CachedSpritePair>();
const gaimFxCache = new Map<GaimFxSpriteKey, HTMLCanvasElement>();
const zioAnimCache = new Map<ZioAnimPose, CachedSpritePair>();
const zioFrameCache = new Map<string, CachedSpritePair>();
const zioFxCache = new Map<ZioFxSpriteKey, HTMLCanvasElement>();

const NORMAL_FALLBACK_IDS: MonsterModelId[] = [
  'shocker-combatman',
  'gurongi-monster',
  'worm-monster',
  'orphnoch-monster',
  'shocker-combatman-variant',
  'jyamato-monster',
  'deadman-monster',
  'smash-monster',
  'dopant-monster',
  'ghost-cloak-monster',
];

function buildCanvasPair(
  matrix: string[][],
  width: number,
  height: number,
  tintHex = '#38BDF8',
  bottomGapPx = 0
): CachedSpritePair | null {
  if (typeof document === 'undefined') return null;
  const normal = document.createElement('canvas');
  normal.width = width;
  normal.height = height;
  const nCtx = normal.getContext('2d');

  const flash = document.createElement('canvas');
  flash.width = width;
  flash.height = height;
  const fCtx = flash.getContext('2d');

  const tint = document.createElement('canvas');
  tint.width = width;
  tint.height = height;
  const tCtx = tint.getContext('2d');

  if (!nCtx || !fCtx || !tCtx) return null;

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const hex = matrix[r]?.[c];
      if (!hex) continue;
      nCtx.fillStyle = hex;
      nCtx.fillRect(c, r, 1, 1);

      fCtx.fillStyle = hex === '#0B0C10' ? '#EF4444' : '#FFFFFF';
      fCtx.fillRect(c, r, 1, 1);

      tCtx.fillStyle = hex === '#0B0C10' ? '#0F172A' : tintHex;
      tCtx.fillRect(c, r, 1, 1);
    }
  }

  return { normal, flash, tint, width, height, bottomGapPx };
}

function resolveMonsterSpriteKey(enemy: EnemyDefinition): string {
  if (enemy.spriteId === 'evolto-ultimate') return 'evolto-ultimate';
  if (enemy.spriteId && (enemy.spriteId in MONSTER_SPRITES || enemy.spriteId in MYTHIC_SPRITES)) return enemy.spriteId;
  if (enemy.isBoss) return 'evolto-ultimate';

  let hash = 0;
  for (let i = 0; i < enemy.id.length; i++) {
    hash = (hash * 31 + enemy.id.charCodeAt(i)) >>> 0;
  }
  return NORMAL_FALLBACK_IDS[hash % NORMAL_FALLBACK_IDS.length];
}

function getMonsterCanvases(key: string): CachedSpritePair | null {
  const existing = monsterCanvasCache.get(key);
  if (existing) return existing;

  let built: CachedSpritePair | null = null;
  if (key === 'evolto-ultimate') {
    built = buildCanvasPair(EVOLTO_BOSS_SPRITE, EVOLTO_BOSS_WIDTH, EVOLTO_BOSS_HEIGHT);
  } else if (key in MYTHIC_SPRITES) {
    const s = MYTHIC_SPRITES[key];
    built = buildCanvasPair(s.matrix, s.width, s.height);
  } else {
    const sprite = MONSTER_SPRITES[key as MonsterModelId];
    if (sprite) {
      built = buildCanvasPair(sprite.matrix, sprite.width, sprite.height);
    }
  }

  if (built) monsterCanvasCache.set(key, built);
  return built;
}

function getZeztzAnimCanvases(pose: ZeztzAnimPose): CachedSpritePair | null {
  const existing = zeztzAnimCache.get(pose);
  if (existing) return existing;
  const s = ZEZTZ_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#2DD4BF', s.bottomGapPx);
  if (built) zeztzAnimCache.set(pose, built);
  return built;
}

function getBuildAnimCanvases(pose: BuildAnimPose): CachedSpritePair | null {
  const existing = buildAnimCache.get(pose);
  if (existing) return existing;
  const s = BUILD_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#38BDF8', s.bottomGapPx);
  if (built) buildAnimCache.set(pose, built);
  return built;
}

function getOooAnimCanvases(pose: OooAnimPose): CachedSpritePair | null {
  const existing = oooAnimCache.get(pose);
  if (existing) return existing;
  const s = OOO_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#22C55E', s.bottomGapPx);
  if (built) oooAnimCache.set(pose, built);
  return built;
}

function getDecadeAnimCanvases(pose: DecadeAnimPose): CachedSpritePair | null {
  const existing = decadeAnimCache.get(pose);
  if (existing) return existing;
  const s = DECADE_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#EC4899', s.bottomGapPx);
  if (built) decadeAnimCache.set(pose, built);
  return built;
}

export function drawBuildPosePixelFrame(
  ctx: CanvasRenderingContext2D,
  pose: BuildAnimPose,
  frame: number,
  width: number,
  height: number
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);
  const canvases = getBuildAnimCanvases(pose);
  if (!canvases) return;

  const f = frame % 4;
  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(12, Math.round(canvases.width * unitScale));
  let drawH = Math.max(12, Math.round(canvases.height * unitScale));
  const maxW = width * 0.94;
  const maxH = height * 0.94;
  if (drawW > maxW || drawH > maxH) {
    const shrink = Math.min(maxW / drawW, maxH / drawH);
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }

  const groundY = Math.round(height * 0.92);
  const bobY =
    pose === 'FINISHER' || pose === 'ULT_APEX' || pose === 'ULT_LAUNCH'
      ? (f % 2 === 0 ? -2 : 1)
      : pose === 'PREP' || pose === 'ULT_READY'
        ? (f === 1 || f === 2 ? -1 : 0)
        : 0;
  const drawX = Math.round((width - drawW) / 2);
  const gapOffset = Math.round((canvases.bottomGapPx || 0) * unitScale);
  const drawY = Math.max(1, groundY - drawH - gapOffset + bobY);

  // Crisp Ex-Aid-style ground shadow (not for airborne poses)
  if (pose !== 'FINISHER' && pose !== 'ULT_APEX' && pose !== 'ULT_LAUNCH') {
    const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    const shadowW = Math.round(Math.min(width * 0.68, Math.max(drawW * 0.62, width * 0.34)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.1))
    );
  }

  ctx.drawImage(canvases.normal, drawX, drawY, drawW, drawH);
}

export function drawOooPosePixelFrame(
  ctx: CanvasRenderingContext2D,
  pose: OooAnimPose,
  frame: number,
  width: number,
  height: number
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);
  const canvases = getOooAnimCanvases(pose);
  if (!canvases) return;

  const f = frame % 4;
  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(12, Math.round(canvases.width * unitScale));
  let drawH = Math.max(12, Math.round(canvases.height * unitScale));
  const maxW = width * 0.94;
  const maxH = height * 0.94;
  if (drawW > maxW || drawH > maxH) {
    const shrink = Math.min(maxW / drawW, maxH / drawH);
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }

  const isAirborne =
    pose === 'ULT_JUMP' ||
    pose === 'ULT_AIM' ||
    pose === 'ULT_DIVE' ||
    pose === 'ULT_KICK' ||
    pose === 'FINISHER';

  const groundY = Math.round(height * 0.92);
  const bobY =
    pose === 'ULT_DIVE' || pose === 'ULT_KICK' || pose === 'FINISHER'
      ? f % 2 === 0
        ? -2
        : 1
      : pose === 'ULT_READY' || pose === 'ULT_SCAN' || pose === 'ULT_CHARGE'
        ? f === 1 || f === 2
          ? -1
          : 0
        : 0;
  const drawX = Math.round((width - drawW) / 2);
  const gapOffset = Math.round((canvases.bottomGapPx || 0) * unitScale);
  const drawY = Math.max(1, groundY - drawH - gapOffset + bobY);

  if (!isAirborne) {
    const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    const shadowW = Math.round(Math.min(width * 0.68, Math.max(drawW * 0.62, width * 0.34)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.1))
    );
  }

  ctx.drawImage(canvases.normal, drawX, drawY, drawW, drawH);
}

function getExAidAnimCanvases(pose: ExAidAnimPose): CachedSpritePair | null {
  const existing = exAidAnimCache.get(pose);
  if (existing) return existing;
  const s = EX_AID_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#EC4899', s.bottomGapPx);
  if (built) exAidAnimCache.set(pose, built);
  return built;
}

function getWAnimCanvases(pose: WAnimPose): CachedSpritePair | null {
  const existing = wAnimCache.get(pose);
  if (existing) return existing;
  const s = W_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#22C55E', s.bottomGapPx);
  if (built) wAnimCache.set(pose, built);
  return built;
}

function getWFinisherCanvases(pose: WFinisherPose): CachedSpritePair | null {
  const existing = wFinisherCache.get(pose);
  if (existing) return existing;
  const s = W_FINISHER_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#A855F7', s.bottomGapPx);
  if (built) wFinisherCache.set(pose, built);
  return built;
}

function getWFxCanvas(fxKey: WFxSpriteKey): HTMLCanvasElement | null {
  const existing = wFxCache.get(fxKey);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;
  const fx = W_FX_SPRITES[fxKey];
  if (!fx) return null;
  const canvas = document.createElement('canvas');
  canvas.width = fx.width;
  canvas.height = fx.height;
  const cCtx = canvas.getContext('2d');
  if (!cCtx) return null;
  for (let r = 0; r < fx.height; r++) {
    for (let c = 0; c < fx.width; c++) {
      const hex = fx.matrix[r]?.[c];
      if (!hex) continue;
      cCtx.fillStyle = hex;
      cCtx.fillRect(c, r, 1, 1);
    }
  }
  wFxCache.set(fxKey, canvas);
  return canvas;
}

/**
 * Draw any Kamen Rider W CycloneJoker battle or Joker Extreme pose at Ex-Aid's exact 64px pixel grid.
 */
export function drawWPoseFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pose: WAnimPose | WFinisherPose,
  opts?: { isFinisherPose?: boolean; frame?: number; showShadow?: boolean; flash?: boolean; tint?: boolean }
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const useFin = opts?.isFinisherPose || (pose in W_FINISHER_SPRITES && !(pose in W_ANIM_SPRITES));
  const canvases = useFin
    ? getWFinisherCanvases(pose as WFinisherPose)
    : getWAnimCanvases(pose as WAnimPose);
  if (!canvases) return;

  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(10, Math.round(canvases.width * unitScale));
  let drawH = Math.max(10, Math.round(canvases.height * unitScale));
  if (drawW > width * 0.94) {
    const shrink = (width * 0.94) / drawW;
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }
  const f = (opts?.frame ?? 0) % 4;
  const groundY = Math.round(height * 0.92);
  const drawX = Math.round((width - drawW) / 2);
  const gapOffset = Math.round((canvases.bottomGapPx || 0) * unitScale);
  const bobY = pose === 'IDLE' && (f === 1 || f === 2) ? -Math.max(1, Math.round(height * 0.015)) : 0;
  const drawY = Math.max(1, groundY - drawH - gapOffset + bobY);

  if (opts?.showShadow !== false && (canvases.bottomGapPx || 0) <= 1) {
    const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    const shadowW = Math.round(Math.min(width * 0.68, Math.max(drawW * 0.62, width * 0.34)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.1))
    );
  }

  const src = opts?.flash ? canvases.flash : opts?.tint ? canvases.tint : canvases.normal;
  ctx.drawImage(src, drawX, drawY, drawW, drawH);
}

export function drawWFxFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fxKey: WFxSpriteKey
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const fxCanvas = getWFxCanvas(fxKey);
  if (!fxCanvas) return;
  const scale = Math.min((width * 0.94) / fxCanvas.width, (height * 0.94) / fxCanvas.height);
  const drawW = Math.max(4, Math.round(fxCanvas.width * scale));
  const drawH = Math.max(4, Math.round(fxCanvas.height * scale));
  ctx.drawImage(fxCanvas, Math.round((width - drawW) / 2), Math.round((height - drawH) / 2), drawW, drawH);
}

function getWizardAnimCanvases(pose: WizardAnimPose): CachedSpritePair | null {
  const existing = wizardAnimCache.get(pose);
  if (existing) return existing;
  const s = WIZARD_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#EF4444', s.bottomGapPx);
  if (built) wizardAnimCache.set(pose, built);
  return built;
}

function getWizardMatrixCanvases(refKey: string): CachedSpritePair | null {
  const existing = wizardFrameCache.get(refKey);
  if (existing) return existing;
  const src =
    WIZARD_KEY_POSES[refKey as WizardKeyPoseId] ?? WIZARD_INBETWEEN_FRAMES[refKey];
  if (!src) return null;
  const built = buildCanvasPair(src.matrix, src.width, src.height, '#F97316', src.bottomGapPx);
  if (built) wizardFrameCache.set(refKey, built);
  return built;
}

function getWizardFxCanvas(fxKey: WizardFxSpriteKey): HTMLCanvasElement | null {
  const existing = wizardFxCache.get(fxKey);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;
  const fx = WIZARD_FX_SPRITES[fxKey];
  if (!fx) return null;
  const canvas = document.createElement('canvas');
  canvas.width = fx.width;
  canvas.height = fx.height;
  const cCtx = canvas.getContext('2d');
  if (!cCtx) return null;
  for (let r = 0; r < fx.height; r++) {
    for (let c = 0; c < fx.width; c++) {
      const hex = fx.matrix[r]?.[c];
      if (!hex) continue;
      cCtx.fillStyle = hex;
      cCtx.fillRect(c, r, 1, 1);
    }
  }
  wizardFxCache.set(fxKey, canvas);
  return canvas;
}

export function drawWizardPoseFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pose: WizardAnimPose | WizardKeyPoseId,
  opts?: { isKeyPose?: boolean; showShadow?: boolean; flash?: boolean }
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const canvases = opts?.isKeyPose || pose in WIZARD_KEY_POSES
    ? getWizardMatrixCanvases(pose)
    : getWizardAnimCanvases(pose as WizardAnimPose);
  if (!canvases) return;

  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(10, Math.round(canvases.width * unitScale));
  let drawH = Math.max(10, Math.round(canvases.height * unitScale));
  if (drawW > width * 0.94) {
    const shrink = (width * 0.94) / drawW;
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }
  const groundY = Math.round(height * 0.92);
  const drawX = Math.round((width - drawW) / 2);
  const gapOffset = Math.round((canvases.bottomGapPx || 0) * unitScale);
  const drawY = Math.max(1, groundY - drawH - gapOffset);

  if (opts?.showShadow !== false && (canvases.bottomGapPx || 0) <= 1) {
    const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    const shadowW = Math.round(Math.min(width * 0.66, Math.max(drawW * 0.62, width * 0.34)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.1))
    );
  }
  ctx.drawImage(opts?.flash ? canvases.flash : canvases.normal, drawX, drawY, drawW, drawH);
}

export function drawWizardTimelineFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timelineIdx: number,
  opts?: { showShadow?: boolean; flash?: boolean }
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const meta = WIZARD_STRIKE_TIMELINE[Math.min(Math.max(0, timelineIdx), WIZARD_STRIKE_TIMELINE.length - 1)];
  if (!meta) return;
  const canvases = getWizardMatrixCanvases(meta.matrixRef);
  if (!canvases) return;

  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(10, Math.round(canvases.width * unitScale));
  let drawH = Math.max(10, Math.round(canvases.height * unitScale));
  if (drawW > width * 0.94) {
    const shrink = (width * 0.94) / drawW;
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }
  const groundY = Math.round(height * 0.92);
  const drawX = Math.round((width - drawW) / 2);
  const gapOffset = Math.round((meta.bottomGapPx || 0) * unitScale);
  const drawY = Math.max(1, groundY - drawH - gapOffset);

  if (opts?.showShadow !== false && meta.bottomGapPx <= 1) {
    const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    const shadowW = Math.round(Math.min(width * 0.68, Math.max(drawW * 0.6, width * 0.32)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.1))
    );
  }
  ctx.drawImage(opts?.flash ? canvases.flash : canvases.normal, drawX, drawY, drawW, drawH);
}

export function drawWizardFxFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fxKey: WizardFxSpriteKey
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const fxCanvas = getWizardFxCanvas(fxKey);
  if (!fxCanvas) return;
  const scale = Math.min((width * 0.94) / fxCanvas.width, (height * 0.94) / fxCanvas.height);
  const drawW = Math.max(4, Math.round(fxCanvas.width * scale));
  const drawH = Math.max(4, Math.round(fxCanvas.height * scale));
  ctx.drawImage(fxCanvas, Math.round((width - drawW) / 2), Math.round((height - drawH) / 2), drawW, drawH);
}

function getFourzeAnimCanvases(pose: FourzeAnimPose): CachedSpritePair | null {
  const existing = fourzeAnimCache.get(pose);
  if (existing) return existing;
  const s = FOURZE_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#38BDF8', s.bottomGapPx);
  if (built) fourzeAnimCache.set(pose, built);
  return built;
}

function getFourzeMatrixCanvases(refKey: string): CachedSpritePair | null {
  const existing = fourzeFrameCache.get(refKey);
  if (existing) return existing;
  const src = FOURZE_ANIM_SPRITES[refKey as FourzeAnimPose] ?? FOURZE_INBETWEEN_FRAMES[refKey];
  if (!src) return null;
  const built = buildCanvasPair(src.matrix, src.width, src.height, '#F97316', src.bottomGapPx);
  if (built) fourzeFrameCache.set(refKey, built);
  return built;
}

function getFourzeFxCanvas(fxKey: FourzeFxSpriteKey): HTMLCanvasElement | null {
  const existing = fourzeFxCache.get(fxKey);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;
  const fx = FOURZE_FX_SPRITES[fxKey];
  if (!fx) return null;
  const canvas = document.createElement('canvas');
  canvas.width = fx.width;
  canvas.height = fx.height;
  const cCtx = canvas.getContext('2d');
  if (!cCtx) return null;
  for (let r = 0; r < fx.height; r++) {
    for (let c = 0; c < fx.width; c++) {
      const hex = fx.matrix[r]?.[c];
      if (!hex) continue;
      cCtx.fillStyle = hex;
      cCtx.fillRect(c, r, 1, 1);
    }
  }
  fourzeFxCache.set(fxKey, canvas);
  return canvas;
}

export function drawFourzePoseFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pose: FourzeAnimPose,
  opts?: { showShadow?: boolean; flash?: boolean }
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const canvases = getFourzeAnimCanvases(pose);
  if (!canvases) return;

  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(10, Math.round(canvases.width * unitScale));
  let drawH = Math.max(10, Math.round(canvases.height * unitScale));
  if (drawW > width * 0.94) {
    const shrink = (width * 0.94) / drawW;
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }
  const groundY = Math.round(height * 0.92);
  const drawX = Math.round((width - drawW) / 2);
  const gapOffset = Math.round((canvases.bottomGapPx || 0) * unitScale);
  const drawY = Math.max(1, groundY - drawH - gapOffset);

  if (opts?.showShadow !== false && (canvases.bottomGapPx || 0) <= 1) {
    const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    const shadowW = Math.round(Math.min(width * 0.66, Math.max(drawW * 0.62, width * 0.34)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.1))
    );
  }
  ctx.drawImage(opts?.flash ? canvases.flash : canvases.normal, drawX, drawY, drawW, drawH);
}

export function drawFourzeTimelineFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timelineIdx: number,
  opts?: { showShadow?: boolean; flash?: boolean }
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const meta = FOURZE_FINISHER_TIMELINE[Math.min(Math.max(0, timelineIdx), FOURZE_FINISHER_TIMELINE.length - 1)];
  if (!meta) return;
  const canvases = getFourzeMatrixCanvases(meta.matrixRef);
  if (!canvases) return;

  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(10, Math.round(canvases.width * unitScale));
  let drawH = Math.max(10, Math.round(canvases.height * unitScale));
  if (drawW > width * 0.94) {
    const shrink = (width * 0.94) / drawW;
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }
  const groundY = Math.round(height * 0.92);
  const drawX = Math.round((width - drawW) / 2);
  const gapOffset = Math.round((meta.bottomGapPx || 0) * unitScale);
  const drawY = Math.max(1, groundY - drawH - gapOffset);

  if (opts?.showShadow !== false && meta.bottomGapPx <= 1) {
    const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    const shadowW = Math.round(Math.min(width * 0.68, Math.max(drawW * 0.6, width * 0.32)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.1))
    );
  }
  ctx.drawImage(opts?.flash ? canvases.flash : canvases.normal, drawX, drawY, drawW, drawH);
}

export function drawFourzeFxFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fxKey: FourzeFxSpriteKey
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const fxCanvas = getFourzeFxCanvas(fxKey);
  if (!fxCanvas) return;
  const scale = Math.min((width * 0.94) / fxCanvas.width, (height * 0.94) / fxCanvas.height);
  const drawW = Math.max(4, Math.round(fxCanvas.width * scale));
  const drawH = Math.max(4, Math.round(fxCanvas.height * scale));
  ctx.drawImage(fxCanvas, Math.round((width - drawW) / 2), Math.round((height - drawH) / 2), drawW, drawH);
}

function getGaimAnimCanvases(pose: GaimAnimPose): CachedSpritePair | null {
  const existing = gaimAnimCache.get(pose);
  if (existing) return existing;
  const s = GAIM_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#F97316', s.bottomGapPx);
  if (built) gaimAnimCache.set(pose, built);
  return built;
}

function getGaimMatrixCanvases(refKey: string): CachedSpritePair | null {
  const existing = gaimFrameCache.get(refKey);
  if (existing) return existing;
  const src = GAIM_ANIM_SPRITES[refKey as GaimAnimPose] ?? GAIM_INBETWEEN_FRAMES[refKey];
  if (!src) return null;
  const built = buildCanvasPair(src.matrix, src.width, src.height, '#F97316', src.bottomGapPx);
  if (built) gaimFrameCache.set(refKey, built);
  return built;
}

function getGaimFxCanvas(fxKey: GaimFxSpriteKey): HTMLCanvasElement | null {
  const existing = gaimFxCache.get(fxKey);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;
  const fx = GAIM_FX_SPRITES[fxKey];
  if (!fx) return null;
  const canvas = document.createElement('canvas');
  canvas.width = fx.width;
  canvas.height = fx.height;
  const cCtx = canvas.getContext('2d');
  if (!cCtx) return null;
  for (let r = 0; r < fx.height; r++) {
    for (let c = 0; c < fx.width; c++) {
      const hex = fx.matrix[r]?.[c];
      if (!hex) continue;
      cCtx.fillStyle = hex;
      cCtx.fillRect(c, r, 1, 1);
    }
  }
  gaimFxCache.set(fxKey, canvas);
  return canvas;
}

export function drawGaimPoseFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pose: GaimAnimPose,
  opts?: { showShadow?: boolean; flash?: boolean }
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const canvases = getGaimAnimCanvases(pose);
  if (!canvases) return;

  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(10, Math.round(canvases.width * unitScale));
  let drawH = Math.max(10, Math.round(canvases.height * unitScale));
  if (drawW > width * 0.94) {
    const shrink = (width * 0.94) / drawW;
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }
  const groundY = Math.round(height * 0.92);
  const drawX = Math.round((width - drawW) / 2);
  const gapOffset = Math.round((canvases.bottomGapPx || 0) * unitScale);
  const drawY = Math.max(1, groundY - drawH - gapOffset);

  if (opts?.showShadow !== false && (canvases.bottomGapPx || 0) <= 1) {
    const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    const shadowW = Math.round(Math.min(width * 0.66, Math.max(drawW * 0.62, width * 0.34)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.1))
    );
  }
  ctx.drawImage(opts?.flash ? canvases.flash : canvases.normal, drawX, drawY, drawW, drawH);
}

export function drawGaimTimelineFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timelineIdx: number,
  opts?: { showShadow?: boolean; flash?: boolean }
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const meta = GAIM_FINISHER_TIMELINE[Math.min(Math.max(0, timelineIdx), GAIM_FINISHER_TIMELINE.length - 1)];
  if (!meta) return;
  const canvases = getGaimMatrixCanvases(meta.matrixRef);
  if (!canvases) return;

  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(10, Math.round(canvases.width * unitScale));
  let drawH = Math.max(10, Math.round(canvases.height * unitScale));
  if (drawW > width * 0.94) {
    const shrink = (width * 0.94) / drawW;
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }
  const groundY = Math.round(height * 0.92);
  const drawX = Math.round((width - drawW) / 2);
  const gapOffset = Math.round((meta.bottomGapPx || 0) * unitScale);
  const drawY = Math.max(1, groundY - drawH - gapOffset);

  if (opts?.showShadow !== false && meta.bottomGapPx <= 1) {
    const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    const shadowW = Math.round(Math.min(width * 0.68, Math.max(drawW * 0.6, width * 0.32)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.1))
    );
  }
  ctx.drawImage(opts?.flash ? canvases.flash : canvases.normal, drawX, drawY, drawW, drawH);
}

export function drawGaimFxFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fxKey: GaimFxSpriteKey
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const fxCanvas = getGaimFxCanvas(fxKey);
  if (!fxCanvas) return;
  const scale = Math.min((width * 0.94) / fxCanvas.width, (height * 0.94) / fxCanvas.height);
  const drawW = Math.max(4, Math.round(fxCanvas.width * scale));
  const drawH = Math.max(4, Math.round(fxCanvas.height * scale));
  ctx.drawImage(fxCanvas, Math.round((width - drawW) / 2), Math.round((height - drawH) / 2), drawW, drawH);
}

function getZioAnimCanvases(pose: ZioAnimPose): CachedSpritePair | null {
  const existing = zioAnimCache.get(pose);
  if (existing) return existing;
  const s = ZIO_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#EC4899', s.bottomGapPx);
  if (built) zioAnimCache.set(pose, built);
  return built;
}

function getZioMatrixCanvases(refKey: string): CachedSpritePair | null {
  const existing = zioFrameCache.get(refKey);
  if (existing) return existing;
  const src = ZIO_ANIM_SPRITES[refKey as ZioAnimPose] ?? ZIO_INBETWEEN_FRAMES[refKey];
  if (!src) return null;
  const built = buildCanvasPair(src.matrix, src.width, src.height, '#EC4899', src.bottomGapPx);
  if (built) zioFrameCache.set(refKey, built);
  return built;
}

function getZioFxCanvas(fxKey: ZioFxSpriteKey): HTMLCanvasElement | null {
  const existing = zioFxCache.get(fxKey);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;
  const fx = ZIO_FX_SPRITES[fxKey];
  if (!fx) return null;
  const canvas = document.createElement('canvas');
  canvas.width = fx.width;
  canvas.height = fx.height;
  const cCtx = canvas.getContext('2d');
  if (!cCtx) return null;
  for (let r = 0; r < fx.height; r++) {
    for (let c = 0; c < fx.width; c++) {
      const hex = fx.matrix[r]?.[c];
      if (!hex) continue;
      cCtx.fillStyle = hex;
      cCtx.fillRect(c, r, 1, 1);
    }
  }
  zioFxCache.set(fxKey, canvas);
  return canvas;
}

export function drawZioPoseFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pose: ZioAnimPose,
  opts?: { showShadow?: boolean; flash?: boolean }
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const canvases = getZioAnimCanvases(pose);
  if (!canvases) return;

  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(10, Math.round(canvases.width * unitScale));
  let drawH = Math.max(10, Math.round(canvases.height * unitScale));
  if (drawW > width * 0.94) {
    const shrink = (width * 0.94) / drawW;
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }
  const groundY = Math.round(height * 0.92);
  const drawX = Math.round((width - drawW) / 2);
  const gapOffset = Math.round((canvases.bottomGapPx || 0) * unitScale);
  const drawY = Math.max(1, groundY - drawH - gapOffset);

  if (opts?.showShadow !== false && (canvases.bottomGapPx || 0) <= 1) {
    const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    const shadowW = Math.round(Math.min(width * 0.66, Math.max(drawW * 0.62, width * 0.34)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.1))
    );
  }
  ctx.drawImage(opts?.flash ? canvases.flash : canvases.normal, drawX, drawY, drawW, drawH);
}

export function drawZioTimelineFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timelineIdx: number,
  opts?: { showShadow?: boolean; flash?: boolean }
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const meta = ZIO_FINISHER_TIMELINE[Math.min(Math.max(0, timelineIdx), ZIO_FINISHER_TIMELINE.length - 1)];
  if (!meta) return;
  const canvases = getZioMatrixCanvases(meta.matrixRef);
  if (!canvases) return;

  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(10, Math.round(canvases.width * unitScale));
  let drawH = Math.max(10, Math.round(canvases.height * unitScale));
  if (drawW > width * 0.94) {
    const shrink = (width * 0.94) / drawW;
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }
  const groundY = Math.round(height * 0.92);
  const drawX = Math.round((width - drawW) / 2);
  const gapOffset = Math.round((meta.bottomGapPx || 0) * unitScale);
  const drawY = Math.max(1, groundY - drawH - gapOffset);

  if (opts?.showShadow !== false && meta.bottomGapPx <= 1) {
    const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    const shadowW = Math.round(Math.min(width * 0.68, Math.max(drawW * 0.6, width * 0.32)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.1))
    );
  }
  ctx.drawImage(opts?.flash ? canvases.flash : canvases.normal, drawX, drawY, drawW, drawH);
}

export function drawZioFxFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fxKey: ZioFxSpriteKey
) {
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  const fxCanvas = getZioFxCanvas(fxKey);
  if (!fxCanvas) return;
  const scale = Math.min((width * 0.94) / fxCanvas.width, (height * 0.94) / fxCanvas.height);
  const drawW = Math.max(4, Math.round(fxCanvas.width * scale));
  const drawH = Math.max(4, Math.round(fxCanvas.height * scale));
  ctx.drawImage(fxCanvas, Math.round((width - drawW) / 2), Math.round((height - drawH) / 2), drawW, drawH);
}

function getAgitoAnimCanvases(pose: AgitoAnimPose): CachedSpritePair | null {
  const existing = agitoAnimCache.get(pose);
  if (existing) return existing;
  const s = AGITO_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#FBBF24', s.bottomGapPx);
  if (built) agitoAnimCache.set(pose, built);
  return built;
}

function getFaizAnimCanvases(pose: FaizAnimPose): CachedSpritePair | null {
  const existing = faizAnimCache.get(pose);
  if (existing) return existing;
  const s = FAIZ_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#EF4444', s.bottomGapPx);
  if (built) faizAnimCache.set(pose, built);
  return built;
}

function getBladeAnimCanvases(pose: BladeAnimPose): CachedSpritePair | null {
  const existing = bladeAnimCache.get(pose);
  if (existing) return existing;
  const s = BLADE_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#38BDF8', s.bottomGapPx);
  if (built) bladeAnimCache.set(pose, built);
  return built;
}

function getHibikiAnimCanvases(pose: HibikiAnimPose): CachedSpritePair | null {
  const existing = hibikiAnimCache.get(pose);
  if (existing) return existing;
  const s = HIBIKI_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#DC2626', s.bottomGapPx);
  if (built) hibikiAnimCache.set(pose, built);
  return built;
}

function getKabutoAnimCanvases(pose: KabutoAnimPose): CachedSpritePair | null {
  const existing = kabutoAnimCache.get(pose);
  if (existing) return existing;
  const s = KABUTO_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#38BDF8', s.bottomGapPx);
  if (built) kabutoAnimCache.set(pose, built);
  return built;
}

function getKabutoPlateCanvas(plateKey: keyof typeof KABUTO_CAST_OFF_PLATES): HTMLCanvasElement | null {
  const existing = kabutoPlateCache.get(plateKey);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;
  const mat = KABUTO_CAST_OFF_PLATES[plateKey];
  if (!mat || !mat.length) return null;
  const h = mat.length;
  const w = mat[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const cCtx = canvas.getContext('2d');
  if (!cCtx) return null;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const hex = mat[r]?.[c];
      if (!hex) continue;
      cCtx.fillStyle = hex;
      cCtx.fillRect(c, r, 1, 1);
    }
  }
  kabutoPlateCache.set(plateKey, canvas);
  return canvas;
}

function getDenOAnimCanvases(pose: DenOAnimPose): CachedSpritePair | null {
  const existing = denOAnimCache.get(pose);
  if (existing) return existing;
  const s = DENO_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#EF4444', s.bottomGapPx);
  if (built) denOAnimCache.set(pose, built);
  return built;
}

function getKivaAnimCanvases(pose: KivaAnimPose): CachedSpritePair | null {
  const existing = kivaAnimCache.get(pose);
  if (existing) return existing;
  const s = KIVA_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#991B1B', s.bottomGapPx);
  if (built) kivaAnimCache.set(pose, built);
  return built;
}

function getKivaChainCanvas(): HTMLCanvasElement | null {
  if (kivaChainCanvas) return kivaChainCanvas;
  if (typeof document === 'undefined') return null;
  const h = KIVA_CATENA_CHAIN.length;
  const w = KIVA_CATENA_CHAIN[0].length;
  const cvs = document.createElement('canvas');
  cvs.width = w;
  cvs.height = h;
  const cCtx = cvs.getContext('2d');
  if (!cCtx) return null;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const hex = KIVA_CATENA_CHAIN[r]?.[c];
      if (!hex) continue;
      cCtx.fillStyle = hex;
      cCtx.fillRect(c, r, 1, 1);
    }
  }
  kivaChainCanvas = cvs;
  return cvs;
}

function getKuugaAnimCanvases(pose: KuugaAnimPose): CachedSpritePair | null {
  const existing = kuugaAnimCache.get(pose);
  if (existing) return existing;
  const s = KUUGA_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#EF4444', s.bottomGapPx);
  if (built) kuugaAnimCache.set(pose, built);
  return built;
}

function getRyukiAnimCanvases(pose: RyukiAnimPose): CachedSpritePair | null {
  const existing = ryukiAnimCache.get(pose);
  if (existing) return existing;
  const s = RYUKI_ANIM_SPRITES[pose];
  if (!s) return null;
  const built = buildCanvasPair(s.matrix, s.width, s.height, '#DC2626', s.bottomGapPx);
  if (built) ryukiAnimCache.set(pose, built);
  return built;
}

function getRiderRenderedCanvases(char: CharacterDefinition, formMode: RiderFormMode): CachedSpritePair | null {
  const cacheKey = `${char.id}_${formMode}`;
  const existing = riderCanvasCache.get(cacheKey);
  if (existing) return existing;

  const formDef = formMode === 'FINAL' ? getRiderFormDef(char.id) : null;
  const auraTint = formDef ? formDef.paletteOverride.aura : char.palette.aura;

  if (formMode === 'FINAL') {
    const finalSprite = RIDER_FINAL_SPRITES[char.id];
    if (finalSprite) {
      const built = buildCanvasPair(finalSprite.matrix, finalSprite.width, finalSprite.height, auraTint);
      if (built) riderCanvasCache.set(cacheKey, built);
      return built;
    }
  }

  if (char.id in MYTHIC_SPRITES) {
    const s = MYTHIC_SPRITES[char.id];
    const built = buildCanvasPair(s.matrix, s.width, s.height, auraTint);
    if (built) riderCanvasCache.set(cacheKey, built);
    return built;
  }

  if (char.id in REIWA_SPRITES) {
    const s = REIWA_SPRITES[char.id];
    const built = buildCanvasPair(s.matrix, s.width, s.height, auraTint);
    if (built) riderCanvasCache.set(cacheKey, built);
    return built;
  }

  const baseMatrix = RIDER_SPRITES[char.id];
  if (!baseMatrix) return null;

  const pPrimary = normalizeHex(char.palette.armorPrimary);
  const pSecondary = normalizeHex(char.palette.armorSecondary);
  const pTrim = normalizeHex(char.palette.trim);
  const pVisor = normalizeHex(char.palette.visor);

  const effTrim = formDef ? formDef.paletteOverride.trim : char.palette.trim;
  const effCrest = formDef ? formDef.paletteOverride.crest : char.palette.trim;
  const effVisor = formDef ? formDef.paletteOverride.visor : char.palette.visor;

  const spriteH = baseMatrix.length || RIDER_SPRITE_HEIGHT;
  const spriteW = baseMatrix[0]?.length || RIDER_SPRITE_WIDTH;

  const transformed: string[][] = baseMatrix.map((row, r) =>
    row.map((hex, c) => {
      if (!hex) return '';
      if (!formDef || hex === '#0B0C10') return hex;
      const norm = normalizeHex(hex);
      if (norm === pVisor) return effVisor;
      if (norm === pTrim) return effTrim;
      if (norm === pPrimary) return blendHex(hex, formDef.paletteOverride.armorTint, 0.78);
      if (norm === pSecondary) return blendHex(hex, formDef.paletteOverride.trim, 0.55);
      if (
        r >= Math.round(spriteH * 0.28) &&
        r <= Math.round(spriteH * 0.56) &&
        c >= Math.round(spriteW * 0.32) &&
        c <= Math.round(spriteW * 0.65) &&
        (norm === '#FFFFFF' || norm === '#F8FAFC')
      ) {
        return effCrest;
      }
      return hex;
    })
  );

  const built = buildCanvasPair(transformed, spriteW, spriteH, auraTint);
  if (built) riderCanvasCache.set(cacheKey, built);
  return built;
}

/** Draw a crisp pixelated curved crescent slash arc (matching ATK 2 SLASH) */
function drawCrescentSlashArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  pxSize: number,
  outerColor: string,
  midColor: string,
  progress: number
) {
  const startDeg = -78 + progress * 14;
  const endDeg = 68 + progress * 12;
  const stepDeg = 5;
  const block = Math.max(2, Math.round(pxSize));

  for (let deg = startDeg; deg <= endDeg; deg += stepDeg) {
    const rad = (deg * Math.PI) / 180;
    const t = (deg - startDeg) / Math.max(1, endDeg - startDeg);
    const taper = Math.sin(t * Math.PI); // thick in middle, razor sharp at tips
    if (taper < 0.15) continue;

    // Outer colored aura trail
    const rOuter = radius + block * 1.4;
    const ox = Math.round(cx + Math.cos(rad) * rOuter);
    const oy = Math.round(cy + Math.sin(rad) * rOuter);
    ctx.fillStyle = outerColor;
    ctx.fillRect(ox - block, oy - block, Math.max(2, Math.round(block * 1.8 * taper)), Math.max(2, Math.round(block * 1.6 * taper)));

    // Mid accent slash arc
    const rMid = radius + block * 0.4;
    const mx = Math.round(cx + Math.cos(rad) * rMid);
    const my = Math.round(cy + Math.sin(rad) * rMid);
    ctx.fillStyle = midColor;
    ctx.fillRect(mx - block * 0.6, my - block * 0.6, Math.max(2, Math.round(block * 1.6 * taper)), Math.max(2, Math.round(block * 1.5 * taper)));

    // Crisp bright white cutting edge
    if (taper > 0.35) {
      const ix = Math.round(cx + Math.cos(rad) * radius);
      const iy = Math.round(cy + Math.sin(rad) * radius);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ix - Math.round(block * 0.4), iy - Math.round(block * 0.4), Math.max(2, Math.round(block * 1.15 * taper)), Math.max(2, Math.round(block * 1.15 * taper)));
    }
  }
}

/** Draw radiating pixel shockburst around fist/belt/impact */
function drawPixelBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  pxSize: number,
  outerColor: string,
  innerColor: string,
  f: number
) {
  const block = Math.max(2, Math.round(pxSize));
  const angles = [0, 40, 85, 135, 180, 225, 275, 320];
  const pulse = f % 2 === 0 ? 1.0 : 1.18;

  // Inner bright core
  ctx.fillStyle = innerColor;
  ctx.fillRect(Math.round(cx - block * 1.5), Math.round(cy - block * 1.5), block * 3, block * 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(Math.round(cx - block * 0.8), Math.round(cy - block * 0.8), Math.max(2, Math.round(block * 1.6)), Math.max(2, Math.round(block * 1.6)));

  angles.forEach((deg, idx) => {
    const rad = ((deg + f * 12) * Math.PI) / 180;
    const len = radius * pulse * (idx % 2 === 0 ? 1 : 0.72);
    for (let d = block * 1.5; d <= len; d += block * 1.1) {
      const rx = Math.round(cx + Math.cos(rad) * d);
      const ry = Math.round(cy + Math.sin(rad) * d);
      ctx.fillStyle = d < len * 0.55 ? innerColor : outerColor;
      ctx.fillRect(rx, ry, block, block);
    }
  });
}

/** Draw flowing pixel scarf / ribbon trailing behind the Rider's collar */
function drawFlowingScarf(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  pxSize: number,
  colorMain: string,
  colorShadow: string,
  f: number,
  intense = false
) {
  const b = Math.max(2, Math.round(pxSize));
  const wave = f % 2 === 0 ? -1 : 1;
  const segs = intense ? 5 : 4;
  for (let i = 0; i < segs; i++) {
    const sx = Math.round(anchorX - (i + 1) * b * 1.35);
    const sy = Math.round(anchorY - b * 0.6 + Math.sin(i * 0.9 + wave) * b * 0.9 - i * b * 0.2);
    ctx.fillStyle = i % 2 === 0 ? colorMain : colorShadow;
    ctx.fillRect(sx, sy, Math.round(b * 1.5), Math.max(2, Math.round(b * (1.1 - i * 0.12))));
  }
}

/**
 * Renders every Rider (including Zeztz's dedicated 8-pose animation sheet and universal
 * transformed poses + crescent slash / punch burst / rider kick prep / flying finisher
 * for all 31 Riders) onto an HTML5 Canvas with crisp pixel-art fidelity.
 */
export function drawCharacterPixelFrame(
  ctx: CanvasRenderingContext2D,
  char: CharacterDefinition,
  mode: SpriteMode,
  anim: AnimState,
  frame: number,
  width: number,
  height: number,
  formMode: RiderFormMode = 'BASE'
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  const f = frame % 4;
  const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
  const p = char.palette;
  const formDef = formMode === 'FINAL' ? getRiderFormDef(char.id) : null;
  const prismColors = ['#F472B6', '#FACC15', '#38BDF8', '#A78BFA'];
  const effAura = formDef
    ? formDef.auraStyle === 'prism'
      ? prismColors[f % prismColors.length]
      : formDef.paletteOverride.aura
    : p.aura;
  const effTrim = formDef ? formDef.paletteOverride.trim : p.trim;
  const effCrest = formDef ? formDef.paletteOverride.crest : p.trim;
  const effSecondary = formDef ? formDef.paletteOverride.trim : p.armorSecondary;

  const isDamageFlash = anim === 'DAMAGE' && (f === 0 || f === 2);

  // =========================================================================
  // PATH A0: Authentic Hyper Muteki Gamer (PR-020M SECRET & Rider Chess 3★)
  // =========================================================================
  if (char.id === 'PR-020M' || (char.id === 'PR-020' && formMode === 'FINAL')) {
    drawHyperMutekiPixelFrame(ctx, mode, anim, frame, width, height);
    return;
  }

  // =========================================================================
  // PATH A0b: Authentic 8-Pose Pixel-Art Animation Sprites for Kamen Rider Decade (PR-011)
  // Scaled and animated identically to Kamen Rider Ex-Aid (PR-020).
  // =========================================================================
  if (isDecadeBaseHero(char.id, formMode)) {
    const pose: DecadeAnimPose =
      mode === 'FULL_BODY' ? 'IDLE' : mapAnimStateToDecadePose(anim, f);
    const decadeCanvases = getDecadeAnimCanvases(pose);
    if (decadeCanvases) {
      // Scale uniformly relative to IDLE height (64 grid units) — exact Ex-Aid parity
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(decadeCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(decadeCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }

      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 2))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;

      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;

      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((decadeCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Clean Ex-Aid-style rectangular pixel ground shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.74, Math.max(drawW * 0.62, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Dash afterimage ghost (only during active DASH, matching Ex-Aid)
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(decadeCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      // Crisp pixel-art aura strips for SKILL / FINISHER / VICTORY (matching Ex-Aid)
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY')) {
        const shift = f % 2;
        ctx.fillStyle = '#EC4899';
        ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(Math.round(drawX - 2), Math.round(drawY + drawH * 0.22 - shift * 3), 2, Math.round(drawH * 0.42));
        ctx.fillRect(Math.round(drawX + drawW), Math.round(drawY + drawH * 0.22 + shift * 3), 2, Math.round(drawH * 0.42));
      }

      const src = isDamageFlash ? decadeCanvases.flash : decadeCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      if (mode === 'BATTLE' && anim === 'VICTORY') {
        const sp = f % 2 === 0 ? -3 : 0;
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(drawX - 4, drawY + 4 + sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(drawX + drawW + 1, drawY + 2 - sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-KUUGA: Authentic 8-Pose Animation Sprites for Kamen Rider Kuuga (PR-001)
  // Downsampled to match Kamen Rider Ex-Aid (PR-020) 64px-height pixel grid resolution
  // =========================================================================
  if (char.id === 'PR-001' && formMode !== 'FINAL') {
    const pose: KuugaAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DASH'
            : anim === 'ATTACK'
              ? 'ATTACK'
              : anim === 'SLASH'
                ? 'SLASH'
                : anim === 'SKILL'
                  ? 'SKILL'
                  : anim === 'FINISHER'
                    ? 'FINISHER'
                    : 'HURT';
    const kuugaCanvases = getKuugaAnimCanvases(pose);
    if (kuugaCanvases) {
      // Scale uniformly relative to IDLE height (64 grid units — identical to Ex-Aid)
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(kuugaCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(kuugaCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 2))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;
      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;
      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((kuugaCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Ground shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.74, Math.max(drawW * 0.62, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Dash afterimage ghost
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(kuugaCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      // Crimson-Gold aura for SKILL / FINISHER / VICTORY
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY')) {
        const shift = f % 2;
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(
          Math.round(drawX - 2),
          Math.round(drawY + drawH * 0.22 - shift * 3),
          2,
          Math.round(drawH * 0.42)
        );
        ctx.fillRect(
          Math.round(drawX + drawW),
          Math.round(drawY + drawH * 0.22 + shift * 3),
          2,
          Math.round(drawH * 0.42)
        );
      }

      const src = isDamageFlash ? kuugaCanvases.flash : kuugaCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      if (mode === 'BATTLE' && anim === 'VICTORY') {
        const sp = f % 2 === 0 ? -3 : 0;
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(drawX - 4, drawY + 4 + sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(drawX + drawW + 1, drawY + 2 - sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-AGITO: Authentic 8-Pose Animation Sprites for Kamen Rider Agito (PR-002)
  // Downsampled to match Kamen Rider Ex-Aid (PR-020) 64px-height pixel grid resolution
  // =========================================================================
  if (char.id === 'PR-002' && formMode !== 'FINAL') {
    const pose: AgitoAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DASH'
            : anim === 'ATTACK'
              ? 'ATTACK'
              : anim === 'SLASH'
                ? 'SLASH'
                : anim === 'SKILL'
                  ? 'SKILL'
                  : anim === 'FINISHER'
                    ? 'FINISHER'
                    : 'HURT';
    const agitoCanvases = getAgitoAnimCanvases(pose);
    if (agitoCanvases) {
      // Scale uniformly relative to IDLE height (64 grid units — identical to Ex-Aid & Kuuga)
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(agitoCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(agitoCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 1.4))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;
      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;
      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((agitoCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Ground contact shadow (no baked oval shadow in sprite)
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.72, Math.max(drawW * 0.6, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Dash golden afterimage ghost
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(agitoCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      // Golden Altering aura strips for SKILL / FINISHER / VICTORY
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY')) {
        const shift = f % 2;
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(
          Math.round(drawX - 2),
          Math.round(drawY + drawH * 0.22 - shift * 3),
          2,
          Math.round(drawH * 0.42)
        );
        ctx.fillRect(
          Math.round(drawX + drawW),
          Math.round(drawY + drawH * 0.22 + shift * 3),
          2,
          Math.round(drawH * 0.42)
        );
      }

      const src = isDamageFlash ? agitoCanvases.flash : agitoCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      if (mode === 'BATTLE' && anim === 'VICTORY') {
        const sp = f % 2 === 0 ? -3 : 0;
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(drawX - 4, drawY + 4 + sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(drawX + drawW + 1, drawY + 2 - sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-FAIZ: Series-Accurate 8-Pose Sprites for Kamen Rider Faiz (PR-013)
  // Downsampled to match Kamen Rider Ex-Aid (PR-020) 64px-height pixel grid resolution
  // =========================================================================
  if (char.id === 'PR-013' && formMode !== 'FINAL') {
    const pose: FaizAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DASH'
            : anim === 'ATTACK'
              ? 'ATTACK'
              : anim === 'SLASH'
                ? 'SLASH'
                : anim === 'SKILL'
                  ? 'SKILL'
                  : anim === 'FINISHER'
                    ? 'FINISHER'
                    : 'HURT';
    const faizCanvases = getFaizAnimCanvases(pose);
    if (faizCanvases) {
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(faizCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(faizCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 1.4))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;
      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;
      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((faizCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Clean ground contact shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.72, Math.max(drawW * 0.6, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Red Photon Blood afterimage ghost on RUN / DASH
      if (mode === 'BATTLE' && (anim === 'DASH' || anim === 'RUN')) {
        ctx.save();
        ctx.globalAlpha = anim === 'DASH' ? 0.32 : 0.16;
        ctx.drawImage(faizCanvases.tint, drawX - Math.round(width * (anim === 'DASH' ? 0.13 : 0.07)), drawY, drawW, drawH);
        ctx.restore();
      }

      // Red Photon Stream illumination strips on SKILL (Exceed Charge) / FINISHER / VICTORY
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY')) {
        const shift = f % 2;
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
        ctx.fillStyle = '#FCA5A5';
        ctx.fillRect(
          Math.round(drawX - 2),
          Math.round(drawY + drawH * 0.24 - shift * 3),
          2,
          Math.round(drawH * 0.38)
        );
        ctx.fillRect(
          Math.round(drawX + drawW),
          Math.round(drawY + drawH * 0.24 + shift * 3),
          2,
          Math.round(drawH * 0.38)
        );
      }

      const src = isDamageFlash ? faizCanvases.flash : faizCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      // Subtle yellow compound-eye reflection & Photon Stream pulse on IDLE
      if (anim === 'IDLE' && !isDamageFlash && (f === 1 || f === 2)) {
        const glintX = drawX + Math.round(drawW * 0.54);
        const glintY = drawY + Math.round(drawH * 0.27);
        ctx.fillStyle = '#FEF9C3';
        ctx.fillRect(glintX, glintY, Math.max(1, Math.round(px * 0.6)), Math.max(1, Math.round(px * 0.6)));
      }

      if (mode === 'BATTLE' && anim === 'VICTORY') {
        const sp = f % 2 === 0 ? -3 : 0;
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(drawX - 4, drawY + 4 + sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(drawX + drawW + 1, drawY + 2 - sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-BLADE: Official HD 8-Pose Battle Sprites (Sprite Sheet 01)
  // Full resolution transparent PNGs rendered with smooth HD filtering
  // =========================================================================
  if (char.id === 'PR-006' && formMode !== 'FINAL') {
    const hdPose = mapAnimStateToBladeBattlePose(anim, f, mode === 'FULL_BODY');
    const hdImg = getBladeBattleImage(hdPose);
    if (hdImg) {
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.93));
      const drawSize = Math.round(height * (mode === 'FULL_BODY' ? 1.06 : 1.08));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(height * 0.012))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(2, Math.round(height * 0.025))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(height * 0.02))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(5, Math.round(height * 0.08)) + (f % 2 === 0 ? -2 : 1)
                : 0;
      const shiftX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(3, Math.round(width * 0.03))
            : Math.max(1, Math.round(width * 0.01))
          : anim === 'DASH'
            ? f % 2 === 0
              ? Math.max(3, Math.round(width * 0.025))
              : 1
            : 0;
      const drawX = Math.round((width - drawSize) / 2) + shiftX;
      const drawY = Math.round(groundY - drawSize * 0.94) + bobY;

      // Ground contact shadow
      ctx.save();
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.46)';
      ctx.beginPath();
      ctx.ellipse(
        width / 2,
        groundY - Math.max(1, height * 0.015),
        drawSize * (anim === 'FINISHER' ? 0.2 : 0.24),
        Math.max(2.5, height * 0.035),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Subtle cyan-blue afterimage on RUN / DASH
      if (mode === 'BATTLE' && (anim === 'DASH' || anim === 'RUN')) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = anim === 'DASH' ? 0.3 : 0.16;
        ctx.filter = 'brightness(1.35) saturate(1.4)';
        ctx.drawImage(
          hdImg,
          drawX - Math.round(width * (anim === 'DASH' ? 0.13 : 0.06)),
          drawY,
          drawSize,
          drawSize
        );
        ctx.restore();
      }

      // Draw crisp pixel-art Blade sprite with nearest-neighbor scaling
      ctx.imageSmoothingEnabled = false;
      if (isDamageFlash) {
        ctx.filter = 'brightness(2.2) contrast(0.8)';
      }
      ctx.drawImage(hdImg, drawX, drawY, drawSize, drawSize);
      ctx.restore();
      return;
    }

    const pose: BladeAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DASH'
            : anim === 'ATTACK'
              ? 'ATTACK'
              : anim === 'SLASH'
                ? 'LIGHTNING_SLASH'
                : anim === 'SKILL'
                  ? 'SKILL'
                  : anim === 'FINISHER'
                    ? 'FINISHER'
                    : 'HURT';
    const bladeCanvases = getBladeAnimCanvases(pose);
    if (bladeCanvases) {
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(bladeCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(bladeCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 1.4))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;
      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;
      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((bladeCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Ground contact shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.28)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.72, Math.max(drawW * 0.58, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Electric blue-white afterimage ghost on RUN / DASH
      if (mode === 'BATTLE' && (anim === 'DASH' || anim === 'RUN')) {
        ctx.save();
        ctx.globalAlpha = anim === 'DASH' ? 0.34 : 0.18;
        ctx.drawImage(
          bladeCanvases.tint,
          drawX - Math.round(width * (anim === 'DASH' ? 0.14 : 0.07)),
          drawY,
          drawW,
          drawH
        );
        ctx.restore();
      }

      // Subtle blue Rouze energy particles on SKILL (Card Activation)
      if (mode === 'BATTLE' && anim === 'SKILL') {
        const shift = f % 2;
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(drawX - 2, drawY + Math.round(drawH * (0.28 + shift * 0.08)), Math.max(2, px), Math.max(2, px));
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(drawX + drawW, drawY + Math.round(drawH * (0.34 - shift * 0.06)), Math.max(2, px), Math.max(2, px));
      }

      // Crisp electric blue-cyan lightning following Blay Rouzer on SLASH (Lightning Slash: Spade 2 + Spade 6)
      if (mode === 'BATTLE' && (anim === 'SLASH' || anim === 'FINISHER')) {
        const arc = f % 2;
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(drawX + Math.round(drawW * (arc ? 0.16 : 0.24)), drawY + Math.round(drawH * 0.06), Math.max(2, px), Math.max(4, px * 2));
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(drawX + Math.round(drawW * (arc ? 0.26 : 0.18)), drawY + Math.round(drawH * 0.22), Math.max(2, Math.round(px * 0.8)), Math.max(2, Math.round(px * 0.8)));
      }

      const src = isDamageFlash ? bladeCanvases.flash : bladeCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      // Subtle red compound-eye reflection glint on IDLE
      if (anim === 'IDLE' && !isDamageFlash && (f === 1 || f === 2)) {
        const glintX = drawX + Math.round(drawW * 0.56);
        const glintY = drawY + Math.round(drawH * 0.28);
        ctx.fillStyle = '#FECACA';
        ctx.fillRect(glintX, glintY, Math.max(1, Math.round(px * 0.55)), Math.max(1, Math.round(px * 0.55)));
      }

      // Electric gold/cyan victory sparks
      if (mode === 'BATTLE' && anim === 'VICTORY') {
        const sp = f % 2 === 0 ? -3 : 0;
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(drawX - 4, drawY + 6 + sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(drawX + drawW + 1, drawY + 3 - sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-HIBIKI: Series-Accurate 8-Pose Sprites for Kamen Rider Hibiki (PR-004)
  // Oni Form — Downsampled to match Ex-Aid (PR-020) 64px-height pixel grid
  // =========================================================================
  if (char.id === 'PR-004' && formMode !== 'FINAL') {
    const pose: HibikiAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DASH'
            : anim === 'ATTACK'
              ? 'ATTACK'
              : anim === 'SLASH'
                ? 'REKKADAN'
                : anim === 'SKILL'
                  ? 'HENSHIN'
                  : anim === 'FINISHER'
                    ? 'FINISHER'
                    : 'HURT';
    const hibikiCanvases = getHibikiAnimCanvases(pose);
    if (hibikiCanvases) {
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(hibikiCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(hibikiCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 1.4))
                : 0
              : 0;
      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;
      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((hibikiCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.72, Math.max(drawW * 0.58, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Deep crimson/purple Oni afterimage on RUN / DASH
      if (mode === 'BATTLE' && (anim === 'DASH' || anim === 'RUN')) {
        ctx.save();
        ctx.globalAlpha = anim === 'DASH' ? 0.32 : 0.16;
        ctx.drawImage(
          hibikiCanvases.tint,
          drawX - Math.round(width * (anim === 'DASH' ? 0.13 : 0.07)),
          drawY,
          drawW,
          drawH
        );
        ctx.restore();
      }

      // Subtle purple-gold Henshin Onsa Onkaku sound wave ripples on SKILL
      if (mode === 'BATTLE' && anim === 'SKILL') {
        const pulse = (f % 2) * 3;
        ctx.strokeStyle = '#C084FC';
        ctx.lineWidth = Math.max(1, Math.round(px * 0.5));
        ctx.beginPath();
        ctx.arc(drawX + Math.round(drawW * 0.56), drawY + Math.round(drawH * 0.36), Math.round(drawW * 0.34) + pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Flaming blade arcs strictly originating from Ongekibou Rekka sticks on SLASH (Rekka-ken) / FINISHER
      if (mode === 'BATTLE' && (anim === 'SLASH' || anim === 'FINISHER')) {
        const shift = f % 2;
        ctx.fillStyle = '#F97316';
        ctx.fillRect(drawX + Math.round(drawW * (shift ? 0.04 : 0.08)), drawY + Math.round(drawH * 0.32), Math.max(3, px), Math.max(5, px * 2));
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(drawX + Math.round(drawW * (shift ? 0.86 : 0.82)), drawY + Math.round(drawH * 0.38), Math.max(3, px), Math.max(4, px * 1.5));
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(Math.round(width * 0.22), groundY - 3, Math.round(width * 0.56), 2);
      }

      const src = isDamageFlash ? hibikiCanvases.flash : hibikiCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      // Subtle armor & purple compound-eye reflection glint on IDLE
      if (anim === 'IDLE' && !isDamageFlash && (f === 1 || f === 2)) {
        const glintX = drawX + Math.round(drawW * 0.52);
        const glintY = drawY + Math.round(drawH * 0.26);
        ctx.fillStyle = '#E9D5FF';
        ctx.fillRect(glintX, glintY, Math.max(1, Math.round(px * 0.5)), Math.max(1, Math.round(px * 0.5)));
      }

      if (mode === 'BATTLE' && anim === 'VICTORY') {
        const sp = f % 2 === 0 ? -3 : 0;
        ctx.fillStyle = '#F97316';
        ctx.fillRect(drawX - 4, drawY + 6 + sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(drawX + drawW + 1, drawY + 3 - sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-KABUTO: Series-Accurate Kamen Rider Kabuto (PR-009)
  // Rider Form (8 poses) + Separate bulky dark-gray Masked Form Cast Off layer
  // Preserves Ex-Aid 64px pixel grid & leaves Hyper Kabuto (FINAL) untouched
  // =========================================================================
  if (char.id === 'PR-009' && formMode !== 'FINAL') {
    const isCastOffSkill = mode === 'BATTLE' && anim === 'SKILL';
    const pose: KabutoAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'CLOCK_UP'
            : anim === 'ATTACK' || anim === 'SLASH'
              ? 'ATTACK'
              : anim === 'SKILL'
                ? isCastOffSkill
                  ? f === 0
                    ? 'MASKED_FORM'
                    : f === 1
                      ? 'CAST_OFF'
                      : f === 2
                        ? 'CAST_OFF'
                        : 'PREP_123'
                  : 'PREP_123'
                : anim === 'FINISHER'
                  ? 'FINISHER'
                  : 'HURT';
    const kabutoCanvases = getKabutoAnimCanvases(pose);
    if (kabutoCanvases) {
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(kabutoCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(kabutoCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.4))
            : 0
          : anim === 'RUN' || anim === 'DASH'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.7))
              : 0
            : anim === 'FINISHER'
              ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
              : 0;
      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 4
              : 2
            : 0;
      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((kabutoCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Ground contact shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.34)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.72, Math.max(drawW * 0.6, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Layer 5 & 6: Clock Up crisp blue-white afterimages & speed trails (NO lightning/magic)
      if (mode === 'BATTLE' && (anim === 'DASH' || anim === 'RUN')) {
        const ghosts = anim === 'DASH' ? [0.22, 0.13, 0.07] : [0.1];
        ghosts.forEach((stepPct, gIdx) => {
          ctx.save();
          ctx.globalAlpha = anim === 'DASH' ? 0.34 - gIdx * 0.09 : 0.16;
          ctx.drawImage(
            kabutoCanvases.tint,
            drawX - Math.round(width * stepPct),
            drawY,
            drawW,
            drawH
          );
          ctx.restore();
        });
        if (anim === 'DASH') {
          const lineShift = (f % 2) * 3;
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(Math.max(0, drawX - 10), drawY + Math.round(drawH * 0.28) + lineShift, Math.round(width * 0.38), Math.max(1, Math.round(px * 0.5)));
          ctx.fillStyle = '#E0F2FE';
          ctx.fillRect(Math.max(0, drawX - 14), drawY + Math.round(drawH * 0.56) - lineShift, Math.round(width * 0.44), Math.max(1, Math.round(px * 0.5)));
        }
      }

      // Layer 1: Kabuto Character (Masked Form on Cast Off frame 0 -> Rider Form thereafter)
      const src = isDamageFlash ? kabutoCanvases.flash : kabutoCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      // Layer 4: Cast Off — bulky dark metallic gray armor plates separating outward from Masked Form
      if (isCastOffSkill && (f === 1 || f === 2)) {
        const spread = f === 1 ? 1 : 1.7;
        const cx = drawX + Math.round(drawW / 2);
        const cy = drawY + Math.round(drawH * 0.46);
        const pScale = Math.max(1, Math.round(unitScale * 1.15));
        const plateDefs: Array<{ key: keyof typeof KABUTO_CAST_OFF_PLATES; dx: number; dy: number }> = [
          { key: 'SHOULDER_L', dx: -Math.round(drawW * 0.42 * spread), dy: -Math.round(drawH * 0.14 * spread) },
          { key: 'SHOULDER_L', dx: Math.round(drawW * 0.34 * spread), dy: -Math.round(drawH * 0.12 * spread) },
          { key: 'CHEST_L', dx: -Math.round(drawW * 0.36 * spread), dy: Math.round(drawH * 0.08 * spread) },
          { key: 'HELMET_VISOR', dx: Math.round(drawW * 0.12 * spread), dy: -Math.round(drawH * 0.42 * spread) },
          { key: 'GAUNTLET', dx: Math.round(drawW * 0.44 * spread), dy: Math.round(drawH * 0.12 * spread) },
        ];
        ctx.save();
        ctx.globalAlpha = f === 1 ? 0.96 : 0.55;
        plateDefs.forEach((pd) => {
          const pc = getKabutoPlateCanvas(pd.key);
          if (!pc) return;
          ctx.drawImage(pc, cx + pd.dx, cy + pd.dy, pc.width * pScale, pc.height * pScale);
        });
        ctx.restore();
        if (f === 1) {
          // Crisp cyan-white separation ring pulse (no giant explosion)
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = Math.max(1, Math.round(px * 0.5));
          ctx.beginPath();
          ctx.ellipse(cx, cy, Math.round(drawW * 0.62), Math.round(drawH * 0.22), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Layer 2 & 3: Subtle blue helmet/eye glint on IDLE & Zecter energy accent on PREP_123
      if (!isDamageFlash && anim === 'IDLE' && (f === 1 || f === 2)) {
        const glintX = drawX + Math.round(drawW * 0.56);
        const glintY = drawY + Math.round(drawH * 0.25);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(glintX, glintY, Math.max(1, Math.round(px * 0.6)), Math.max(1, Math.round(px * 0.6)));
      }
      if (!isDamageFlash && isCastOffSkill && f === 3) {
        const bx = drawX + Math.round(drawW * 0.48);
        const by = drawY + Math.round(drawH * 0.62);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(bx - 2, by - 1, Math.max(4, px * 1.4), Math.max(2, px * 0.8));
      }

      // Layer 7: Controlled electric blue-white Rider Kick accent strictly on FINISHER
      if (mode === 'BATTLE' && anim === 'FINISHER') {
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(drawX + Math.round(drawW * 0.72), drawY + Math.round(drawH * 0.58), Math.max(3, px * 1.2), Math.max(3, px));
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(drawX + Math.round(drawW * 0.8), drawY + Math.round(drawH * 0.6), Math.max(2, px * 0.8), Math.max(2, px * 0.7));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-DENO: Series-Accurate Kamen Rider Den-O Sword Form (PR-014)
  // Matches Ex-Aid (PR-020) exact 64px pixel grid scale, outlines & timing
  // Leaves Ex-Aid and Den-O Liner Form (FINAL) untouched
  // =========================================================================
  if (char.id === 'PR-014' && formMode !== 'FINAL') {
    const pose: DenOAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DODGE'
            : anim === 'ATTACK' || anim === 'SLASH'
              ? 'ATTACK'
              : anim === 'SKILL'
                ? f < 2
                  ? 'PASS_SCAN'
                  : 'PREP'
                : anim === 'FINISHER'
                  ? 'FINISHER'
                  : 'HURT';
    const denOCanvases = getDenOAnimCanvases(pose);
    if (denOCanvases) {
      // Exact Ex-Aid uniform scale standard (64px grid height)
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(denOCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(denOCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 2))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;
      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;
      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((denOCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Crisp Ex-Aid-standard ground shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.74, Math.max(drawW * 0.62, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Dash afterimage ghost (matching Ex-Aid timing & opacity)
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(denOCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      // Red-Orange Den-O aura accents strictly on SKILL (Full Charge) / FINISHER / VICTORY
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY')) {
        const shift = f % 2;
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
        ctx.fillStyle = '#FB923C';
        ctx.fillRect(drawX - 2, Math.round(drawY + drawH * 0.24 - shift * 2), 2, Math.round(drawH * 0.38));
      }

      const src = isDamageFlash ? denOCanvases.flash : denOCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      // Subtle orange-red compound-eye glint on IDLE
      if (!isDamageFlash && anim === 'IDLE' && (f === 1 || f === 2)) {
        const glintX = drawX + Math.round(drawW * 0.52);
        const glintY = drawY + Math.round(drawH * 0.23);
        ctx.fillStyle = '#FED7AA';
        ctx.fillRect(glintX, glintY, Math.max(1, Math.round(px * 0.5)), Math.max(1, Math.round(px * 0.5)));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-KIVA: Series-Accurate Kamen Rider Kiva Form (PR-007)
  // Matches Ex-Aid (PR-020) exact 64px pixel grid scale, outlines & timing
  // Leaves Ex-Aid, Dark Kiva enemy, and Emperor Form (FINAL) untouched
  // =========================================================================
  if (char.id === 'PR-007' && formMode !== 'FINAL') {
    const isWakeUpSkill = mode === 'BATTLE' && anim === 'SKILL';
    const pose: KivaAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DODGE'
            : anim === 'ATTACK' || anim === 'SLASH'
              ? 'CLAW'
              : anim === 'SKILL'
                ? f < 2
                  ? 'WAKE_UP'
                  : 'UNSEAL'
                : anim === 'FINISHER'
                  ? 'FINISHER'
                  : 'HURT';
    const kivaCanvases = getKivaAnimCanvases(pose);
    if (kivaCanvases) {
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(kivaCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(kivaCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 2))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;
      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;
      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((kivaCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Ground contact shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.74, Math.max(drawW * 0.62, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Dark crimson/black afterimage on RUN / DASH
      if (mode === 'BATTLE' && (anim === 'DASH' || anim === 'RUN')) {
        ctx.save();
        ctx.globalAlpha = anim === 'DASH' ? 0.34 : 0.16;
        ctx.drawImage(
          kivaCanvases.tint,
          drawX - Math.round(width * (anim === 'DASH' ? 0.14 : 0.08)),
          drawY,
          drawW,
          drawH
        );
        ctx.restore();
      }

      // Layer 1: Kiva Character (Catena chains & Hell's Gate armor on right leg intact)
      const src = isDamageFlash ? kivaCanvases.flash : kivaCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      // Layer 2: Separating Catena chains during SKILL (Wake Up -> Hell's Gate unlock)
      if (isWakeUpSkill && f >= 2) {
        const chain = getKivaChainCanvas();
        if (chain) {
          const pScale = Math.max(1, Math.round(unitScale * 1.05));
          const spread = f === 2 ? 1 : 1.55;
          const cx = drawX + Math.round(drawW * 0.42);
          const cy = drawY + Math.round(drawH * 0.68);
          ctx.save();
          ctx.globalAlpha = f === 2 ? 0.95 : 0.55;
          ctx.drawImage(chain, cx - Math.round(14 * spread), cy - Math.round(4 * spread), chain.width * pScale, chain.height * pScale);
          ctx.drawImage(chain, cx + Math.round(10 * spread), cy + Math.round(4 * spread), chain.width * pScale, chain.height * pScale);
          ctx.restore();
        }
        // Subtle crimson Wake Up glow strictly on Hell's Gate right leg
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(drawX + Math.round(drawW * 0.2), drawY + Math.round(drawH * 0.72), Math.max(3, px * 1.1), Math.max(4, px * 1.4));
      }

      // Subtle golden-yellow compound-eye reflection glint on IDLE
      if (!isDamageFlash && anim === 'IDLE' && (f === 1 || f === 2)) {
        const glintX = drawX + Math.round(drawW * 0.56);
        const glintY = drawY + Math.round(drawH * 0.24);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(glintX, glintY, Math.max(1, Math.round(px * 0.5)), Math.max(1, Math.round(px * 0.5)));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-RYUKI: Authentic 8-Pose Animation Sprites for Kamen Rider Ryuki (PR-015)
  // Downsampled to match Kamen Rider Ex-Aid (PR-020) and Kuuga (PR-001) 64px pixel grid
  // =========================================================================
  if (char.id === 'PR-015' && formMode !== 'FINAL') {
    const pose: RyukiAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DASH'
            : anim === 'ATTACK'
              ? 'ATTACK'
              : anim === 'SLASH'
                ? 'SLASH'
                : anim === 'SKILL'
                  ? 'SKILL'
                  : anim === 'FINISHER'
                    ? 'FINISHER'
                    : 'HURT';
    const ryukiCanvases = getRyukiAnimCanvases(pose);
    if (ryukiCanvases) {
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(ryukiCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(ryukiCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 2))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;
      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;
      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((ryukiCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Ground shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.74, Math.max(drawW * 0.62, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Dash afterimage ghost
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(ryukiCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      // Crimson-Orange dragon aura for SKILL / FINISHER / VICTORY
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY')) {
        const shift = f % 2;
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
        ctx.fillStyle = '#FDBA74';
        ctx.fillRect(
          Math.round(drawX - 2),
          Math.round(drawY + drawH * 0.22 - shift * 3),
          2,
          Math.round(drawH * 0.42)
        );
        ctx.fillRect(
          Math.round(drawX + drawW),
          Math.round(drawY + drawH * 0.22 + shift * 3),
          2,
          Math.round(drawH * 0.42)
        );
      }

      const src = isDamageFlash ? ryukiCanvases.flash : ryukiCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      if (mode === 'BATTLE' && anim === 'VICTORY') {
        const sp = f % 2 === 0 ? -3 : 0;
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(drawX - 4, drawY + 4 + sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(drawX + drawW + 1, drawY + 2 - sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A-DRIVE: Authentic 8-Pose PNG Sprites for Kamen Rider Drive (PR-008)
  // Type Speed — native 64px IDLE scale matching Ex-Aid master standard
  // Fast, mechanical, grounded automotive motion (zero Ghost float)
  // =========================================================================
  if (char.id === 'PR-008' && formMode !== 'FINAL') {
    const poseKey = mode === 'FULL_BODY' ? 'drive_idle' : mapAnimStateToDrivePose(anim, f);
    const poseMeta = DRIVE_POSE_ASSETS[poseKey];
    const driveCanvases = getDrivePoseCanvases(poseKey);
    if (driveCanvases && poseMeta) {
      ctx.imageSmoothingEnabled = false;
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(driveCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(driveCanvases.height * unitScale));
      const maxWidthRatio = anim === 'ATTACK' || anim === 'SLASH' || anim === 'FINISHER' ? 0.94 : 0.88;
      if (drawW > width * maxWidthRatio) {
        const shrink = (width * maxWidthRatio) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const effScale = drawH / driveCanvases.height;
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));

      // Grounded automotive breathing & crisp mechanical recoil/acceleration offsets
      const bobY =
        anim === 'IDLE'
          ? f === 2
            ? -Math.max(1, Math.round(px * 0.4))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.7))
              : 0
            : anim === 'FINISHER'
              ? -Math.max(4, Math.round(height * 0.08)) + (f % 2 === 0 ? -2 : 1)
              : 0;

      const shiftX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(3, Math.round(px * 1.6))
            : -Math.max(1, Math.round(px * 0.6))
          : anim === 'ATTACK' && f >= 2
            ? f === 2
              ? -Math.max(2, Math.round(px * 0.9)) // crisp Door-Ju firing recoil
              : 0
            : anim === 'DASH'
              ? f % 2 === 0
                ? Math.max(3, Math.round(px * 1.2))
                : 1
              : anim === 'RUN'
                ? f % 2 === 0
                  ? Math.max(1, Math.round(px * 0.6))
                  : 0
                : 0;

      const pivotScreenX = Math.round(width / 2) + shiftX;
      const pivotScreenY = poseMeta.airborne
        ? Math.round(height * 0.50) + bobY
        : groundY + bobY;
      const drawX = Math.round(pivotScreenX - poseMeta.pivotX * effScale);
      const drawY = Math.round(pivotScreenY - poseMeta.pivotY * effScale);

      // Ground contact shadow (tight under boots when grounded, wider faint shadow during Speedrop)
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.28)' : 'rgba(0, 0, 0, 0.50)';
      const shadowW = Math.round(Math.min(width * 0.68, Math.max(drawW * 0.60, width * 0.34)));
      ctx.fillRect(
        Math.round(width / 2 - shadowW / 2),
        groundY - Math.max(2, Math.round(px * 0.7)),
        shadowW,
        Math.max(3, Math.round(px * 1.1))
      );

      const drawAnchoredVfx = (vfxKey: DriveVfxKey, alpha = 0.96, extraDx = 0, extraDy = 0) => {
        const vCanvas = getDriveVfxCanvas(vfxKey);
        const vMeta = DRIVE_VFX_ASSETS[vfxKey];
        if (!vCanvas || !vMeta) return;
        const vx = Math.round(pivotScreenX + (vMeta.anchorDx + extraDx) * effScale);
        const vy = Math.round(pivotScreenY + (vMeta.anchorDy + extraDy) * effScale);
        const vw = Math.max(2, Math.round(vMeta.width * effScale));
        const vh = Math.max(2, Math.round(vMeta.height * effScale));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(vCanvas, vx, vy, vw, vh);
        ctx.restore();
      };

      // Behind VFX: high-speed exhaust, tire marks, drift lines/smoke, Speedrop ring
      if (mode === 'BATTLE' && anim === 'RUN') {
        drawAnchoredVfx('vfx_run_tire_marks', 0.90, f % 2 === 0 ? -3 : 0, 0);
        drawAnchoredVfx('vfx_run_speed_trail', f % 2 === 0 ? 0.96 : 0.76, f % 2 === 0 ? -2 : 1, 0);
      }
      if (mode === 'BATTLE' && anim === 'DASH') {
        drawAnchoredVfx('vfx_drift_lines', 0.94, f % 2 === 0 ? -5 : -1, 0);
        drawAnchoredVfx('vfx_drift_dust', 0.88, f % 2 === 0 ? -3 : 0, 0);
        // Crimson high-speed afterimage
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(driveCanvases.tint, drawX - Math.round(width * 0.14), drawY, drawW, drawH);
        ctx.restore();
      }
      if (mode === 'BATTLE' && anim === 'DAMAGE') {
        drawAnchoredVfx('vfx_hurt_dust', 0.86, f % 2 === 0 ? -2 : 0, 0);
      }
      if (mode === 'BATTLE' && anim === 'FINISHER') {
        drawAnchoredVfx('vfx_speedrop_ring', 0.94, f % 2 === 0 ? -2 : 1, 0);
      }

      // Main crisp nearest-neighbor body sprite
      ctx.drawImage(driveCanvases.normal, drawX, drawY, drawW, drawH);

      // Front combat VFX
      if (mode === 'BATTLE' && anim === 'DAMAGE') {
        if (f % 2 === 0) {
          ctx.save();
          ctx.globalAlpha = 0.48;
          ctx.drawImage(driveCanvases.flash, drawX, drawY, drawW, drawH);
          ctx.restore();
        }
        drawAnchoredVfx('vfx_hurt_impact', 0.96, 0, f % 2 === 0 ? -1 : 1);
      }
      if (mode === 'BATTLE' && (anim === 'SLASH' || (anim === 'ATTACK' && f < 2))) {
        drawAnchoredVfx('vfx_handle_ken_arc', f === 1 ? 1 : 0.82, f === 1 ? 2 : 0, 0);
      }
      if (mode === 'BATTLE' && anim === 'ATTACK' && f >= 2) {
        drawAnchoredVfx('vfx_door_ju_muzzle', f === 2 ? 1 : 0.72, f === 3 ? 6 : 0, 0);
      }
      if (mode === 'BATTLE' && anim === 'SKILL') {
        drawAnchoredVfx('vfx_koukan_ring', f % 2 === 0 ? 0.98 : 0.80, 0, f % 2 === 0 ? -1 : 1);
        drawAnchoredVfx('vfx_koukan_tire', 1, 0, f % 2 === 0 ? -2 : 1);
      }
      if (mode === 'BATTLE' && anim === 'FINISHER') {
        drawAnchoredVfx('vfx_speedrop_tire', 1, f % 2 === 0 ? 1 : -1, 0);
      }

      return;
    }
  }

  // =========================================================================
  // PATH A0: Authentic 8-Pose PNG Sprites for Kamen Rider Ghost (PR-018)
  // Ore Damashii — native 64px IDLE scale matching Ex-Aid master standard
  // =========================================================================
  if (char.id === 'PR-018' && formMode !== 'FINAL') {
    const poseKey = mode === 'FULL_BODY' ? 'ghost_idle' : mapAnimStateToGhostPose(anim, f);
    const poseMeta = GHOST_COMBAT_POSE_ASSETS[poseKey];
    const ghostCanvases = getGhostPoseCanvases(poseKey);
    if (ghostCanvases && poseMeta) {
      ctx.imageSmoothingEnabled = false;
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(ghostCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(ghostCanvases.height * unitScale));
      // Keep Ghost body proportionally scaled when weapon/kick extends width
      const maxWidthRatio = anim === 'ATTACK' || anim === 'SLASH' || anim === 'FINISHER' ? 0.96 : 0.90;
      if (drawW > width * maxWidthRatio) {
        const shrink = (width * maxWidthRatio) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const effScale = drawH / ghostCanvases.height;
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));

      // Restrained supernatural spectral float (no exaggerated bouncing)
      const idleFloatOffsets = [0, -1, -2, -1];
      const bobY =
        anim === 'IDLE'
          ? Math.round(idleFloatOffsets[f % 4] * Math.max(1, px * 0.6))
          : anim === 'RUN' || anim === 'DASH'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.9))
              : 0
            : anim === 'FINISHER'
              ? -Math.max(4, Math.round(height * 0.08)) + (f % 2 === 0 ? -2 : 1)
              : anim === 'VICTORY'
                ? f % 2 === 0
                  ? -Math.max(1, Math.round(px * 0.8))
                  : 0
                : 0;

      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;

      const pivotScreenX = Math.round(width / 2) + shakeX;
      const pivotScreenY = poseMeta.airborne
        ? Math.round(height * 0.50) + bobY
        : groundY + bobY;
      const drawX = Math.round(pivotScreenX - poseMeta.pivotX * effScale);
      const drawY = Math.round(pivotScreenY - poseMeta.pivotY * effScale);

      // Subtle dark ground shadow anchored under Ghost (dimmed while floating/kicking)
      ctx.fillStyle =
        anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.28)' : anim === 'IDLE' ? 'rgba(0, 0, 0, 0.44)' : 'rgba(0, 0, 0, 0.50)';
      const shadowW = Math.round(Math.min(width * 0.66, Math.max(drawW * 0.58, width * 0.34)));
      ctx.fillRect(
        Math.round(width / 2 - shadowW / 2),
        groundY - Math.max(2, Math.round(px * 0.7)),
        shadowW,
        Math.max(3, Math.round(px * 1.1))
      );

      // Helper for anchored transparent VFX layers
      const drawAnchoredVfx = (vfxKey: GhostVfxKey, alpha = 0.92, extraDx = 0, extraDy = 0) => {
        const vCanvas = getGhostVfxCanvas(vfxKey);
        const vMeta = GHOST_VFX_ASSETS[vfxKey];
        if (!vCanvas || !vMeta) return;
        const vx = Math.round(pivotScreenX + (vMeta.anchorDx + extraDx) * effScale);
        const vy = Math.round(pivotScreenY + (vMeta.anchorDy + extraDy) * effScale);
        const vw = Math.max(2, Math.round(vMeta.width * effScale));
        const vh = Math.max(2, Math.round(vMeta.height * effScale));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(vCanvas, vx, vy, vw, vh);
        ctx.restore();
      };

      // Subtle spiritual orange particles around idle/prep stance
      if (mode === 'BATTLE' && (anim === 'IDLE' || anim === 'SKILL' || anim === 'VICTORY')) {
        const pt = Math.max(2, Math.round(px * 0.9));
        const floatShift = f * Math.max(1, Math.round(px * 0.9));
        ctx.save();
        ctx.globalAlpha = anim === 'SKILL' ? 0.85 : 0.45;
        ctx.fillStyle = '#FB923C';
        ctx.fillRect(drawX - Math.round(px * 1.5), groundY - Math.round(height * 0.24) - floatShift, pt, pt);
        ctx.fillStyle = '#FDBA74';
        ctx.fillRect(drawX + drawW + Math.round(px * 0.8), groundY - Math.round(height * 0.46) - ((floatShift + 2) % 6), pt, pt);
        ctx.restore();
      }

      // Spectral Dash / Run afterimage
      if (mode === 'BATTLE' && (anim === 'RUN' || anim === 'DASH')) {
        drawAnchoredVfx('vfx_dash_afterimage', anim === 'DASH' ? 0.72 : 0.48, f % 2 === 0 ? -4 : -1, 0);
        if (anim === 'DASH') {
          ctx.save();
          ctx.globalAlpha = 0.26;
          ctx.drawImage(ghostCanvases.tint, drawX - Math.round(width * 0.14), drawY, drawW, drawH);
          ctx.restore();
        }
      }

      // Back VFX for Finisher Kick
      if (mode === 'BATTLE' && anim === 'FINISHER') {
        drawAnchoredVfx('vfx_kick_flame_sheet1', 0.94, f % 2 === 0 ? 1 : -1, 0);
      }

      // Main crisp nearest-neighbor body sprite
      ctx.drawImage(ghostCanvases.normal, drawX, drawY, drawW, drawH);

      // Hit-flash tint on DAMAGE
      if (anim === 'DAMAGE') {
        if (f % 2 === 0) {
          ctx.save();
          ctx.globalAlpha = 0.45;
          ctx.drawImage(ghostCanvases.flash, drawX, drawY, drawW, drawH);
          ctx.restore();
        }
        if (mode === 'BATTLE') {
          drawAnchoredVfx('vfx_hurt_spikes', 0.92);
        }
      }

      // Front combat VFX matched cleanly to Gan Gun Saber Blade/Gun & Ghost Driver prep
      if (mode === 'BATTLE' && anim === 'ATTACK' && f >= 1) {
        drawAnchoredVfx('vfx_blade_slash', f === 2 ? 0.98 : 0.72);
      }
      if (mode === 'BATTLE' && anim === 'SLASH') {
        if (f < 2) {
          drawAnchoredVfx('vfx_blade_slash', f === 1 ? 0.96 : 0.65);
        } else {
          drawAnchoredVfx('vfx_gun_muzzle', 0.98);
          drawAnchoredVfx('vfx_gun_projectile', 0.98, f === 3 ? 10 : 2, 0);
        }
      }
      if (mode === 'BATTLE' && anim === 'SKILL') {
        drawAnchoredVfx('vfx_prep_rings', f % 2 === 0 ? 0.96 : 0.78, 0, f % 2 === 0 ? -1 : 1);
      }

      return;
    }
  }

  // =========================================================================
  // PATH A1: Authentic 8-Pose Animation Sprites for Kamen Rider Ex-Aid (PR-020)
  // =========================================================================
  if (char.id === 'PR-020') {
    const pose: ExAidAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN' || anim === 'DASH'
          ? 'RUN'
          : anim === 'ATTACK'
            ? f < 2
              ? 'PUNCH'
              : 'HAMMER'
            : anim === 'SLASH'
              ? 'BLADE'
              : anim === 'SKILL'
                ? 'PREP'
                : anim === 'FINISHER'
                  ? 'FINISHER'
                  : 'HURT';

    const exAidCanvases = getExAidAnimCanvases(pose);
    if (exAidCanvases) {
      // Scale uniformly relative to IDLE height (64 grid units)
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(exAidCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(exAidCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }

      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 2))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;

      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? (f % 2 === 0 ? 3 : 1)
            : 0;

      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((exAidCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Ground shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.74, Math.max(drawW * 0.62, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Dash afterimage ghost
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(exAidCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      // Back aura for SKILL / FINISHER / VICTORY
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY')) {
        const shift = f % 2;
        ctx.fillStyle = '#EC4899';
        ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
        ctx.fillStyle = '#A3E635';
        ctx.fillRect(Math.round(drawX - 2), Math.round(drawY + drawH * 0.22 - shift * 3), 2, Math.round(drawH * 0.42));
        ctx.fillRect(Math.round(drawX + drawW), Math.round(drawY + drawH * 0.22 + shift * 3), 2, Math.round(drawH * 0.42));
      }

      const src = isDamageFlash ? exAidCanvases.flash : exAidCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      if (mode === 'BATTLE' && anim === 'VICTORY') {
        const sp = f % 2 === 0 ? -3 : 0;
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(drawX - 4, drawY + 4 + sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
        ctx.fillStyle = '#EC4899';
        ctx.fillRect(drawX + drawW + 1, drawY + 2 - sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-W: Crisp Series-Accurate CycloneJoker Sprites (PR-016, IMG_3385)
  // =========================================================================
  if (char.id === 'PR-016' && formMode !== 'FINAL') {
    const cjIdx =
      mode === 'FULL_BODY' || anim === 'IDLE'
        ? W_CJ_POSE.IDLE
        : anim === 'VICTORY'
          ? W_CJ_POSE.VICTORY_POINT
          : anim === 'RUN'
            ? f % 2 === 0
              ? W_CJ_POSE.RUN
              : W_CJ_POSE.JUMP_LAUNCH
            : anim === 'DASH'
              ? W_CJ_POSE.AIR_CHARGE
              : anim === 'ATTACK'
                ? f < 2
                  ? W_CJ_POSE.GUARD_STANCE
                  : W_CJ_POSE.SIDE_KICK
                : anim === 'SLASH'
                  ? W_CJ_POSE.SIDE_KICK
                  : anim === 'SKILL'
                    ? f < 2
                      ? W_CJ_POSE.DRIVER_RING
                      : W_CJ_POSE.CROUCH_WIND
                    : anim === 'FINISHER'
                      ? f < 2
                        ? W_CJ_POSE.KICK_DIVE_1
                        : W_CJ_POSE.KICK_DIVE_2
                      : W_CJ_POSE.RECOVER_KNEEL;

    const cjEntry = getWCjBattleFrame(cjIdx);
    if (cjEntry) {
      ctx.imageSmoothingEnabled = false;
      const maxH = Math.round(height * (mode === 'FULL_BODY' ? 0.90 : 0.86));
      const maxW = Math.round(
        width * (anim === 'ATTACK' || anim === 'SLASH' || anim === 'FINISHER' ? 0.96 : 0.90)
      );
      const scaleFit = Math.min(maxW / cjEntry.width, maxH / cjEntry.height);
      const drawW = Math.max(12, Math.round(cjEntry.width * scaleFit));
      const drawH = Math.max(12, Math.round(cjEntry.height * scaleFit));
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));

      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(1, Math.round(px * 0.9))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;

      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;

      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const drawY = Math.max(1, groundY - drawH + bobY);

      // Ground shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.28)' : 'rgba(0, 0, 0, 0.48)';
      const shadowW = Math.round(Math.min(width * 0.72, Math.max(drawW * 0.56, width * 0.34)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.15))
      );

      // Dual Cyclone (green left) / Joker (purple right) dash afterimage ghost
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(cjEntry.tintGreen, drawX - Math.round(width * 0.14), drawY, drawW, drawH);
        ctx.globalAlpha = 0.22;
        ctx.drawImage(cjEntry.tintPurple, drawX - Math.round(width * 0.06), drawY, drawW, drawH);
        ctx.restore();
      }

      // Subtle green/purple pixel accents on Skill / Finisher / Victory
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY')) {
        const shift = f % 2;
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(Math.round(width * 0.18), groundY - 3, Math.round(width * 0.30), 2);
        ctx.fillRect(Math.max(0, drawX - 2), Math.round(drawY + drawH * 0.22 - shift * 3), 2, Math.round(drawH * 0.40));
        ctx.fillStyle = '#A855F7';
        ctx.fillRect(Math.round(width * 0.52), groundY - 3, Math.round(width * 0.30), 2);
        ctx.fillRect(Math.min(width - 2, drawX + drawW), Math.round(drawY + drawH * 0.22 + shift * 3), 2, Math.round(drawH * 0.40));
      }

      ctx.drawImage(isDamageFlash ? cjEntry.flash : cjEntry.normal, drawX, drawY, drawW, drawH);
      return;
    }

    const pose: WAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE'
        ? 'IDLE'
        : anim === 'VICTORY'
          ? 'GUARD'
          : anim === 'RUN'
            ? 'RUN'
            : anim === 'DASH'
              ? 'DODGE'
              : anim === 'ATTACK'
                ? f < 2
                  ? 'ATTACK'
                  : 'KICK'
                : anim === 'SLASH'
                  ? 'KICK'
                  : anim === 'SKILL'
                    ? f < 2
                      ? 'MEMORY_CHANGE'
                      : 'SKILL'
                    : anim === 'FINISHER'
                      ? 'FINISHER'
                      : 'HURT';

    const wCanvases = getWAnimCanvases(pose);
    if (wCanvases) {
      // Exact Ex-Aid 64px uniform scale
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(wCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(wCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }

      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(1, Math.round(px * 1.1))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;

      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? (f % 2 === 0 ? 3 : 1)
            : 0;

      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((wCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      // Ground shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.30)' : 'rgba(0, 0, 0, 0.50)';
      const shadowW = Math.round(Math.min(width * 0.74, Math.max(drawW * 0.62, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Dash green/purple wind afterimage ghost
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(wCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      // Dual Cyclone green (left) / Joker purple (right) pixel aura
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY')) {
        const shift = f % 2;
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(Math.round(width * 0.18), groundY - 3, Math.round(width * 0.32), 2);
        ctx.fillRect(Math.round(drawX - 2), Math.round(drawY + drawH * 0.20 - shift * 3), 2, Math.round(drawH * 0.44));
        ctx.fillStyle = '#A855F7';
        ctx.fillRect(Math.round(width * 0.50), groundY - 3, Math.round(width * 0.32), 2);
        ctx.fillRect(Math.round(drawX + drawW), Math.round(drawY + drawH * 0.20 + shift * 3), 2, Math.round(drawH * 0.44));
      }

      const src = isDamageFlash ? wCanvases.flash : wCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      if (mode === 'BATTLE' && anim === 'VICTORY') {
        const sp = f % 2 === 0 ? -3 : 0;
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(drawX - 4, drawY + 4 + sp, Math.max(3, px * 1.3), Math.max(3, px * 1.3));
        ctx.fillStyle = '#C084FC';
        ctx.fillRect(drawX + drawW + 1, drawY + 2 - sp, Math.max(3, px * 1.3), Math.max(3, px * 1.3));
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-WZ: Clean Flame Style Sprites for Kamen Rider Wizard (PR-017)
  // =========================================================================
  if (char.id === 'PR-017' && formMode !== 'FINAL') {
    const pose: WizardAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DODGE'
            : anim === 'ATTACK'
              ? f < 2
                ? 'ATTACK'
                : 'KICK'
              : anim === 'SLASH'
                ? 'KICK'
                : anim === 'SKILL'
                  ? f < 2
                    ? 'GUARD'
                    : 'SKILL'
                  : anim === 'FINISHER'
                    ? 'FINISHER'
                    : 'HURT';

    const wzCanvases = getWizardAnimCanvases(pose);
    if (wzCanvases) {
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(wzCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(wzCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }

      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.4))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'FINISHER'
              ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
              : 0;

      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? (f % 2 === 0 ? 3 : 1)
            : 0;

      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((wzCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.28)' : 'rgba(0, 0, 0, 0.48)';
      const shadowW = Math.round(Math.min(width * 0.72, Math.max(drawW * 0.6, width * 0.34)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(wzCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      // Separate Flame Style crimson/gold ground magic pulse for SKILL / FINISHER / VICTORY
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY')) {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(Math.round(width * 0.18), groundY - 3, Math.round(width * 0.64), 2);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(Math.round(width * 0.28), groundY - 4, Math.round(width * 0.44), 1);
      }

      const src = isDamageFlash ? wzCanvases.flash : wzCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);
      return;
    }
  }

  // =========================================================================
  // PATH A1-FZ: Crisp 128px Base States Sprites for Kamen Rider Fourze (PR-010)
  // Extracted directly from IMG_3323 (Base 24f) & IMG_3326 (Finisher 24f).
  // NEVER mirror/flipX — Rocket = Right Arm, Drill = Left Leg.
  // =========================================================================
  if (char.id === 'PR-010' && formMode !== 'FINAL') {
    const fzKey = mode === 'FULL_BODY' ? 'B01' : mapAnimStateToFourzeFrame(anim, f);
    const fzMeta = FOURZE_ALL_FRAMES[fzKey];
    const fzHi = getFourzeFrameCanvases(fzKey);
    if (fzHi && fzMeta) {
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.86)) / FOURZE_SPRITE_BASE_HEIGHT;
      let drawW = Math.max(12, Math.round(fzHi.width * unitScale));
      let drawH = Math.max(12, Math.round(fzHi.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }

      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const isAir = fzMeta.airborne && mode === 'BATTLE';
      const bobY =
        mode === 'FULL_BODY'
          ? 0
          : anim === 'IDLE'
            ? f === 1 || f === 2
              ? -Math.max(1, Math.round(px * 0.4))
              : 0
            : anim === 'RUN'
              ? f % 2 === 0
                ? -Math.max(1, Math.round(px * 0.8))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(4, Math.round(height * 0.08)) + (f % 2 === 0 ? -2 : 1)
                : 0;

      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0 ? 3 : 1
            : 0;

      const scaleXRatio = drawW / fzMeta.width;
      const scaleYRatio = drawH / fzMeta.height;
      const anchorX = Math.round(width / 2) + shakeX;
      const drawX = Math.round(anchorX - fzMeta.pivotX * scaleXRatio);
      const drawY = isAir
        ? Math.round(height * 0.48 - fzMeta.pivotY * scaleYRatio) + bobY
        : Math.round(groundY - fzMeta.pivotY * scaleYRatio) + bobY;

      // Ground contact shadow (shrinks while airborne)
      ctx.fillStyle = isAir ? 'rgba(0, 0, 0, 0.24)' : 'rgba(0, 0, 0, 0.48)';
      const shadowW = Math.round(
        Math.min(width * 0.72, Math.max(drawW * (isAir ? 0.46 : 0.64), width * 0.30))
      );
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.7)),
        shadowW,
        Math.max(3, Math.round(px * 1.1))
      );

      // Clean cyan astro afterimage on DASH
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.26;
        ctx.drawImage(fzHi.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      // Draw crisp nearest-neighbor PNG frame
      ctx.imageSmoothingEnabled = false;
      const src = isDamageFlash ? fzHi.flash : fzHi.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      // Subtle orange pixel nozzle burst on Rocket Punch / Finisher preview
      if (mode === 'BATTLE' && (fzKey === 'B12' || fzKey === 'F17' || fzKey === 'F18') && fzMeta.rocketNozzleAnchor) {
        const nx = drawX + Math.round(drawW * fzMeta.rocketNozzleAnchor[0]);
        const ny = drawY + Math.round(drawH * fzMeta.rocketNozzleAnchor[1]);
        const fl = f % 2 === 0 ? 1 : 0.72;
        const p = Math.max(2, Math.round(px * 1.2));
        ctx.fillStyle = '#F97316';
        ctx.fillRect(nx - Math.round(p * 4 * fl), ny - Math.round(p * 1.2), Math.round(p * 4 * fl), Math.round(p * 2.4));
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(nx - Math.round(p * 2.5 * fl), ny - Math.round(p * 0.7), Math.round(p * 2.5 * fl), Math.round(p * 1.4));
      }
      return;
    }

    // Legacy 64px matrix fallback only while crisp PNGs are decoding
    const pose: FourzeAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DODGE'
            : anim === 'ATTACK'
              ? 'ATTACK'
              : anim === 'SLASH'
                ? 'SLASH'
                : anim === 'SKILL'
                  ? 'SKILL'
                  : anim === 'FINISHER'
                    ? 'FINISHER'
                    : 'HURT';
    const fzCanvases = getFourzeAnimCanvases(pose);
    if (fzCanvases) {
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(fzCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(fzCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const drawX = Math.round((width - drawW) / 2);
      const gapOffset = Math.round((fzCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset;
      ctx.drawImage(isDamageFlash ? fzCanvases.flash : fzCanvases.normal, drawX, drawY, drawW, drawH);
      return;
    }
  }

  // =========================================================================
  // PATH A1-GM: Clean Orange Arms Sprites for Kamen Rider Gaim (PR-012)
  // =========================================================================
  if (char.id === 'PR-012' && formMode !== 'FINAL') {
    const pose: GaimAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DODGE'
            : anim === 'ATTACK'
              ? f < 2
                ? 'MUSOU_SABER'
                : 'DAIDAIMARU'
              : anim === 'SLASH'
                ? 'DAIDAIMARU'
                : anim === 'SKILL'
                  ? 'NAGINATA'
                  : anim === 'FINISHER'
                    ? 'BURAI_KICK'
                    : 'HURT';

    const gmCanvases = getGaimAnimCanvases(pose);
    if (gmCanvases) {
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(gmCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(gmCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }

      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'FINISHER'
              ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
              : 0;

      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? (f % 2 === 0 ? 3 : 1)
            : 0;

      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((gmCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset + bobY;

      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.28)' : 'rgba(0, 0, 0, 0.48)';
      const shadowW = Math.round(Math.min(width * 0.72, Math.max(drawW * 0.6, width * 0.34)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(gmCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      const src = isDamageFlash ? gmCanvases.flash : gmCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      // Independent Orange Slice Disc FX on FINISHER battle preview
      if (mode === 'BATTLE' && anim === 'FINISHER') {
        const discCanvas = getGaimFxCanvas('ORANGE_SLICE_DISC');
        if (discCanvas) {
          const dw = Math.round(drawW * 0.42);
          ctx.drawImage(discCanvas, drawX + drawW - Math.round(dw * 0.45), drawY + Math.round(drawH * 0.34), dw, dw);
        }
      }
      return;
    }
  }

  // =========================================================================
  // PATH A1-ZO: Crisp 128px PNG Sprites for Kamen Rider Zi-O Base Form (PR-003)
  // Normalized to Ex-Aid gameplay scale with clean restrained retro accents
  // =========================================================================
  if (char.id === 'PR-003' && formMode !== 'FINAL') {
    const poseKey = mode === 'FULL_BODY' ? 'zio_idle' : mapAnimStateToZioPose(anim, f);
    const poseMeta = ZIO_ALL_POSE_ASSETS[poseKey];
    const zioPngCanvases = getZioPoseCanvases(poseKey);

    if (zioPngCanvases && poseMeta) {
      ctx.imageSmoothingEnabled = false;
      const unitScale =
        (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / ZIO_SPRITE_BASE_HEIGHT;
      let drawW = Math.max(12, Math.round(zioPngCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(zioPngCanvases.height * unitScale));
      const maxWidthRatio = anim === 'SLASH' || anim === 'ATTACK' || anim === 'FINISHER' ? 0.96 : 0.92;
      if (drawW > width * maxWidthRatio) {
        const shrink = (width * maxWidthRatio) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const effScale = drawH / zioPngCanvases.height;
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));

      const bobY =
        anim === 'IDLE' || anim === 'VICTORY'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.35))
            : 0
          : anim === 'RUN'
            ? f === 0 || f === 2
              ? -Math.max(1, Math.round(px * 0.95))
              : Math.max(0, Math.round(px * 0.2))
            : anim === 'DASH'
              ? f % 2 === 0
                ? -Math.max(1, Math.round(px * 0.7))
                : 0
              : anim === 'SKILL'
                ? f === 1 || f === 2
                  ? -Math.max(1, Math.round(px * 0.45))
                  : 0
                : anim === 'FINISHER'
                  ? -Math.max(4, Math.round(height * 0.08)) + (f % 2 === 0 ? -1 : 1)
                  : 0;

      const tiltRad =
        mode === 'BATTLE' && anim === 'RUN'
          ? f % 2 === 0
            ? 0.04
            : 0.08
          : mode === 'BATTLE' && anim === 'DASH'
            ? 0.1
            : mode === 'BATTLE' && anim === 'DAMAGE'
              ? -0.08
              : 0;

      const shiftX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : -Math.max(1, Math.round(px * 0.5))
          : anim === 'ATTACK' || anim === 'SLASH'
            ? f === 0
              ? -Math.max(1, Math.round(px * 0.6))
              : f === 1
                ? Math.max(2, Math.round(px * 1.5))
                : f === 2
                  ? Math.max(1, Math.round(px * 0.9))
                  : 0
            : anim === 'DASH'
              ? f % 2 === 0
                ? Math.max(2, Math.round(px * 1.1))
                : Math.max(1, Math.round(px * 0.5))
              : 0;

      const pivotScreenX = Math.round(width / 2) + shiftX;
      const pivotScreenY = poseMeta.airborne
        ? Math.round(height * 0.5) + bobY
        : groundY + bobY;
      const drawX = Math.round(pivotScreenX - poseMeta.pivotX * effScale);
      const drawY = Math.round(pivotScreenY - poseMeta.pivotY * effScale);

      // Clean ground contact shadow
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.25)' : 'rgba(0, 0, 0, 0.45)';
      const shadowW = Math.round(Math.min(width * 0.66, Math.max(drawW * 0.58, width * 0.3)));
      ctx.fillRect(
        Math.round(width / 2 - shadowW / 2),
        groundY - Math.max(2, Math.round(px * 0.65)),
        shadowW,
        Math.max(2, Math.round(px * 1.0))
      );

      // Restrained procedural clock ring for SKILL / FINISHER (Ex-Aid clarity)
      const drawMinimalClockRing = (
        cx: number,
        cy: number,
        radius: number,
        rotRad: number,
        alpha: number
      ) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rotRad);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#EC4899';
        ctx.lineWidth = Math.max(1, Math.round(px * 0.9));
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = Math.max(1, Math.round(px * 0.45));
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.82, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const r0 = radius * (i % 3 === 0 ? 0.72 : 0.78);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
          ctx.lineTo(Math.cos(a) * radius * 0.94, Math.sin(a) * radius * 0.94);
          ctx.stroke();
        }
        ctx.restore();
      };

      // Subtle magenta afterimage for DASH only
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.drawImage(
          zioPngCanvases.tint,
          drawX - Math.round(width * 0.12),
          drawY,
          drawW,
          drawH
        );
        ctx.restore();
      }

      if (mode === 'BATTLE' && anim === 'SKILL') {
        drawMinimalClockRing(
          pivotScreenX,
          pivotScreenY - Math.round(drawH * 0.48),
          Math.round(drawH * 0.46),
          f * (Math.PI / 6),
          0.55
        );
      }
      if (mode === 'BATTLE' && anim === 'FINISHER') {
        drawMinimalClockRing(
          pivotScreenX,
          pivotScreenY - Math.round(drawH * 0.04),
          Math.round(drawH * 0.54),
          f * (Math.PI / 4),
          0.65
        );
      }

      // Draw crisp Zi-O body sprite
      ctx.save();
      if (tiltRad !== 0) {
        ctx.translate(pivotScreenX, pivotScreenY);
        ctx.rotate(tiltRad);
        ctx.translate(-pivotScreenX, -pivotScreenY);
      }
      const isHitFlash = mode === 'BATTLE' && (anim === 'ATTACK' || anim === 'SLASH') && f === 1;
      const bodySrc = isDamageFlash ? zioPngCanvases.flash : zioPngCanvases.normal;
      ctx.drawImage(bodySrc, drawX, drawY, drawW, drawH);
      if (isHitFlash) {
        ctx.globalAlpha = 0.25;
        ctx.drawImage(zioPngCanvases.flash, drawX, drawY, drawW, drawH);
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      return;
    }

    // Immediate pre-load fallback to legacy matrix until PNGs finish decoding
    const fallbackPose: ZioAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DODGE'
            : anim === 'ATTACK' || anim === 'SLASH'
              ? 'KEN_MODE'
              : anim === 'SKILL'
                ? 'SKILL'
                : anim === 'FINISHER'
                  ? 'TIME_BREAK'
                  : 'HURT';
    const zoCanvases = getZioAnimCanvases(fallbackPose);
    if (zoCanvases) {
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(zoCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(zoCanvases.height * unitScale));
      if (drawW > width * 0.94) {
        const shrink = (width * 0.94) / drawW;
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }
      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const drawX = Math.round((width - drawW) / 2);
      const gapOffset = Math.round((zoCanvases.bottomGapPx || 0) * unitScale);
      const drawY = groundY - drawH - gapOffset;
      ctx.drawImage(isDamageFlash ? zoCanvases.flash : zoCanvases.normal, drawX, drawY, drawW, drawH);
      return;
    }
  }

  // =========================================================================
  // PATH A2: Authentic 8-Pose Animation Sprites for Kamen Rider Zeztz (PR-L01)
  // =========================================================================
  if (char.id === 'PR-L01') {
    const pose: ZeztzAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DASH'
            : anim === 'ATTACK'
              ? f < 2
                ? 'PUNCH'
                : 'SLASH'
              : anim === 'SLASH'
                ? 'SLASH'
                : anim === 'SKILL'
                  ? 'PREP'
                  : anim === 'FINISHER'
                    ? 'FINISHER'
                    : 'HURT';

    const zeztzCanvases = getZeztzAnimCanvases(pose);
    if (zeztzCanvases) {
      // Scale uniformly relative to Ex-Aid's 64-px IDLE reference height
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(zeztzCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(zeztzCanvases.height * unitScale));
      // Clamp if wide pose slightly exceeds canvas bounds
      const maxW = width * 0.94;
      const maxH = height * 0.94;
      if (drawW > maxW || drawH > maxH) {
        const shrink = Math.min(maxW / drawW, maxH / drawH);
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }

      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 2))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;

      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? (f % 2 === 0 ? 3 : 1)
            : 0;

      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((zeztzCanvases.bottomGapPx || 0) * unitScale);
      const drawY = Math.max(1, groundY - drawH - gapOffset + bobY);

      // Ground shadow (identical proportion to Ex-Aid & Build)
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.74, Math.max(drawW * 0.62, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Back aura / Over-Vanish Final Form aura
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY' || formDef)) {
        const shift = f % 2;
        ctx.fillStyle = effAura;
        ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
        if (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY') {
          ctx.fillStyle = '#F43F5E';
          ctx.fillRect(Math.max(0, drawX - 2), Math.round(drawY + drawH * 0.22 - shift * 3), 2, Math.round(drawH * 0.42));
          ctx.fillStyle = '#2DD4BF';
          ctx.fillRect(Math.min(width - 2, drawX + drawW), Math.round(drawY + drawH * 0.22 + shift * 3), 2, Math.round(drawH * 0.42));
        }
      }

      // Dash cyan afterimage ghost
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(zeztzCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      const src = isDamageFlash ? zeztzCanvases.flash : zeztzCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      // Extra kinetic spark accents on Zeztz Finisher & Victory
      if (mode === 'BATTLE') {
        if (anim === 'FINISHER') {
          const kx = Math.min(width - 5, drawX + drawW - Math.round(px * 3));
          const ky = Math.min(height - 4, drawY + drawH - Math.round(px * 3));
          ctx.fillStyle = f % 2 === 0 ? '#FFFFFF' : '#F43F5E';
          ctx.fillRect(kx, ky - 6, px + 1, px + 1);
          ctx.fillStyle = '#2DD4BF';
          ctx.fillRect(kx - 10, ky - 12, px, px);
        } else if (anim === 'VICTORY') {
          const sp = f % 2 === 0 ? -3 : 0;
          ctx.fillStyle = formDef ? effCrest : '#FDE047';
          ctx.fillRect(Math.max(1, drawX - 4), Math.max(2, drawY + 4 + sp), Math.max(3, px * 1.4), Math.max(3, px * 1.4));
          ctx.fillStyle = '#2DD4BF';
          ctx.fillRect(Math.min(width - 6, drawX + drawW + 1), Math.max(2, drawY + 2 - sp), Math.max(3, px * 1.4), Math.max(3, px * 1.4));
        }
      }
      return;
    }
  }

  // =========================================================================
  // PATH A3: Crisp Ex-Aid-Scale 10-Pose Sprites for Kamen Rider Build (PR-019)
  // =========================================================================
  if (char.id === 'PR-019' && formMode !== 'FINAL') {
    const pose: BuildAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DASH'
            : anim === 'ATTACK'
              ? 'PUNCH'
              : anim === 'SLASH'
                ? f < 2
                  ? 'SLASH_1'
                  : f < 4
                    ? 'SLASH_2'
                    : 'SLASH_3'
                : anim === 'SKILL'
                  ? 'PREP'
                  : anim === 'FINISHER'
                    ? 'FINISHER'
                    : 'HURT';

    const buildCanvases = getBuildAnimCanvases(pose);
    if (buildCanvases) {
      // Scale uniformly relative to Ex-Aid's 64-px IDLE reference height
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(buildCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(buildCanvases.height * unitScale));
      const maxW = width * 0.94;
      const maxH = height * 0.94;
      if (drawW > maxW || drawH > maxH) {
        const shrink = Math.min(maxW / drawW, maxH / drawH);
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }

      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 2))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;

      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? (f % 2 === 0 ? 3 : 1)
            : 0;

      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((buildCanvases.bottomGapPx || 0) * unitScale);
      const drawY = Math.max(1, groundY - drawH - gapOffset + bobY);

      // Ground shadow (identical proportion to Ex-Aid)
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.74, Math.max(drawW * 0.62, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // Blue/Red aura bar & pixel vortex trail on FINISHER / SKILL / VICTORY
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'FINISHER' || anim === 'VICTORY')) {
        const shift = f % 2;
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(Math.round(drawX - 2), Math.round(drawY + drawH * 0.22 - shift * 3), 2, Math.round(drawH * 0.42));
        ctx.fillRect(Math.round(drawX + drawW), Math.round(drawY + drawH * 0.22 + shift * 3), 2, Math.round(drawH * 0.42));
      }

      if (mode === 'BATTLE' && anim === 'FINISHER') {
        const bootX = drawX + Math.round(drawW * 0.84);
        const bootY = drawY + Math.round(drawH * 0.86);
        for (let i = 0; i < 4; i++) {
          const rx = bootX - Math.round((i + 1) * px * 2.1);
          const ry = bootY - Math.round((i + 1) * px * 1.5);
          const rw = Math.max(3, Math.round(px * (2.4 - i * 0.35)));
          ctx.fillStyle = i % 2 === 0 ? '#38BDF8' : '#2563EB';
          ctx.fillRect(rx - rw, ry - 1, rw * 2, Math.max(2, Math.round(px * 0.9)));
        }
      }

      // Dash cyan afterimage ghost
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(buildCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      const src = isDamageFlash ? buildCanvases.flash : buildCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      if (mode === 'BATTLE') {
        if (anim === 'ATTACK' && f < 2) {
          drawPixelBurst(
            ctx,
            Math.min(width - 6, drawX + drawW),
            drawY + Math.round(drawH * 0.44),
            Math.max(8, px * 3),
            px,
            '#F97316',
            '#FDE047',
            f
          );
        } else if (anim === 'SKILL') {
          const beltX = drawX + Math.round(drawW * 0.48);
          const beltY = drawY + Math.round(drawH * 0.62);
          ctx.fillStyle = f % 2 === 0 ? '#67E8F9' : '#FACC15';
          ctx.fillRect(beltX - px, beltY - px, Math.max(2, px), Math.max(2, px));
        } else if (anim === 'FINISHER') {
          const fx = Math.min(width - 5, drawX + Math.round(drawW * 0.9));
          const fy = Math.min(height - 5, drawY + Math.round(drawH * 0.9));
          ctx.fillStyle = f % 2 === 0 ? '#FFFFFF' : '#38BDF8';
          ctx.fillRect(fx - 2, fy - 2, px + 2, px + 2);
          ctx.fillStyle = '#2563EB';
          ctx.fillRect(fx - 7, fy - 7, px + 1, px + 1);
        } else if (anim === 'VICTORY') {
          const sp = f % 2 === 0 ? -3 : 0;
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(Math.max(1, drawX - 4), Math.max(2, drawY + 4 + sp), Math.max(3, px * 1.4), Math.max(3, px * 1.4));
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(Math.min(width - 6, drawX + drawW + 1), Math.max(2, drawY + 2 - sp), Math.max(3, px * 1.4), Math.max(3, px * 1.4));
        }
      }
      return;
    }
  }

  // =========================================================================
  // PATH A4: Crisp Ex-Aid-Scale 12-Pose Sprites for Kamen Rider OOO (PR-005)
  // =========================================================================
  if (char.id === 'PR-005' && formMode !== 'FINAL') {
    const pose: OooAnimPose =
      mode === 'FULL_BODY' || anim === 'IDLE' || anim === 'VICTORY'
        ? 'IDLE'
        : anim === 'RUN'
          ? 'RUN'
          : anim === 'DASH'
            ? 'DASH'
            : anim === 'ATTACK'
              ? f === 0
                ? 'CLAW_WINDUP'
                : f === 1
                  ? 'CLAW_SWIPE'
                  : 'CLAW_BURST'
              : anim === 'SLASH'
                ? f === 0
                  ? 'SLASH_READY'
                  : f === 1
                    ? 'SLASH_DOWN'
                    : 'SLASH_FINISH'
                : anim === 'SKILL'
                  ? 'PREP'
                  : anim === 'FINISHER'
                    ? 'FINISHER'
                    : 'HURT';

    const oooCanvases = getOooAnimCanvases(pose);
    if (oooCanvases) {
      // Scale uniformly relative to Ex-Aid's 64-px IDLE reference height
      const unitScale = (height * (mode === 'FULL_BODY' ? 0.88 : 0.84)) / 64;
      let drawW = Math.max(12, Math.round(oooCanvases.width * unitScale));
      let drawH = Math.max(12, Math.round(oooCanvases.height * unitScale));
      const maxW = width * 0.94;
      const maxH = height * 0.94;
      if (drawW > maxW || drawH > maxH) {
        const shrink = Math.min(maxW / drawW, maxH / drawH);
        drawW = Math.round(drawW * shrink);
        drawH = Math.round(drawH * shrink);
      }

      const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
      const bobY =
        anim === 'IDLE'
          ? f === 1 || f === 2
            ? -Math.max(1, Math.round(px * 0.45))
            : 0
          : anim === 'RUN'
            ? f % 2 === 0
              ? -Math.max(1, Math.round(px * 0.8))
              : 0
            : anim === 'VICTORY'
              ? f % 2 === 0
                ? -Math.max(2, Math.round(px * 2))
                : 0
              : anim === 'FINISHER'
                ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
                : 0;

      const shakeX =
        anim === 'DAMAGE'
          ? f % 2 === 0
            ? -Math.max(2, Math.round(px * 1.4))
            : Math.max(1, Math.round(px * 0.6))
          : anim === 'DASH'
            ? f % 2 === 0
              ? 3
              : 1
            : 0;

      const drawX = Math.round((width - drawW) / 2) + shakeX;
      const gapOffset = Math.round((oooCanvases.bottomGapPx || 0) * unitScale);
      const drawY = Math.max(1, groundY - drawH - gapOffset + bobY);

      // Ground shadow (identical proportion to Ex-Aid & Build)
      ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
      const shadowW = Math.round(Math.min(width * 0.74, Math.max(drawW * 0.62, width * 0.36)));
      ctx.fillRect(
        Math.round((width - shadowW) / 2),
        groundY - Math.max(2, Math.round(px * 0.8)),
        shadowW,
        Math.max(3, Math.round(px * 1.2))
      );

      // TaToBa tri-medal aura bars (Red / Gold / Green) on SKILL / VICTORY
      if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'VICTORY')) {
        const shift = f % 2;
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(Math.max(0, drawX - 2), Math.round(drawY + drawH * 0.22 - shift * 3), 2, Math.round(drawH * 0.42));
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(Math.min(width - 2, drawX + drawW), Math.round(drawY + drawH * 0.22 + shift * 3), 2, Math.round(drawH * 0.42));
      }

      // Dash green grasshopper afterimage ghost
      if (mode === 'BATTLE' && anim === 'DASH') {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(oooCanvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
        ctx.restore();
      }

      const src = isDamageFlash ? oooCanvases.flash : oooCanvases.normal;
      ctx.drawImage(src, drawX, drawY, drawW, drawH);

      // OOO Attack-side pixel FX trails (Tora Claw / Medajalibur / TaToBa Finisher)
      if (mode === 'BATTLE' && anim === 'ATTACK' && f >= 1) {
        const clawX = Math.min(width - 6, drawX + Math.round(drawW * 0.78));
        const clawY = Math.round(drawY + drawH * 0.44);
        drawCrescentSlashArc(ctx, clawX, clawY, Math.round(width * 0.24), Math.max(2, px * 0.85), '#EA580C', '#FACC15', f / 3);
        if (f >= 2) {
          drawPixelBurst(ctx, clawX + Math.round(px * 2), clawY, Math.round(width * 0.14), Math.max(1.8, px * 0.7), '#F59E0B', '#FEF08A', f);
          // Flying golden Cell Medal pixels
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(Math.min(width - 4, clawX + 5), Math.max(2, clawY - 10), Math.max(2, px * 1.2), Math.max(2, px * 1.2));
          ctx.fillRect(Math.min(width - 4, clawX + 7), Math.min(height - 4, clawY + 8), Math.max(2, px * 1.1), Math.max(2, px * 1.1));
        }
      } else if (mode === 'BATTLE' && anim === 'SLASH' && f >= 1) {
        const slashX = Math.min(width - 6, drawX + Math.round(drawW * 0.76));
        const slashY = Math.round(drawY + drawH * 0.46);
        drawCrescentSlashArc(ctx, slashX, slashY, Math.round(width * 0.28), Math.max(2, px * 0.9), '#0284C7', '#38BDF8', f / 3);
        if (f >= 2) {
          drawPixelBurst(ctx, slashX + Math.round(px * 2), slashY, Math.round(width * 0.14), Math.max(1.8, px * 0.7), '#38BDF8', '#E0F2FE', f);
        }
      } else if (mode === 'BATTLE' && anim === 'FINISHER') {
        const kickX = Math.min(width - 5, drawX + Math.round(drawW * 0.82));
        const kickY = Math.round(drawY + drawH * 0.62);
        const triColor = f % 3 === 0 ? '#EF4444' : f % 3 === 1 ? '#FACC15' : '#22C55E';
        drawPixelBurst(ctx, kickX, kickY, Math.round(width * 0.16), Math.max(2, px * 0.8), triColor, '#FEF08A', f);
      }

      if (mode === 'BATTLE' && anim === 'VICTORY') {
        const sp = f % 2 === 0 ? -3 : 0;
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(Math.max(1, drawX - 4), Math.max(2, drawY + 4 + sp), Math.max(3, px * 1.4), Math.max(3, px * 1.4));
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(Math.min(width - 6, drawX + drawW + 1), Math.max(2, drawY + 2 - sp), Math.max(3, px * 1.4), Math.max(3, px * 1.4));
      }
      return;
    }
  }

  // =========================================================================
  // PATH B: Universal 8-Pose Transformed Canvas & VFX Renderer (All 30 Riders)
  // =========================================================================
  const riderCanvases = getRiderRenderedCanvases(char, formMode);
  if (!riderCanvases) return;

  const groundY = Math.round(height * (mode === 'FULL_BODY' ? 0.94 : 0.92));
  const baseTargetH = Math.max(16, Math.round(height * (mode === 'FULL_BODY' ? 0.88 : 0.82)));
  const baseTargetW = Math.max(10, Math.round((riderCanvases.width / riderCanvases.height) * baseTargetH));

  // Pose dynamics matching IMG_2637_fa84edae.jpeg
  let skewX = 0;
  let rotateRad = 0;
  let scaleX = 1;
  let scaleY = 1;
  let shiftX = 0;
  let shiftY = 0;
  const isPunchPhase = mode === 'BATTLE' && anim === 'ATTACK' && f < 2;
  const isSlashPhase = mode === 'BATTLE' && ((anim === 'ATTACK' && f >= 2) || anim === 'SLASH');

  if (mode === 'FULL_BODY') {
    shiftY = f === 1 || f === 2 ? -Math.max(1, Math.round(px * 0.4)) : 0;
  } else if (anim === 'IDLE') {
    scaleY = f === 1 || f === 2 ? 1.025 : 1;
  } else if (anim === 'RUN') {
    skewX = -0.22;
    shiftX = Math.round(width * 0.03);
    shiftY = f % 2 === 0 ? -Math.round(height * 0.03) : 0;
  } else if (anim === 'DASH') {
    skewX = -0.36;
    shiftX = Math.round(width * 0.06);
    shiftY = f % 2 === 0 ? -Math.round(height * 0.02) : 0;
    scaleY = 0.95;
  } else if (isPunchPhase) {
    skewX = -0.20;
    scaleX = 1.06;
    scaleY = 0.94;
    shiftX = f === 1 ? Math.round(width * 0.04) : Math.round(width * 0.01);
  } else if (isSlashPhase) {
    skewX = -0.27;
    scaleX = 1.05;
    scaleY = 0.96;
    shiftX = Math.round(width * 0.03);
  } else if (anim === 'SKILL') {
    // RIDER KICK (PREP): low wide charge stance
    scaleX = 1.14;
    scaleY = 0.84;
    shiftY = f % 2 === 0 ? 1 : 0;
  } else if (anim === 'FINISHER') {
    // FINISHER (FLYING RIDER KICK): airborne tilted diagonal kick
    rotateRad = -0.58;
    scaleX = 1.04;
    scaleY = 1.04;
    shiftX = -Math.round(width * 0.04);
    shiftY = -Math.round(height * 0.14) + (f % 2 === 0 ? -2 : 1);
  } else if (anim === 'DAMAGE') {
    // HURT: backward diagonal knockback tilt
    rotateRad = -0.24;
    shiftX = f % 2 === 0 ? -Math.round(width * 0.07) : -Math.round(width * 0.03);
    shiftY = -Math.round(height * 0.03);
  } else if (anim === 'VICTORY') {
    shiftY = f % 2 === 0 ? -Math.round(height * 0.07) : 0;
    scaleY = f % 2 === 0 ? 1.04 : 1;
  }

  const centerX = Math.round(width / 2) + shiftX - (mode === 'BATTLE' && (isPunchPhase || isSlashPhase) ? Math.round(width * 0.06) : 0);

  // Ground shadow
  ctx.fillStyle = anim === 'FINISHER' ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.5)';
  const shadowW = Math.round(Math.max(baseTargetW * 0.85, width * 0.4));
  ctx.fillRect(Math.round(centerX - shadowW / 2), groundY - Math.max(2, Math.round(px * 0.7)), shadowW, Math.max(3, Math.round(px * 1.2)));

  // Horizontal dash speed streaks & ghost afterimage behind Rider (DASH / RUN)
  if (mode === 'BATTLE' && (anim === 'DASH' || anim === 'RUN')) {
    const streakCount = anim === 'DASH' ? 5 : 3;
    for (let s = 0; s < streakCount; s++) {
      const sy = Math.round(groundY - baseTargetH * (0.22 + s * 0.16));
      const sw = Math.round(width * (anim === 'DASH' ? 0.28 : 0.16) + ((s + f) % 2) * 5);
      const sx = Math.round(centerX - baseTargetW * 0.45 - sw);
      ctx.fillStyle = s % 3 === 0 ? effAura : s % 3 === 1 ? '#FFFFFF' : effTrim;
      ctx.fillRect(sx, sy, sw, Math.max(2, Math.round(px * 0.65)));
    }
    if (anim === 'DASH') {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.translate(centerX - Math.round(width * 0.12), groundY + shiftY);
      ctx.transform(1, 0, skewX, 1, 0, 0);
      ctx.drawImage(riderCanvases.tint, -Math.round(baseTargetW / 2), -baseTargetH, baseTargetW, baseTargetH);
      ctx.restore();
    }
  }

  // Ground energy ring & rising pillars for SKILL (Kick Prep) / VICTORY / Final Form
  if (mode === 'BATTLE' && (anim === 'SKILL' || anim === 'VICTORY' || anim === 'FINISHER')) {
    const ringW = Math.round(baseTargetW * 1.35);
    ctx.fillStyle = effAura;
    ctx.fillRect(Math.round(centerX - ringW / 2), groundY - 3, ringW, 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(Math.round(centerX - ringW * 0.35), groundY - 2, Math.round(ringW * 0.7), 1);
    if (anim === 'SKILL' || anim === 'VICTORY') {
      const shift = f % 2;
      ctx.fillStyle = effAura;
      ctx.fillRect(Math.round(centerX - ringW * 0.56), Math.round(groundY - baseTargetH * 0.85 - shift * 3), Math.max(2, px), Math.round(baseTargetH * 0.5));
      ctx.fillRect(Math.round(centerX + ringW * 0.5), Math.round(groundY - baseTargetH * 0.85 + shift * 3), Math.max(2, px), Math.round(baseTargetH * 0.5));
    }
  } else if (formDef) {
    const shift = f % 2;
    ctx.fillStyle = effAura;
    ctx.fillRect(Math.round(centerX - baseTargetW * 0.5), groundY - 2, baseTargetW, 2);
    ctx.fillStyle = effCrest;
    ctx.fillRect(Math.round(centerX - baseTargetW * 0.6), Math.round(groundY - baseTargetH * 0.62 - shift * 2), 2, Math.round(px * 2.5));
    ctx.fillRect(Math.round(centerX + baseTargetW * 0.55), Math.round(groundY - baseTargetH * 0.62 + shift * 2), 2, Math.round(px * 2.5));
  }

  // Roaring directional Rider Kick flame cone behind/around foot during FINISHER
  if (mode === 'BATTLE' && anim === 'FINISHER') {
    ctx.save();
    ctx.translate(centerX + Math.round(baseTargetW * 0.35), groundY + shiftY - Math.round(baseTargetH * 0.14));
    ctx.rotate(-0.48);
    const coneLen = Math.round(width * 0.42);
    const flicker = f % 2 === 0 ? 1 : 0.86;
    ctx.fillStyle = effAura;
    for (let i = 0; i < 6; i++) {
      const t = i / 6;
      const bw = Math.round(coneLen * 0.25 * (1 - t * 0.7) * flicker);
      const bh = Math.round((8 + i * 3) * flicker);
      ctx.fillRect(-Math.round(i * (coneLen * 0.13)), -Math.round(bh / 2), Math.max(4, bw + 6), bh);
    }
    ctx.fillStyle = effTrim;
    ctx.fillRect(-Math.round(coneLen * 0.35), -Math.round(px * 2), Math.round(coneLen * 0.52), Math.round(px * 4));
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-Math.round(coneLen * 0.15), -Math.round(px * 1.1), Math.round(coneLen * 0.36), Math.round(px * 2.2));
    ctx.restore();

    // Motion afterimage behind airborne Rider
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.translate(centerX - Math.round(width * 0.1), groundY + shiftY - Math.round(height * 0.08));
    ctx.rotate(rotateRad);
    ctx.drawImage(riderCanvases.tint, -Math.round(baseTargetW / 2), -baseTargetH, baseTargetW, baseTargetH);
    ctx.restore();
  }

  // Flowing scarf for RUN / DASH / SLASH
  if (mode === 'BATTLE' && (anim === 'RUN' || anim === 'DASH' || isSlashPhase)) {
    drawFlowingScarf(
      ctx,
      centerX - Math.round(baseTargetW * 0.12),
      groundY + shiftY - Math.round(baseTargetH * 0.64),
      px * 0.9,
      effTrim,
      effAura,
      f,
      anim === 'DASH' || isSlashPhase
    );
  }

  // Draw the transformed Rider Sprite
  const src = isDamageFlash ? riderCanvases.flash : riderCanvases.normal;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(centerX, groundY + shiftY);
  if (rotateRad !== 0) {
    // Rotate around waist center for natural airborne kick / knockback
    ctx.translate(0, -Math.round(baseTargetH * 0.48));
    ctx.rotate(rotateRad);
    ctx.translate(0, Math.round(baseTargetH * 0.48));
  }
  if (skewX !== 0 || scaleX !== 1 || scaleY !== 1) {
    ctx.transform(scaleX, 0, skewX, scaleY, 0, 0);
  }
  const drawW = baseTargetW;
  const drawH = baseTargetH;
  ctx.drawImage(src, -Math.round(drawW / 2), -drawH, drawW, drawH);

  // Extended fist block during ATK 1 PUNCH
  if (isPunchPhase) {
    const fistX = Math.round(drawW * 0.35);
    const fistY = -Math.round(drawH * 0.56);
    ctx.fillStyle = effSecondary;
    ctx.fillRect(fistX, fistY, Math.round(px * 3.8), Math.round(px * 2.2));
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(fistX + Math.round(px * 2.6), fistY - 1, Math.round(px * 1.8), Math.round(px * 2.4));
  }

  ctx.restore();

  // Foreground Combat VFX (Punch Burst, Crescent Slash Arc, Kick Prep Driver Flare, Hurt Starburst)
  if (mode === 'BATTLE') {
    if (isPunchPhase) {
      const punchCenterX = centerX + Math.round(baseTargetW * 0.62);
      const punchCenterY = groundY + shiftY - Math.round(baseTargetH * 0.52);
      drawPixelBurst(ctx, punchCenterX, punchCenterY, Math.round(width * 0.16), px * 0.85, effAura, effTrim, f);
    } else if (isSlashPhase) {
      const arcCenterX = centerX + Math.round(baseTargetW * 0.2);
      const arcCenterY = groundY + shiftY - Math.round(baseTargetH * 0.48);
      const arcRadius = Math.round(width * 0.34);
      const prog = anim === 'SLASH' ? f / 3 : f - 2;
      drawCrescentSlashArc(ctx, arcCenterX, arcCenterY, arcRadius, px * 0.95, effAura, effTrim, prog);
    } else if (anim === 'SKILL') {
      // Driver / Belt energy charge flare at waist
      const beltX = centerX + Math.round(baseTargetW * 0.05);
      const beltY = groundY + shiftY - Math.round(baseTargetH * 0.42);
      drawPixelBurst(ctx, beltX, beltY, Math.round(width * 0.2), px * 0.9, effAura, effCrest, f);
    } else if (anim === 'DAMAGE') {
      // Jagged yellow-red hurt starburst at shoulder/chest
      const hurtX = centerX + Math.round(baseTargetW * 0.32);
      const hurtY = groundY + shiftY - Math.round(baseTargetH * 0.68);
      drawPixelBurst(ctx, hurtX, hurtY, Math.round(width * 0.15), px * 0.85, '#EF4444', '#FEF08A', f);
    } else if (anim === 'VICTORY') {
      const sp = f % 2 === 0 ? 0 : -Math.max(2, px);
      ctx.fillStyle = formDef ? effCrest : '#FDE047';
      ctx.fillRect(centerX - Math.round(baseTargetW * 0.62), groundY - baseTargetH + sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
      ctx.fillStyle = formDef ? effAura : '#F59E0B';
      ctx.fillRect(centerX + Math.round(baseTargetW * 0.52), groundY - baseTargetH - sp, Math.max(3, px * 1.4), Math.max(3, px * 1.4));
    }
  }
}

export function drawDecadePoseFrame(
  ctx: CanvasRenderingContext2D,
  pose: DecadeAnimPose,
  frame: number,
  width: number,
  height: number,
  options?: { isDamageFlash?: boolean; showGroundShadow?: boolean; showMagentaAura?: boolean }
): boolean {
  const canvases = getDecadeAnimCanvases(pose);
  if (!canvases) return false;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  const f = frame % 4;
  const px = Math.max(1, Math.floor(Math.min(width / 34, height / 38)));
  const unitScale = (height * 0.84) / 64;
  let drawW = Math.max(12, Math.round(canvases.width * unitScale));
  let drawH = Math.max(12, Math.round(canvases.height * unitScale));
  if (drawW > width * 0.94) {
    const shrink = (width * 0.94) / drawW;
    drawW = Math.round(drawW * shrink);
    drawH = Math.round(drawH * shrink);
  }

  const groundY = Math.round(height * 0.92);
  const bobY =
    pose === 'IDLE'
      ? f === 1 || f === 2
        ? -Math.max(1, Math.round(px * 0.45))
        : 0
      : pose === 'RUN'
        ? f % 2 === 0
          ? -Math.max(1, Math.round(px * 0.8))
          : 0
        : pose === 'FINISHER'
          ? -Math.max(3, Math.round(height * 0.06)) + (f % 2 === 0 ? -2 : 1)
          : 0;
  const shakeX =
    pose === 'HURT'
      ? f % 2 === 0
        ? -Math.max(2, Math.round(px * 1.4))
        : Math.max(1, Math.round(px * 0.6))
      : pose === 'DODGE'
        ? f % 2 === 0
          ? 3
          : 1
        : 0;

  const drawX = Math.round((width - drawW) / 2) + shakeX;
  const gapOffset = Math.round((canvases.bottomGapPx || 0) * unitScale);
  const drawY = groundY - drawH - gapOffset + bobY;

  if (options?.showGroundShadow !== false) {
    ctx.fillStyle = pose === 'FINISHER' ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.52)';
    const shadowW = Math.round(Math.min(width * 0.74, Math.max(drawW * 0.62, width * 0.36)));
    ctx.fillRect(
      Math.round((width - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.2))
    );
  }

  if (pose === 'DODGE') {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.drawImage(canvases.tint, drawX - Math.round(width * 0.12), drawY, drawW, drawH);
    ctx.restore();
  }

  if (options?.showMagentaAura && (pose === 'SKILL' || pose === 'FINISHER')) {
    const shift = f % 2;
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(Math.round(width * 0.2), groundY - 3, Math.round(width * 0.6), 2);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(Math.round(drawX - 2), Math.round(drawY + drawH * 0.22 - shift * 3), 2, Math.round(drawH * 0.42));
    ctx.fillRect(Math.round(drawX + drawW), Math.round(drawY + drawH * 0.22 + shift * 3), 2, Math.round(drawH * 0.42));
  }

  const src = options?.isDamageFlash ? canvases.flash : canvases.normal;
  ctx.drawImage(src, drawX, drawY, drawW, drawH);
  return true;
}

export function drawEvoltoPoseFrame(
  ctx: CanvasRenderingContext2D,
  pose: EvoltoAnimPose,
  frame: number,
  width: number,
  height: number,
  options?: { isDamageFlash?: boolean; showGroundShadow?: boolean; showVoidAura?: boolean }
): boolean {
  const canvases = getEvoltoPoseCanvases(pose);
  if (!canvases) return false;

  const f = frame % 4;
  const meta = EVOLTO_POSE_META[pose];
  const groundY = Math.round(height * 0.93);
  const px = Math.max(1, Math.floor(Math.min(width / 36, height / 36)));

  const maxH = Math.max(24, Math.floor(height * meta.heightRatio));
  const maxW = Math.max(24, Math.floor(width * 0.96));
  let drawH = maxH;
  let drawW = Math.round((canvases.width / canvases.height) * drawH);
  if (drawW > maxW) {
    drawW = maxW;
    drawH = Math.round((canvases.height / canvases.width) * drawW);
  }

  const floatLift = Math.round(height * meta.floatRatio);
  const bobY =
    pose === 'IDLE' || pose === 'HOVER' || pose === 'CHARGE'
      ? Math.round(Math.sin((f / 4) * Math.PI * 2) * Math.max(2, px * 1.15))
      : pose === 'FINISH'
        ? f % 2 === 0
          ? -Math.max(1, px * 0.6)
          : 0
        : 0;
  const lungeX =
    pose === 'ATTACK' || pose === 'FINISH'
      ? f === 1 || f === 2
        ? -Math.max(2, px * 1.4)
        : -Math.max(1, px * 0.5)
      : pose === 'SLAM'
        ? f >= 2
          ? -Math.max(2, px * 1.6)
          : Math.max(1, px * 0.4)
        : pose === 'WARP'
          ? f % 2 === 0
            ? -Math.max(3, px * 1.8)
            : -Math.max(1, px * 0.6)
          : pose === 'HURT'
            ? f % 2 === 0
              ? Math.max(3, px * 1.8)
              : Math.max(1, px * 0.6)
            : 0;

  const drawX = Math.round((width - drawW) / 2) + lungeX;
  const drawY = Math.max(1, groundY - drawH - floatLift + bobY);

  if (options?.showGroundShadow !== false) {
    // Cosmic gravity well shadow under Evolto
    const shadowW = Math.round(Math.min(width * 0.78, Math.max(drawW * 0.62, width * 0.42)));
    const shadowH = Math.max(4, Math.round(px * 1.6));
    const shadowX = Math.round(width / 2);
    const shadowY = groundY - Math.round(shadowH / 2);
    ctx.save();
    ctx.fillStyle =
      pose === 'CHARGE' || pose === 'FINISH' || pose === 'SLAM'
        ? 'rgba(139, 92, 246, 0.34)'
        : 'rgba(15, 10, 30, 0.56)';
    ctx.beginPath();
    ctx.ellipse(shadowX, shadowY, shadowW / 2, shadowH * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.68)';
    ctx.beginPath();
    ctx.ellipse(shadowX, shadowY, shadowW * 0.34, shadowH * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Cosmic void aura & accretion sparks behind boss
  if (options?.showVoidAura !== false) {
    const isHighEnergy = pose === 'CHARGE' || pose === 'FINISH' || pose === 'SLAM' || pose === 'ATTACK';
    if (isHighEnergy) {
      ctx.save();
      const pulse = f % 2 === 0 ? 1 : 1.08;
      const cx = Math.round(width / 2) + lungeX;
      const cy = Math.round(drawY + drawH * 0.52);
      const rOuter = Math.round(Math.min(width, height) * 0.42 * pulse);
      const grad = ctx.createRadialGradient(cx, cy, rOuter * 0.15, cx, cy, rOuter);
      grad.addColorStop(0, pose === 'ATTACK' ? 'rgba(244, 63, 94, 0.32)' : 'rgba(192, 132, 252, 0.34)');
      grad.addColorStop(0.55, pose === 'FINISH' ? 'rgba(245, 158, 11, 0.18)' : 'rgba(126, 34, 206, 0.16)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle floating void embers for IDLE / HOVER / CHARGE
    if (pose === 'IDLE' || pose === 'HOVER' || pose === 'CHARGE' || pose === 'FINISH') {
      const emberCount = pose === 'CHARGE' || pose === 'FINISH' ? 4 : 2;
      for (let i = 0; i < emberCount; i++) {
        const angle = ((f + i * (4 / emberCount)) / 4) * Math.PI * 2;
        const ex = Math.round(width / 2 + Math.cos(angle) * (width * 0.31));
        const ey = Math.round(drawY + drawH * 0.55 + Math.sin(angle) * (height * 0.22));
        ctx.fillStyle = i % 2 === 0 ? '#E879F9' : pose === 'FINISH' ? '#FBBF24' : '#F43F5E';
        ctx.fillRect(ex, ey, Math.max(2, px * 0.8), Math.max(2, px * 0.8));
      }
    }
  }

  // Phase Warp cosmic afterimage ghosts
  if (pose === 'WARP' || pose === 'HOVER') {
    ctx.save();
    ctx.globalAlpha = pose === 'WARP' ? 0.36 : 0.18;
    ctx.drawImage(canvases.tint, drawX + Math.round(width * 0.1), drawY, drawW, drawH);
    if (pose === 'WARP') {
      ctx.globalAlpha = 0.2;
      ctx.drawImage(canvases.tint, drawX + Math.round(width * 0.19), drawY - 1, drawW, drawH);
    }
    ctx.restore();
  }

  const src = options?.isDamageFlash ? canvases.flash : canvases.normal;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, drawX, drawY, drawW, drawH);
  ctx.restore();

  if (pose === 'HURT') {
    drawPixelBurst(
      ctx,
      drawX + Math.round(drawW * 0.36),
      drawY + Math.round(drawH * 0.42),
      Math.round(width * 0.16),
      px * 0.85,
      '#F43F5E',
      '#FDE047',
      f
    );
  }

  return true;
}

export function drawEnemyPixelFrame(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyDefinition,
  anim: AnimState,
  frame: number,
  width: number,
  height: number
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  const f = frame % 4;
  const hitFlash = anim === 'DAMAGE' && (f === 0 || f === 2);

  // Upgraded 8-pose animation sprite sheet for Evolto Black Hole Apex
  if (isEvoltoBlackHoleBoss(enemy)) {
    const evoltoPose = mapAnimStateToEvoltoPose(anim, f);
    if (
      drawEvoltoPoseFrame(ctx, evoltoPose, f, width, height, {
        isDamageFlash: hitFlash,
        showGroundShadow: true,
        showVoidAura: true,
      })
    ) {
      return;
    }
  }

  const gridW = 36;
  const gridH = 36;
  const px = Math.max(1, Math.floor(Math.min(width / gridW, height / gridH)));
  const offsetX = Math.floor((width - gridW * px) / 2);
  const offsetY = Math.floor((height - gridH * px) / 2);

  const bobY = anim === 'IDLE' ? (f === 1 || f === 2 ? -1 : 0) : 0;
  const isAttacking = anim === 'ATTACK' || anim === 'SLASH' || anim === 'SKILL' || anim === 'FINISHER';
  let lungeX = isAttacking ? (f === 1 || f === 2 ? -7 : -2) : 0;
  if (anim === 'DAMAGE') {
    lungeX = f % 2 === 0 ? 5 : 1;
  }

  const p = enemy.palette;
  const accent = hitFlash ? '#FFFFFF' : p.accent;

  const dot = (x: number, y: number, color: string, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(offsetX + Math.round(x) * px, offsetY + Math.round(y) * px, w * px, h * px);
  };

  const spriteKey = resolveMonsterSpriteKey(enemy);
  const canvases = getMonsterCanvases(spriteKey);

  if (canvases) {
    const groundY = Math.round(height * 0.92);
    const scaleFactor = enemy.isBoss ? 0.9 : 0.84;
    const targetH = Math.max(24, Math.floor(height * scaleFactor));
    const targetW = Math.round((canvases.width / canvases.height) * targetH);
    const stepPx = Math.max(1, Math.round(width / 36));
    const drawX = Math.floor((width - targetW) / 2) + lungeX * stepPx;
    const drawY = Math.max(1, groundY - targetH);

    // Ground shadow aligned on identical baseline to Rider heroes
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    const shadowW = Math.round(Math.min(width * 0.78, Math.max(targetW * 0.72, width * 0.42)));
    ctx.fillRect(
      Math.floor(drawX + (targetW - shadowW) / 2),
      groundY - Math.max(2, Math.round(px * 0.8)),
      shadowW,
      Math.max(3, Math.round(px * 1.2))
    );

    if (anim === 'SKILL' || anim === 'FINISHER' || (enemy.isBoss && isAttacking && (f === 1 || f === 2))) {
      const shift = f % 2;
      const auraColor = anim === 'SKILL' || anim === 'FINISHER' ? (enemy.isBoss ? '#DC2626' : accent) : '#F59E0B';
      dot(3 + lungeX, 8 - shift * 2, auraColor, 3, 15);
      dot(30 + lungeX, 8 + shift * 2, '#D4AF37', 3, 15);
      dot(7 + lungeX, 32, auraColor, 22, 2);
      if (enemy.isBoss) {
        dot(15 + lungeX, 0 - shift, '#EF4444', 6, 3);
      }
    }

    const src = hitFlash ? canvases.flash : canvases.normal;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (anim === 'DAMAGE') {
      ctx.translate(drawX + targetW / 2, drawY + targetH / 2);
      ctx.rotate(0.2);
      ctx.drawImage(src, -targetW / 2, -targetH / 2, targetW, targetH);
    } else if (isAttacking && (f === 1 || f === 2)) {
      ctx.translate(drawX + targetW / 2, drawY + targetH);
      ctx.transform(1, 0, 0.18, 1, 0, 0);
      ctx.drawImage(src, -targetW / 2, -targetH, targetW, targetH);
    } else {
      const splitRow = Math.round(canvases.height * 0.62);
      const upperSrcH = splitRow;
      const lowerSrcH = canvases.height - splitRow;
      const upperDstH = Math.round((upperSrcH / canvases.height) * targetH);
      const lowerDstH = targetH - upperDstH;
      const bobPx = bobY * Math.max(1, Math.round(targetH / 64));
      ctx.drawImage(src, 0, 0, canvases.width, upperSrcH, drawX, drawY + bobPx, targetW, upperDstH);
      ctx.drawImage(src, 0, splitRow, canvases.width, lowerSrcH, drawX, drawY + upperDstH, targetW, lowerDstH);
    }
    ctx.restore();

    if (isAttacking && (f === 1 || f === 2)) {
      dot(1 + lungeX, 9, enemy.isBoss ? '#DC2626' : accent, 3, 14);
      dot(-1 + lungeX, 12, '#FDE047', 2, 8);
      dot(4 + lungeX, 13, '#FFFFFF', 2, 7);
      dot(33 + lungeX, 11, accent, 4, 1);
      dot(34 + lungeX, 19, '#FFFFFF', 4, 1);
    }

    if (anim === 'DAMAGE') {
      drawPixelBurst(
        ctx,
        drawX + Math.round(targetW * 0.35),
        drawY + Math.round(targetH * 0.42),
        Math.round(width * 0.16),
        px * 0.85,
        '#EF4444',
        '#FEF08A',
        f
      );
    }
    return;
  }
}

export function generateSpriteSheetPreview(
  char: CharacterDefinition,
  formMode: RiderFormMode = 'BASE'
): string {
  if (typeof document === 'undefined') return '';
  const cellSize = 72;
  const anims: AnimState[] = ['IDLE', 'RUN', 'ATTACK', 'SLASH', 'DASH', 'SKILL', 'FINISHER', 'DAMAGE'];
  const frames = 4;
  const canvas = document.createElement('canvas');
  canvas.width = cellSize * frames;
  canvas.height = cellSize * anims.length;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const cellCanvas = document.createElement('canvas');
  cellCanvas.width = cellSize;
  cellCanvas.height = cellSize;
  const cellCtx = cellCanvas.getContext('2d');
  if (!cellCtx) return '';

  ctx.fillStyle = '#0D0F16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  anims.forEach((anim, row) => {
    for (let col = 0; col < frames; col++) {
      drawCharacterPixelFrame(cellCtx, char, 'BATTLE', anim, col, cellSize, cellSize, formMode);
      ctx.drawImage(cellCanvas, col * cellSize, row * cellSize);
      ctx.strokeStyle = '#252936';
      ctx.strokeRect(col * cellSize + 0.5, row * cellSize + 0.5, cellSize - 1, cellSize - 1);
    }
  });

  return canvas.toDataURL('image/png');
}
