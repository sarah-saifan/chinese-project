import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eye, EyeOff, RotateCcw, Undo2, Volume2 } from 'lucide-react';
import { HANZI_GUIDE_CHARS } from '../../../data/hanziStrokeGuides';
import { TrainingDifficulty, TrainingScope } from '../../../data/trainingWorldTypes';
import { playChime, speakMandarin } from '../../../utils/audio';
import { ChineseText } from '../../ChineseText';
import { TrainingShellHeader } from '../shared/TrainingShellHeader';

interface HanziWritingPadProps {
  scope: TrainingScope;
  difficulty: TrainingDifficulty;
  muted: boolean;
  onBackToHub: () => void;
}

interface StrokePoint {
  x: number;
  y: number;
}

export const HanziWritingPad: React.FC<HanziWritingPadProps> = ({
  scope,
  difficulty,
  muted,
  onBackToHub,
}) => {
  const chars = useMemo(() => {
    if (scope === 'mixed') return HANZI_GUIDE_CHARS;
    return HANZI_GUIDE_CHARS.filter((c) => c.lessonId === scope);
  }, [scope]);

  const [charIdx, setCharIdx] = useState(0);
  const [showGuide, setShowGuide] = useState(difficulty !== 'challenge');
  const [brushSize, setBrushSize] = useState<number>(8);
  const [strokes, setStrokes] = useState<StrokePoint[][]>([]);
  const [practicedChars, setPracticedChars] = useState<string[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const currentStrokeRef = useRef<StrokePoint[]>([]);

  const active = chars[charIdx] ?? chars[0];

  useEffect(() => {
    setCharIdx(0);
    setStrokes([]);
  }, [scope]);

  useEffect(() => {
    setShowGuide(difficulty !== 'challenge');
  }, [difficulty]);

  const redraw = (allStrokes: StrokePoint[][]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.strokeStyle = '#182D2B';
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const stroke of allStrokes) {
      if (stroke.length < 2) {
        const pt = stroke[0];
        if (pt) {
          ctx.beginPath();
          ctx.arc(pt.x * width, pt.y * height, brushSize / 2, 0, Math.PI * 2);
          ctx.fillStyle = '#182D2B';
          ctx.fill();
        }
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(stroke[0].x * width, stroke[0].y * height);
      for (let i = 1; i < stroke.length; i++) {
        ctx.lineTo(stroke[i].x * width, stroke[i].y * height);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      redraw(strokes);
    };
    resize();
    const obs = new ResizeObserver(resize);
    obs.observe(canvas);
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, brushSize]);

  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getNormPoint(e);
    currentStrokeRef.current = [pt];
    redraw([...strokes, currentStrokeRef.current]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    currentStrokeRef.current = [...currentStrokeRef.current, getNormPoint(e)];
    redraw([...strokes, currentStrokeRef.current]);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (currentStrokeRef.current.length > 0) {
      setStrokes((prev) => [...prev, currentStrokeRef.current]);
    }
    currentStrokeRef.current = [];
  };

  const handleUndo = () => {
    playChime('select', muted);
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    playChime('select', muted);
    setStrokes([]);
  };

  const handleMarkPracticed = () => {
    if (!active) return;
    playChime('correct', muted);
    setPracticedChars((prev) => (prev.includes(active.char) ? prev : [...prev, active.char]));
  };

  return (
    <div className="overflow-hidden border border-[#D5A34A]/55 bg-[#10201E] shadow-2xl">
      <TrainingShellHeader
        zh="汉字书写"
        pinyin="Hànzì shūxiě"
        en="Basic Hanzi Writing Practice"
        scope={scope}
        difficulty={difficulty}
        progressText={`${practicedChars.length}/${chars.length} practiced`}
        onBackToHub={onBackToHub}
      />

      <div className="space-y-6 p-5 md:p-8">
        {/* Character Picker Strip */}
        <div className="flex flex-wrap gap-2">
          {chars.map((c, idx) => {
            const isActive = idx === charIdx;
            const isDone = practicedChars.includes(c.char);
            return (
              <button
                key={c.char}
                type="button"
                onClick={() => {
                  playChime('select', muted);
                  setCharIdx(idx);
                  setStrokes([]);
                }}
                className={`relative min-w-[54px] border-2 px-2.5 py-2 transition-colors ${
                  isActive
                    ? 'border-[#E5C17B] bg-[#8F2028] text-[#F1E5CC]'
                    : isDone
                    ? 'border-[#9AD0C2]/60 bg-[#182D2B] text-[#F1E5CC]'
                    : 'border-[#D5A34A]/35 bg-[#182D2B]/65 text-[#F1E5CC]/85 hover:border-[#E5C17B]'
                }`}
              >
                <ChineseText zh={c.char} pinyin={c.pinyin} size="sm" tone="light" align="center" />
                {isDone && (
                  <Check className="absolute right-0.5 top-0.5 h-3 w-3 text-[#9AD0C2]" />
                )}
              </button>
            );
          })}
        </div>

        {active && (
          <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-[320px_1fr]">
            {/* Mǐzìgé Canvas Writing Pad */}
            <div className="space-y-3">
              <div className="relative aspect-square w-full overflow-hidden border-2 border-[#8F2028] bg-[#F8F1E1] shadow-inner">
                {/* Traditional 米字格 grid + optional guide overlay */}
                <svg
                  viewBox="0 0 100 100"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <line x1="50" y1="0" x2="50" y2="100" stroke="#D5A34A" strokeWidth="0.6" strokeDasharray="2 2" />
                  <line x1="0" y1="50" x2="100" y2="50" stroke="#D5A34A" strokeWidth="0.6" strokeDasharray="2 2" />
                  <line x1="0" y1="0" x2="100" y2="100" stroke="#D5A34A" strokeWidth="0.4" strokeDasharray="2 3" opacity="0.7" />
                  <line x1="100" y1="0" x2="0" y2="100" stroke="#D5A34A" strokeWidth="0.4" strokeDasharray="2 3" opacity="0.7" />
                  {showGuide &&
                    active.guidePaths.map((d, i) => (
                      <path
                        key={i}
                        d={d}
                        fill="none"
                        stroke="#8F2028"
                        strokeWidth="4.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity="0.22"
                      />
                    ))}
                </svg>

                {showGuide && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center font-chinese text-[210px] font-normal leading-none text-[#29231F]/10 select-none"
                  >
                    {active.char}
                  </div>
                )}

                <canvas
                  ref={canvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  aria-label={`Writing pad for ${active.char} (${active.pinyin})`}
                  className="relative z-10 h-full w-full touch-none cursor-crosshair"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={strokes.length === 0}
                    className="inline-flex min-h-[38px] items-center gap-1 border border-[#D5A34A]/45 bg-[#182D2B] px-3 text-xs text-[#F1E5CC] disabled:opacity-40"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex min-h-[38px] items-center gap-1 border border-[#D5A34A]/45 bg-[#182D2B] px-3 text-xs text-[#F1E5CC]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowGuide((g) => !g)}
                  className="inline-flex min-h-[38px] items-center gap-1 border border-[#E5C17B]/50 bg-[#10201E] px-3 text-xs font-semibold text-[#E5C17B]"
                >
                  {showGuide ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{showGuide ? 'Hide Guide' : 'Show Guide'}</span>
                </button>
              </div>
            </div>

            {/* Character Info & Stroke Order Guidance */}
            <div className="silk-surface flex flex-col justify-between gap-5 border border-[#D5A34A] p-5 md:p-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#29231F]/15 pb-4">
                  <ChineseText
                    zh={active.char}
                    pinyin={active.pinyin}
                    en={active.en}
                    size="xl"
                    tone="dark"
                    align="left"
                  />
                  <button
                    type="button"
                    onClick={() => speakMandarin(active.char, muted)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#8F2028]/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#8F2028] hover:bg-[#8F2028] hover:text-[#F1E5CC]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Hear</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#29231F]/80">
                  <span>Strokes: <strong className="text-[#8F2028]">{active.strokeCount}</strong></span>
                  <span className="inline-flex items-center gap-1">
                    Radical:{' '}
                    <ChineseText
                      zh={active.radicalZh}
                      pinyin={active.radicalPinyin}
                      size="xs"
                      tone="dark"
                      align="center"
                    />
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold tracking-[0.12em] text-[#8F5B1F] uppercase">
                    Stroke Order Guide (Self-Practice)
                  </p>
                  <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-[#29231F]/85">
                    {active.strokeHints.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="flex items-center gap-2 pt-1 text-xs">
                  <span className="font-semibold text-[#29231F]/75">Brush:</span>
                  {[5, 8, 12].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setBrushSize(sz)}
                      className={`border px-2.5 py-1 font-semibold ${
                        brushSize === sz
                          ? 'border-[#8F2028] bg-[#8F2028] text-[#F1E5CC]'
                          : 'border-[#29231F]/20 bg-white text-[#29231F]'
                      }`}
                    >
                      {sz === 5 ? 'Fine' : sz === 8 ? 'Medium' : 'Bold'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-[#29231F]/12 pt-4">
                <p className="text-[11px] text-[#29231F]/65">
                  Note: Free-draw practice uses visual self-comparison against the 米字格 guide (no automated handwriting OCR grading).
                </p>
                <button
                  type="button"
                  onClick={handleMarkPracticed}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 bg-[#182D2B] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#E5C17B] uppercase hover:bg-[#29231F]"
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {practicedChars.includes(active.char)
                      ? 'Marked Practiced'
                      : 'Mark Character Practiced'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
