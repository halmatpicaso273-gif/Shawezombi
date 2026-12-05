import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { InstallIcon } from './GameIcons';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="game-btn game-btn-wide border-[#ffd740] mt-[10px]"
      >
        <InstallIcon />
        <span>دامەزراندنی یاری (App)</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="game-btn game-btn-wide border-[#ffd740] mt-[10px]"
        >
          <InstallIcon />
          <span>دامەزراندن لە ئایفۆن</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-xs rounded-xl border-2 border-[#40c4ff] bg-[#0b1020] p-5 text-white text-sm leading-relaxed">
              <div className="text-base font-bold text-[#ffd740] text-center">
                دامەزراندن لەسەر ئایفۆن و ئایپاد
              </div>
              <p className="mt-3 text-slate-200">
                ١. دوگمەی <strong>Share</strong> لە خوارەوەی Safari دابگرە.
                <br />
                ٢. بڕۆ خوارەوە و <strong>Add to Home Screen</strong> هەڵبژێرە.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="game-btn game-btn-wide border-[#40c4ff] mt-4"
              >
                <span>باشە</span>
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
