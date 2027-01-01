import { useCallback, useEffect, useRef, useState } from 'react';

export interface VoiceRecorderState {
  supported: boolean;
  recording: boolean;
  elapsedSec: number;
  error: string | null;
  recordings: Record<string, string>;
  recordingLineId: string | null;
  startRecording: (lineId: string) => Promise<void>;
  stopRecording: () => void;
  clearRecording: (lineId: string) => void;
  playRecording: (lineId: string) => void;
}

export function useVoiceRecorder(): VoiceRecorderState {
  const supported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  const [recordingLineId, setRecordingLineId] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [recordings, setRecordings] = useState<Record<string, string>>({});

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const recordingsRef = useRef<Record<string, string>>({});
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    recordingsRef.current = recordings;
  }, [recordings]);

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const stopRecording = useCallback(() => {
    stopTimer();
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore stop race conditions
      }
    } else {
      stopStream();
      setRecordingLineId(null);
    }
  }, []);

  const startRecording = useCallback(
    async (lineId: string) => {
      setError(null);
      if (!supported) {
        setError(
          'Voice recording is not supported in this browser. You can still listen to the reference audio and rehearse aloud.'
        );
        return;
      }

      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        stopRecording();
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', ''];
        const chosenMime = mimeCandidates.find(
          (m) => !m || (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m))
        );
        const recorder = chosenMime
          ? new MediaRecorder(stream, { mimeType: chosenMime })
          : new MediaRecorder(stream);

        chunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };
        recorder.onstop = () => {
          stopTimer();
          const mimeType = recorder.mimeType || 'audio/webm';
          const blob = new Blob(chunksRef.current, { type: mimeType });
          if (blob.size > 0) {
            const url = URL.createObjectURL(blob);
            setRecordings((prev) => {
              if (prev[lineId]) URL.revokeObjectURL(prev[lineId]);
              return { ...prev, [lineId]: url };
            });
          }
          stopStream();
          setRecordingLineId(null);
          setElapsedSec(0);
        };
        recorder.onerror = () => {
          stopTimer();
          stopStream();
          setRecordingLineId(null);
          setError('Recording encountered a browser error. Please try again.');
        };

        recorderRef.current = recorder;
        recorder.start();
        setRecordingLineId(lineId);
        setElapsedSec(0);
        timerRef.current = window.setInterval(() => {
          setElapsedSec((s) => s + 1);
        }, 1000);
      } catch {
        stopStream();
        setRecordingLineId(null);
        setError(
          'Microphone permission was denied or unavailable. Allow microphone access to record your voice, or practice aloud alongside the reference audio.'
        );
      }
    },
    [supported, stopRecording]
  );

  const clearRecording = useCallback((lineId: string) => {
    setRecordings((prev) => {
      const url = prev[lineId];
      if (!url) return prev;
      URL.revokeObjectURL(url);
      const next = { ...prev };
      delete next[lineId];
      return next;
    });
  }, []);

  const playRecording = useCallback((lineId: string) => {
    const url = recordingsRef.current[lineId];
    if (!url) return;
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    const audio = new Audio(url);
    audioElRef.current = audio;
    audio.play().catch(() => {
      setError('Could not play back the recorded audio in this browser.');
    });
  }, []);

  useEffect(() => {
    return () => {
      stopTimer();
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      stopStream();
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      Object.values(recordingsRef.current).forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  return {
    supported,
    recording: recordingLineId !== null,
    elapsedSec,
    error,
    recordings,
    recordingLineId,
    startRecording,
    stopRecording,
    clearRecording,
    playRecording,
  };
}
