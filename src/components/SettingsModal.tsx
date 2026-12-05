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
      className="absolute inset-0 z-20 box-border overflow-auto bg-[#0b1020] border-2 border-[#40c4ff] rounded-[12px] p-[14px] text-sm leading-[1.7] text-white"
      role="dialog"
      aria-modal="true"
      aria-label="سیتینگ"
    >
      {!aboutPage ? (
        <div>
          <div className="text-[20px] font-bold text-center text-[#ffd740]">سیتینگ</div>

          <div className="border-2 border-[#ffd740] rounded-[10px] p-2 text-center mt-[10px]">
            <div className="text-[#ffd740]">بەرزترین ڕیکۆرد · {selectedLabel}</div>
            <div className="text-[16px] tabular-nums">
              {selectedBest.w ? `شەپۆل ${selectedBest.w} | کوژراو ${selectedBest.k}` : 'هێشتا نییە'}
            </div>
          </div>

          <div className="mt-[10px]">
            <div className="mb-1 text-[#8ed8ff]">ئاستی یاری</div>
            <div className="grid grid-cols-3 gap-1.5">
              {DIFFICULTIES.map((item) => {
                const active = difficulty === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeDifficulty(item.key)}
                    className={`game-btn h-[38px] text-[13px] ${
                      active
                        ? 'border-[#ffd740] bg-[#1a2442] text-[#ffd740] font-semibold'
                        : 'border-[#334155] text-slate-200'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            {isGameActive && difficulty !== activeDifficulty && (
              <div className="mt-1 text-xs text-amber-300 text-center">
                لە یاری نوێوە جێبەجێ دەبێت
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className="game-btn game-btn-wide border-[#69f0ae] mt-[10px]"
          >
            {muted ? <SoundOffIcon /> : <SoundOnIcon />}
            <span>دەنگ: {muted ? 'داخراوە' : 'کراوە'}</span>
          </button>

          <div className="mt-4 mb-1.5">
            ڕوونی دوگمەکان: <span className="tabular-nums">{opacity}%</span>
          </div>
          <input
            type="range"
            min={35}
            max={100}
            step={5}
            value={opacity}
            onChange={(e) => onChangeOpacity(Number(e.target.value))}
            aria-label="ڕوونی دوگمەکان"
            className="w-full accent-[#40c4ff] cursor-pointer"
          />

          <PWAInstallButton />

          <button
            type="button"
            onClick={() => setAboutPage(true)}
            className="game-btn game-btn-wide border-[#40c4ff] mt-[10px]"
          >
            <InfoIcon />
            <span>دەربارە</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="game-btn game-btn-wide border-[#ff5252] mt-[10px]"
          >
            <CloseIcon />
            <span>داخستن</span>
          </button>
        </div>
      ) : (
        <div>
          <div className="text-[20px] font-bold text-center text-[#ff6e60]">شەوی زۆمبی</div>
          <p className="my-[10px]">
            شارەکە کەوتووەتە دەست زۆمبییەکان، و تەنها سەربازێک بەجێماوە. بۆ ئەوەی زیندوو بمێنێتەوە،
            چووەتە سەر باڵەخانەیەک و تا دوا هەناسە بەرگری دەکات. شەو درێژە، فیشەک سنووردارە، و
            زۆمبییەکان ناوەستن.
          </p>

          <div className="border-t border-white/80 pt-[10px] text-[#ffd740]">
            گەشەپێدەری فەرمی یارییەکە
          </div>
          <div className="text-[19px] font-semibold">هەڵمەت هیمداد عوڵا</div>

          <div className="text-[#69f0ae] mt-1.5">ئیمەیڵ</div>
          <a
            href="mailto:halmathemdad44@gmail.com"
            dir="ltr"
            className="text-[#8ed8ff] underline underline-offset-2"
          >
            halmathemdad44@gmail.com
          </a>

          <div className="text-[#69f0ae] mt-1.5">واتساپ</div>
          <a
            href="https://wa.me/9647506867181"
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="text-[#8ed8ff] underline underline-offset-2"
          >
            07506867181
          </a>

          <button
            type="button"
            onClick={() => setAboutPage(false)}
            className="game-btn game-btn-wide border-[#40c4ff] mt-3"
          >
            <BackIcon />
            <span>گەڕانەوە</span>
          </button>
        </div>
      )}
    </div>
  );
};
