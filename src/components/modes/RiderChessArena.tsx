import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Coins,
  Crown,
  Flame,
  Heart,
  Lock,
  Pause,
  Play,
  RefreshCw,
  Shield,
  Swords,
  Trash2,
  Trophy,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CHARACTER_MAP } from '../../data/characters';
import {
  CHESS_ALL_ITEMS_MAP,
  CHESS_COMPLETED_ITEMS,
  CHESS_COST_COLORS,
  CHESS_MATCH_ROUNDS,
  CHESS_RIVALS,
  CHESS_SHOP_ODDS,
  CHESS_TRAITS,
  CHESS_UNIT_MAP,
  CHESS_XP_TO_NEXT,
  ChessAugmentDef,
  ChessComponentId,
  ChessTraitId,
} from '../../data/riderChessData';
import {
  CHESS_BENCH_SIZE,
  CHESS_COLS,
  CHESS_ROWS,
  ChessCombatState,
  ChessCombatUnit,
  ChessOwnedUnit,
  ChessRivalState,
  ChessShopSlot,
  computeActiveTraits,
  computeTeamCap,
  createInitialPool,
  equipItemToOwnedUnit,
  generateRivalEnemyUnits,
  getUnitSellValue,
  getUnitTraitsWithItems,
  initChessCombat,
  pickRandomAugments,
  rollChessShop,
  stepChessCombat,
  tryMergeOwnedUnits,
} from '../../utils/riderChessEngine';
import { MUTEKI_ASSETS } from '../../utils/mutekiUnlock';
import { soundFx } from '../../utils/soundFx';
import { PixelImpactVfx, PixelSprite } from '../PixelSprite';
import { ChessChipPixelIcon, ChessItemPixelIcon, ChessTraitPixelIcon } from './ChessPixelIcons';

export interface RiderChessMatchResult {
  placement: number; // 1..8
  finalStage: string;
  threeStarCount: number;
  winsCount: number;
  gashatAwarded?: 'MAXIMUM_MIGHTY_X' | 'HYPER_MUTEKI' | null;
  rewards: {
    gems: number;
    gold: number;
    coreCrystal: number;
    commanderExp: number;
    chessPoints: number;
  };
}

interface RiderChessArenaProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  hasMaximumGashat?: boolean;
  hasHyperMutekiGashat?: boolean;
  onFinishMatch: (result: RiderChessMatchResult) => void;
  onExitArena: () => void;
}

const COMPONENT_IDS: ChessComponentId[] = ['sword', 'bow', 'rod', 'vest', 'belt', 'driver_key'];

const RIVAL_DOT_COLORS = [
  '#38BDF8',
  '#F472B6',
  '#A3E635',
  '#C084FC',
  '#FB923C',
  '#2DD4BF',
  '#F87171',
];

