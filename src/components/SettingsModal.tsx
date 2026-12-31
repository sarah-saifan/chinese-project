import React from 'react';
import { Music, Volume2, VolumeX, X } from 'lucide-react';
import { AudioSettings } from '../data/adventureState';
import { playChime } from '../utils/audio';
import { ChineseText } from './ChineseText';

interface SettingsModalProps {
  settings: AudioSettings;
  onChange: (next: AudioSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onClose,
}) => {
  const update = (patch: Partial<AudioSettings>) => {
    onChange({ ...settings, ...patch });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091312]/80 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Sound and Settings"
    >
      <div className="silk-surface imperial-shadow animate-scene-arrive relative w-full max-w-md border-2 border-[#D5A34A] p-6 md:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center border border-[#29231F]/25 text-[#29231F] transition-colors hover:border-[#8F2028] hover:text-[#8F2028]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="border-b border-[#29231F]/15 pb-4 pr-10">
          <ChineseText
            zh="声律设置"
            pinyin="Shēnglǜ shèzhì"
            en="Sound & Settings"
            size="lg"
            tone="dark"
            align="left"
          />
        </div>

        <div className="mt-6 space-y-5">
          {/* Mute All Master Switch */}
          <div className="flex items-center justify-between border border-[#D5A34A]/50 bg-white/65 px-4 py-3.5">
            <div className="flex items-center gap-3">
              {settings.muteAll ? (
                <VolumeX className="h-5 w-5 text-[#8F2028]" />
              ) : (
                <Volume2 className="h-5 w-5 text-[#182D2B]" />
              )}
              <ChineseText
                zh="全部静音"
                pinyin="Quánbù jìngyīn"
                en="Mute All Audio"
                size="xs"
                tone="dark"
                align="left"
              />
            </div>

            <button
              type="button"
              onClick={() => update({ muteAll: !settings.muteAll })}
              className={`border px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase transition-colors ${
                settings.muteAll
                  ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                  : 'border-[#182D2B]/35 bg-white text-[#182D2B] hover:border-[#8F2028]'
              }`}
            >
              {settings.muteAll ? 'Muted' : 'Active'}
            </button>
          </div>

          {/* Background Ambient Music */}
          <div
            className={`space-y-3 border border-[#29231F]/15 bg-white/55 p-4 transition-opacity ${
              settings.muteAll ? 'opacity-50' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Music className="h-4 w-4 text-[#8F5B1F]" />
                <ChineseText
                  zh="背景清音"
                  pinyin="Bèijǐng qīngyīn"
                  en="Ambient Pentatonic Chimes"
                  size="xs"
                  tone="dark"
                  align="left"
                />
              </div>

              <button
                type="button"
                disabled={settings.muteAll}
                onClick={() => update({ bgmEnabled: !settings.bgmEnabled })}
                className={`border px-3 py-1 text-xs font-semibold transition-colors ${
                  settings.bgmEnabled && !settings.muteAll
                    ? 'border-[#182D2B] bg-[#182D2B] text-[#F1E5CC]'
                    : 'border-[#29231F]/25 bg-white/75 text-[#29231F]'
                }`}
              >
                {settings.bgmEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <label className="block space-y-1.5 text-[11px] text-[#29231F]/70">
              <span className="flex justify-between tabular-nums">
                <span>Ambient Volume</span>
                <span>{Math.round(settings.bgmVolume * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                disabled={settings.muteAll || !settings.bgmEnabled}
                value={settings.bgmVolume}
                onChange={(e) => update({ bgmVolume: Number(e.target.value) })}
                className="w-full accent-[#182D2B]"
              />
            </label>

            <p className="text-[11px] leading-relaxed text-[#29231F]/60">
              Uses subtle live Web Audio pentatonic chimes (no external music files are loaded).
            </p>
          </div>

          {/* Sound Effects & Speech Volume */}
          <div
            className={`space-y-3 border border-[#29231F]/15 bg-white/55 p-4 transition-opacity ${
              settings.muteAll ? 'opacity-50' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Volume2 className="h-4 w-4 text-[#8F2028]" />
                <ChineseText
                  zh="提示音效"
                  pinyin="Tíshì yīnxiào"
                  en="Sound Effects & Voice"
                  size="xs"
                  tone="dark"
                  align="left"
                />
              </div>

              <button
                type="button"
                disabled={settings.muteAll}
                onClick={() => update({ sfxEnabled: !settings.sfxEnabled })}
                className={`border px-3 py-1 text-xs font-semibold transition-colors ${
                  settings.sfxEnabled && !settings.muteAll
                    ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                    : 'border-[#29231F]/25 bg-white/75 text-[#29231F]'
                }`}
              >
                {settings.sfxEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <label className="block space-y-1.5 text-[11px] text-[#29231F]/70">
              <span className="flex justify-between tabular-nums">
                <span>Effects &amp; Speech Volume</span>
                <span>{Math.round(settings.sfxVolume * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                disabled={settings.muteAll}
                value={settings.sfxVolume}
                onChange={(e) => update({ sfxVolume: Number(e.target.value) })}
                className="w-full accent-[#8F2028]"
              />
            </label>

            <button
              type="button"
              disabled={settings.muteAll || !settings.sfxEnabled}
              onClick={() => playChime('seal', false)}
              className="border border-[#8F2028]/35 bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[#8F2028] transition-colors hover:bg-[#8F2028] hover:text-[#F1E5CC] disabled:opacity-40"
            >
              Test Chime
            </button>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-[#29231F]/15 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#182D2B] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#F1E5CC] hover:bg-[#29231F]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
