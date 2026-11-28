'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Mic,
  Send,
  Smile,
  X,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { LIMITS, type ChatMessage } from '@/lib/types';
import { formatDurationBn } from '@/lib/bengali';
import { useAudioRecorder, type RecordedVoiceResult } from '@/hooks/useAudioRecorder';

interface ChatComposerProps {
  partnerName: string;
  myUid: string;
  bengaliNumerals: boolean;
  replyingTo: ChatMessage | null;
  editingMessage: ChatMessage | null;
  uploadProgress: number | null;
  onCancelReply: () => void;
  onCancelEdit: () => void;
  onTypingChange: (isTyping: boolean) => void;
  onSendText: (text: string) => Promise<void>;
  onSaveEdit: (messageId: string, newText: string) => Promise<void>;
  onSendImage: (file: File, caption: string) => Promise<void>;
  onSendVoice: (recording: RecordedVoiceResult) => Promise<void>;
}

const EMOJI_LIST = [
  '💛', '😊', '🥰', '😌', '🤗', '🥹', '😂', '😭',
  '👍', '🙏', '✨', '🌙', '☀️', '☕', '🍵', '🌸',
  '🌿', '🫶', '💬', '🎧', '😴', '🤍', '🎉', '💫',
];

export function ChatComposer({
  partnerName,
  myUid,
  bengaliNumerals,
  replyingTo,
  editingMessage,
  uploadProgress,
  onCancelReply,
  onCancelEdit,
  onTypingChange,
  onSendText,
  onSaveEdit,
  onSendImage,
  onSendVoice,
}: ChatComposerProps) {
  const [text, setText] = useState(editingMessage?.text ?? '');
  const [showEmoji, setShowEmoji] = useState(false);
  const [pendingImage, setPendingImage] = useState<{ file: File; previewUrl: string } | null>(null);
  const [imageCaption, setImageCaption] = useState('');
  const [sending, setSending] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isHoldRecordingRef = useRef(false);

  const recorder = useAudioRecorder();

  useEffect(() => {
    if (editingMessage || replyingTo) {
      textareaRef.current?.focus();
    }
  }, [editingMessage, replyingTo]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (pendingImage) URL.revokeObjectURL(pendingImage.previewUrl);
    };
  }, [pendingImage]);

  const handleTextChange = (val: string) => {
    setText(val);
    if (!editingMessage) {
      onTypingChange(val.trim().length > 0);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (val.trim().length > 0) {
        typingTimeoutRef.current = setTimeout(() => {
          onTypingChange(false);
        }, 2800);
      }
    }
  };

  const handleSubmitText = async () => {
    const clean = text.trim().slice(0, LIMITS.MESSAGE_TEXT_MAX);
    if (!clean || sending) return;

    setComposerError(null);
    setSending(true);
    try {
      onTypingChange(false);
      if (editingMessage) {
        await onSaveEdit(editingMessage.id, clean);
        setText('');
        onCancelEdit();
      } else {
        setText('');
        setShowEmoji(false);
        await onSendText(clean);
      }
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'মেসেজ পাঠানো যায়নি।');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmitText();
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setComposerError('অনুগ্রহ করে শুধুমাত্র ছবি নির্বাচন করুন।');
      return;
    }
    if (pendingImage) URL.revokeObjectURL(pendingImage.previewUrl);
    setPendingImage({
      file,
      previewUrl: URL.createObjectURL(file),
    });
    setImageCaption('');
    setComposerError(null);
  };

  const handleSendPendingImage = async () => {
    if (!pendingImage || sending) return;
    setSending(true);
    setComposerError(null);
    try {
      await onSendImage(pendingImage.file, imageCaption.trim().slice(0, LIMITS.MESSAGE_TEXT_MAX));
      URL.revokeObjectURL(pendingImage.previewUrl);
      setPendingImage(null);
      setImageCaption('');
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'ছবি পাঠানো যায়নি।');
    } finally {
      setSending(false);
    }
  };

  const handleFinishVoice = async () => {
    const result = await recorder.stopRecording();
    if (!result) return;
    setSending(true);
    setComposerError(null);
    try {
      await onSendVoice(result);
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'ভয়েস মেসেজ পাঠানো যায়নি।');
    } finally {
      setSending(false);
    }
  };

  // Supports both Hold-to-record and Tap-to-record seamlessly
  const handleMicPointerDown = () => {
    if (recorder.isRecording) return;
    isHoldRecordingRef.current = false;
    holdTimerRef.current = setTimeout(() => {
      isHoldRecordingRef.current = true;
      void recorder.startRecording();
    }, 260);
  };

  const handleMicPointerUp = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (isHoldRecordingRef.current && recorder.isRecording) {
      isHoldRecordingRef.current = false;
      void handleFinishVoice();
    } else if (!recorder.isRecording) {
      // Quick tap starts recording until user taps Send or Cancel
      void recorder.startRecording();
    }
  };

  const activeError = composerError || recorder.error;

  return (
    <div className="relative bg-white/95 dark:bg-[#1D201E]/95 backdrop-blur-md border-t border-[#E5DEC9] dark:border-[#2F3431] px-3 py-2.5 sm:px-4">
      {/* Image Preview Modal before sending */}
      {pendingImage && (
        <div className="mb-3 rounded-2xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] p-3">
          <div className="flex items-start justify-between gap-2 mb-2">
            <span className="text-xs font-medium text-[#1C1E1C] dark:text-[#F3F1EB]">
              ছবি পাঠানোর আগে দেখুন
            </span>
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(pendingImage.previewUrl);
                setPendingImage(null);
              }}
              aria-label="ছবি বাতিল করুন"
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#E5DEC9]/60 dark:hover:bg-[#262A27] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <img
            src={pendingImage.previewUrl}
            alt="প্রিভিউ"
            className="max-h-48 rounded-xl object-contain mx-auto bg-black/5"
          />
          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              maxLength={LIMITS.MESSAGE_TEXT_MAX}
              value={imageCaption}
              onChange={(e) => setImageCaption(e.target.value)}
              placeholder="চাইলে ছবির সাথে কিছু লিখুন..."
              className="flex-1 min-h-[42px] rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] px-3 text-sm text-[#1C1E1C] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#0F6E65]/40"
            />
            <button
              type="button"
              disabled={sending}
              onClick={handleSendPendingImage}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] px-4 text-xs font-medium text-white disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{sending ? 'পাঠানো হচ্ছে...' : 'পাঠান'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Upload progress indicator */}
      {uploadProgress !== null && (
        <div className="mb-2 flex items-center gap-2 text-xs text-[#0F6E65] dark:text-[#2DD4BF]">
          <div className="flex-1 h-1.5 rounded-full bg-[#E5DEC9] dark:bg-[#2F3431] overflow-hidden">
            <div
              className="h-full bg-[#0F6E65] dark:bg-[#2DD4BF] transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <span>আপলোড হচ্ছে...</span>
        </div>
      )}

      {/* Composer or Microphone Error */}
      {activeError && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-red-500/10 border border-red-500/20 px-3 py-2 text-xs text-red-800 dark:text-red-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{activeError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setComposerError(null);
              recorder.clearError();
            }}
            className="p-1 cursor-pointer"
            aria-label="ত্রুটি বন্ধ করুন"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Reply or Edit Preview Banner */}
      {(replyingTo || editingMessage) && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] px-3 py-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#0F6E65] dark:text-[#2DD4BF]">
              {editingMessage
                ? 'মেসেজ সম্পাদনা করছেন'
                : `${replyingTo?.senderUid === myUid ? 'নিজের' : partnerName + '-এর'} মেসেজের উত্তর দিচ্ছেন`}
            </p>
            <p className="text-xs text-[#5C5B55] dark:text-[#A3A198] truncate">
              {editingMessage
                ? editingMessage.text
                : replyingTo?.type === 'image'
                ? replyingTo.text || 'ছবি'
                : replyingTo?.type === 'voice'
                ? 'ভয়েস মেসেজ'
                : replyingTo?.text}
            </p>
          </div>
          <button
            type="button"
            onClick={editingMessage ? () => { setText(''); onCancelEdit(); } : onCancelReply}
            aria-label="বাতিল করুন"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#5C5B55] hover:bg-[#E5DEC9]/60 dark:hover:bg-[#262A27] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Emoji Popover */}
      {showEmoji && !recorder.isRecording && (
        <div className="absolute bottom-full left-3 mb-2 z-30 w-72 rounded-2xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-3 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-[#5C5B55] dark:text-[#A3A198]">
              ইমোজি বেছে নিন
            </span>
            <button
              type="button"
              onClick={() => setShowEmoji(false)}
              className="p-1 text-[#5C5B55] hover:text-[#1C1E1C] dark:hover:text-white cursor-pointer"
              aria-label="ইমোজি বন্ধ করুন"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-8 gap-1">
            {EMOJI_LIST.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleTextChange(text + emoji)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-lg hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Voice Recording Bar vs Normal Input Bar */}
      {recorder.isRecording ? (
        <div className="flex items-center gap-2.5 min-h-[46px]">
          <button
            type="button"
            onClick={recorder.cancelRecording}
            aria-label="রেকর্ডিং বাতিল করুন"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-700 dark:text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
          >
            <Trash2 className="h-5 w-5" />
          </button>

          <div className="flex-1 flex items-center gap-3 rounded-2xl bg-[#FAF7F2] dark:bg-[#141615] border border-[#E5DEC9] dark:border-[#2F3431] px-3.5 py-2">
            <span className="text-xs font-semibold tabular-nums text-red-600 dark:text-red-400 shrink-0">
              {formatDurationBn(recorder.durationSec, bengaliNumerals)}
            </span>
            <div className="flex-1 h-7 flex items-center gap-[2px]">
              {recorder.liveBars.map((amp, idx) => (
                <span
                  key={idx}
                  style={{ height: `${Math.max(16, Math.round(amp * 100))}%` }}
                  className="flex-1 rounded-full bg-[#0F6E65] dark:bg-[#2DD4BF] transition-all duration-75"
                />
              ))}
            </div>
            <span className="hidden sm:inline text-[11px] text-[#5C5B55] dark:text-[#A3A198]">
              রেকর্ড হচ্ছে...
            </span>
          </div>

          <button
            type="button"
            onClick={handleFinishVoice}
            aria-label="ভয়েস মেসেজ পাঠান"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F6E65] hover:bg-[#0B5750] text-white transition-colors cursor-pointer"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>
      ) : (
        <div className="flex items-end gap-1.5 sm:gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFilePick}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="ছবি পাঠান"
            title="ছবি পাঠান"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] transition-colors cursor-pointer"
          >
            <ImageIcon className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowEmoji((v) => !v)}
            aria-label="ইমোজি"
            title="ইমোজি"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
              showEmoji
                ? 'bg-[#0F6E65]/12 text-[#0F6E65] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]'
                : 'text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27]'
            }`}
          >
            <Smile className="h-5 w-5" />
          </button>

          <div className="flex-1 rounded-2xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] px-3.5 py-2 focus-within:ring-2 focus-within:ring-[#0F6E65]/40">
            <textarea
              ref={textareaRef}
              rows={1}
              maxLength={LIMITS.MESSAGE_TEXT_MAX}
              value={text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="কিছু লিখুন..."
              className="w-full max-h-32 resize-none bg-transparent text-[15px] text-[#1C1E1C] dark:text-[#F3F1EB] placeholder:text-[#8E8C84] focus:outline-none leading-snug"
            />
          </div>

          {text.trim().length > 0 ? (
            <button
              type="button"
              disabled={sending}
              onClick={handleSubmitText}
              aria-label="পাঠান"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F6E65] hover:bg-[#0B5750] text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onPointerDown={handleMicPointerDown}
              onPointerUp={handleMicPointerUp}
              aria-label="ভয়েস মেসেজ রেকর্ড করুন (ট্যাপ করুন বা চেপে ধরুন)"
              title="ট্যাপ করে বা চেপে ধরে ভয়েস রেকর্ড করুন"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F6E65]/12 text-[#0F6E65] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] hover:bg-[#0F6E65]/20 transition-colors cursor-pointer touch-none"
            >
              <Mic className="h-5 w-5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
