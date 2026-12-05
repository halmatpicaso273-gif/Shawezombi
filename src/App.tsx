import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DamageIcon,
  FloorIcon,
  GearIcon,
  GrenadeIcon,
  MagIcon,
  PauseIcon,
  PlayIcon,
  RapidIcon,
  ReloadIcon,
  ReloadSpeedIcon,
} from './components/GameIcons';
import { SettingsModal } from './components/SettingsModal';
import {
  buyUpgrade,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  createInitialState,
  drawGame,
  getHudSnapshot,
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
} from './game/types';
import { useOnlineStatus } from './hooks/useOnlineStatus';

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
    triggerReload(stateRef.current);
  }, []);

  const handleGrenade = useCallback(() => {
    if (!runRef.current || pausedRef.current) return;
    if (throwGrenade(stateRef.current)) {
      syncHud();
    }
  }, [syncHud]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      saveMuted(next);
      setAudioMuted(next);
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
          onGameOver: (reason: string) => {
            const s = stateRef.current;
            s.over = true;
            s.note = reason;
            runRef.current = false;
            aimRef.current = null;
            setRun(false);
            setPaused(false);
            pausedRef.current = false;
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

  // Tab visibility auto-pause & contextmenu suppression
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
  }, [handleGrenade, handleReload, handleUpgrade, setPauseState, settingsOpen]);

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
    borderColor: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'dm',
      label: 'دایمج',
      value: hud.dm,
      cost: hud.dmCost,
      maxed: hud.dmMaxed,
      borderColor: '#ff5252',
      icon: <DamageIcon />,
    },
    {
      key: 'rp',
      label: 'سریع',
      value: hud.rp,
      cost: hud.rpCost,
      maxed: hud.rpMaxed,
      borderColor: '#ff9100',
      icon: <RapidIcon />,
    },
    {
      key: 'mg',
      label: 'مەخزەن',
      value: hud.mgSize,
      cost: hud.mgCost,
      maxed: hud.mgMaxed,
      borderColor: '#ffd740',
      icon: <MagIcon />,
    },
    {
      key: 'rl',
      label: 'خێرایی',
      value: hud.rlTime,
      cost: hud.rlCost,
      maxed: hud.rlMaxed,
      borderColor: '#69f0ae',
      icon: <ReloadSpeedIcon />,
    },
    {
      key: 'fl',
      label: 'نهۆم',
      value: hud.floors,
      cost: hud.flCost,
      maxed: hud.flMaxed,
      borderColor: '#40c4ff',
      icon: <FloorIcon />,
    },
  ];

  return (
    <main className="h-dvh w-screen bg-[#05070f] flex items-center justify-center overflow-hidden select-none">
      <div
        id="ui"
        dir="rtl"
        className="relative text-white shadow-[0_24px_64px_rgba(0,0,0,0.75)] rounded-[12px]"
        style={{ width: 'min(100vw, 72dvh)' }}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          className="w-full aspect-[3/4] block touch-none rounded-[12px] cursor-crosshair"
        />

        {/* Top Settings Button */}
        <button
          type="button"
          onClick={handleOpenSettings}
          aria-label="سیتینگ"
          className="game-btn absolute top-[6px] right-[6px] w-[46px] h-[46px] border-[#40c4ff]"
        >
          <GearIcon />
        </button>

        {/* Top Pause / Resume Button */}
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
          style={hudOpacityStyle}
          className="game-btn absolute top-[6px] left-[6px] w-[46px] h-[46px] border-[#ffd740]"
        >
          {paused ? <PlayIcon /> : <PauseIcon />}
        </button>

        {/* Primary Start / Resume / Replay Button */}
        {(!run || paused) && (
          <button
            type="button"
            onClick={handlePrimaryAction}
            style={{ backgroundColor: '#c62828' }}
            className="game-btn absolute top-[43%] left-[22%] w-[56%] h-[52px] flex-row gap-2 text-[17px] font-semibold border-white z-10"
          >
            <PlayIcon />
            <span>
              {paused ? 'بەردەوامبوون' : hud.over ? 'دووبارە یاریکردن' : 'دەستپێکردن'}
            </span>
          </button>
        )}

        {/* Secondary Restart Button when Paused */}
        {paused && (
          <button
            type="button"
            onClick={startGame}
            className="game-btn absolute top-[57%] left-[22%] w-[56%] h-[42px] flex-row gap-2 text-[14px] font-medium border-[#ff9100] z-10"
          >
            <ReloadIcon />
            <span>لە سەرەتاوە</span>
          </button>
        )}

        {/* Bottom Upgrade, Grenade & Reload Dock */}
        <div className="absolute left-[6px] right-[6px] bottom-[6px] flex flex-col gap-[5px]">
          <div className="grid grid-cols-4 gap-[5px]">
            {upgrades.slice(0, 4).map((u) => {
              const affordable = !u.maxed && hud.pts >= u.cost;
              return (
                <button
                  key={u.key}
                  type="button"
                  aria-label={u.label}
                  style={{ borderColor: u.borderColor, ...hudOpacityStyle }}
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
                  className="game-btn h-[56px] tabular-nums"
                >
                  {u.icon}
                  <span className="pointer-events-none whitespace-nowrap">
                    {u.label} {u.value}
                  </span>
                  <span
                    className="pointer-events-none whitespace-nowrap"
                    style={{ color: affordable ? '#69f0ae' : '#ffd740' }}
                  >
                    {u.maxed ? 'تەواو' : `${u.cost} پۆینت${affordable ? ' ▲' : ''}`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-[5px]">
            {upgrades.slice(4).map((u) => {
              const affordable = !u.maxed && hud.pts >= u.cost;
              return (
                <button
                  key={u.key}
                  type="button"
                  aria-label={u.label}
                  style={{ borderColor: u.borderColor, ...hudOpacityStyle }}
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
                  className="game-btn h-[56px] tabular-nums"
                >
                  {u.icon}
                  <span className="pointer-events-none whitespace-nowrap">
                    {u.label} {u.value}
                  </span>
                  <span
                    className="pointer-events-none whitespace-nowrap"
                    style={{ color: affordable ? '#69f0ae' : '#ffd740' }}
                  >
                    {u.maxed ? 'تەواو' : `${u.cost} پۆینت${affordable ? ' ▲' : ''}`}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              aria-label="نارنجۆک"
              style={{ borderColor: '#8bc34a', ...hudOpacityStyle }}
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
              className="game-btn h-[56px] tabular-nums"
            >
              <GrenadeIcon />
              <span className="pointer-events-none whitespace-nowrap">نارنجۆک</span>
              <span
                className="pointer-events-none whitespace-nowrap"
                style={{ color: hud.pts >= hud.grenadeCost ? '#69f0ae' : '#ffd740' }}
              >
                {hud.grenadeCost} پۆینت{hud.pts >= hud.grenadeCost ? ' ▲' : ''}
              </span>
            </button>

            <button
              type="button"
              aria-label="پڕکردنەوە"
              style={{ borderColor: '#e040fb', ...hudOpacityStyle }}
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
              className="game-btn h-[56px]"
            >
              <ReloadIcon />
              <span className="pointer-events-none whitespace-nowrap">پڕکردنەوە</span>
            </button>
          </div>
        </div>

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
