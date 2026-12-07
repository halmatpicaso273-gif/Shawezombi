import React, { useState } from 'react';
import type { BestRecords, Difficulty } from '../game/types';
import {
  BackIcon,
  CloseIcon,
  InfoIcon,
  SoundOffIcon,
  SoundOnIcon,
} from './GameIcons';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  open: boolean;
  bestRecords: BestRecords;
  difficulty: Difficulty;
  activeDifficulty: Difficulty;
  isGameActive: boolean;
  muted: boolean;
  opacity: number;
  onChangeDifficulty: (difficulty: Difficulty) => void;
  onToggleMute: () => void;
  onChangeOpacity: (value: number) => void;
  onClose: () => void;
}

const DIFFICULTIES: Array<{ key: Difficulty; label: string }> = [
  { key: 'easy', label: 'لاواز' },
  { key: 'normal', label: 'ناوەند' },
  { key: 'hard', label: 'قورس' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  bestRecords,
  difficulty,
  activeDifficulty,
  isGameActive,
  muted,
  opacity,
  onChangeDifficulty,
  onToggleMute,
  onChangeOpacity,
  onClose,
}) => {
  const [aboutPage, setAboutPage] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setAboutPage(false);
    onClose();
  };

  const selectedBest = bestRecords[difficulty];
  const selectedLabel = DIFFICULTIES.find((d) => d.key === difficulty)?.label ?? 'ناوەند';

  return (
    <div
      className="absolute inset-0 z-30 box-border overflow-auto bg-[#060b18]/96 backdrop-blur-md border-2 border-[#38bdf8] shadow-[0_0_28px_rgba(56,189,248,0.3)] rounded-[12px] p-4 text-sm leading-[1.7] text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="سیتینگ"
    >
      {!aboutPage ? (
        <div>
          <div className="text-[20px] font-bold text-center text-[#ffd740] drop-shadow-[0_2px_6px_rgba(255,215,64,0.25)]">
            سیتینگ
          </div>

          <div className="metal-panel border-[#ffd740]/70 rounded-[10px] p-2.5 text-center mt-3">
            <div className="text-xs text-[#ffd740] font-semibold">بەرزترین ڕیکۆرد · {selectedLabel}</div>
            <div className="text-[16px] font-bold tabular-nums text-white mt-0.5">
              {selectedBest.w ? `شەپۆل ${selectedBest.w} | کوژراو ${selectedBest.k}` : 'هێشتا نییە'}
            </div>
          </div>

          <div className="mt-3">
            <div className="mb-1.5 text-xs font-semibold text-[#7dd3fc]">ئاستی یاری</div>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((item) => {
                const active = difficulty === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeDifficulty(item.key)}
                    style={{
                      borderColor: active ? '#ffd740' : '#334155',
                      boxShadow: active ? '0 0 12px rgba(255,215,64,0.28)' : undefined,
                    }}
                    className={`game-btn h-[40px] text-[13px] ${
                      active ? 'text-[#ffd740] font-bold' : 'text-slate-200'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            {isGameActive && difficulty !== activeDifficulty && (
              <div className="mt-1.5 text-xs text-amber-300 text-center">
                لە یاری نوێوە جێبەجێ دەبێت
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            style={{
              borderColor: muted ? '#ff5252' : '#4ade80',
              boxShadow: muted
                ? '0 0 12px rgba(255,82,82,0.22)'
                : '0 0 12px rgba(74,222,128,0.22)',
            }}
            className="game-btn game-btn-wide mt-3"
          >
            {muted ? <SoundOffIcon /> : <SoundOnIcon />}
            <span>دەنگ: {muted ? 'داخراوە' : 'کراوە'}</span>
          </button>

          <div className="metal-panel rounded-[10px] p-3 mt-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-200 font-semibold">ڕوونی دوگمەکان</span>
              <span className="tabular-nums font-bold text-[#ffd740]">{opacity}%</span>
            </div>
            <input
              type="range"
              min={35}
              max={100}
              step={5}
              value={opacity}
              onChange={(e) => onChangeOpacity(Number(e.target.value))}
              aria-label="ڕوونی دوگمەکان"
              className="w-full accent-[#38bdf8] cursor-pointer"
            />
          </div>

          <PWAInstallButton />

          <button
            type="button"
            onClick={() => setAboutPage(true)}
            style={{ boxShadow: '0 0 12px rgba(56,189,248,0.2)' }}
            className="game-btn game-btn-wide border-[#38bdf8] mt-3"
          >
            <InfoIcon />
            <span>دەربارە</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            style={{ boxShadow: '0 0 12px rgba(255,82,82,0.22)' }}
            className="game-btn game-btn-wide border-[#ff5252] mt-2.5"
          >
            <CloseIcon />
            <span>داخستن</span>
          </button>
        </div>
      ) : (
        <div>
          <div className="text-[20px] font-bold text-center text-[#ff6e60]">شەوی زۆمبی</div>
          <p className="my-3 text-slate-200">
            شارەکە کەوتووەتە دەست زۆمبییەکان، و تەنها سەربازێک بەجێماوە. بۆ ئەوەی زیندوو بمێنێتەوە،
            چووەتە سەر باڵەخانەیەک و تا دوا هەناسە بەرگری دەکات. شەو درێژە، فیشەک سنووردارە، و
            زۆمبییەکان ناوەستن.
          </p>

          <div className="metal-panel rounded-[10px] p-3">
            <div className="text-xs text-[#ffd740]">گەشەپێدەری فەرمی یارییەکە</div>
            <div className="text-[18px] font-bold text-white">هەڵمەت هیمداد عوڵا</div>

            <div className="text-xs text-[#69f0ae] mt-2">ئیمەیڵ</div>
            <a
              href="mailto:halmathemdad44@gmail.com"
              dir="ltr"
              className="text-[#8ed8ff] underline underline-offset-2 text-sm"
            >
              halmathemdad44@gmail.com
            </a>

            <div className="text-xs text-[#69f0ae] mt-2">واتساپ</div>
            <a
              href="https://wa.me/9647506867181"
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="text-[#8ed8ff] underline underline-offset-2 text-sm"
            >
              07506867181
            </a>
          </div>

          <button
            type="button"
            onClick={() => setAboutPage(false)}
            style={{ boxShadow: '0 0 12px rgba(56,189,248,0.22)' }}
            className="game-btn game-btn-wide border-[#38bdf8] mt-3"
          >
            <BackIcon />
            <span>گەڕانەوە</span>
          </button>
        </div>
      )}
    </div>
  );
};
