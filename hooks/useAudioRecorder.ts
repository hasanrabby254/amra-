'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { mapMediaErrorBn } from '@/lib/bengali';
import { LIMITS } from '@/lib/types';

export interface RecordedVoiceResult {
  blob: Blob;
  mimeType: string;
  durationSec: number;
  waveform: number[];
}

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [liveBars, setLiveBars] = useState<number[]>(() => Array(24).fill(0.15));
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const samplesRef = useRef<number[]>([]);
  const startTimeRef = useRef<number>(0);

  const cleanupMedia = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  useEffect(() => {
    return () => cleanupMedia();
  }, [cleanupMedia]);

  const startRecording = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const mimeType =
        preferredTypes.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)) ||
        '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      samplesRef.current = [];
      startTimeRef.current = Date.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      // Setup Web Audio analyser for live waveform
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const tickWaveform = () => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
          const avg = Math.min(1, Math.max(0.08, sum / (dataArray.length * 180)));
          samplesRef.current.push(Number(avg.toFixed(2)));
          setLiveBars((prev) => [...prev.slice(1), avg]);
          rafRef.current = requestAnimationFrame(tickWaveform);
        };
        rafRef.current = requestAnimationFrame(tickWaveform);
      }

      mediaRecorderRef.current = recorder;
      recorder.start(150);
      setIsRecording(true);
      setDurationSec(0);

      timerRef.current = setInterval(() => {
        setDurationSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 250);
    } catch (err) {
      cleanupMedia();
      setError(mapMediaErrorBn(err));
      setIsRecording(false);
    }
  }, [cleanupMedia]);

  const cancelRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = null;
      recorder.stop();
    }
    cleanupMedia();
    chunksRef.current = [];
    samplesRef.current = [];
    setIsRecording(false);
    setDurationSec(0);
    setLiveBars(Array(24).fill(0.15));
  }, [cleanupMedia]);

  const stopRecording = useCallback((): Promise<RecordedVoiceResult | null> => {
    return new Promise((resolve) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        cleanupMedia();
        setIsRecording(false);
        resolve(null);
        return;
      }

      const elapsedSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      const finalMime = recorder.mimeType || 'audio/webm';

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: finalMime });
        // Downsample collected amplitude samples to <= 36 bars for Firestore storage
        const raw = samplesRef.current;
        const targetCount = Math.min(36, LIMITS.WAVEFORM_MAX_SAMPLES);
        const waveform: number[] = [];
        if (raw.length === 0) {
          for (let i = 0; i < 24; i++) waveform.push(0.25);
        } else {
          const step = Math.max(1, raw.length / targetCount);
          for (let i = 0; i < targetCount; i++) {
            const idx = Math.min(raw.length - 1, Math.floor(i * step));
            waveform.push(raw[idx]);
          }
        }

        cleanupMedia();
        setIsRecording(false);
        setDurationSec(0);
        setLiveBars(Array(24).fill(0.15));

        if (blob.size < 400) {
          resolve(null);
          return;
        }
        resolve({
          blob,
          mimeType: finalMime,
          durationSec: Math.min(elapsedSec, LIMITS.VOICE_MAX_SECONDS),
          waveform,
        });
      };

      recorder.stop();
    });
  }, [cleanupMedia]);

  return {
    isRecording,
    durationSec,
    liveBars,
    error,
    clearError: () => setError(null),
    startRecording,
    cancelRecording,
    stopRecording,
  };
}
