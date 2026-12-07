import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Ak47Icon,
  ClockIcon,
  DamageIcon,
  ElectricIcon,
  FloorIcon,
  GearIcon,
  GoldCoinIcon,
  GrenadeIcon,
  MagIcon,
  PauseIcon,
  PistolIcon,
  PlayIcon,
  RapidIcon,
  ReloadIcon,
  ReloadSpeedIcon,
  ShotgunIcon,
  SkullIcon,
} from './components/GameIcons';
import { SettingsModal } from './components/SettingsModal';
import {
  buyElectricity,
  buyUpgrade,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  createInitialState,
  drawGame,
  getHudSnapshot,
  selectOrBuyWeapon,
  stepGame,
  throwGrenade,
  triggerReload,
} from './game/engine';
import { createVisualFX, type VisualFX } from './game/fx';
import { initAudio, resumeAudio, setAudioMuted, snd, suspendAudio } from './game/sound';
import {
  loadBestRecords,
  loadDifficulty,
  loadMuted,
  loadOpacity,
  saveBestRecords,
  saveDifficulty,
  saveMuted,
  saveOpacity,
} from './game/storage';
import type {
  AimPoint,
  BestRecords,
  Difficulty,
  GameState,
  HudSnapshot,
  UpgradeKey,
  WeaponId,
} from './game/types';
import { stopSoldierVoice, syncVoiceCacheStatus, triggerWaveEndVoice } from './game/voice';
import { useOnlineStatus } from './hooks/useOnlineStatus';

interface CardTheme {
  rimTop: string;
  rimMid: string;
  rimBot: string;
  innerTop: string;
  innerMid: string;
  innerBot: string;
  glow: string;
}

const CARD_THEMES = {
  gold: {
    rimTop: '#fef08a',
    rimMid: '#eab308',
    rimBot: '#a16207',
    innerTop: '#4a380b',
    innerMid: '#241a05',
    innerBot: '#110c02',
    glow: 'rgba(250, 204, 21, 0.55)',
  },
  orange: {
    rimTop: '#fdba74',
    rimMid: '#f97316',
    rimBot: '#9a3412',
    innerTop: '#431d07',
    innerMid: '#220e04',
    innerBot: '#100702',
    glow: 'rgba(249, 115, 22, 0.45)',
  },
  green: {
    rimTop: '#86efac',
    rimMid: '#22c55e',
    rimBot: '#15803d',
    innerTop: '#0d3b20',
    innerMid: '#071f11',
    innerBot: '#031008',
    glow: 'rgba(34, 197, 94, 0.48)',
  },
  blue: {
    rimTop: '#7dd3fc',
    rimMid: '#0ea5e9',
    rimBot: '#0369a1',
    innerTop: '#0d3659',
    innerMid: '#071c33',
    innerBot: '#030d19',
    glow: 'rgba(56, 189, 248, 0.5)',
  },
  red: {
    rimTop: '#fca5a5',
    rimMid: '#ef4444',
    rimBot: '#991b1b',
    innerTop: '#450d0d',
    innerMid: '#230707',
    innerBot: '#110303',
    glow: 'rgba(239, 68, 68, 0.5)',
  },
  purple: {
    rimTop: '#d8b4fe',
    rimMid: '#a855f7',
    rimBot: '#6b21a8',
    innerTop: '#321054',
    innerMid: '#1a082d',
    innerBot: '#0b0316',
    glow: 'rgba(168, 85, 247, 0.5)',
  },
  steel: {
    rimTop: '#e2e8f0',
    rimMid: '#94a3b8',
    rimBot: '#475569',
    innerTop: '#1e293b',
    innerMid: '#0f172a',
    innerBot: '#070b14',
    glow: 'rgba(148, 163, 184, 0.45)',
  },
} satisfies Record<string, CardTheme>;

