import React from 'react';
import { ArrowRight, BookOpen, Volume2, X } from 'lucide-react';
import { TRAVELER_AVATAR } from '../../data/storyState';
import { speakMandarin } from '../../utils/audio';
import { ChineseText } from '../ChineseText';

export interface DialogueChoiceOption {
  id: string;
  zh?: string;
  pinyin?: string;
  en: string;
  isTextbook?: boolean;
  onSelect: () => void;
}

export interface InWorldDialoguePayload {
  speakerNameZh: string;
  speakerNamePinyin: string;
  speakerNameEn: string;
  speakerPortrait: string;
  /** Clearly separates verified HSK textbook Chinese lines from concise English story context */
  sourceTag: 'textbook' | 'story';
  textbookZh?: string;
  textbookPinyin?: string;
  narrationEn: string;
  choices?: DialogueChoiceOption[];
  continueLabel?: string;
  onContinue?: () => void;
}

interface InWorldDialogueBarProps {
  dialogue: InWorldDialoguePayload;
  muted: boolean;
  onClose: () => void;
}

export const InWorldDialogueBar: React.FC<InWorldDialogueBarProps> = ({
  dialogue,
  muted,
  onClose,
}) => {
  return (
    <div className="animate-pop-discover relative z-30 border-t-2 border-[#D5A34A] bg-[#10201E]/96 px-4 py-5 shadow-[0_-16px_48px_rgba(0,0,0,0.72)] md:px-7">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close dialogue"
        className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center border border-[#D5A34A]/35 text-[#E5C17B] hover:border-[#E5C17B] hover:bg-[#8F2028]"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-[auto_1fr_auto] md:items-start">
        {/* Speaking NPC Portrait */}
        <div className="flex items-center gap-3 md:flex-col md:items-center md:w-24">
          <div className="animate-char-idle h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-[#D5A34A] bg-[#182D2B] shadow-lg md:h-20 md:w-20">
            <img
              src={dialogue.speakerPortrait}
              alt={dialogue.speakerNameEn}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
          </div>
          <ChineseText
            zh={dialogue.speakerNameZh}
            pinyin={dialogue.speakerNamePinyin}
            en={dialogue.speakerNameEn}
            size="xs"
            tone="light"
            align="center"
            zhClassName="text-xs font-bold leading-none"
            pinyinClassName="text-[9px] text-[#E5C17B]"
            enClassName="text-[9px] text-[#F1E5CC]/65"
          />
        </div>

        {/* Speech & Branching Choices */}
        <div className="min-w-0 space-y-3 pr-6 md:pr-0">
          <div className="flex flex-wrap items-center gap-2">
            {dialogue.sourceTag === 'textbook' ? (
              <span className="inline-flex items-center gap-1 border border-[#D5A34A]/65 bg-[#8F2028]/85 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-[#F1E5CC] uppercase">
                <BookOpen className="h-3 w-3 text-[#E5C17B]" />
                Textbook Line
              </span>
            ) : (
              <span className="border border-[#D5A34A]/35 bg-[#182D2B] px-2.5 py-0.5 text-[10px] font-medium tracking-[0.1em] text-[#E5C17B] uppercase">
                Story Context
              </span>
            )}

            {dialogue.textbookZh && (
              <button
                type="button"
                onClick={() => speakMandarin(dialogue.textbookZh!, muted)}
                className="inline-flex items-center gap-1 border border-[#D5A34A]/40 bg-[#182D2B]/90 px-2.5 py-0.5 text-[10px] text-[#E5C17B] hover:border-[#E5C17B]"
              >
                <Volume2 className="h-3 w-3" />
                <span>Browser Voice (zh-CN)</span>
              </button>
            )}
          </div>

          {dialogue.textbookZh && dialogue.textbookPinyin && (
            <div className="border-l-2 border-[#D5A34A] pl-3.5">
              <ChineseText
                zh={dialogue.textbookZh}
                pinyin={dialogue.textbookPinyin}
                size="lg"
                tone="light"
                align="left"
              />
            </div>
          )}

          <p className="text-sm leading-relaxed text-[#F1E5CC]/90">
            {dialogue.narrationEn}
          </p>

          {/* Player Replies */}
          {dialogue.choices && dialogue.choices.length > 0 ? (
            <div className="grid gap-2 pt-1 sm:grid-cols-2">
              {dialogue.choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={choice.onSelect}
                  className="group flex flex-col items-start gap-1 border border-[#D5A34A]/55 bg-[#182D2B]/90 px-4 py-3 text-left transition-all hover:border-[#E5C17B] hover:bg-[#8F2028]"
                >
                  {choice.zh && choice.pinyin ? (
                    <ChineseText
                      zh={choice.zh}
                      pinyin={choice.pinyin}
                      en={choice.en}
                      size="sm"
                      tone="light"
                      align="left"
                    />
                  ) : (
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F1E5CC]">
                      <span>{choice.en}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B] transition-transform group-hover:translate-x-0.5" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          ) : dialogue.onContinue ? (
            <button
              type="button"
              onClick={dialogue.onContinue}
              className="inline-flex items-center gap-2 border border-[#E5C17B] bg-[#8F2028] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F1E5CC] transition-colors hover:bg-[#A92831]"
            >
              <span>{dialogue.continueLabel || 'Continue'}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#E5C17B]" />
            </button>
          ) : null}
        </div>

        {/* Traveler Avatar Listening on the Right */}
        <div className="hidden md:flex md:flex-col md:items-center md:w-20 opacity-85">
          <div className="h-14 w-14 overflow-hidden rounded-full border border-[#D5A34A]/60 bg-[#182D2B]">
            <img
              src={TRAVELER_AVATAR.portraitUrl}
              alt={TRAVELER_AVATAR.en}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
          </div>
          <ChineseText
            zh={TRAVELER_AVATAR.zh}
            pinyin={TRAVELER_AVATAR.pinyin}
            size="xs"
            tone="light"
            align="center"
            zhClassName="text-[10px] mt-1 leading-none"
            pinyinClassName="text-[8px] text-[#E5C17B]"
          />
        </div>
      </div>
    </div>
  );
};