export const RiderChessArena: React.FC<RiderChessArenaProps> = ({
  soundEnabled,
  onToggleSound,
  hasMaximumGashat = false,
  hasHyperMutekiGashat = false,
  onFinishMatch,
  onExitArena,
}) => {
  // Core Match State
  const [roundIdx, setRoundIdx] = useState(0);
  const [phase, setPhase] = useState<'PREP' | 'COMBAT' | 'ROUND_END' | 'MATCH_OVER'>('PREP');
  const [prepTimer, setPrepTimer] = useState(28);
  const [timerPaused, setTimerPaused] = useState(false);
  const [combatSpeed, setCombatSpeed] = useState<1 | 2 | 3>(1);

  // Player Economy & Board State
  const [playerHp, setPlayerHp] = useState(100);
  const [gold, setGold] = useState(10);
  const [level, setLevel] = useState(3);
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [winsCount, setWinsCount] = useState(0);
  const [freeRerolls, setFreeRerolls] = useState(0);
  const [shopLocked, setShopLocked] = useState(false);
  const [shopOpen, setShopOpen] = useState(true);

  const [pool, setPool] = useState<Record<string, number>>(() => createInitialPool());
  const [ownedUnits, setOwnedUnits] = useState<ChessOwnedUnit[]>(() => {
    const starter: ChessOwnedUnit = {
      uid: `u-init-${Date.now()}`,
      charId: 'PR-015',
      star: 1,
      items: [],
      location: 'BOARD',
      row: 4,
      col: 3,
    };
    return [starter];
  });
  const [itemBench, setItemBench] = useState<string[]>(['sword', 'driver_key']);
  const [shopSlots, setShopSlots] = useState<ChessShopSlot[]>(() =>
    rollChessShop(3, createInitialPool())
  );
  const [augments, setAugments] = useState<ChessAugmentDef[]>([]);
  const [pendingAugmentChoices, setPendingAugmentChoices] = useState<ChessAugmentDef[] | null>(null);
  const [augmentRerollUsed, setAugmentRerollUsed] = useState(false);

  // Rivals State
  const [rivals, setRivals] = useState<ChessRivalState[]>(() =>
    CHESS_RIVALS.map((t) => ({
      id: t.id,
      template: t,
      hp: 100,
      eliminated: false,
      level: 3,
    }))
  );
  const [currentRivalId, setCurrentRivalId] = useState<string | null>(null);

  // Combat & UI State
  const [combatState, setCombatState] = useState<ChessCombatState | null>(null);
  const [selectedUnitUid, setSelectedUnitUid] = useState<string | null>(null);
  const [selectedItemIdx, setSelectedItemIdx] = useState<number | null>(null);
  const [rightTab, setRightTab] = useState<'LOBBY' | 'DAMAGE'>('LOBBY');
  const [hoveredTrait, setHoveredTrait] = useState<ChessTraitId | null>(null);
  const [showRecipes, setShowRecipes] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mergeBanner, setMergeBanner] = useState<{ charId: string; star: 2 | 3 } | null>(null);
  const [threeStarMerges, setThreeStarMerges] = useState(0);
  const [matchResult, setMatchResult] = useState<RiderChessMatchResult | null>(null);
  const [dragUnitUid, setDragUnitUid] = useState<string | null>(null);

  const currentRound = CHESS_MATCH_ROUNDS[Math.min(roundIdx, CHESS_MATCH_ROUNDS.length - 1)];

  const boardUnits = useMemo(
    () => ownedUnits.filter((u) => u.location === 'BOARD'),
    [ownedUnits]
  );
  const benchUnits = useMemo(
    () => ownedUnits.filter((u) => u.location === 'BENCH'),
    [ownedUnits]
  );

  const teamCap = useMemo(
    () => computeTeamCap(level, ownedUnits, itemBench, augments),
    [level, ownedUnits, itemBench, augments]
  );

  const activeTraits = useMemo(
    () => computeActiveTraits(boardUnits.map((u) => ({ charId: u.charId, items: u.items }))),
    [boardUnits]
  );

  const interestCap = useMemo(() => {
    let cap = 5;
    for (const a of augments) {
      if (a.effect.interestCap) cap = Math.max(cap, a.effect.interestCap);
    }
    return cap;
  }, [augments]);

  const currentInterest = Math.min(interestCap, Math.floor(gold / 10));

  const previewEnemyUnits = useMemo(() => {
    if (currentRound.isCreepRound && currentRound.creepEnemies) {
      return currentRound.creepEnemies.map((c, i) => ({
        uid: `preview-creep-${i}`,
        name: c.enemyDef.name,
        enemyDef: c.enemyDef,
        charId: undefined as string | undefined,
        star: c.star,
        row: c.row,
        col: c.col,
      }));
    }
    const activeRivals = rivals.filter((r) => !r.eliminated);
    const rival =
      activeRivals.find((r) => r.id === currentRivalId) ||
      activeRivals[roundIdx % Math.max(1, activeRivals.length)];
    if (!rival) return [];
    const generated = generateRivalEnemyUnits(
      rival.template,
      currentRound.stageNum,
      currentRound.roundNum
    );
    return generated.map((g, i) => ({
      uid: `preview-rival-${i}`,
      name: g.def.name,
      enemyDef: undefined,
      charId: g.def.charId,
      star: g.star,
      row: g.row,
      col: g.col,
    }));
  }, [currentRound, rivals, currentRivalId, roundIdx]);

  const stageRoundsList = useMemo(
    () => CHESS_MATCH_ROUNDS.filter((r) => r.stageNum === currentRound.stageNum),
    [currentRound.stageNum]
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  // Pick rival at start of PvP rounds
  useEffect(() => {
    if (!currentRound.isCreepRound) {
      const alive = rivals.filter((r) => !r.eliminated);
      if (alive.length > 0) {
        const picked = alive[roundIdx % alive.length];
        setCurrentRivalId(picked.id);
      }
    } else {
      setCurrentRivalId(null);
    }
  }, [roundIdx, currentRound.isCreepRound]);

  // Trigger Overclock Chip modal on 2-1, 3-1, 4-1
  useEffect(() => {
    if (phase === 'PREP' && currentRound.hasAugmentChoice && augments.length < currentRound.stageNum - 1) {
      const choices = pickRandomAugments(augments.map((a) => a.id), 3);
      if (choices.length > 0) {
        setAugmentRerollUsed(false);
        setPendingAugmentChoices(choices);
      }
    }
  }, [phase, currentRound, augments]);

  const countOwnedCopies = useCallback(
    (charId: string) => {
      let total = 0;
      for (const u of ownedUnits) {
        if (u.charId === charId) {
          total += u.star === 1 ? 1 : u.star === 2 ? 3 : 9;
        }
      }
      return total;
    },
    [ownedUnits]
  );

  const handleBuyUnit = (slot: ChessShopSlot) => {
    if (phase === 'COMBAT' || phase === 'MATCH_OVER') {
      showToast('ซื้อหมากได้ระหว่างช่วงเตรียมตัว (PREP) เท่านั้น');
      return;
    }
    if (!slot.charId || slot.purchased) return;
    const def = CHESS_UNIT_MAP[slot.charId];
    if (!def) return;
    if (gold < def.cost) {
      showToast(`ต้องการ ${def.cost} Gold!`);
      return;
    }

    const sameStar1Count = ownedUnits.filter((u) => u.charId === def.charId && u.star === 1).length;
    const usedBenchIndices = new Set(benchUnits.map((u) => u.benchIndex));
    let freeBenchIdx = -1;
    for (let i = 0; i < CHESS_BENCH_SIZE; i++) {
      if (!usedBenchIndices.has(i)) {
        freeBenchIdx = i;
        break;
      }
    }

    if (freeBenchIdx === -1 && sameStar1Count < 2) {
      showToast('ม้านั่งเต็ม 9 ช่องแล้ว! ขายหรือวางลงกระดานก่อน');
      return;
    }

    soundFx.tap();
    const newUnit: ChessOwnedUnit = {
      uid: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      charId: def.charId,
      star: 1,
      items: [],
      location: 'BENCH',
      benchIndex: freeBenchIdx >= 0 ? freeBenchIdx : 0,
    };

    const mergeResult = tryMergeOwnedUnits([...ownedUnits, newUnit], itemBench);
    setOwnedUnits(mergeResult.units);
    setItemBench(mergeResult.itemBench);
    setGold((g) => g - def.cost);
    setShopSlots((prev) =>
      prev.map((s) => (s.slotIndex === slot.slotIndex ? { ...s, purchased: true } : s))
    );
    setPool((prev) => ({
      ...prev,
      [def.charId]: Math.max(0, (prev[def.charId] || 1) - 1),
    }));

    if (mergeResult.mergedEvents.length > 0) {
      const topMerge = mergeResult.mergedEvents[mergeResult.mergedEvents.length - 1];
      // No finisher/ultimate audio in Rider Chess — crisp buff chime instead
      soundFx.buff();
      setMergeBanner({ charId: topMerge.charId, star: topMerge.newStar });
      window.setTimeout(() => setMergeBanner(null), 2000);
      if (topMerge.newStar === 3) {
        setThreeStarMerges((c) => c + 1);
      }
    }
  };

  const handleRerollShop = () => {
    if (phase === 'COMBAT' || phase === 'MATCH_OVER') return;
    if (freeRerolls > 0) {
      soundFx.tap();
      setFreeRerolls((r) => r - 1);
      setShopSlots(rollChessShop(level, pool));
      return;
    }
    if (gold < 2) {
      showToast('ต้องการ 2 Gold เพื่อสุ่มร้านค้า');
      return;
    }
    soundFx.tap();
    setGold((g) => g - 2);
    setShopSlots(rollChessShop(level, pool));
  };

  const handleBuyXp = () => {
    if (phase === 'COMBAT' || phase === 'MATCH_OVER' || level >= 9) return;
    if (gold < 4) {
      showToast('ต้องการ 4 Gold เพื่อซื้อ XP (+4)');
      return;
    }
    soundFx.buff();
    setGold((g) => g - 4);
    let nextXp = xp + 4;
    let nextLv = level;
    while (nextLv < 9 && nextXp >= CHESS_XP_TO_NEXT[nextLv]) {
      nextXp -= CHESS_XP_TO_NEXT[nextLv];
      nextLv += 1;
    }
    setLevel(nextLv);
    setXp(nextXp);
  };

  const handleSellUnit = (uid: string) => {
    if (phase !== 'PREP') {
      showToast('ขายหมากได้เฉพาะช่วง PREP');
      return;
    }
    const unit = ownedUnits.find((u) => u.uid === uid);
    if (!unit) return;
    if (ownedUnits.length <= 1 && boardUnits.length <= 1) {
      showToast('ต้องมีไรเดอร์อย่างน้อย 1 ตัวในทีม');
      return;
    }
    soundFx.tap();
    const val = getUnitSellValue(unit.charId, unit.star);
    const copies = unit.star === 1 ? 1 : unit.star === 2 ? 3 : 9;
    setGold((g) => g + val);
    setItemBench((prev) => [...prev, ...unit.items]);
    setPool((prev) => ({
      ...prev,
      [unit.charId]: (prev[unit.charId] || 0) + copies,
    }));
    setOwnedUnits((prev) => prev.filter((u) => u.uid !== uid));
    if (selectedUnitUid === uid) setSelectedUnitUid(null);
  };

  const handleEquipItemOnUnit = (unitUid: string, itemBenchIndex: number) => {
    if (phase !== 'PREP') {
      showToast('สวมใส่อุปกรณ์ได้เฉพาะช่วง PREP');
      return;
    }
    const itemId = itemBench[itemBenchIndex];
    const unit = ownedUnits.find((u) => u.uid === unitUid);
    if (!itemId || !unit) return;

    const res = equipItemToOwnedUnit(unit, itemId);
    if (!res.equipped) {
      showToast('ไรเดอร์ตัวนี้ใส่อุปกรณ์ครบ 3 ชิ้นแล้ว!');
      return;
    }
    soundFx.buff();
    setOwnedUnits((prev) => prev.map((u) => (u.uid === unitUid ? res.updatedUnit : u)));
    setItemBench((prev) => prev.filter((_, idx) => idx !== itemBenchIndex));
    setSelectedItemIdx(null);
    if (res.craftedItem) {
      const crafted = CHESS_ALL_ITEMS_MAP[res.craftedItem];
      showToast(`หลอมสำเร็จ: ${crafted?.thName || crafted?.name || res.craftedItem}!`);
    }
  };

  const moveUnitToHex = (unitUid: string, targetRow: number, targetCol: number) => {
    if (phase !== 'PREP') return;
    if (targetRow < 3 || targetRow >= CHESS_ROWS || targetCol < 0 || targetCol >= CHESS_COLS) return;

    const unit = ownedUnits.find((u) => u.uid === unitUid);
    if (!unit) return;
    const occupant = ownedUnits.find(
      (u) => u.location === 'BOARD' && u.row === targetRow && u.col === targetCol
    );

    if (unit.location === 'BENCH' && !occupant && boardUnits.length >= teamCap) {
      showToast(`กระดานเต็ม ${teamCap}/${teamCap} แล้ว! อัปเลเวลหรือสวมเข็มขัดจอมทัพ`);
      return;
    }

    soundFx.tap();
    setOwnedUnits((prev) =>
      prev.map((u) => {
        if (u.uid === unit.uid) {
          return {
            ...u,
            location: 'BOARD',
            row: targetRow,
            col: targetCol,
            benchIndex: undefined,
          };
        }
        if (occupant && u.uid === occupant.uid) {
          if (unit.location === 'BOARD') {
            return { ...u, location: 'BOARD', row: unit.row, col: unit.col };
          }
          return {
            ...u,
            location: 'BENCH',
            benchIndex: unit.benchIndex,
            row: undefined,
            col: undefined,
          };
        }
        return u;
      })
    );
    setSelectedUnitUid(null);
  };

  const moveUnitToBench = (unitUid: string, targetBenchIdx: number) => {
    if (phase !== 'PREP') return;
    const unit = ownedUnits.find((u) => u.uid === unitUid);
    if (!unit) return;
    const occupant = ownedUnits.find(
      (u) => u.location === 'BENCH' && u.benchIndex === targetBenchIdx
    );

    if (unit.location === 'BOARD' && !occupant && boardUnits.length <= 1) {
      showToast('ต้องมีไรเดอร์อย่างน้อย 1 ตัวบนกระดาน');
      return;
    }

    soundFx.tap();
    setOwnedUnits((prev) =>
      prev.map((u) => {
        if (u.uid === unit.uid) {
          return {
            ...u,
            location: 'BENCH',
            benchIndex: targetBenchIdx,
            row: undefined,
            col: undefined,
          };
        }
        if (occupant && u.uid === occupant.uid) {
          if (unit.location === 'BENCH') {
            return { ...u, location: 'BENCH', benchIndex: unit.benchIndex };
          }
          return {
            ...u,
            location: 'BOARD',
            row: unit.row,
            col: unit.col,
            benchIndex: undefined,
          };
        }
        return u;
      })
    );
    setSelectedUnitUid(null);
  };

  const handleSelectChip = (chip: ChessAugmentDef) => {
    // Crisp buff sound (no ultimate/finisher audio in Rider Chess)
    soundFx.buff();
    setAugments((prev) => [...prev, chip]);
    setPendingAugmentChoices(null);

    if (chip.effect.goldBonus) setGold((g) => g + chip.effect.goldBonus!);
    if (chip.effect.xpBonus) {
      let nextXp = xp + chip.effect.xpBonus;
      let nextLv = level;
      while (nextLv < 9 && nextXp >= CHESS_XP_TO_NEXT[nextLv]) {
        nextXp -= CHESS_XP_TO_NEXT[nextLv];
        nextLv += 1;
      }
      setLevel(nextLv);
      setXp(nextXp);
    }
    if (chip.effect.grantComponents) {
      setItemBench((prev) => [...prev, ...chip.effect.grantComponents!]);
    }
    if (chip.effect.freeRerollsPerRound) {
      setFreeRerolls((r) => r + chip.effect.freeRerollsPerRound!);
    }
    showToast(`ติดตั้งชิป: ${chip.name}`);
  };

  const finalizeMatch = useCallback(
    (placement: number, stageLbl: string, totalWins: number) => {
      const placementMult = Math.max(1, 9 - placement);
      const gashatAwarded: RiderChessMatchResult['gashatAwarded'] =
        placement === 1
          ? !hasMaximumGashat
            ? 'MAXIMUM_MIGHTY_X'
            : !hasHyperMutekiGashat
              ? 'HYPER_MUTEKI'
              : null
          : null;
      const result: RiderChessMatchResult = {
        placement,
        finalStage: stageLbl,
        threeStarCount: threeStarMerges,
        winsCount: totalWins,
        gashatAwarded,
        rewards: {
          gems:
            placement === 1
              ? 320
              : placement <= 4
                ? 140 + placementMult * 22
                : 60 + placementMult * 12,
          gold: 600 + placementMult * 350,
          coreCrystal: placement <= 2 ? 8 : placement <= 4 ? 5 : 2,
          commanderExp: 80 + placementMult * 32,
          chessPoints: placement === 1 ? 150 : placement <= 4 ? 60 + placementMult * 15 : 20,
        },
      };
      setPhase('MATCH_OVER');
      setMatchResult(result);
      onFinishMatch(result);
    },
    [hasHyperMutekiGashat, hasMaximumGashat, onFinishMatch, threeStarMerges]
  );

  const startCombatPhase = useCallback(() => {
    if (phase !== 'PREP') return;
    if (pendingAugmentChoices) return;

    let activeBoard = boardUnits;
    if (activeBoard.length === 0 && benchUnits.length > 0) {
      const first = benchUnits[0];
      setOwnedUnits((prev) =>
        prev.map((u) =>
          u.uid === first.uid
            ? { ...u, location: 'BOARD', row: 4, col: 3, benchIndex: undefined }
            : u
        )
      );
      activeBoard = [{ ...first, location: 'BOARD', row: 4, col: 3, benchIndex: undefined }];
    }

    const activeRival =
      rivals.find((r) => r.id === currentRivalId && !r.eliminated) ||
      rivals.find((r) => !r.eliminated);
    const initialCombat = initChessCombat({
      playerBoardUnits: activeBoard,
      playerTraits: computeActiveTraits(
        activeBoard.map((u) => ({ charId: u.charId, items: u.items }))
      ),
      playerAugments: augments,
      creepEnemies: currentRound.isCreepRound ? currentRound.creepEnemies : undefined,
      rival:
        !currentRound.isCreepRound && activeRival
          ? {
              template: activeRival.template,
              stageNum: currentRound.stageNum,
              roundNum: currentRound.roundNum,
            }
          : undefined,
    });

    soundFx.attack();
    setSelectedUnitUid(null);
    setSelectedItemIdx(null);
    setCombatState(initialCombat);
    setPhase('COMBAT');
  }, [phase, pendingAugmentChoices, boardUnits, benchUnits, rivals, currentRivalId, augments, currentRound]);

  // Prep countdown timer
  useEffect(() => {
    if (phase !== 'PREP' || timerPaused || pendingAugmentChoices) return;
    const id = window.setInterval(() => {
      setPrepTimer((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          startCombatPhase();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timerPaused, pendingAugmentChoices, startCombatPhase]);

  // Real-time combat simulation loop
  const combatSpeedRef = useRef(combatSpeed);
  combatSpeedRef.current = combatSpeed;

  useEffect(() => {
    if (phase !== 'COMBAT') return;
    const tickMs = 80;
    const timer = window.setInterval(() => {
      setCombatState((prev) => {
        if (!prev || prev.finished) return prev;
        return stepChessCombat(prev, tickMs * combatSpeedRef.current);
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Rider Chess intentionally plays NO ultimate/finisher audio — only light attack hits
  useEffect(() => {
    if (phase !== 'COMBAT' || !combatState) return;
    if ((combatState.attackHits || 0) > 0) {
      soundFx.attackThrottled(240);
    }
  }, [phase, combatState]);

  // Handle combat end
  useEffect(() => {
    if (phase !== 'COMBAT' || !combatState?.finished) return;

    setPhase('ROUND_END');

    const won = combatState.winner === 'PLAYER';
    const nextWins = won ? winsCount + 1 : winsCount;
    if (won) {
      soundFx.victory();
      setWinsCount(nextWins);
    } else {
      soundFx.hit();
    }

    const nextStreak = won ? (streak > 0 ? streak + 1 : 1) : streak < 0 ? streak - 1 : -1;
    setStreak(nextStreak);

    let nextPlayerHp = playerHp;
    if (!won) {
      const dmg = 4 + currentRound.stageNum * 3 + combatState.enemySurvivors * 3;
      nextPlayerHp = Math.max(0, playerHp - dmg);
      setPlayerHp(nextPlayerHp);
    }

    const nextRivals = rivals.map((r, idx) => {
      if (r.eliminated) return r;
      if (!currentRound.isCreepRound && r.id === currentRivalId && won) {
        const dmgToRival = 6 + currentRound.stageNum * 3 + combatState.playerSurvivors * 3;
        const hp = Math.max(0, r.hp - dmgToRival);
        return {
          ...r,
          hp,
          eliminated: hp <= 0,
          eliminatedRound: hp <= 0 ? roundIdx : undefined,
        };
      }
      if (!currentRound.isCreepRound && (idx + roundIdx) % 2 === 0) {
        const passiveDmg = 5 + currentRound.stageNum * 2 + Math.floor(Math.random() * 6);
        const hp = Math.max(0, r.hp - passiveDmg);
        return {
          ...r,
          hp,
          eliminated: hp <= 0,
          eliminatedRound: hp <= 0 ? roundIdx : undefined,
        };
      }
      return r;
    });
    setRivals(nextRivals);

    // Drop Items & Gold on PvE Rounds
    if (currentRound.isCreepRound && won) {
      const dropped: string[] = [];
      for (let i = 0; i < currentRound.dropItemsCount; i++) {
        const rollKey = currentRound.stageNum >= 2 && Math.random() < 0.35;
        const comp = rollKey
          ? 'driver_key'
          : COMPONENT_IDS[Math.floor(Math.random() * 5)];
        dropped.push(comp);
      }
      if (dropped.length > 0) {
        setItemBench((prev) => [...prev, ...dropped]);
      }
      if (currentRound.dropGold > 0) {
        setGold((g) => g + currentRound.dropGold);
      }
    }

    const aliveRivalsCount = nextRivals.filter((r) => !r.eliminated).length;
    if (nextPlayerHp <= 0) {
      const placement = Math.min(8, aliveRivalsCount + 1);
      window.setTimeout(() => {
        finalizeMatch(placement, currentRound.stageLabel, nextWins);
      }, 1300);
      return;
    }

    if (aliveRivalsCount === 0 || (roundIdx >= CHESS_MATCH_ROUNDS.length - 1 && won)) {
      window.setTimeout(() => {
        finalizeMatch(1, currentRound.stageLabel, nextWins);
      }, 1300);
      return;
    }

    window.setTimeout(() => {
      const streakAbs = Math.abs(nextStreak);
      const streakGold = streakAbs >= 5 ? 3 : streakAbs >= 3 ? 2 : streakAbs >= 2 ? 1 : 0;
      const winBonus = won ? 1 : 0;
      const baseRoundGold = 5;
      const interestGold = Math.min(interestCap, Math.floor(gold / 10));

      setGold((g) => g + baseRoundGold + interestGold + streakGold + winBonus);

      let nextXp = xp + 2;
      let nextLv = level;
      while (nextLv < 9 && nextXp >= CHESS_XP_TO_NEXT[nextLv]) {
        nextXp -= CHESS_XP_TO_NEXT[nextLv];
        nextLv += 1;
      }
      setLevel(nextLv);
      setXp(nextXp);

      const freeFromChip = augments.reduce((s, a) => s + (a.effect.freeRerollsPerRound || 0), 0);
      setFreeRerolls(freeFromChip);

      if (!shopLocked) {
        setShopSlots(rollChessShop(nextLv, pool));
      } else {
        setShopLocked(false);
      }

      setRoundIdx((r) => Math.min(CHESS_MATCH_ROUNDS.length - 1, r + 1));
      setPrepTimer(28);
      setCombatState(null);
      setPhase('PREP');
    }, 1450);
  }, [phase, combatState]);

  const selectedUnit = useMemo(
    () => ownedUnits.find((u) => u.uid === selectedUnitUid) || null,
    [ownedUnits, selectedUnitUid]
  );

  // Lobby standings (Player + 7 Rivals)
  const lobbyStandings = useMemo(() => {
    const entries = [
      {
        id: 'PLAYER',
        name: 'คุณ',
        hp: playerHp,
        isPlayer: true,
        eliminated: playerHp <= 0,
        color: '#FDE047',
      },
      ...rivals.map((r, idx) => ({
        id: r.id,
        name: r.template.name.split(' ')[1] || r.template.name,
        hp: r.hp,
        isPlayer: false,
        eliminated: r.eliminated,
        color: RIVAL_DOT_COLORS[idx % RIVAL_DOT_COLORS.length],
      })),
    ];
    return entries.sort((a, b) => b.hp - a.hp);
  }, [playerHp, rivals]);

  // Combat Damage Meter
  const damageMeter = useMemo(() => {
    if (!combatState) return [];
    return combatState.units
      .filter((u) => u.side === 'PLAYER')
      .sort((a, b) => b.damageDealt - a.damageDealt);
  }, [combatState]);

  const maxDamageInMeter = Math.max(1, damageMeter[0]?.damageDealt || 1);
  const currentOdds = CHESS_SHOP_ODDS[Math.max(3, Math.min(9, level))];

  return (
    <div className="fixed inset-0 z-[75] bg-[#0B1020] text-[#F1EDE4] overflow-hidden select-none">
      {/* FULL-BRIGHTNESS ARENA STAGE BACKGROUND */}
      <img
        src={currentRound.bgImage}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-100 pointer-events-none transition-opacity duration-500"
        style={{ imageRendering: 'pixelated' }}
      />
      {/* Ultra-light edge vignette so coliseum statues, lights & floor shine clearly */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(6,10,20,0.04) 40%, rgba(5,8,16,0.38) 88%, rgba(4,6,14,0.62) 100%)',
        }}
      />
      <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#060914]/70 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#060914]/82 via-[#060914]/25 to-transparent pointer-events-none" />

      {/* Subtle Pixel Corner Torch Glows (Golden Spatula arena atmosphere) */}
      <div className="pointer-events-none absolute top-[14%] left-[5%] w-24 h-24 rounded-full bg-amber-400/12 blur-2xl" />
      <div className="pointer-events-none absolute top-[14%] right-[5%] w-24 h-24 rounded-full bg-cyan-400/14 blur-2xl" />

      {/* ==================== TOP FLOATING SLIM HUD ==================== */}
      <div className="absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 px-2 sm:px-3 pt-1.5 sm:pt-2 pointer-events-none">
        {/* Top-Left Utility Buttons */}
        <div className="flex items-center gap-1 pointer-events-auto">
          <button
            onClick={() => {
              soundFx.tap();
              onExitArena();
            }}
            aria-label="ออกจากกระดาน"
            className="h-8 px-2 bg-[#0D1326]/88 hover:bg-rose-800/90 text-slate-100 text-[11px] font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden md:inline">ออก</span>
          </button>

          <button
            onClick={() => setCombatSpeed((s) => (s === 1 ? 2 : s === 2 ? 3 : 1))}
            className="h-8 px-2 bg-[#0D1326]/88 hover:bg-[#1B2644] text-cyan-300 text-[11px] font-mono font-bold pixel-btn cursor-pointer tabular-nums whitespace-nowrap"
            title="ความเร็วต่อสู้"
          >
            {combatSpeed}×
          </button>

          {phase === 'PREP' && (
            <button
              onClick={() => setTimerPaused((p) => !p)}
              aria-label={timerPaused ? 'เปิดนับเวลา' : 'หยุดเวลา'}
              className="h-8 w-8 bg-[#0D1326]/88 hover:bg-[#1B2644] pixel-btn flex items-center justify-center cursor-pointer"
            >
              {timerPaused ? (
                <Play className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <Pause className="w-3.5 h-3.5 text-amber-300" />
              )}
            </button>
          )}

          <button
            onClick={() => {
              soundFx.tap();
              setShowRecipes(true);
            }}
            aria-label="สูตรหลอมอุปกรณ์"
            className="h-8 px-2 bg-[#0D1326]/88 hover:bg-[#232048] text-amber-200 text-[11px] font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden lg:inline">สูตรหลอม</span>
          </button>

          <button
            onClick={onToggleSound}
            aria-label="เปิดปิดเสียง"
            className="h-8 w-8 bg-[#0D1326]/88 hover:bg-[#1B2644] pixel-btn flex items-center justify-center cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>
        </div>

        {/* Top-Center Golden Spatula Style Stage Plaque */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 bg-[#0C1224]/90 border-2 border-[#D9B675]/80 px-2.5 sm:px-3.5 h-8 sm:h-9 shadow-[0_4px_14px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.16)]">
          <div className="flex items-center gap-1 shrink-0">
            <Crown className="w-3.5 h-3.5 text-amber-300" />
            <span
              className="text-[11px] sm:text-xs font-mono font-bold text-amber-300 tabular-nums"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {currentRound.stageLabel}
            </span>
          </div>

          {/* Stage Round Progress Pips */}
          <div className="hidden sm:flex items-center gap-1 px-1.5 border-x border-[#D9B675]/30">
            {stageRoundsList.map((sr) => {
              const isCurrent = sr.stageLabel === currentRound.stageLabel;
              const isPast = sr.roundNum < currentRound.roundNum;
              return (
                <div
                  key={sr.stageLabel}
                  title={sr.title}
                  className={`w-4 h-4 flex items-center justify-center border text-[8px] ${
                    isCurrent
                      ? 'bg-amber-400 text-[#090B14] border-yellow-200 font-bold'
                      : isPast
                        ? 'bg-emerald-700/80 text-emerald-100 border-emerald-400/60'
                        : 'bg-[#121930] text-slate-400 border-slate-600/70'
                  }`}
                >
                  {sr.isCreepRound ? (
                    <Shield className="w-2.5 h-2.5" />
                  ) : (
                    <Swords className="w-2.5 h-2.5" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Phase Timer / Status */}
          <span
            className={`text-[11px] font-mono font-bold tabular-nums whitespace-nowrap ${
              phase === 'COMBAT'
                ? combatState?.overtime
                  ? 'text-rose-300'
                  : 'text-orange-300'
                : phase === 'ROUND_END'
                  ? combatState?.winner === 'PLAYER'
                    ? 'text-emerald-300'
                    : 'text-rose-300'
                  : 'text-emerald-300'
            }`}
          >
            {phase === 'PREP'
              ? `${prepTimer}s`
              : phase === 'COMBAT'
                ? combatState?.overtime
                  ? 'OVERTIME'
                  : 'FIGHT'
                : phase === 'ROUND_END'
                  ? combatState?.winner === 'PLAYER'
                    ? 'WIN!'
                    : 'LOSE'
                  : 'END'}
          </span>

          {/* Team Cap */}
          <div
            className={`flex items-center gap-1 pl-1.5 border-l border-[#D9B675]/30 text-[11px] font-mono font-bold tabular-nums whitespace-nowrap ${
              boardUnits.length < teamCap ? 'text-amber-300' : 'text-sky-200'
            }`}
          >
            <Users className="w-3 h-3" />
            <span>
              {boardUnits.length}/{teamCap}
            </span>
          </div>

          {/* Immediate Fight CTA during PREP */}
          {phase === 'PREP' && (
            <button
              onClick={startCombatPhase}
              className="h-6 px-2 bg-gradient-to-b from-[#FDE047] to-[#D97706] hover:brightness-110 text-[#090B14] text-[10px] font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ml-0.5"
            >
              <Swords className="w-3 h-3" />
              <span>สู้!</span>
            </button>
          )}
        </div>

        {/* Top-Right Compact Overclock Chips & Player HP */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {augments.length > 0 && (
            <div className="hidden sm:flex items-center gap-1 bg-[#0D1326]/86 border border-[#D9B675]/55 px-1.5 h-8">
              {augments.map((chip) => (
                <div
                  key={chip.id}
                  title={`${chip.name}: ${chip.desc}`}
                  className="flex items-center justify-center w-6 h-6 bg-black/45 border border-white/15"
                >
                  <ChessChipPixelIcon tier={chip.tier} size={18} />
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 bg-[#1A0D18]/90 border-2 border-rose-500/75 px-2 h-8 shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-500/50" />
            <span className="text-xs font-mono font-bold text-rose-100 tabular-nums">{playerHp}</span>
          </div>
        </div>
      </div>

      {/* ==================== LEFT FLOATING EDGE RAIL: SYNERGIES + GEAR VAULT ==================== */}
      <aside className="absolute left-1.5 sm:left-2.5 top-[48px] sm:top-[54px] bottom-[96px] sm:bottom-[112px] z-20 w-[108px] sm:w-[138px] lg:w-[162px] flex flex-col gap-2 pointer-events-none">
        {/* Compact Synergy List */}
        <div className="flex flex-col gap-1 max-h-[58%] overflow-y-auto no-scrollbar pointer-events-auto">
          {activeTraits.length === 0 ? (
            <div className="bg-[#0B1022]/75 border border-white/15 px-2 py-1.5 text-[9.5px] text-slate-300 leading-snug backdrop-blur-[1px]">
              วางไรเดอร์ 2 ตัวขึ้นไปเพื่อเปิด Synergy
            </div>
          ) : (
            activeTraits.map((t) => {
              const def = CHESS_TRAITS[t.traitId];
              const isActive = t.activeTierIndex >= 0;
              const tierLabel = isActive ? def.tiers[t.activeTierIndex].tier : 'INACTIVE';
              const frameStyle =
                tierLabel === 'PRISMATIC'
                  ? 'border-fuchsia-400 bg-fuchsia-950/78 text-fuchsia-100'
                  : tierLabel === 'GOLD'
                    ? 'border-amber-400 bg-amber-950/78 text-amber-100'
                    : tierLabel === 'SILVER'
                      ? 'border-slate-300 bg-slate-800/82 text-slate-100'
                      : tierLabel === 'BRONZE'
                        ? 'border-orange-400 bg-orange-950/74 text-orange-100'
                        : 'border-slate-600/70 bg-[#0B1022]/74 text-slate-300';
              return (
                <button
                  key={t.traitId}
                  onClick={() => setHoveredTrait((cur) => (cur === t.traitId ? null : t.traitId))}
                  className={`w-full text-left border px-1.5 py-1 backdrop-blur-[1px] cursor-pointer transition-transform active:scale-98 ${frameStyle}`}
                >
                  <div className="flex items-center gap-1.5">
                    <div className="w-5 h-5 bg-black/55 border border-white/15 flex items-center justify-center shrink-0">
                      <ChessTraitPixelIcon
                        traitId={t.traitId}
                        color={isActive ? def.accent : '#64748B'}
                        size={13}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold truncate leading-tight">
                          {def.name}
                        </span>
                        <span className="text-[9.5px] font-mono font-bold tabular-nums shrink-0 opacity-95">
                          {t.count}/{t.nextCount ?? t.count}
                        </span>
                      </div>
                      {hoveredTrait === t.traitId && t.activeSummary && (
                        <div className="text-[8.5px] text-amber-200 leading-tight mt-0.5">
                          {t.activeSummary}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Floating Gear Vault (Golden Spatula left-edge item tray!) */}
        <div className="mt-auto pointer-events-auto bg-[#0B1022]/80 border border-[#D9B675]/65 p-1.5 backdrop-blur-[1px] shadow-[0_6px_18px_rgba(0,0,0,0.45)]">
          <div className="flex items-center justify-between text-[9px] font-mono font-bold text-amber-300 mb-1 px-0.5">
            <span>คลังอุปกรณ์</span>
            <span className="tabular-nums">{itemBench.length}</span>
          </div>
          {itemBench.length === 0 ? (
            <div className="text-[9px] text-slate-400 text-center py-2 border border-dashed border-slate-600/60">
              ว่าง
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1">
              {itemBench.map((itemId, idx) => {
                const item = CHESS_ALL_ITEMS_MAP[itemId];
                const isPicked = selectedItemIdx === idx;
                return (
                  <button
                    key={`${itemId}-${idx}`}
                    disabled={phase !== 'PREP'}
                    onClick={() => {
                      soundFx.tap();
                      setSelectedItemIdx(isPicked ? null : idx);
                    }}
                    title={item ? `${item.thName} (${item.name}): ${item.desc}` : itemId}
                    className={`aspect-square border flex items-center justify-center cursor-pointer transition-all ${
                      isPicked
                        ? 'border-amber-300 bg-amber-500/35 ring-2 ring-amber-300'
                        : item?.isKeyCraft || itemId === 'driver_key'
                          ? 'border-yellow-400/90 bg-amber-950/75 hover:brightness-125'
                          : 'border-slate-500/75 bg-[#121931]/90 hover:border-cyan-300'
                    }`}
                  >
                    <ChessItemPixelIcon itemId={itemId} size={22} />
                  </button>
                );
              })}
            </div>
          )}
          {selectedItemIdx !== null && itemBench[selectedItemIdx] && (
            <div className="mt-1.5 bg-[#090D1C]/95 border border-amber-400/70 p-1.5 space-y-0.5">
              <div className="text-[9.5px] font-bold text-amber-300 truncate">
                {CHESS_ALL_ITEMS_MAP[itemBench[selectedItemIdx]]?.thName}
              </div>
              <div className="text-[8.5px] text-slate-200 leading-tight">
                {CHESS_ALL_ITEMS_MAP[itemBench[selectedItemIdx]]?.desc}
              </div>
              <div className="text-[8px] text-emerald-300 pt-0.5">
                แตะไรเดอร์เพื่อสวม/หลอม
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* ==================== RIGHT FLOATING EDGE RAIL: LOBBY / DAMAGE / INSPECTOR ==================== */}
      <aside className="absolute right-1.5 sm:right-2.5 top-[48px] sm:top-[54px] bottom-[96px] sm:bottom-[112px] z-20 w-[108px] sm:w-[132px] lg:w-[152px] flex flex-col gap-1.5 pointer-events-none">
        {/* Compact Segmented Toggle */}
        <div className="grid grid-cols-2 bg-[#0B1022]/85 border border-[#D9B675]/60 pointer-events-auto shrink-0">
          <button
            onClick={() => setRightTab('LOBBY')}
            className={`py-1 text-[9px] font-mono font-bold cursor-pointer ${
              rightTab === 'LOBBY'
                ? 'bg-[#D9B675] text-[#090B14]'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            ผู้เล่น (8)
          </button>
          <button
            onClick={() => setRightTab('DAMAGE')}
            className={`py-1 text-[9px] font-mono font-bold cursor-pointer ${
              rightTab === 'DAMAGE'
                ? 'bg-[#D9B675] text-[#090B14]'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            ดาเมจ
          </button>
        </div>

        {/* Lobby 8-player Compact Strip or Live Damage Meter */}
        <div className="flex flex-col gap-1 overflow-y-auto no-scrollbar pointer-events-auto">
          {rightTab === 'LOBBY' ? (
            lobbyStandings.map((entry, idx) => (
              <div
                key={entry.id}
                className={`px-1.5 py-1 border backdrop-blur-[1px] ${
                  entry.isPlayer
                    ? 'bg-amber-950/82 border-amber-400 text-amber-200'
                    : entry.eliminated
                      ? 'bg-black/55 border-slate-800 text-slate-500 line-through'
                      : 'bg-[#0B1022]/78 border-slate-600/60 text-slate-100'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[9.5px] font-bold">
                  <span className="inline-flex items-center gap-1 min-w-0">
                    <span
                      className="w-2.5 h-2.5 shrink-0 border border-black/80"
                      style={{ backgroundColor: entry.eliminated ? '#475569' : entry.color }}
                    />
                    <span className="truncate">
                      {idx + 1}. {entry.name}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums shrink-0">{entry.hp}</span>
                </div>
                <div className="mt-0.5 h-[3px] bg-black/65 overflow-hidden">
                  <div
                    className={
                      entry.isPlayer
                        ? 'h-full bg-amber-400'
                        : entry.eliminated
                          ? 'h-full bg-slate-600'
                          : 'h-full bg-emerald-400'
                    }
                    style={{ width: `${Math.max(0, Math.min(100, entry.hp))}%` }}
                  />
                </div>
              </div>
            ))
          ) : damageMeter.length === 0 ? (
            <div className="bg-[#0B1022]/78 border border-white/15 px-2 py-3 text-[9.5px] text-slate-300 text-center">
              เริ่มสู้เพื่อดูดาเมจทีม
            </div>
          ) : (
            damageMeter.map((u) => (
              <div
                key={u.uid}
                className="bg-[#0B1022]/82 border border-white/15 px-1.5 py-1 space-y-0.5"
              >
                <div className="flex items-center justify-between text-[9.5px] font-mono gap-1">
                  <span className="text-slate-100 truncate">
                    {u.name} {'★'.repeat(u.star)}
                  </span>
                  <span className="text-amber-300 font-bold tabular-nums shrink-0">
                    {u.damageDealt}
                  </span>
                </div>
                <div className="h-1 bg-black/70 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-rose-500"
                    style={{ width: `${Math.round((u.damageDealt / maxDamageInMeter) * 100)}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Contextual Selected Unit Mini Inspector */}
        {selectedUnit && (() => {
          const def = CHESS_UNIT_MAP[selectedUnit.charId];
          const charDef = CHARACTER_MAP[selectedUnit.charId];
          if (!def) return null;
          const traits = getUnitTraitsWithItems(selectedUnit);
          const mult = selectedUnit.star === 1 ? 1 : selectedUnit.star === 2 ? 1.8 : 3.2;
          return (
            <div className="mt-auto pointer-events-auto bg-[#0C1226]/92 border-2 border-amber-400/80 p-1.5 space-y-1 shadow-[0_6px_18px_rgba(0,0,0,0.55)]">
              <div className="flex items-center gap-1.5">
                {charDef && (
                  <div className="w-8 h-8 bg-black/50 border border-white/15 flex items-center justify-center shrink-0">
                    <PixelSprite
                      character={charDef}
                      mode="BATTLE"
                      anim="IDLE"
                      size={30}
                      formMode={selectedUnit.star === 3 ? 'FINAL' : 'BASE'}
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold text-white truncate">{def.name}</span>
                    <span className="text-[9px] font-mono text-amber-300 shrink-0">
                      {'★'.repeat(selectedUnit.star)}
                    </span>
                  </div>
                  <div className="text-[8.5px] text-sky-200 truncate">
                    {traits.map((t) => CHESS_TRAITS[t].name).join(' · ')}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-0.5 text-[9px] font-mono text-slate-200 tabular-nums bg-black/40 px-1 py-0.5">
                <span>HP {Math.round(def.baseHp * mult)}</span>
                <span>
                  ATK{' '}
                  {Math.round(
                    def.baseAtk * (selectedUnit.star === 1 ? 1 : selectedUnit.star === 2 ? 1.65 : 2.8)
                  )}
                </span>
              </div>
              <div className="text-[8.5px] text-amber-100 leading-tight line-clamp-2">
                <strong className="text-amber-300">{def.abilityName}:</strong> {def.abilityDesc}
              </div>
              {phase === 'PREP' && (
                <button
                  onClick={() => handleSellUnit(selectedUnit.uid)}
                  className="w-full py-1 bg-rose-700 hover:bg-rose-600 text-white text-[9.5px] font-bold pixel-btn inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>ขาย +{getUnitSellValue(selectedUnit.charId, selectedUnit.star)}G</span>
                </button>
              )}
            </div>
          );
        })()}
      </aside>

      {/* ==================== CENTER OPEN ARENA: HEX BOARD + 9-SLOT BENCH ==================== */}
      <main
        className={`absolute inset-x-[116px] sm:inset-x-[148px] lg:inset-x-[172px] top-[44px] sm:top-[50px] z-10 flex flex-col justify-end gap-1 sm:gap-1.5 transition-all duration-200 ${
          shopOpen
            ? 'bottom-[82px] sm:bottom-[96px]'
            : 'bottom-[10px] sm:bottom-[14px]'
        }`}
      >
        {/* Merge Celebration & Toast Alerts */}
        {mergeBanner && (
          <div className="absolute top-1 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1 bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 text-[#090B14] font-bold text-[11px] sm:text-xs pixel-frame-gold shadow-2xl whitespace-nowrap">
            ★{mergeBanner.star} UPGRADE · {CHESS_UNIT_MAP[mergeBanner.charId]?.name}
            {mergeBanner.star === 3 ? ' (FINAL FORM!)' : ''}
          </div>
        )}
        {toastMsg && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-40 px-3 py-1 bg-[#0C1226]/95 border-2 border-amber-400 text-amber-200 text-[10px] sm:text-[11px] font-mono font-bold shadow-xl whitespace-nowrap">
            {toastMsg}
          </div>
        )}

        {/* TRANSPARENT OPEN HEX BATTLEFIELD (shows coliseum floor clearly!) */}
        <div className="relative flex-1 min-h-0 flex flex-col justify-center items-center overflow-visible">
          {/* Subtle Center Arena Count Emblem (Golden Spatula style) */}
          {phase === 'PREP' && (
            <div
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-3xl sm:text-5xl font-bold tracking-widest opacity-18 text-amber-100 select-none"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {boardUnits.length}/{teamCap}
            </div>
          )}

          <div className="w-full max-w-[780px] flex-1 min-h-0 flex flex-col justify-center gap-0.5">
            {Array.from({ length: CHESS_ROWS }).map((_, r) => {
              const isPlayerSide = r >= 3;
              const isOffset = r % 2 === 1;

              return (
                <div
                  key={r}
                  className={`flex items-center justify-center gap-0.5 sm:gap-1 flex-1 min-h-0 ${
                    isOffset ? 'pl-[4%] sm:pl-[5%]' : 'pr-[4%] sm:pr-[5%]'
                  }`}
                >
                  {Array.from({ length: CHESS_COLS }).map((__, c) => {
                    const prepPlayerUnit =
                      phase === 'PREP'
                        ? boardUnits.find((u) => u.row === r && u.col === c) || null
                        : null;
                    const prepEnemyUnit =
                      phase === 'PREP'
                        ? previewEnemyUnits.find((u) => u.row === r && u.col === c) || null
                        : null;
                    const combatUnitsAtHex =
                      phase !== 'PREP' && combatState
                        ? combatState.units.filter((u) => u.row === r && u.col === c && u.hp > 0)
                        : [];
                    const activeCombatUnit: ChessCombatUnit | null = combatUnitsAtHex[0] || null;
                    const popupsAtHex =
                      phase !== 'PREP' && combatState
                        ? combatState.popups.filter((p) => p.row === r && p.col === c)
                        : [];
                    const vfxAtHex =
                      phase !== 'PREP' && combatState
                        ? combatState.vfx.filter((v) => v.toRow === r && v.toCol === c)
                        : [];

                    const isSelected = Boolean(
                      prepPlayerUnit && prepPlayerUnit.uid === selectedUnitUid
                    );
                    const canPlaceHere =
                      phase === 'PREP' &&
                      isPlayerSide &&
                      (selectedUnitUid !== null || dragUnitUid !== null);

                    const charDef = prepPlayerUnit
                      ? CHARACTER_MAP[prepPlayerUnit.charId]
                      : prepEnemyUnit?.charId
                        ? CHARACTER_MAP[prepEnemyUnit.charId]
                        : activeCombatUnit?.charId
                          ? CHARACTER_MAP[activeCombatUnit.charId]
                          : undefined;

                    const enemyDef = prepEnemyUnit?.enemyDef || activeCombatUnit?.enemyDef;
                    const starVal =
                      prepPlayerUnit?.star || prepEnemyUnit?.star || activeCombatUnit?.star || 1;
                    const unitItems = prepPlayerUnit?.items || activeCombatUnit?.items || [];
                    const hasOccupant = Boolean(charDef || enemyDef);

                    const starColor =
                      starVal === 3
                        ? 'text-amber-300 drop-shadow-[0_0_5px_rgba(251,191,36,0.95)]'
                        : starVal === 2
                          ? 'text-sky-300'
                          : 'text-slate-100';

                    return (
                      <div
                        key={`${r}-${c}`}
                        draggable={Boolean(phase === 'PREP' && prepPlayerUnit)}
                        onDragStart={() => {
                          if (phase === 'PREP' && prepPlayerUnit) setDragUnitUid(prepPlayerUnit.uid);
                        }}
                        onDragOver={(e) => {
                          if (phase === 'PREP' && isPlayerSide) e.preventDefault();
                        }}
                        onDrop={() => {
                          if (phase === 'PREP' && isPlayerSide && dragUnitUid) {
                            moveUnitToHex(dragUnitUid, r, c);
                            setDragUnitUid(null);
                          }
                        }}
                        onClick={() => {
                          if (phase !== 'PREP') return;
                          if (selectedItemIdx !== null && prepPlayerUnit) {
                            handleEquipItemOnUnit(prepPlayerUnit.uid, selectedItemIdx);
                            return;
                          }
                          if (isPlayerSide && selectedUnitUid) {
                            if (prepPlayerUnit?.uid === selectedUnitUid) {
                              setSelectedUnitUid(null);
                            } else {
                              moveUnitToHex(selectedUnitUid, r, c);
                            }
                            return;
                          }
                          if (prepPlayerUnit) {
                            soundFx.tap();
                            setSelectedUnitUid(prepPlayerUnit.uid);
                          }
                        }}
                        className={`relative flex-1 h-full min-w-0 max-w-[96px] flex flex-col items-center justify-center transition-transform ${
                          isSelected ? 'z-20' : phase === 'PREP' && (isPlayerSide || prepPlayerUnit) ? 'z-10' : ''
                        } ${phase === 'PREP' && isPlayerSide ? 'cursor-pointer' : ''}`}
                      >
                        {/* Ultra-clean Hex Floor Tile — barely tinted so arena art shines! */}
                        <div
                          className={`pointer-events-none absolute inset-[2px] border transition-colors ${
                            isSelected
                              ? 'border-amber-300 bg-amber-400/28 shadow-[0_0_14px_rgba(251,191,36,0.5)]'
                              : canPlaceHere
                                ? 'border-emerald-300/80 bg-emerald-400/18'
                                : isPlayerSide
                                  ? 'border-amber-200/28 bg-[#0E172E]/18 hover:bg-amber-300/16 hover:border-amber-300/65'
                                  : 'border-rose-300/18 bg-[#240B1A]/12'
                          }`}
                          style={{
                            clipPath:
                              'polygon(14% 0%, 86% 0%, 100% 24%, 100% 76%, 86% 100%, 14% 100%, 0% 76%, 0% 24%)',
                          }}
                        />

                        {/* Ground Contact Shadow / Team Ring */}
                        {hasOccupant && (
                          <div
                            className={`pointer-events-none absolute bottom-0.5 w-[64%] h-2 rounded-full ${
                              isSelected
                                ? 'bg-amber-300/55 shadow-[0_0_10px_rgba(251,191,36,0.8)]'
                                : activeCombatUnit?.side === 'ENEMY' || prepEnemyUnit
                                  ? 'bg-rose-500/40'
                                  : 'bg-sky-400/38'
                            }`}
                          />
                        )}

                        {/* Damage / Heal Popups */}
                        {popupsAtHex.map((p) => (
                          <div
                            key={p.id}
                            className={`animate-float-damage pointer-events-none absolute -top-2 left-1/2 z-40 font-mono font-bold text-[10px] sm:text-xs whitespace-nowrap drop-shadow-[0_1px_1px_#000] ${
                              p.tone === 'heal'
                                ? 'text-emerald-300'
                                : p.tone === 'shield'
                                  ? 'text-cyan-300'
                                  : p.tone === 'skill'
                                    ? 'text-amber-300'
                                    : p.tone === 'crit'
                                      ? 'text-orange-300'
                                      : 'text-white'
                            }`}
                          >
                            {p.text}
                          </div>
                        ))}

                        {/* Impact VFX */}
                        {vfxAtHex.map((vx) => (
                          <div
                            key={vx.id}
                            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
                          >
                            {vx.customVfxKind ? (
                              <PixelImpactVfx kind={vx.customVfxKind} compact />
                            ) : (
                              <div
                                className="w-[68%] h-[68%] border-2 animate-shockwave"
                                style={{
                                  borderColor: vx.color,
                                  backgroundColor: `${vx.color}28`,
                                }}
                              />
                            )}
                          </div>
                        ))}

                        {(charDef || enemyDef) && (
                          <div className="relative flex flex-col items-center justify-end w-full h-full pb-0.5 pointer-events-none">
                            {/* Star & Combat Bars */}
                            <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center w-[86%]">
                              <div
                                className={`text-[9px] sm:text-[10px] font-bold leading-none drop-shadow-[0_1px_2px_#000] ${starColor}`}
                              >
                                {'★'.repeat(starVal)}
                              </div>

                              {activeCombatUnit && (
                                <div className="w-full space-y-[1px] mt-0.5 shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                                  <div className="h-1.5 bg-black/90 border border-black overflow-hidden flex">
                                    <div
                                      className={`h-full transition-all duration-100 ${
                                        activeCombatUnit.side === 'PLAYER'
                                          ? 'bg-emerald-400'
                                          : 'bg-rose-500'
                                      }`}
                                      style={{
                                        width: `${Math.max(
                                          0,
                                          Math.round((activeCombatUnit.hp / activeCombatUnit.maxHp) * 100)
                                        )}%`,
                                      }}
                                    />
                                    {activeCombatUnit.shield > 0 && (
                                      <div
                                        className="h-full bg-slate-100"
                                        style={{
                                          width: `${Math.min(
                                            40,
                                            Math.round(
                                              (activeCombatUnit.shield / activeCombatUnit.maxHp) * 100
                                            )
                                          )}%`,
                                        }}
                                      />
                                    )}
                                  </div>
                                  <div className="h-[3px] bg-black/90 overflow-hidden">
                                    <div
                                      className="h-full bg-cyan-400 transition-all duration-100"
                                      style={{
                                        width: `${Math.min(
                                          100,
                                          Math.round((activeCombatUnit.mana / activeCombatUnit.maxMana) * 100)
                                        )}%`,
                                      }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>

                            <PixelSprite
                              character={charDef}
                              enemy={enemyDef}
                              mode="BATTLE"
                              anim={activeCombatUnit?.anim || 'IDLE'}
                              size={72}
                              flipX={Boolean(prepEnemyUnit || activeCombatUnit?.facingLeft)}
                              formMode={starVal === 3 ? 'FINAL' : 'BASE'}
                              className="chess-hex-sprite relative z-10 pointer-events-none drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)]"
                            />

                            {/* Pixel Equipped Item Badges */}
                            {unitItems.length > 0 && (
                              <div className="absolute -bottom-0.5 right-0 z-30 flex items-center gap-[1px] bg-[#090D1B]/90 border border-amber-300/60 p-[1px]">
                                {unitItems.map((itemId, i) => (
                                  <ChessItemPixelIcon key={`${itemId}-${i}`} itemId={itemId} size={11} />
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* INTEGRATED 9-SLOT PIXEL STONE BENCH */}
        <div className="chess-bench-bar h-[50px] sm:h-[60px] px-1 flex items-center justify-center gap-1 shrink-0">
          <div className="grid grid-cols-9 gap-1 w-full max-w-[740px] h-full">
            {Array.from({ length: CHESS_BENCH_SIZE }).map((_, bIdx) => {
              const unit = benchUnits.find((u) => u.benchIndex === bIdx) || null;
              const charDef = unit ? CHARACTER_MAP[unit.charId] : undefined;
              const unitDef = unit ? CHESS_UNIT_MAP[unit.charId] : undefined;
              const costStyle = unitDef ? CHESS_COST_COLORS[unitDef.cost] : null;
              const isSelected = Boolean(unit && unit.uid === selectedUnitUid);

              return (
                <button
                  key={bIdx}
                  draggable={Boolean(phase === 'PREP' && unit)}
                  onDragStart={() => {
                    if (phase === 'PREP' && unit) setDragUnitUid(unit.uid);
                  }}
                  onDragOver={(e) => {
                    if (phase === 'PREP') e.preventDefault();
                  }}
                  onDrop={() => {
                    if (phase === 'PREP' && dragUnitUid) {
                      moveUnitToBench(dragUnitUid, bIdx);
                      setDragUnitUid(null);
                    }
                  }}
                  onClick={() => {
                    if (phase !== 'PREP') return;
                    if (selectedItemIdx !== null && unit) {
                      handleEquipItemOnUnit(unit.uid, selectedItemIdx);
                      return;
                    }
                    if (selectedUnitUid) {
                      if (unit?.uid === selectedUnitUid) {
                        setSelectedUnitUid(null);
                      } else {
                        moveUnitToBench(selectedUnitUid, bIdx);
                      }
                      return;
                    }
                    if (unit) {
                      soundFx.tap();
                      setSelectedUnitUid(unit.uid);
                    }
                  }}
                  className={`relative h-full border-2 flex flex-col items-center justify-center transition-colors cursor-pointer overflow-hidden backdrop-blur-[1px] ${
                    isSelected
                      ? 'border-amber-300 bg-amber-500/35 ring-1 ring-amber-200'
                      : unit && costStyle
                        ? `${costStyle.border} ${costStyle.bg} hover:brightness-115`
                        : 'border-[#D9B675]/40 bg-[#0A0F1F]/58 hover:border-amber-300/75'
                  }`}
                >
                  {unit && charDef ? (
                    <>
                      <span
                        className={`absolute top-0.5 left-1 text-[8px] font-bold leading-none ${
                          unit.star === 3
                            ? 'text-amber-300'
                            : unit.star === 2
                              ? 'text-sky-300'
                              : 'text-slate-200'
                        }`}
                      >
                        {'★'.repeat(unit.star)}
                      </span>
                      <PixelSprite
                        character={charDef}
                        mode="BATTLE"
                        anim="IDLE"
                        size={48}
                        formMode={unit.star === 3 ? 'FINAL' : 'BASE'}
                        className="chess-bench-sprite"
                      />
                    </>
                  ) : (
                    <span className="text-[9px] font-mono text-amber-100/40">{bIdx + 1}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* ==================== BOTTOM-RIGHT GOLD MEDALLION & SHOP TOGGLE ==================== */}
      <div className="absolute right-2 sm:right-3 bottom-2 z-30 flex items-end gap-2">
        <button
          onClick={() => {
            soundFx.tap();
            setShopOpen((o) => !o);
          }}
          className="h-9 px-2.5 bg-[#0D1326]/92 hover:bg-[#1E2744] border-2 border-[#D9B675]/80 text-amber-200 text-[10px] font-mono font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-[0_4px_14px_rgba(0,0,0,0.55)]"
        >
          {shopOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{shopOpen ? 'ซ่อนร้าน' : 'ร้านค้า'}</span>
        </button>

        {/* Golden Coin Medallion (Golden Spatula signature bottom-right gold badge!) */}
        <div
          className="relative w-14 h-14 sm:w-[68px] sm:h-[68px] bg-gradient-to-b from-[#FEF08A] via-[#F59E0B] to-[#92400E] border-[3px] border-[#451A03] flex flex-col items-center justify-center shadow-[0_6px_18px_rgba(0,0,0,0.65),inset_0_2px_0_rgba(255,255,255,0.6)]"
          style={{
            clipPath: 'polygon(20% 0%, 80% 0%, 100% 20%, 100% 80%, 80% 100%, 20% 100%, 0% 80%, 0% 20%)',
          }}
          title={`ดอกเบี้ย +${currentInterest}G (สูงสุด +${interestCap}G)`}
        >
          {streak !== 0 && (
            <div
              className={`absolute -top-0.5 right-1 flex items-center gap-0.5 text-[9px] font-mono font-bold ${
                streak > 0 ? 'text-rose-900' : 'text-sky-950'
              }`}
            >
              <Flame className="w-2.5 h-2.5 fill-current" />
              <span>{Math.abs(streak)}</span>
            </div>
          )}
          <Coins className="w-3.5 h-3.5 text-[#451A03]" />
          <span className="text-sm sm:text-base font-mono font-black text-[#1C0F00] tabular-nums leading-none">
            {gold}
          </span>
          <span className="text-[8px] font-mono font-bold text-[#451A03] leading-none mt-0.5">
            +{currentInterest}
          </span>
        </div>
      </div>

      {/* ==================== BOTTOM COLLAPSIBLE PIXEL SHOP DOCK ==================== */}
      {shopOpen && (
        <footer className="chess-shop-dock absolute left-1.5 sm:left-3 right-[170px] sm:right-[196px] bottom-1.5 sm:bottom-2 z-20 h-[72px] sm:h-[84px] bg-[#0B1022]/92 border-2 border-[#D9B675]/75 px-1.5 sm:px-2 py-1 flex items-stretch gap-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.6)]">
          {/* LV / XP / BUY XP / ROLL / LOCK */}
          <div className="chess-shop-controls w-[134px] sm:w-[174px] flex flex-col justify-between gap-1 shrink-0">
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10.5px] font-mono whitespace-nowrap">
                <span className="font-bold text-amber-300">LV {level}</span>
                <span className="text-slate-200 tabular-nums">
                  {level >= 9 ? 'MAX' : `${xp}/${CHESS_XP_TO_NEXT[level]}`}
                </span>
                <span className="hidden sm:inline text-[8.5px] text-slate-400 tabular-nums">
                  {currentOdds[0]}/{currentOdds[1]}/{currentOdds[2]}/{currentOdds[3]}/{currentOdds[4]}
                </span>
              </div>
              <div className="h-1 bg-black/70 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-amber-300 transition-all duration-300"
                  style={{
                    width:
                      level >= 9
                        ? '100%'
                        : `${Math.min(100, Math.round((xp / Math.max(1, CHESS_XP_TO_NEXT[level])) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1 flex-1">
              <button
                disabled={phase !== 'PREP' || level >= 9}
                onClick={handleBuyXp}
                className="bg-[#132952] hover:bg-[#1C3D77] disabled:opacity-40 border border-sky-400/75 text-sky-100 text-[9px] sm:text-[10px] font-bold flex flex-col items-center justify-center cursor-pointer leading-tight pixel-btn"
              >
                <span>XP</span>
                <span className="font-mono text-amber-300">4G</span>
              </button>

              <button
                disabled={phase !== 'PREP'}
                onClick={handleRerollShop}
                className="bg-[#34210C] hover:bg-[#4B2F10] disabled:opacity-40 border border-amber-400/80 text-amber-100 text-[9px] sm:text-[10px] font-bold flex flex-col items-center justify-center cursor-pointer leading-tight pixel-btn"
              >
                <span className="inline-flex items-center gap-0.5">
                  <RefreshCw className="w-2.5 h-2.5" />
                  <span>ROLL</span>
                </span>
                <span className="font-mono text-amber-300">
                  {freeRerolls > 0 ? `F(${freeRerolls})` : '2G'}
                </span>
              </button>

              <button
                onClick={() => setShopLocked((l) => !l)}
                className={`border text-[9px] sm:text-[10px] font-bold flex flex-col items-center justify-center cursor-pointer leading-tight pixel-btn ${
                  shopLocked
                    ? 'bg-rose-950/90 border-rose-400 text-rose-200'
                    : 'bg-[#141B33] border-slate-500/75 text-slate-200 hover:border-slate-300'
                }`}
              >
                {shopLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                <span>{shopLocked ? 'ล็อก' : 'ปลด'}</span>
              </button>
            </div>
          </div>

          {/* 5 SHOP UNIT CARDS */}
          <div className="flex-1 grid grid-cols-5 gap-1 min-w-0">
            {shopSlots.map((slot) => {
              if (!slot.charId || slot.purchased) {
                return (
                  <div
                    key={slot.slotIndex}
                    className="h-full bg-[#070A16]/80 border border-slate-800 flex items-center justify-center text-[9.5px] font-mono text-slate-500"
                  >
                    {slot.purchased ? 'ขายแล้ว' : 'ว่าง'}
                  </div>
                );
              }

              const def = CHESS_UNIT_MAP[slot.charId];
              const charDef = CHARACTER_MAP[slot.charId];
              if (!def || !charDef) return null;
              const style = CHESS_COST_COLORS[def.cost];
              const ownedCopies = countOwnedCopies(def.charId);
              const isUpgradeGlow = ownedCopies > 0;
              const tierStrip =
                def.cost === 5
                  ? 'bg-amber-400'
                  : def.cost === 4
                    ? 'bg-fuchsia-400'
                    : def.cost === 3
                      ? 'bg-sky-400'
                      : def.cost === 2
                        ? 'bg-emerald-400'
                        : 'bg-slate-400';

              return (
                <button
                  key={slot.slotIndex}
                  disabled={phase !== 'PREP'}
                  onClick={() => handleBuyUnit(slot)}
                  className={`relative h-full border-2 px-1 sm:px-1.5 pt-1.5 pb-1 flex items-center gap-1 text-left transition-all cursor-pointer overflow-hidden disabled:opacity-50 ${
                    style.border
                  } ${style.bg} ${
                    isUpgradeGlow ? 'ring-1 ring-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.35)]' : ''
                  } hover:brightness-115`}
                >
                  <span className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] ${tierStrip}`} />

                  <div className="shrink-0 h-full aspect-square max-w-[44px] sm:max-w-[54px] bg-black/40 border border-white/10 flex items-center justify-center">
                    <PixelSprite
                      character={charDef}
                      mode="BATTLE"
                      anim="IDLE"
                      size={52}
                      className="chess-shop-sprite"
                    />
                  </div>

                  <div className="min-w-0 flex-1 flex flex-col justify-between h-full">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[10px] sm:text-[11px] font-bold truncate leading-tight ${style.text}`}>
                        {def.name}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-amber-300 shrink-0 tabular-nums">
                        {def.cost}G
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5 overflow-hidden">
                      {def.traits.map((t) => (
                        <ChessTraitPixelIcon key={t} traitId={t} color={CHESS_TRAITS[t].accent} size={11} />
                      ))}
                      <span className="text-[8.5px] sm:text-[9px] text-slate-300 truncate ml-0.5">
                        {def.traits.map((t) => CHESS_TRAITS[t].name.split(' ')[0]).join('·')}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1 text-[9px] font-mono">
                      <span className="text-slate-400 truncate">
                        R{def.range} · {def.baseAtk}
                      </span>
                      {isUpgradeGlow && (
                        <span className="px-1 bg-amber-400 text-[#090A0F] text-[8.5px] font-bold shrink-0">
                          มี {ownedCopies}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </footer>
      )}

      {/* ==================== OVERCLOCK CHIP SELECTION MODAL (2-1, 3-1, 4-1) ==================== */}
      {pendingAugmentChoices && (
        <div className="fixed inset-0 z-[90] bg-black/78 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-3xl max-h-[92%] overflow-y-auto bg-[#0D1224] pixel-frame-gold p-3 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ChessChipPixelIcon tier="GOLD" size={24} />
                <h2
                  className="text-sm sm:text-lg font-bold text-amber-300"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  เลือกชิปโอเวอร์คล็อก · ด่าน {currentRound.stageLabel}
                </h2>
              </div>
              {!augmentRerollUsed && (
                <button
                  onClick={() => {
                    soundFx.tap();
                    setAugmentRerollUsed(true);
                    setPendingAugmentChoices(
                      pickRandomAugments(
                        [...augments.map((a) => a.id), ...pendingAugmentChoices.map((a) => a.id)],
                        3
                      )
                    );
                  }}
                  className="px-3 py-1.5 bg-[#1D2542] hover:bg-[#29355E] border border-amber-400/70 text-amber-200 text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>รีสุ่มชิป (1 ครั้ง)</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {pendingAugmentChoices.map((chip) => {
                const tierStyle =
                  chip.tier === 'PRISMATIC'
                    ? 'border-fuchsia-400 bg-gradient-to-b from-fuchsia-950/75 to-[#111528]'
                    : chip.tier === 'GOLD'
                      ? 'border-amber-400 bg-gradient-to-b from-amber-950/65 to-[#111528]'
                      : 'border-slate-300 bg-gradient-to-b from-slate-800/75 to-[#111528]';
                const tierTh =
                  chip.tier === 'PRISMATIC'
                    ? 'ปริซึม'
                    : chip.tier === 'GOLD'
                      ? 'ทอง'
                      : 'เงิน';
                return (
                  <button
                    key={chip.id}
                    onClick={() => handleSelectChip(chip)}
                    className={`border-2 p-3 text-left flex flex-col justify-between gap-2.5 hover:brightness-115 cursor-pointer transition-transform active:scale-98 ${tierStyle}`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-10 h-10 bg-black/50 border border-white/20 flex items-center justify-center">
                          <ChessChipPixelIcon tier={chip.tier} size={28} />
                        </div>
                        <span className="text-[10px] font-mono font-bold text-amber-300">
                          {tierTh} · {chip.tier}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-white">{chip.name}</div>
                      <p className="text-xs text-slate-200 leading-snug">{chip.desc}</p>
                    </div>
                    <div className="text-[11px] font-bold text-amber-300 pt-1.5 border-t border-white/10">
                      ติดตั้งชิปนี้ →
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== DRIVER KEY & GEAR RECIPES MODAL ==================== */}
      {showRecipes && (
        <div className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-3xl max-h-[90%] bg-[#0D1224] pixel-frame-gold flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 bg-[#171533] border-b-2 border-black flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ChessItemPixelIcon itemId="driver_key" size={20} />
                <span
                  className="text-sm font-bold text-amber-300"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  สูตรหลอมอุปกรณ์ไรเดอร์ &amp; DRIVER KEY
                </span>
              </div>
              <button
                onClick={() => setShowRecipes(false)}
                className="px-3 py-1 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold pixel-btn cursor-pointer whitespace-nowrap"
              >
                ปิด
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {CHESS_COMPLETED_ITEMS.map((item) => {
                const c1 = item.recipe ? CHESS_ALL_ITEMS_MAP[item.recipe[0]] : null;
                const c2 = item.recipe ? CHESS_ALL_ITEMS_MAP[item.recipe[1]] : null;
                return (
                  <div
                    key={item.id}
                    className={`border-2 p-2.5 space-y-1.5 ${
                      item.isKeyCraft
                        ? 'bg-amber-950/35 border-amber-400/80'
                        : 'bg-[#12172C] border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <ChessItemPixelIcon itemId={item.id} size={20} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{item.thName}</div>
                          <div className="text-[9.5px] font-mono text-slate-400 truncate">
                            {item.name}
                          </div>
                        </div>
                      </div>
                      {c1 && c2 && (
                        <div className="flex items-center gap-0.5 bg-black/55 px-1 py-0.5 border border-white/15 shrink-0">
                          <ChessItemPixelIcon itemId={c1.id} size={14} />
                          <span className="text-[9px] text-amber-300 font-bold">+</span>
                          <ChessItemPixelIcon itemId={c2.id} size={14} />
                        </div>
                      )}
                    </div>
                    <div className="text-[10.5px] text-slate-200 leading-snug">{item.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MATCH OVER / VICTORY MODAL ==================== */}
      {matchResult && (
        <div className="fixed inset-0 z-[95] bg-black/85 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-md max-h-[92%] overflow-y-auto bg-[#0E1326] pixel-frame-gold p-4 sm:p-5 text-center space-y-3">
            <div className="w-14 h-14 mx-auto bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center">
              <Trophy className="w-8 h-8 text-amber-300" />
            </div>
            <div>
              <div className="text-xs font-mono text-amber-300 font-bold">
                RIDER CHESS · STAGE {matchResult.finalStage}
              </div>
              <h2
                className="text-2xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {matchResult.placement === 1
                  ? 'CHAMPION #1!'
                  : `อันดับที่ #${matchResult.placement} / 8`}
              </h2>
              <p className="text-xs text-slate-300">
                ชนะ {matchResult.winsCount} รอบ · อัปเกรด 3★ ได้ {matchResult.threeStarCount} ตัว
              </p>
            </div>

            <div className="bg-[#090C18] border border-[#2B3556] p-3 grid grid-cols-2 gap-1.5 text-xs font-mono">
              <div className="text-sky-300">+{matchResult.rewards.gems} Gems</div>
              <div className="text-amber-300">+{matchResult.rewards.gold} Gold</div>
              <div className="text-cyan-300">+{matchResult.rewards.coreCrystal} Core Crystal</div>
              <div className="text-violet-300">+{matchResult.rewards.chessPoints} Chess Pts</div>
            </div>

            {matchResult.gashatAwarded && (
              <div className="bg-gradient-to-r from-amber-950/80 via-fuchsia-950/60 to-amber-950/80 border-2 border-[#FFD700] p-3 text-left flex items-center gap-3 shadow-[0_0_20px_rgba(255,215,0,0.3)]">
                <img
                  src={
                    matchResult.gashatAwarded === 'MAXIMUM_MIGHTY_X'
                      ? MUTEKI_ASSETS.henshinStages.gashatMaximum
                      : MUTEKI_ASSETS.henshinStages.gashatMuteki
                  }
                  alt={
                    matchResult.gashatAwarded === 'MAXIMUM_MIGHTY_X'
                      ? 'Maximum Mighty X Gashat'
                      : 'Hyper Muteki Gashat'
                  }
                  className="w-12 h-12 object-contain shrink-0 bg-black/50 p-1 border border-amber-400/60"
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[10px] font-mono font-bold text-[#FFD700]">
                    KEY ITEM UNLOCKED! (1/1)
                  </div>
                  <div className="text-sm font-bold text-white truncate">
                    {matchResult.gashatAwarded === 'MAXIMUM_MIGHTY_X'
                      ? 'Maximum Mighty X Gashat'
                      : 'Hyper Muteki Gashat'}
                  </div>
                  <p className="text-[11px] text-amber-200/90 leading-snug">
                    {matchResult.gashatAwarded === 'MAXIMUM_MIGHTY_X'
                      ? 'ได้ Gashat ชิ้นแรกแล้ว! ชนะ #1 อีก 1 รอบเพื่อรับ Hyper Muteki Gashat'
                      : 'สะสม Gashat ครบทั้ง 2 ชิ้นแล้ว! อัป Ex-Aid (PR-020) เป็น Lv.100 เพื่อปลดล็อก Hyper Muteki (SECRET)'}
                  </p>
                </div>
              </div>
            )}

            {!matchResult.gashatAwarded &&
              matchResult.placement > 1 &&
              (!hasMaximumGashat || !hasHyperMutekiGashat) && (
                <div className="bg-amber-950/25 border border-amber-500/40 px-3 py-2 text-[11px] text-amber-200 leading-snug">
                  คว้าแชมป์ <strong className="text-amber-300">#1 (CHAMPION)</strong> ใน Rider Chess
                  เพื่อดรอป <strong className="text-white">Gashat ปลดล็อก Hyper Muteki</strong>
                </div>
              )}

            <button
              onClick={() => {
                soundFx.tap();
                onExitArena();
              }}
              className="w-full min-h-[42px] bg-gradient-to-r from-[#D9B675] to-[#F3CF86] text-[#090B14] font-bold text-sm pixel-btn cursor-pointer whitespace-nowrap"
            >
              รับรางวัล &amp; กลับสู่ Mode Hub
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
