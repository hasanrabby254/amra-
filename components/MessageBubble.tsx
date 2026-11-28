'use client';

import React, { useState } from 'react';
import {
  Check,
  CheckCheck,
  Clock,
  CornerUpLeft,
  Pencil,
  Trash2,
  PhoneCall,
  Maximize2,
  X,
  BookmarkCheck,
} from 'lucide-react';
import { formatTimeBn } from '@/lib/bengali';
import type { ChatMessage } from '@/lib/types';
import { VoiceMessagePlayer } from './VoiceMessagePlayer';

interface MessageBubbleProps {
  message: ChatMessage;
  isMine: boolean;
  myUid: string;
  senderName: string;
  partnerName: string;
  bengaliNumerals: boolean;
  isHighlighted: boolean;
  onReply: (message: ChatMessage) => void;
  onStartEdit: (message: ChatMessage) => void;
  onDelete: (message: ChatMessage) => void;
  onReplyLater: (message: ChatMessage) => void;
  onResolvePending: (messageId: string) => void;
  onJumpToMessage: (messageId: string) => void;
}

export function MessageBubble({
  message,
  isMine,
  myUid,
  senderName,
  partnerName,
  bengaliNumerals,
  isHighlighted,
  onReply,
  onStartEdit,
  onDelete,
  onReplyLater,
  onResolvePending,
  onJumpToMessage,
}: MessageBubbleProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Calm centered system messages for calls and gentle auto-notes
  if (message.type === 'call_log' || message.type === 'auto_note') {
    return (
      <div
        id={`msg-${message.id}`}
        className={`flex justify-center my-2 ${isHighlighted ? 'animate-message-flash rounded-2xl' : ''}`}
      >
        <div className="inline-flex items-center gap-2 rounded-2xl bg-[#F2ECE1]/80 dark:bg-[#262A27]/80 border border-[#E5DEC9] dark:border-[#2F3431] px-3.5 py-1.5 text-xs text-[#5C5B55] dark:text-[#A3A198] max-w-[90%] text-center">
          {message.type === 'call_log' ? (
            <PhoneCall className="h-3.5 w-3.5 shrink-0 text-[#0F6E65] dark:text-[#2DD4BF]" />
          ) : (
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#C2410C] dark:text-orange-300" />
          )}
          <span>
            {message.type === 'auto_note'
              ? `${isMine ? 'আপনি' : partnerName}: ${message.text}`
              : message.text}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[11px] opacity-80 whitespace-nowrap">
            {formatTimeBn(message.createdAt, bengaliNumerals)}
          </span>
        </div>
      </div>
    );
  }

  const timeStr = formatTimeBn(message.createdAt, bengaliNumerals);
  const seenTimeStr = message.seenAt ? formatTimeBn(message.seenAt, bengaliNumerals) : '';
  const isFlaggedForMe = message.replyLaterFlag && !message.replyLaterResolved && message.replyLaterBy === myUid;
  const isFlaggedByPartner = message.replyLaterFlag && !message.replyLaterResolved && isMine;

  const replyAuthorLabel =
    message.replyToSenderUid === myUid ? 'আপনি' : partnerName;

  return (
    <>
      <div
        id={`msg-${message.id}`}
        className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'} my-1.5`}
      >
        <div
          className={`relative max-w-[85%] sm:max-w-[72%] rounded-2xl px-3.5 py-2.5 transition-shadow ${
            isHighlighted ? 'animate-message-flash ring-2 ring-[#0F6E65]' : ''
          } ${
            isMine
              ? 'bg-[#0F6E65] text-white rounded-br-md'
              : 'bg-white dark:bg-[#1D201E] text-[#1C1E1C] dark:text-[#F3F1EB] border border-[#E5DEC9] dark:border-[#2F3431] rounded-bl-md'
          }`}
        >
          {/* Quoted reply snippet */}
          {message.replyToId && !message.isDeleted && (
            <button
              type="button"
              onClick={() => onJumpToMessage(message.replyToId)}
              className={`mb-2 w-full text-left rounded-xl px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                isMine
                  ? 'bg-black/15 hover:bg-black/20 text-white/90'
                  : 'bg-[#FAF7F2] dark:bg-[#141615] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] text-[#5C5B55] dark:text-[#A3A198]'
              }`}
            >
              <p className="font-semibold text-[11px] opacity-90">{replyAuthorLabel}</p>
              <p className="truncate opacity-85">
                {message.replyToType === 'image'
                  ? message.replyToText || 'ছবি'
                  : message.replyToType === 'voice'
                  ? 'ভয়েস মেসেজ'
                  : message.replyToText}
              </p>
            </button>
          )}

          {/* Soft-deleted state */}
          {message.isDeleted ? (
            <p
              className={`text-xs italic ${
                isMine ? 'text-white/75' : 'text-[#5C5B55] dark:text-[#A3A198]'
              }`}
            >
              এই মেসেজটি মুছে ফেলা হয়েছে
            </p>
          ) : (
            <>
              {/* Image attachment */}
              {message.type === 'image' && message.mediaUrl && (
                <div className="mb-1.5 relative group/img overflow-hidden rounded-xl">
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="block w-full cursor-pointer focus:outline-none"
                    aria-label="ছবি বড় করে দেখুন"
                  >
                    <img
                      src={message.mediaUrl}
                      alt={message.text || `${senderName} এর পাঠানো ছবি`}
                      referrerPolicy="no-referrer"
                      className="max-h-72 w-full object-cover rounded-xl"
                    />
                    <span className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover/img:opacity-100 transition-opacity">
                      <Maximize2 className="h-3.5 w-3.5" />
                    </span>
                  </button>
                </div>
              )}

              {/* Voice attachment */}
              {message.type === 'voice' && message.mediaUrl && (
                <VoiceMessagePlayer
                  src={message.mediaUrl}
                  durationSec={message.mediaDuration}
                  waveform={message.waveform}
                  isMine={isMine}
                  bengaliNumerals={bengaliNumerals}
                />
              )}

              {/* Text body / Caption */}
              {message.text && (
                <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                  {message.text}
                </p>
              )}
            </>
          )}

          {/* Meta row: edited indicator, timestamp, delivery ticks */}
          <div
            className={`mt-1 flex items-center justify-end gap-1.5 text-[11px] ${
              isMine ? 'text-white/75' : 'text-[#5C5B55] dark:text-[#A3A198]'
            }`}
          >
            {message.isEdited && !message.isDeleted && <span>সম্পাদিত ·</span>}
            <span>{timeStr}</span>

            {isMine && !message.isDeleted && (
              <span
                className="inline-flex items-center gap-1"
                title={
                  message.status === 'seen' && seenTimeStr
                    ? `দেখেছে ${seenTimeStr}`
                    : message.status === 'delivered'
                    ? 'পৌঁছেছে'
                    : 'পাঠানো হয়েছে'
                }
              >
                {message.status === 'sent' && <Check className="h-3.5 w-3.5 opacity-80" />}
                {message.status === 'delivered' && <CheckCheck className="h-3.5 w-3.5 opacity-85" />}
                {message.status === 'seen' && (
                  <>
                    <CheckCheck className="h-3.5 w-3.5 text-[#A7F3D0]" />
                    {seenTimeStr && <span className="text-[10px]">দেখেছে {seenTimeStr}</span>}
                  </>
                )}
              </span>
            )}
          </div>

          {/* Pending reply subtle calm indicator */}
          {isFlaggedForMe && (
            <div className="mt-2 pt-2 border-t border-[#E5DEC9] dark:border-[#2F3431] flex items-center justify-between gap-2 text-[11px] text-[#C2410C] dark:text-orange-300">
              <span className="inline-flex items-center gap-1">
                <BookmarkCheck className="h-3.5 w-3.5" />
                পরে উত্তর দেওয়ার জন্য রাখা হয়েছে
              </span>
              <button
                type="button"
                onClick={() => onResolvePending(message.id)}
                className="underline hover:no-underline font-medium cursor-pointer"
              >
                সম্পন্ন
              </button>
            </div>
          )}

          {isFlaggedByPartner && (
            <div className="mt-1.5 text-[11px] text-white/85 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>{partnerName} পরে উত্তর দেওয়ার জন্য রেখেছেন</span>
            </div>
          )}
        </div>

        {/* Message action row (Reply, Reply Later, Edit, Delete) */}
        {!message.isDeleted && (
          <div
            className={`mt-1 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity ${
              isMine ? 'justify-end' : 'justify-start'
            }`}
          >
            <button
              type="button"
              onClick={() => onReply(message)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] transition-colors cursor-pointer"
            >
              <CornerUpLeft className="h-3 w-3" />
              <span>উত্তর</span>
            </button>

            {!isMine && !isFlaggedForMe && (
              <button
                type="button"
                onClick={() => onReplyLater(message)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#C2410C] dark:text-orange-300 hover:bg-orange-500/10 transition-colors cursor-pointer"
              >
                <Clock className="h-3 w-3" />
                <span>পরে উত্তর দিব</span>
              </button>
            )}

            {isMine && message.type === 'text' && (
              <button
                type="button"
                onClick={() => onStartEdit(message)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] hover:text-[#1C1E1C] dark:hover:text-[#F3F1EB] transition-colors cursor-pointer"
              >
                <Pencil className="h-3 w-3" />
                <span>সম্পাদনা</span>
              </button>
            )}

            {isMine && (
              <button
                type="button"
                onClick={() => onDelete(message)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#5C5B55] dark:text-[#A3A198] hover:bg-red-500/10 hover:text-red-700 dark:hover:text-red-400 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                <span>মুছুন</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Full-screen Image Lightbox */}
      {lightboxOpen && message.mediaUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="বন্ধ করুন"
            className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={message.mediaUrl}
            alt={message.text || 'বড় ছবি'}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88dvh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </>
  );
}