function cardThemeStyle(theme: CardTheme, extra?: React.CSSProperties): React.CSSProperties {
  return {
    '--rim-top': theme.rimTop,
    '--rim-mid': theme.rimMid,
    '--rim-bot': theme.rimBot,
    '--inner-top': theme.innerTop,
    '--inner-mid': theme.innerMid,
    '--inner-bot': theme.innerBot,
    '--btn-glow': theme.glow,
    ...extra,
  } as React.CSSProperties;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>(() => loadDifficulty());
  const stateRef = useRef<GameState>(createInitialState(difficulty));
  const runRef = useRef(false);
  const pausedRef = useRef(false);
  const aimRef = useRef<AimPoint | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const angleRef = useRef(0.4);
  const lastTimeRef = useRef(0);
  const fxRef = useRef<VisualFX>(createVisualFX());
  const dprRef = useRef(1);

  const [run, setRun] = useState(false);
  const [paused, setPaused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bestRecords, setBestRecords] = useState<BestRecords>(() => loadBestRecords());
  const [muted, setMuted] = useState<boolean>(() => loadMuted());
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const [opacity, setOpacity] = useState<number>(() => loadOpacity());
  const [hud, setHud] = useState<HudSnapshot>(() => getHudSnapshot(stateRef.current));
  const isOnline = useOnlineStatus();

  const syncHud = useCallback(() => {
    setHud(getHudSnapshot(stateRef.current));
  }, []);

  const recordProgress = useCallback(() => {
    const s = stateRef.current;
    if (!runRef.current && !s.over) return;
    const activeDiff = s.diff;
    setBestRecords((prev) => {
      const current = prev[activeDiff];
      const nextWave = Math.max(current.w, s.w);
      const nextKills = Math.max(current.k, s.kills);
      if (nextWave === current.w && nextKills === current.k) {
        return prev;
      }
      const next: BestRecords = {
        ...prev,
        [activeDiff]: { w: nextWave, k: nextKills },
      };
      saveBestRecords(next);
      return next;
    });
  }, []);

  const setPauseState = useCallback(
    (nextPaused: boolean) => {
      if (!runRef.current) return;
      pausedRef.current = nextPaused;
      setPaused(nextPaused);
      aimRef.current = null;
      if (nextPaused) {
        recordProgress();
        suspendAudio();
      } else {
        resumeAudio();
      }
    },
    [recordProgress],
  );

  const startGame = useCallback(() => {
    recordProgress();
    initAudio(muted);
    stopSoldierVoice();
    void syncVoiceCacheStatus();
    stateRef.current = createInitialState(difficulty);
    fxRef.current = createVisualFX();
    runRef.current = true;
    pausedRef.current = false;
    aimRef.current = null;
    angleRef.current = 0.4;
    setRun(true);
    setPaused(false);
    setSettingsOpen(false);
    snd.wave();
    syncHud();
  }, [difficulty, muted, recordProgress, syncHud]);

  const handlePrimaryAction = useCallback(() => {
    if (pausedRef.current) {
      setPauseState(false);
      initAudio(muted);
    } else {
      startGame();
    }
  }, [muted, setPauseState, startGame]);

  const handleUpgrade = useCallback(
    (key: UpgradeKey) => {
      if (!runRef.current || pausedRef.current) return;
      if (buyUpgrade(stateRef.current, key)) {
        syncHud();
      }
    },
    [syncHud],
  );

  const handleReload = useCallback(() => {
    if (!runRef.current || pausedRef.current) return;
    if (triggerReload(stateRef.current)) {
      syncHud();
    }
  }, [syncHud]);

  const handleGrenade = useCallback(() => {
    if (!runRef.current || pausedRef.current) return;
    if (throwGrenade(stateRef.current)) {
      syncHud();
    }
  }, [syncHud]);

  const handleWeapon = useCallback(
    (id: WeaponId) => {
      if (!runRef.current || pausedRef.current) return;
      if (selectOrBuyWeapon(stateRef.current, id)) {
        syncHud();
      }
    },
    [syncHud],
  );

  const handleElectricity = useCallback(() => {
    if (!runRef.current || pausedRef.current) return;
    if (buyElectricity(stateRef.current)) {
      syncHud();
    }
  }, [syncHud]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      saveMuted(next);
      setAudioMuted(next);
      if (next) {
        stopSoldierVoice();
      }
      return next;
    });
  }, []);

  const handleChangeOpacity = useCallback((value: number) => {
    setOpacity(value);
    saveOpacity(value);
  }, []);

  const handleChangeDifficulty = useCallback(
    (nextDifficulty: Difficulty) => {
      setDifficulty(nextDifficulty);
      saveDifficulty(nextDifficulty);
      if (!runRef.current && !stateRef.current.over) {
        stateRef.current = createInitialState(nextDifficulty);
        syncHud();
      }
    },
    [syncHud],
  );

  const handleOpenSettings = useCallback(() => {
    setPauseState(true);
    recordProgress();
    setSettingsOpen(true);
  }, [recordProgress, setPauseState]);

  // High-DPI sharp canvas sizing + main animation loop
  useEffect(() => {
    const syncCanvasDpr = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      dprRef.current = dpr;
      const targetW = Math.round(CANVAS_WIDTH * dpr);
      const targetH = Math.round(CANVAS_HEIGHT * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    syncCanvasDpr();
    window.addEventListener('resize', syncCanvasDpr);

    let rafId = 0;

    const frame = (timestamp: number) => {
      const dt = Math.min(0.05, (timestamp - lastTimeRef.current) / 1000 || 0);
      lastTimeRef.current = timestamp;

      if (runRef.current && !pausedRef.current) {
        stepGame(stateRef.current, dt, aimRef.current, angleRef, fxRef.current, {
          onHudChange: syncHud,
          onRecordWave: recordProgress,
          onWaveEnd: () =>
            triggerWaveEndVoice(
              () => mutedRef.current,
              () => runRef.current && !pausedRef.current,
            ),
          onGameOver: (reason: string) => {
            const s = stateRef.current;
            s.over = true;
            s.note = reason;
            runRef.current = false;
            aimRef.current = null;
            setRun(false);
            setPaused(false);
            pausedRef.current = false;
            stopSoldierVoice();
            recordProgress();
            snd.over();
            syncHud();
          },
        });
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        drawGame(
          ctx,
          stateRef.current,
          runRef.current,
          pausedRef.current,
          angleRef.current,
          dprRef.current,
          fxRef.current,
        );
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncCanvasDpr);
    };
  }, [recordProgress, syncHud]);

  // Tab visibility auto-pause, contextmenu suppression & keyboard shortcuts
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        setPauseState(true);
      }
    };
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen) {
        if (e.key === 'Escape') {
          setSettingsOpen(false);
        }
        return;
      }
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (runRef.current) {
          e.preventDefault();
          setPauseState(!pausedRef.current);
        }
      } else if (e.key === 'r' || e.key === 'R') {
        handleReload();
      } else if (e.key === '1') {
        handleUpgrade('dm');
      } else if (e.key === '2') {
        handleUpgrade('rp');
      } else if (e.key === '3') {
        handleUpgrade('mg');
      } else if (e.key === '4') {
        handleUpgrade('rl');
      } else if (e.key === '5') {
        handleUpgrade('fl');
      } else if (e.key === '6' || e.key === 'g' || e.key === 'G') {
        handleGrenade();
      } else if (e.key === 'e' || e.key === 'E') {
        handleElectricity();
      } else if (e.key === '7') {
        handleWeapon('pistol');
      } else if (e.key === '8') {
        handleWeapon('shotgun');
      } else if (e.key === '9') {
        handleWeapon('ak47');
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleElectricity, handleGrenade, handleReload, handleUpgrade, handleWeapon, setPauseState, settingsOpen]);

  const updateAimFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    aimRef.current = {
      x: ((e.clientX - rect.left) * CANVAS_WIDTH) / rect.width,
      y: ((e.clientY - rect.top) * CANVAS_HEIGHT) / rect.height,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!runRef.current || pausedRef.current) return;
    initAudio(muted);
    pointerIdRef.current = e.pointerId;
    updateAimFromPointer(e);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (aimRef.current && e.pointerId === pointerIdRef.current) {
      updateAimFromPointer(e);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId === pointerIdRef.current) {
      aimRef.current = null;
      pointerIdRef.current = null;
    }
  };

  const hudOpacityStyle = { opacity: opacity / 100 };

  const upgrades: Array<{
    key: UpgradeKey;
    label: string;
    value: string | number;
    cost: number;
    maxed: boolean;
    theme: CardTheme;
    icon: React.ReactNode;
  }> = [
    {
      key: 'dm',
      label: 'دایمج',
      value: hud.dm,
      cost: hud.dmCost,
      maxed: hud.dmMaxed,
      theme: CARD_THEMES.blue,
      icon: <DamageIcon />,
    },
    {
      key: 'rp',
      label: 'سریع',
      value: hud.rp,
      cost: hud.rpCost,
      maxed: hud.rpMaxed,
      theme: CARD_THEMES.red,
      icon: <RapidIcon />,
    },
    {
      key: 'mg',
      label: 'مەخزەن',
      value: hud.mgSize,
      cost: hud.mgCost,
      maxed: hud.mgMaxed,
      theme: CARD_THEMES.purple,
      icon: <MagIcon />,
    },
    {
      key: 'rl',
      label: 'خێرایی',
      value: hud.rlTime,
      cost: hud.rlCost,
      maxed: hud.rlMaxed,
      theme: CARD_THEMES.green,
      icon: <ReloadSpeedIcon />,
    },
    {
      key: 'fl',
      label: 'نهۆم',
      value: hud.floors,
      cost: hud.flCost,
      maxed: hud.flMaxed,
      theme: CARD_THEMES.blue,
      icon: <FloorIcon />,
    },
  ];

  const prepStatusText =
    hud.brk > 0
      ? hud.w === 2
        ? 'نوێ: باڵدار و بازدەر'
        : hud.w === 3
          ? 'نوێ: ئاگرفڕێدەر و قەڵغاندار'
          : 'ئامادەبە'
      : hud.note || `کوژراو: ${hud.kills} · تەندروستی: ${hud.hp}%`;

  const weaponButtons: Array<{
    id: WeaponId;
    label: string;
    cost: number;
    defaultTheme: CardTheme;
    icon: React.ReactNode;
  }> = [
    { id: 'pistol', label: 'دەمانچە', cost: 0, defaultTheme: CARD_THEMES.gold, icon: <PistolIcon /> },
    { id: 'shotgun', label: 'تاپڕ', cost: hud.shotgunCost, defaultTheme: CARD_THEMES.orange, icon: <ShotgunIcon /> },
    { id: 'ak47', label: 'کڵاشنکوف', cost: hud.ak47Cost, defaultTheme: CARD_THEMES.green, icon: <Ak47Icon /> },
  ];

  return (
    <main className="h-dvh w-screen bg-[#020510] flex items-center justify-center overflow-hidden select-none">
      <div
        id="ui"
        dir="rtl"
        className="metal-shell relative w-full max-w-[440px] h-full sm:h-[min(100dvh,880px)] sm:rounded-[16px] sm:border sm:border-slate-700/60 flex flex-col overflow-hidden text-white"
      >
        {/* Top Night-Sky Header: Pause, Wooden Signboard + Zombie Hands, Settings & Chamfered 3-Column Stat Bar */}
        <header className="night-sky-header shrink-0 px-2.5 pt-2 pb-1 flex flex-col gap-1.5 relative z-10">
          {/* Physical Left = Gold Pause, Center = Wooden Title Sign, Physical Right = Silver/Blue Settings */}
          <div dir="ltr" className="flex items-start justify-between gap-2 relative">
            <div className="chamfer-shadow shrink-0" style={cardThemeStyle(CARD_THEMES.gold, hudOpacityStyle)}>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setPauseState(!paused);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPauseState(!paused);
                  }
                }}
                aria-label="وەستاندن"
                className="chamfer-btn !w-[44px] h-[44px]"
              >
                {paused ? <PlayIcon /> : <PauseIcon />}
              </button>
            </div>

            {/* Center Wooden Title Plank with Zombie Hands Silhouettes */}
            <div className="relative flex-1 max-w-[238px] flex flex-col items-center pt-0.5">
              {/* Zombie arms silhouettes behind signboard */}
              <svg
                viewBox="0 0 220 34"
                aria-hidden="true"
                className="w-full h-[26px] -mb-4 pointer-events-none opacity-85"
              >
                <g fill="#050914">
                  <path d="M12 34L16 14l-3-6 2.5-1 3.5 6 2-7 2.5.4-1.5 7 3.5-5 2 1-3.5 6v19z" />
                  <path d="M36 34l-2-14-3-4 2-1.2 2.5 3.8 1-5.8 2 .3-.6 5.5 2.6-3.8 1.8.8-2.6 5.5 1.8 12.9z" />
                  <path d="M182 34l2-15 3-5-2-1-2.5 4.2-1-6.2-2 .3.6 5.8-2.8-4.2-1.7.9 2.6 5.6-1.8 13.6z" />
                  <path d="M204 34l-3-18 3.2-5.5-2.2-1.2-3 5.2-1.4-6.8-2.2.3 1.2 6.8-3.4-4.5-1.8 1.2 3.2 5.4-1.8 17.1z" />
                </g>
              </svg>

              <div className="wood-sign w-full px-3 py-1 flex items-center justify-center relative">
                {/* Corner bolts */}
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400/75 border border-black/80 absolute left-2 top-1/2 -translate-y-1/2" />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400/75 border border-black/80 absolute right-2 top-1/2 -translate-y-1/2" />
                <h1
                  dir="rtl"
                  className="text-[22px] sm:text-[24px] font-extrabold tracking-tight text-center leading-none whitespace-nowrap drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]"
                >
                  <span className="text-white">شەوی </span>
                  <span className="text-[#ef4444]">زۆمبی</span>
                </h1>
              </div>
            </div>

            <div className="chamfer-shadow shrink-0" style={cardThemeStyle(CARD_THEMES.steel)}>
              <button
                type="button"
                onClick={handleOpenSettings}
                aria-label="سیتینگ"
                className="chamfer-btn !w-[44px] h-[44px]"
              >
                <GearIcon />
              </button>
            </div>
          </div>

          {/* Chamfered Dark Steel 3-Column Stat Bar: Coins | Wave (Skull) | Remaining (Clock) */}
          <div className="chamfer-stat-wrap mx-auto w-[94%]">
            <div className="chamfer-stat-bar">
              <div className="chamfer-stat-bar-inner grid grid-cols-3 items-center py-1 px-3 tabular-nums">
                {/* Right (RTL 1st): Coins */}
                <div className="flex items-center justify-center gap-1.5 min-w-0">
                  <GoldCoinIcon size={18} />
                  <div className="flex flex-col items-center leading-none">
                    <span className="text-[14px] font-bold text-white">{hud.pts}</span>
                    <span className="text-[10px] text-slate-300 mt-0.5">دینار</span>
                  </div>
                </div>

                {/* Center: Wave with Skull */}
                <div className="flex items-center justify-center gap-1.5 min-w-0 border-x border-slate-500/40 px-1">
                  <SkullIcon size={16} />
                  <div className="flex flex-col items-center leading-none">
                    <span className="text-[14px] font-bold text-white">{hud.w}</span>
                    <span className="text-[10px] text-slate-300 mt-0.5">شەپۆل</span>
                  </div>
                </div>

                {/* Left (RTL 3rd): Remaining with Clock */}
                <div className="flex items-center justify-center gap-1.5 min-w-0">
                  <ClockIcon size={16} />
                  <div className="flex flex-col items-center leading-none">
                    <span className="text-[14px] font-bold text-white">{hud.remaining}</span>
                    <span className="text-[10px] text-slate-300 mt-0.5">ماوە</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Seamless Night Sky & Dominant Gameplay Scene Viewport */}
        <section
          className="relative flex-1 min-h-0 w-full flex items-end justify-center overflow-hidden bg-[#091532]"
          style={{ containerType: 'size' }}
        >
          {/* Canvas fitted cleanly while keeping top night sky seamless */}
          <div
            className="relative"
            style={{
              width: 'min(100cqw, calc(100cqh * 360 / 336))',
              height: 'min(100cqh, calc(100cqw * 336 / 360))',
            }}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              className="w-full h-full block touch-none cursor-crosshair"
            />
          </div>

          {/* Floating Blood-Red Brushstroke Wave Banner & Preparation Countdown over Top Sky */}
          <div className="pointer-events-none absolute top-0.5 inset-x-0 z-[5] flex flex-col items-center">
            <div className="blood-brush-banner px-6 py-0.5 flex items-center justify-center gap-1.5">
              <span className="text-[15px] font-extrabold text-[#ffd740] whitespace-nowrap tabular-nums drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)]">
                شەپۆلی {hud.w}
              </span>
              {hud.boss && (
                <span className="text-[11px] font-bold text-white bg-black/45 px-1.5 py-0.5 rounded whitespace-nowrap">
                  بۆس!
                </span>
              )}
            </div>

            <div className="prep-brush-strip px-5 py-0.5 -mt-0.5 flex items-center justify-center">
              <span
                className={`text-[11px] font-bold whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                  hud.note ? 'text-[#ffd740]' : hud.brk > 0 ? 'text-white' : 'text-slate-200'
                }`}
              >
                {prepStatusText}
              </span>
            </div>

            {run && !paused && hud.brk > 0 && (
              <div className="text-[22px] font-extrabold leading-none text-white tabular-nums mt-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                {hud.brk}
              </div>
            )}
          </div>

          {/* Start / Pause / Game Over Tactical Overlay */}
          {(!run || paused) && (
            <div className="absolute inset-0 z-10 bg-[#030612]/75 backdrop-blur-[2px] flex items-center justify-center p-4">
              <div className="metal-panel w-full max-w-[300px] rounded-[12px] border border-slate-500/60 p-4 text-center shadow-[0_20px_50px_rgba(0,0,0,0.85)]">
                {paused ? (
                  <>
                    <div className="text-[20px] font-bold text-[#ffd740] mb-3">یارییەکە وەستاوە</div>
                    <button
                      type="button"
                      onClick={handlePrimaryAction}
                      style={{
                        background: 'linear-gradient(180deg, #dc2626 0%, #991b1b 100%)',
                        boxShadow: '0 0 18px rgba(220, 38, 38, 0.45)',
                      }}
                      className="game-btn game-btn-wide border-white/80 text-[16px]"
                    >
                      <PlayIcon />
                      <span>بەردەوامبوون</span>
                    </button>
                    <button
                      type="button"
                      onClick={startGame}
                      style={{ boxShadow: '0 0 12px rgba(255, 145, 0, 0.25)' }}
                      className="game-btn game-btn-wide border-[#ff9100] mt-2.5 text-[14px]"
                    >
                      <ReloadIcon />
                      <span>لە سەرەتاوە</span>
                    </button>
                  </>
                ) : hud.over ? (
                  <>
                    <div className="text-[19px] font-bold text-[#ff6e60]">{hud.overReason}</div>
                    <div className="mt-1.5 text-[14px] text-slate-200 tabular-nums">
                      شەپۆل: <span className="font-bold text-[#ffd740]">{hud.w}</span> · کوژراو:{' '}
                      <span className="font-bold text-[#69f0ae]">{hud.kills}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handlePrimaryAction}
                      style={{
                        background: 'linear-gradient(180deg, #dc2626 0%, #991b1b 100%)',
                        boxShadow: '0 0 18px rgba(220, 38, 38, 0.45)',
                      }}
                      className="game-btn game-btn-wide border-white/80 mt-3.5 text-[16px]"
                    >
                      <PlayIcon />
                      <span>دووبارە یاریکردن</span>
                    </button>
                  </>
                ) : (
                  <>
                    <div className="text-[24px] font-bold text-[#ff6e60] drop-shadow-[0_2px_8px_rgba(239,68,68,0.4)]">
                      شەوی زۆمبی
                    </div>
                    <p className="mt-1.5 text-[13px] text-slate-200">
                      پەنجەت دابگرە بۆ نیشانە و تەقە
                    </p>
                    <button
                      type="button"
                      onClick={handlePrimaryAction}
                      style={{
                        background: 'linear-gradient(180deg, #dc2626 0%, #991b1b 100%)',
                        boxShadow: '0 0 20px rgba(220, 38, 38, 0.5)',
                      }}
                      className="game-btn game-btn-wide border-white/85 mt-3.5 text-[17px]"
                    >
                      <PlayIcon />
                      <span>دەستپێکردن</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Bottom Weathered Stone & Barbed-Wire Control Deck */}
        <footer className="stone-deck shrink-0 px-2 pt-4 pb-2 flex flex-col gap-1.5 relative">
          {/* Barbed Wire Corner Silhouettes along Top Rim */}
          <svg
            viewBox="0 0 110 18"
            aria-hidden="true"
            className="pointer-events-none absolute -top-3.5 left-0 w-[92px] h-[16px] text-slate-950/90"
          >
            <path d="M0 14L44 12 96 15" stroke="#090d16" strokeWidth="2.2" fill="none" />
            <path d="M12 8l6 10M18 8l-6 10M36 7l5 10M41 7l-5 10M66 8l5 10M71 8l-5 10" stroke="#090d16" strokeWidth="1.6" />
          </svg>
          <svg
            viewBox="0 0 110 18"
            aria-hidden="true"
            className="pointer-events-none absolute -top-3.5 right-0 w-[92px] h-[16px] text-slate-950/90"
          >
            <path d="M14 15L66 12 110 14" stroke="#090d16" strokeWidth="2.2" fill="none" />
            <path d="M36 8l6 10M42 8l-6 10M68 7l5 10M73 7l-5 10M92 8l5 10M97 8l-5 10" stroke="#090d16" strokeWidth="1.6" />
          </svg>

          {/* Centered Chamfered Octagonal Ammunition Plaque overlapping stone border */}
          <div className="chamfer-ammo-wrap -mt-7 mb-0.5 mx-auto w-[66%] max-w-[235px] relative z-10">
            <div className="chamfer-ammo">
              <div className="chamfer-ammo-inner px-4 py-1 flex items-center justify-center tabular-nums">
                {hud.loading ? (
                  <span className="text-[14px] font-bold text-[#ffd740]">پڕکردنەوە...</span>
                ) : (
                  <span className="text-[14px] font-bold text-white whitespace-nowrap">
                    فیشەک:{' '}
                    <span className="text-[17px] font-extrabold text-[#ffd740]">
                      {hud.ammo} / {hud.mgSize}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Row 1 (4 Cols): دەمانچە (Gold), تاپڕ (Orange), کڵاشنکوف (Green), کارەبا (Blue) */}
          <div className="grid grid-cols-4 gap-1.5">
            {weaponButtons.map((w) => {
              const info = hud.weapons[w.id];
              const isSelected = hud.weapon === w.id;
              const affordable = !info.unlocked && hud.pts >= w.cost;
              const theme = isSelected ? CARD_THEMES.gold : w.defaultTheme;
              return (
                <div key={w.id} className="chamfer-shadow" style={cardThemeStyle(theme, hudOpacityStyle)}>
                  <button
                    type="button"
                    aria-label={w.label}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleWeapon(w.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleWeapon(w.id);
                      }
                    }}
                    className="chamfer-btn h-[64px] px-1 pt-0.5 pb-1 tabular-nums"
                  >
                    {w.icon}
                    <span className="pointer-events-none whitespace-nowrap text-[11px] font-bold text-white leading-tight mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {w.label}
                    </span>
                    <span
                      className="pointer-events-none whitespace-nowrap flex items-center gap-1 text-[11.5px] font-extrabold leading-tight"
                      style={{
                        color: isSelected
                          ? '#ffd740'
                          : info.unlocked
                            ? '#e2e8f0'
                            : affordable
                              ? '#86efac'
                              : '#ffd740',
                      }}
                    >
                      {info.unlocked ? (
                        isSelected ? (
                          'بەکارە'
                        ) : (
                          'ئامادە'
                        )
                      ) : (
                        <>
                          <GoldCoinIcon size={13} />
                          <span>{w.cost}</span>
                        </>
                      )}
                    </span>
                  </button>
                </div>
              );
            })}

            <div className="chamfer-shadow" style={cardThemeStyle(CARD_THEMES.blue, hudOpacityStyle)}>
              <button
                type="button"
                aria-label="کارەبا"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleElectricity();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleElectricity();
                  }
                }}
                className="chamfer-btn h-[64px] px-1 pt-0.5 pb-1 tabular-nums"
              >
                <ElectricIcon />
                <span className="pointer-events-none whitespace-nowrap text-[11px] font-bold text-white leading-tight mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  کارەبا
                </span>
                <span
                  className="pointer-events-none whitespace-nowrap flex items-center gap-1 text-[11.5px] font-extrabold leading-tight"
                  style={{
                    color: hud.elecActive
                      ? '#7dd3fc'
                      : hud.pts >= hud.elecCost
                        ? '#86efac'
                        : '#ffd740',
                  }}
                >
                  {hud.elecActive ? (
                    `${hud.elecTimeLeft}چ · ${hud.elecKillsLeft}ز`
                  ) : (
                    <>
                      <GoldCoinIcon size={13} />
                      <span>{hud.elecCost}</span>
                    </>
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* Row 2 (4 Cols): دایمج (Blue), سریع (Red), مەخزەن (Purple), خێرایی (Green) */}
          <div className="grid grid-cols-4 gap-1.5">
            {upgrades.slice(0, 4).map((u) => {
              const affordable = !u.maxed && hud.pts >= u.cost;
              return (
                <div key={u.key} className="chamfer-shadow" style={cardThemeStyle(u.theme, hudOpacityStyle)}>
                  <button
                    type="button"
                    aria-label={u.label}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleUpgrade(u.key);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleUpgrade(u.key);
                      }
                    }}
                    className="chamfer-btn h-[64px] px-1 pt-0.5 pb-1 tabular-nums"
                  >
                    {u.icon}
                    <span className="pointer-events-none whitespace-nowrap text-[11px] font-bold text-white leading-tight mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {u.label} {u.value}
                    </span>
                    <span
                      className="pointer-events-none whitespace-nowrap flex items-center gap-1 text-[11.5px] font-extrabold leading-tight"
                      style={{ color: u.maxed ? '#cbd5e1' : affordable ? '#86efac' : '#ffd740' }}
                    >
                      {u.maxed ? (
                        'تەواو'
                      ) : (
                        <>
                          <GoldCoinIcon size={13} />
                          <span>
                            {u.cost}
                            {affordable ? ' ▲' : ''}
                          </span>
                        </>
                      )}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Row 3 (3 Cols): نهۆم (Blue), نارنجۆک (Green), پڕکردنەوە (Purple) */}
          <div className="grid grid-cols-3 gap-1.5">
            {upgrades.slice(4).map((u) => {
              const affordable = !u.maxed && hud.pts >= u.cost;
              return (
                <div key={u.key} className="chamfer-shadow" style={cardThemeStyle(u.theme, hudOpacityStyle)}>
                  <button
                    type="button"
                    aria-label={u.label}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleUpgrade(u.key);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleUpgrade(u.key);
                      }
                    }}
                    className="chamfer-btn h-[64px] px-1 pt-0.5 pb-1 tabular-nums"
                  >
                    {u.icon}
                    <span className="pointer-events-none whitespace-nowrap text-[11.5px] font-bold text-white leading-tight mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {u.label} {u.value}
                    </span>
                    <span
                      className="pointer-events-none whitespace-nowrap flex items-center gap-1 text-[12px] font-extrabold leading-tight"
                      style={{ color: u.maxed ? '#cbd5e1' : affordable ? '#86efac' : '#ffd740' }}
                    >
                      {u.maxed ? (
                        'تەواو'
                      ) : (
                        <>
                          <GoldCoinIcon size={13} />
                          <span>
                            {u.cost}
                            {affordable ? ' ▲' : ''}
                          </span>
                        </>
                      )}
                    </span>
                  </button>
                </div>
              );
            })}

            <div className="chamfer-shadow" style={cardThemeStyle(CARD_THEMES.green, hudOpacityStyle)}>
              <button
                type="button"
                aria-label="نارنجۆک"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleGrenade();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleGrenade();
                  }
                }}
                className="chamfer-btn h-[64px] px-1 pt-0.5 pb-1 tabular-nums"
              >
                <GrenadeIcon />
                <span className="pointer-events-none whitespace-nowrap text-[11.5px] font-bold text-white leading-tight mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  نارنجۆک
                </span>
                <span
                  className="pointer-events-none whitespace-nowrap flex items-center gap-1 text-[12px] font-extrabold leading-tight"
                  style={{ color: hud.pts >= hud.grenadeCost ? '#86efac' : '#ffd740' }}
                >
                  <GoldCoinIcon size={13} />
                  <span>
                    {hud.grenadeCost}
                    {hud.pts >= hud.grenadeCost ? ' ▲' : ''}
                  </span>
                </span>
              </button>
            </div>

            <div className="chamfer-shadow" style={cardThemeStyle(CARD_THEMES.purple, hudOpacityStyle)}>
              <button
                type="button"
                aria-label="پڕکردنەوە"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleReload();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleReload();
                  }
                }}
                className="chamfer-btn h-[64px] px-1 pt-0.5 pb-1"
              >
                <ReloadIcon />
                <span className="pointer-events-none whitespace-nowrap text-[12px] font-bold text-white leading-tight mt-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  پڕکردنەوە
                </span>
                {hud.loading && (
                  <span className="pointer-events-none whitespace-nowrap text-[10.5px] font-bold text-[#fde047] leading-tight">
                    پڕدەکرێت...
                  </span>
                )}
              </button>
            </div>
          </div>
        </footer>

        {/* Settings & About Modal */}
        <SettingsModal
          open={settingsOpen}
          bestRecords={bestRecords}
          difficulty={difficulty}
          activeDifficulty={stateRef.current.diff}
          isGameActive={run}
          muted={muted}
          opacity={opacity}
          onChangeDifficulty={handleChangeDifficulty}
          onToggleMute={handleToggleMute}
          onChangeOpacity={handleChangeOpacity}
          onClose={() => setSettingsOpen(false)}
        />
      </div>

      {!isOnline && (
        <div className="fixed bottom-3 left-3 z-40 rounded-lg border border-amber-400/50 bg-[#0b1020] px-3 py-1.5 text-xs text-amber-300 shadow-lg">
          دۆخی ئۆفلاین — یاری بەردەستە
        </div>
      )}
    </main>
  );
}
