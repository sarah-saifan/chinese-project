import { useCallback, useEffect, useRef, useState } from 'react';

interface MinimalSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => MinimalSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Optional best-effort browser SpeechRecognition transcript preview.
 * NEVER computes or reports a pronunciation/tone accuracy score.
 */
export function useSpeechCheck() {
  const supported = getSpeechRecognitionCtor() !== null;
  const [listeningLineId, setListeningLineId] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<MinimalSpeechRecognition | null>(null);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    setListeningLineId(null);
  }, []);

  const startListening = useCallback(
    (lineId: string) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setError('Live speech transcript preview is not supported in this browser.');
        return;
      }
      stopListening();
      setError(null);
      try {
        const rec = new Ctor();
        rec.lang = 'zh-CN';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onresult = (event) => {
          const first = event.results?.[0]?.[0]?.transcript ?? '';
          if (first) {
            setTranscripts((prev) => ({ ...prev, [lineId]: first }));
          }
        };
        rec.onerror = () => {
          setError('Transcript preview could not hear a clear phrase. Use voice playback to self-compare.');
          setListeningLineId(null);
        };
        rec.onend = () => {
          setListeningLineId(null);
          recognitionRef.current = null;
        };
        recognitionRef.current = rec;
        setListeningLineId(lineId);
        rec.start();
      } catch {
        setListeningLineId(null);
        setError('Could not start browser transcript preview.');
      }
    },
    [stopListening]
  );

  useEffect(() => stopListening, [stopListening]);

  return {
    supported,
    listeningLineId,
    transcripts,
    error,
    startListening,
    stopListening,
  };
}
