import React from 'react';
import { Info, VolumeX } from 'lucide-react';

interface VoiceCapabilityNoticeProps {
  kind: 'tts-unavailable' | 'pronunciation-transparency' | 'mic-error';
  message?: string;
}

export const VoiceCapabilityNotice: React.FC<VoiceCapabilityNoticeProps> = ({
  kind,
  message,
}) => {
  const isWarn = kind === 'mic-error' || kind === 'tts-unavailable';
  const defaultMsg =
    kind === 'tts-unavailable'
      ? 'No Chinese (zh-CN) speech voice was detected in this browser. Transcript clues remain available so you can still complete every listening challenge.'
      : kind === 'pronunciation-transparency'
      ? 'Automated Mandarin tone & pronunciation accuracy scoring is not available in the browser. Record your voice and compare it directly against the reference audio to self-assess your performance.'
      : 'Microphone access is unavailable. You can still listen to the reference lines and rehearse aloud.';

  return (
    <div
      className={`flex items-start gap-2.5 border px-3.5 py-2.5 text-xs leading-relaxed ${
        isWarn
          ? 'border-[#B96842]/60 bg-[#B96842]/15 text-[#F1E5CC]'
          : 'border-[#D5A34A]/40 bg-[#182D2B]/75 text-[#F1E5CC]/88'
      }`}
    >
      {kind === 'tts-unavailable' ? (
        <VolumeX className="mt-0.5 h-4 w-4 shrink-0 text-[#E5C17B]" aria-hidden="true" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E5C17B]" aria-hidden="true" />
      )}
      <span>{message ?? defaultMsg}</span>
    </div>
  );
};
