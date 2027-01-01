import React, { useEffect, useMemo, useState } from 'react';
import { Keyboard, Send, X } from 'lucide-react';
import {
  ImeCandidate,
  hasUnconvertedLatinLetters,
  lookupImeCandidates,
} from '../../../data/trainingPinyinIme';
import { ChineseText } from '../../ChineseText';

interface PinyinImeBarProps {
  composedZh: string;
  onChangeComposed: (next: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  quickChips?: { zh: string; pinyin: string; en: string }[];
  showQuickChips?: boolean;
  placeholder?: string;
}

export const PinyinImeBar: React.FC<PinyinImeBarProps> = ({
  composedZh,
  onChangeComposed,
  onSubmit,
  disabled = false,
  quickChips = [],
  showQuickChips = false,
  placeholder = 'Type Pinyin (e.g. jintian, xiang, chi, baozi)…',
}) => {
  const [pinyinBuffer, setPinyinBuffer] = useState('');

  const candidates: ImeCandidate[] = useMemo(
    () => lookupImeCandidates(pinyinBuffer, 10),
    [pinyinBuffer]
  );

  const pickCandidate = (cand: ImeCandidate) => {
    onChangeComposed(composedZh + cand.zh);
    setPinyinBuffer('');
  };

  useEffect(() => {
    if (disabled) setPinyinBuffer('');
  }, [disabled]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (pinyinBuffer.trim() && candidates.length > 0) {
        pickCandidate(candidates[0]);
      } else {
        onSubmit();
      }
      return;
    }
    if (e.key === ' ' && pinyinBuffer.trim() && candidates.length > 0) {
      e.preventDefault();
      pickCandidate(candidates[0]);
      return;
    }
    if (/^[1-5]$/.test(e.key) && pinyinBuffer.trim()) {
      const idx = Number(e.key) - 1;
      if (candidates[idx]) {
        e.preventDefault();
        pickCandidate(candidates[idx]);
      }
    }
  };

  const hasRawLatin = hasUnconvertedLatinLetters(composedZh) || pinyinBuffer.trim().length > 0;

  return (
    <div className="space-y-2.5 border-t border-[#D5A34A]/35 bg-[#10201E] p-3">
      {/* Candidate Hanzi Bar — ALWAYS shows Pinyin directly beneath each Hanzi */}
      {pinyinBuffer.trim().length > 0 && (
        <div className="space-y-1.5 border border-[#E5C17B]/50 bg-[#182D2B] p-2">
          <div className="flex items-center justify-between text-[10px] text-[#E5C17B]">
            <span className="font-semibold tracking-[0.08em] uppercase">
              Tap Hanzi to convert “{pinyinBuffer}” (keys 1–5 or Space)
            </span>
            <button
              type="button"
              onClick={() => setPinyinBuffer('')}
              aria-label="Clear Pinyin buffer"
              className="text-[#F1E5CC]/70 hover:text-[#E5C17B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {candidates.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {candidates.map((cand, idx) => (
                <button
                  key={`${cand.zh}-${idx}`}
                  type="button"
                  onClick={() => pickCandidate(cand)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#D5A34A]/45 bg-[#F1E5CC] px-2.5 py-1 text-[#29231F] transition-colors hover:border-[#8F2028] hover:bg-white"
                >
                  <span className="text-[9px] font-bold text-[#8F5B1F] tabular-nums">
                    {idx + 1}
                  </span>
                  <ChineseText
                    zh={cand.zh}
                    pinyin={cand.pinyin}
                    size="xs"
                    tone="dark"
                    align="center"
                  />
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-[#F1E5CC]/75">
              No curriculum match for “{pinyinBuffer}”. Try typing another Lesson 5/6 syllable (e.g. <span className="font-semibold text-[#E5C17B]">wo</span>, <span className="font-semibold text-[#E5C17B]">jintian</span>, <span className="font-semibold text-[#E5C17B]">xiang</span>, <span className="font-semibold text-[#E5C17B]">chi</span>).
            </p>
          )}
        </div>
      )}

      {/* Optional Word-Chip Helper Drawer (for Standard difficulty) */}
      {showQuickChips && quickChips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {quickChips.map((chip) => (
            <button
              key={chip.zh}
              type="button"
              disabled={disabled}
              onClick={() => onChangeComposed(composedZh + chip.zh)}
              className="border border-[#D5A34A]/40 bg-[#182D2B] px-2.5 py-1 transition-colors hover:border-[#E5C17B] disabled:opacity-40"
            >
              <ChineseText zh={chip.zh} pinyin={chip.pinyin} size="xs" tone="light" align="center" />
            </button>
          ))}
        </div>
      )}

      {/* Composed Hanzi Preview Line */}
      {composedZh && (
        <div className="flex items-center justify-between gap-2 border border-[#D5A34A]/35 bg-[#182D2B]/80 px-3 py-1.5">
          <div className="min-w-0 flex-1">
            <span className="block text-[9px] font-semibold tracking-[0.1em] text-[#E5C17B] uppercase">
              Ready to send (Hanzi):
            </span>
            <span className="font-chinese text-base font-bold text-[#F1E5CC] break-all">
              {composedZh}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onChangeComposed(composedZh.slice(0, -1))}
            className="border border-[#D5A34A]/35 px-2 py-1 text-[10px] font-semibold text-[#E5C17B] hover:border-[#E5C17B]"
          >
            Backspace
          </button>
          <button
            type="button"
            onClick={() => onChangeComposed('')}
            className="border border-[#D5A34A]/35 px-2 py-1 text-[10px] font-semibold text-[#F1E5CC]/70 hover:text-[#F1E5CC]"
          >
            Clear
          </button>
        </div>
      )}

      {/* Pinyin Typing Input + Punctuation + Send */}
      <div className="flex items-center gap-2">
        <div className="relative flex flex-1 items-center border border-[#D5A34A]/45 bg-[#182D2B] px-2.5">
          <Keyboard className="mr-2 h-4 w-4 shrink-0 text-[#E5C17B]" aria-hidden="true" />
          <input
            type="text"
            value={pinyinBuffer}
            disabled={disabled}
            onChange={(e) => {
              const val = e.target.value;
              // Allow direct Hanzi/digits if pasted or typed via OS IME!
              if (/[\u4e00-\u9fff0-9+]/.test(val) && !/[a-zA-Z]/.test(val)) {
                onChangeComposed(composedZh + val);
                setPinyinBuffer('');
              } else {
                setPinyinBuffer(val);
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label="Pinyin to Hanzi input"
            className="h-10 w-full bg-transparent text-xs text-[#F1E5CC] placeholder:text-[#F1E5CC]/45 focus:outline-none"
          />
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onChangeComposed(composedZh + '？')}
          aria-label="Insert question mark"
          className="h-10 w-9 shrink-0 border border-[#D5A34A]/35 bg-[#182D2B] font-chinese text-sm text-[#E5C17B] hover:border-[#E5C17B]"
        >
          ？
        </button>

        <button
          type="button"
          disabled={disabled || !composedZh.trim() || pinyinBuffer.trim().length > 0}
          onClick={onSubmit}
          aria-label="Send Chinese message"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 bg-[#8F2028] px-3.5 text-xs font-semibold text-[#F1E5CC] transition-colors hover:bg-[#A92831] disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </div>

      {hasRawLatin && (
        <p className="text-[10px] font-medium text-[#E5C17B]">
          Convert Pinyin into Hanzi candidates above before sending — raw Pinyin is never accepted as Chinese text.
        </p>
      )}
    </div>
  );
};
