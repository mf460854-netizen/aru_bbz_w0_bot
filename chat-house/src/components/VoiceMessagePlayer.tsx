import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, Mic } from 'lucide-react';
import { formatDuration } from '../utils/core.ts';

interface VoiceMessagePlayerProps {
  src: string;
  durationHint?: number;
  isOwn: boolean;
  seed: string;
}

const BAR_COUNT = 28;

function buildWaveform(seed: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < BAR_COUNT; i++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const norm = Math.abs(h % 100) / 100;
    bars.push(0.24 + norm * 0.76);
  }
  return bars;
}

export const VoiceMessagePlayer: React.FC<VoiceMessagePlayerProps> = ({
  src,
  durationHint = 0,
  isOwn,
  seed,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(durationHint || 0);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);

  const bars = useMemo(() => buildWaveform(seed || src), [seed, src]);
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = speed;
  }, [speed]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        audio.playbackRate = speed;
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  const handleSeek = (ratio: number) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    audio.currentTime = Math.max(0, Math.min(duration, duration * ratio));
    setCurrentTime(audio.currentTime);
  };

  const cycleSpeed = () => {
    setSpeed((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
  };

  return (
    <div className="flex items-center gap-2.5 min-w-[220px] max-w-[280px] py-1">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = (e.target as HTMLAudioElement).duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime((e.target as HTMLAudioElement).currentTime)}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
        }}
        onPause={() => setPlaying(false)}
      />

      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
          isOwn
            ? 'bg-white/25 hover:bg-white/35 text-white'
            : 'bg-[#2AABEE] hover:bg-sky-600 text-white'
        }`}
      >
        {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
      </button>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center gap-[2px] h-7 cursor-pointer" role="slider" aria-label="Seek voice message" aria-valuemin={0} aria-valuemax={Math.round(duration)} aria-valuenow={Math.round(currentTime)}>
          {bars.map((height, idx) => {
            const barRatio = idx / BAR_COUNT;
            const active = barRatio <= progress;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSeek(barRatio)}
                style={{ height: `${Math.round(height * 24)}px` }}
                className={`flex-1 rounded-full transition-colors ${
                  active
                    ? isOwn
                      ? 'bg-white'
                      : 'bg-[#2AABEE]'
                    : isOwn
                    ? 'bg-white/35'
                    : 'bg-slate-300 dark:bg-slate-600'
                }`}
              />
            );
          })}
        </div>

        <div className={`flex items-center justify-between text-[10px] tabular-nums ${isOwn ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'}`}>
          <span className="inline-flex items-center gap-1">
            <Mic className="w-2.5 h-2.5" />
            {formatDuration(playing || currentTime > 0 ? currentTime : duration)}
          </span>
          <button
            type="button"
            onClick={cycleSpeed}
            className={`font-mono px-1.5 py-0.5 rounded-full leading-none ${
              isOwn ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {speed}x
          </button>
        </div>
      </div>
    </div>
  );
};
