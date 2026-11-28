'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Video,
  VideoOff,
  SwitchCamera,
  Volume2,
  VolumeX,
  AlertCircle,
  X,
} from 'lucide-react';
import type { CallPhase } from '@/hooks/useWebRTCCall';
import type { CallSession, UserProfile } from '@/lib/types';
import { formatDurationBn } from '@/lib/bengali';
import { Avatar } from './Avatar';

interface CallOverlayProps {
  phase: CallPhase;
  activeCall: CallSession | null;
  partner: UserProfile | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMuted: boolean;
  isCameraOff: boolean;
  isSpeakerOn: boolean;
  durationSeconds: number;
  callError: string | null;
  bengaliNumerals: boolean;
  onClearError: () => void;
  onAccept: () => void;
  onDecline: () => void;
  onEnd: () => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onSwitchCamera: () => void;
  onToggleSpeaker: () => void;
}

export function CallOverlay({
  phase,
  activeCall,
  partner,
  localStream,
  remoteStream,
  isMuted,
  isCameraOff,
  isSpeakerOn,
  durationSeconds,
  callError,
  bengaliNumerals,
  onClearError,
  onAccept,
  onDecline,
  onEnd,
  onToggleMute,
  onToggleCamera,
  onSwitchCamera,
  onToggleSpeaker,
}: CallOverlayProps) {
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  // Draggable self-view position offset from bottom-right anchor
  const [pipOffset, setPipOffset] = useState({ x: 0, y: 0 });
  const dragStateRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ dragging: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
      remoteVideoRef.current.muted = false;
      remoteVideoRef.current.play().catch(() => undefined);
    }
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
      remoteAudioRef.current.muted = false;
      remoteAudioRef.current.play().catch(() => undefined);
    }
  }, [remoteStream, phase]);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
      localVideoRef.current.play().catch(() => undefined);
    }
  }, [localStream, phase]);

  // Apply speaker volume / sink routing when toggled
  useEffect(() => {
    const audioEl = remoteAudioRef.current;
    const videoEl = remoteVideoRef.current;
    if (audioEl) audioEl.volume = isSpeakerOn ? 1 : 0.45;
    if (videoEl) videoEl.volume = isSpeakerOn ? 1 : 0.45;
  }, [isSpeakerOn, phase]);

  // Show non-blocking Bengali error banner when permission error occurs before call starts
  if (phase === 'idle') {
    if (!callError) return null;
    return (
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md rounded-2xl bg-white dark:bg-[#1D201E] border border-red-500/30 p-4 shadow-xl flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
        <div className="flex-1 text-xs text-[#1C1E1C] dark:text-[#F3F1EB] leading-relaxed">
          <p className="font-semibold mb-0.5">কল শুরু করা যায়নি</p>
          <p className="text-[#5C5B55] dark:text-[#A3A198]">{callError}</p>
        </div>
        <button
          type="button"
          onClick={onClearError}
          aria-label="বন্ধ করুন"
          className="p-1.5 rounded-full hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const isVideo = activeCall?.type === 'video';
  const partnerName = partner?.displayName || 'বন্ধু';

  const handlePipPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pipOffset.x,
      originY: pipOffset.y,
    };
  };

  const handlePipPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.dragging) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    setPipOffset({
      x: Math.max(-240, Math.min(40, dragStateRef.current.originX + dx)),
      y: Math.max(-360, Math.min(40, dragStateRef.current.originY + dy)),
    });
  };

  const handlePipPointerUp = () => {
    dragStateRef.current.dragging = false;
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#121615] text-white flex flex-col justify-between overflow-hidden select-none">
      {/* Hidden audio element for audio-only calls */}
      {!isVideo && <audio ref={remoteAudioRef} autoPlay playsInline />}

      {/* Video Call Remote Stream Background */}
      {isVideo && phase === 'active' && (
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* Subtle atmospheric gradient scrim for readability over video */}
      <div
        className={`absolute inset-0 pointer-events-none ${
          isVideo && phase === 'active'
            ? 'bg-gradient-to-b from-black/65 via-transparent to-black/75'
            : 'bg-gradient-to-b from-[#0F6E65]/30 via-[#121615] to-[#121615]'
        }`}
      />

      {/* Top Info Header */}
      <div className="relative z-10 pt-10 sm:pt-8 px-6 text-center">
        <p className="text-xs font-medium text-white/75">
          {isVideo ? 'ভিডিও কল' : 'অডিও কল'}
        </p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">{partnerName}</h2>
        <p className="mt-1 text-sm text-white/80 tabular-nums">
          {phase === 'incoming' && 'আপনাকে কল করছেন...'}
          {phase === 'outgoing' && 'রিং হচ্ছে...'}
          {phase === 'active' && formatDurationBn(durationSeconds, bengaliNumerals)}
        </p>
      </div>

      {/* Center Avatar for Incoming / Outgoing / Audio Calls */}
      {(!isVideo || phase !== 'active') && (
        <div className="relative z-10 flex flex-col items-center justify-center my-auto px-6">
          <div className="relative">
            <Avatar
              name={partnerName}
              photoURL={partner?.photoURL}
              size="xl"
              className="h-28 w-28 text-3xl border-2 border-white/25 shadow-2xl"
            />
          </div>
          {callError && (
            <p className="mt-4 max-w-xs text-center text-xs text-red-300 bg-red-950/60 border border-red-400/30 rounded-xl px-3.5 py-2">
              {callError}
            </p>
          )}
        </div>
      )}

      {/* Draggable Self View for Active Video Call */}
      {isVideo && (phase === 'active' || phase === 'outgoing') && localStream && (
        <div
          onPointerDown={handlePipPointerDown}
          onPointerMove={handlePipPointerMove}
          onPointerUp={handlePipPointerUp}
          style={{
            transform: `translate(${pipOffset.x}px, ${pipOffset.y}px)`,
          }}
          className="absolute right-4 bottom-32 z-20 h-36 w-24 sm:h-44 sm:w-32 rounded-2xl overflow-hidden border-2 border-white/30 bg-black/70 shadow-2xl cursor-grab active:cursor-grabbing touch-none"
        >
          {isCameraOff ? (
            <div className="h-full w-full flex flex-col items-center justify-center text-white/70 text-[11px] gap-1">
              <VideoOff className="h-5 w-5" />
              <span>ক্যামেরা বন্ধ</span>
            </div>
          ) : (
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-cover -scale-x-100"
            />
          )}
        </div>
      )}

      {/* Bottom Controls */}
      <div className="relative z-10 pb-10 pt-6 px-6">
        {phase === 'incoming' ? (
          <div className="flex items-center justify-center gap-10">
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={onDecline}
                aria-label="কল বাতিল করুন"
                className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg transition-transform active:scale-95 cursor-pointer"
              >
                <PhoneOff className="h-7 w-7" />
              </button>
              <span className="text-xs text-white/85">বাতিল</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={onAccept}
                aria-label="কল গ্রহণ করুন"
                className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg transition-transform active:scale-95 cursor-pointer"
              >
                <Phone className="h-7 w-7" />
              </button>
              <span className="text-xs text-white/85">গ্রহণ করুন</span>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-md flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'মাইক চালু করুন' : 'মিউট করুন'}
              className={`flex h-13 w-13 items-center justify-center rounded-full transition-colors cursor-pointer ${
                isMuted
                  ? 'bg-white text-[#121615]'
                  : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
            >
              {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={onToggleSpeaker}
              aria-label={isSpeakerOn ? 'স্পিকার কমান' : 'স্পিকার বাড়ান'}
              className={`flex h-13 w-13 items-center justify-center rounded-full transition-colors cursor-pointer ${
                isSpeakerOn
                  ? 'bg-white/15 hover:bg-white/25 text-white'
                  : 'bg-white text-[#121615]'
              }`}
            >
              {isSpeakerOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>

            {isVideo && (
              <>
                <button
                  type="button"
                  onClick={onToggleCamera}
                  aria-label={isCameraOff ? 'ক্যামেরা চালু করুন' : 'ক্যামেরা বন্ধ করুন'}
                  className={`flex h-13 w-13 items-center justify-center rounded-full transition-colors cursor-pointer ${
                    isCameraOff
                      ? 'bg-white text-[#121615]'
                      : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                >
                  {isCameraOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                </button>

                <button
                  type="button"
                  onClick={onSwitchCamera}
                  aria-label="সামনে/পেছনের ক্যামেরা পরিবর্তন করুন"
                  className="flex h-13 w-13 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
                >
                  <SwitchCamera className="h-5 w-5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onEnd}
              aria-label="কল কাটুন"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg transition-transform active:scale-95 cursor-pointer"
            >
              <PhoneOff className="h-6 w-6" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
