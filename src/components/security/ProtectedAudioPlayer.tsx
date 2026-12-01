import React, { memo, useCallback, useEffect, useId, useRef, useState } from 'react';
import { Pause, Play, Volume2 } from 'lucide-react';

interface ProtectedAudioPlayerProps {
  src: string;
  durationHintSeconds?: number;
  title?: string;
}

const WAVEFORM_BARS = [
  32, 54, 78, 46, 88, 66, 40, 92, 72, 50, 84, 60, 44, 76, 94, 58, 42, 80, 64, 48, 70, 52, 86, 46,
];

function formatAudioSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const ProtectedAudioPlayer: React.FC<ProtectedAudioPlayerProps> = memo(
  ({ src, durationHintSeconds = 0, title }) => {
    const playerId = useId();
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(durationHintSeconds);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(durationHintSeconds);
      setHasError(false);
    }, [src, durationHintSeconds]);

    // Pause this player if another voice note starts playing
    useEffect(() => {
      const handleOtherPlay = (e: Event) => {
        const custom = e as CustomEvent<string>;
        if (custom.detail !== playerId && audioRef.current && !audioRef.current.paused) {
          audioRef.current.pause();
          setIsPlaying(false);
        }
      };
      window.addEventListener('ansam-voice-play', handleOtherPlay);
      return () => window.removeEventListener('ansam-voice-play', handleOtherPlay);
    }, [playerId]);

    const togglePlay = useCallback(async () => {
      const el = audioRef.current;
      if (!el) return;
      setHasError(false);

      if (el.paused) {
        window.dispatchEvent(new CustomEvent('ansam-voice-play', { detail: playerId }));
        try {
          await el.play();
          setIsPlaying(true);
        } catch {
          setHasError(true);
          setIsPlaying(false);
        }
      } else {
        el.pause();
        setIsPlaying(false);
      }
    }, [playerId]);

    const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
      const el = audioRef.current;
      const nextTime = Number(e.target.value);
      if (el && Number.isFinite(nextTime)) {
        el.currentTime = nextTime;
        setCurrentTime(nextTime);
      }
    }, []);

    const effectiveDuration = duration > 0 ? duration : Math.max(1, durationHintSeconds);
    const progressRatio = Math.min(1, Math.max(0, currentTime / effectiveDuration));

    return (
      <div
        onContextMenu={(e) => e.preventDefault()}
        className="rounded-xl bg-[#0d1f22] border border-[#d4a373]/30 p-3.5 select-none"
      >
        {/* Hardened audio element: no native download UI, right-click blocked */}
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          controlsList="nodownload noplaybackrate"
          onContextMenu={(e) => e.preventDefault()}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setDuration(d);
            }
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
          onPause={() => setIsPlaying(false)}
          onPlay={() => setIsPlaying(true)}
          onError={() => {
            setHasError(true);
            setIsPlaying(false);
          }}
          className="hidden"
        />

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? `إيقاف ${title || 'الرسالة الصوتية'}` : `تشغيل ${title || 'الرسالة الصوتية'}`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-l from-[#1f5c59] via-[#266e6a] to-[#b57f4b] text-white hover:brightness-110 transition-all cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="h-5 w-5 fill-current -mr-0.5" />
            )}
          </button>

          <div className="flex-1 min-w-0 space-y-1.5">
            {/* Waveform & Scrubbing */}
            <div className="relative h-7 flex items-center gap-[3px]" dir="ltr">
              {WAVEFORM_BARS.map((heightPct, idx) => {
                const barRatio = (idx + 1) / WAVEFORM_BARS.length;
                const active = barRatio <= progressRatio;
                return (
                  <span
                    key={idx}
                    style={{ height: `${Math.max(24, heightPct)}%` }}
                    className={`flex-1 rounded-full transition-colors ${
                      active ? 'bg-[#d4a373]' : 'bg-[#1f5c59]/65'
                    }`}
                  />
                );
              })}
              <input
                type="range"
                min={0}
                max={effectiveDuration}
                step={0.1}
                value={Math.min(currentTime, effectiveDuration)}
                onChange={handleSeek}
                aria-label="تقديم أو تأخير الرسالة الصوتية"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-300" dir="ltr">
              <span>{formatAudioSeconds(currentTime)}</span>
              <span className="inline-flex items-center gap-1 text-[10px] font-sans text-[#d4a373]/90">
                <Volume2 className="h-3 w-3" />
                <span>استماع محمي</span>
              </span>
              <span>{formatAudioSeconds(effectiveDuration)}</span>
            </div>
          </div>
        </div>

        {hasError && (
          <p className="mt-2 text-[11px] font-bold text-rose-300">
            تعذر تشغيل هذا الملف الصوتي على المتصفح الحالي.
          </p>
        )}
      </div>
    );
  }
);

ProtectedAudioPlayer.displayName = 'ProtectedAudioPlayer';
