'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import { formatDurationBn, toBengaliDigits } from '@/lib/bengali';

interface VoiceMessagePlayerProps {
  src: string;
  durationSec: number;
  waveform: number[];
  isMine: boolean;
  bengaliNumerals: boolean;
}

const SPEEDS = [1, 1.5, 2] as const;

export function VoiceMessagePlayer({
  src,
  durationSec,
  waveform,
  isMine,
  bengaliNumerals,
}: VoiceMessagePlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(durationSec || 0);
  const [speedIndex, setSpeedIndex] = useState(0);

  const bars = waveform.length > 0 ? waveform : Array(24).fill(0.35);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setTotalDuration(audio.duration);
      }
    };
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMeta);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMeta);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.playbackRate = SPEEDS[speedIndex];
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
    setCurrentTime(val);
  };

  const cycleSpeed = () => {
    const next = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEEDS[next];
    }
  };

  const effectiveDuration = totalDuration > 0 ? totalDuration : durationSec || 1;
  const progressRatio = Math.min(1, Math.max(0, currentTime / effectiveDuration));

  return (
    <div className="flex items-center gap-2.5 min-w-[220px] sm:min-w-[260px]">
      <audio ref={audioRef} src={src} preload="metadata" />

      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'বিরতি দিন' : 'চালান'}
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
          isMine
            ? 'bg-white/20 text-white hover:bg-white/30'
            : 'bg-[#0F6E65]/12 text-[#0F6E65] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] hover:bg-[#0F6E65]/20'
        }`}
      >
        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
      </button>

      <div className="flex-1 min-w-0">
        {/* Waveform visual + overlaid seek range input */}
        <div className="relative h-7 flex items-center gap-[2px]">
          {bars.map((amp, idx) => {
            const barRatio = idx / bars.length;
            const active = barRatio <= progressRatio;
            const heightPct = Math.max(18, Math.min(100, Math.round(amp * 100)));
            return (
              <span
                key={idx}
                style={{ height: `${heightPct}%` }}
                className={`flex-1 rounded-full transition-colors ${
                  active
                    ? isMine
                      ? 'bg-white'
                      : 'bg-[#0F6E65] dark:bg-[#2DD4BF]'
                    : isMine
                    ? 'bg-white/35'
                    : 'bg-[#C8C0AF] dark:bg-[#3F4540]'
                }`}
              />
            );
          })}
          <input
            type="range"
            min={0}
            max={effectiveDuration}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            aria-label="ভয়েস মেসেজ পজিশন"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>

        <div
          className={`mt-1 flex items-center justify-between text-[11px] tabular-nums ${
            isMine ? 'text-white/80' : 'text-[#5C5B55] dark:text-[#A3A198]'
          }`}
        >
          <span>
            {formatDurationBn(isPlaying || currentTime > 0 ? currentTime : effectiveDuration, bengaliNumerals)}
          </span>
          <button
            type="button"
            onClick={cycleSpeed}
            className={`px-1.5 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
              isMine
                ? 'bg-white/15 hover:bg-white/25 text-white'
                : 'bg-[#F2ECE1] dark:bg-[#262A27] hover:bg-[#E5DEC9] dark:hover:bg-[#2F3431] text-[#1C1E1C] dark:text-[#F3F1EB]'
            }`}
          >
            {toBengaliDigits(SPEEDS[speedIndex], bengaliNumerals)}x
          </button>
        </div>
      </div>
    </div>
  );
}
