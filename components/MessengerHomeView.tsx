'use client';

import React, { useMemo, useState } from 'react';
import {
  Phone,
  Video,
  Search,
  Copy,
  Check,
  SlidersHorizontal,
  BookmarkCheck,
  MessageCircle,
  UserPlus,
  X,
  Settings,
} from 'lucide-react';
import {
  formatLastSeenBn,
  formatTimeBn,
  toBengaliDigits,
} from '@/lib/bengali';
import {
  getAvailabilityMeta,
  type ChatMessage,
  type Conversation,
  type UserProfile,
} from '@/lib/types';
import { Avatar } from './Avatar';

interface MessengerHomeViewProps {
  me: UserProfile;
  myUid: string;
  profiles: Record<string, UserProfile>;
  conversations: Conversation[];
  messages: ChatMessage[];
  pendingRepliesCount: number;
  bengaliNumerals: boolean;
  copiedInvite: boolean;
  onCopyInvite: () => void;
  onSelectPartner: (partnerUid: string) => void;
  onQuickCall: (type: 'audio' | 'video', partnerUid: string) => void;
  onOpenLanding?: () => void;
  onOpenStatusSheet: () => void;
  onOpenPendingSheet: () => void;
  onOpenSettings: () => void;
}

interface HomeThreadCard {
  uid: string;
  profile: UserProfile;
  conversation: Conversation | null;
  unread: number;
  sortTime: number;
  isTypingHere: boolean;
  preview: string;
  timeText: string;
}

export function MessengerHomeView({
  me,
  myUid,
  profiles,
  conversations,
  messages,
  pendingRepliesCount,
  bengaliNumerals,
  copiedInvite,
  onCopyInvite,
  onSelectPartner,
  onQuickCall,
  onOpenLanding,
  onOpenStatusSheet,
  onOpenPendingSheet,
  onOpenSettings,
}: MessengerHomeViewProps) {
  const [filter, setFilter] = useState<'all' | 'unread' | 'discover'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const myStatusMeta = getAvailabilityMeta(me.availability);

  const unreadByConv = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of messages) {
      if (m.senderUid !== myUid && !m.isDeleted && m.status !== 'seen' && m.conversationId) {
        map[m.conversationId] = (map[m.conversationId] || 0) + 1;
      }
    }
    return map;
  }, [messages, myUid]);

  const otherPeople = useMemo(() => {
    return Object.values(profiles)
      .filter((p) => p.uid !== myUid)
      .sort((a, b) => {
        const ta = a.lastSeen ? new Date(a.lastSeen).getTime() : 0;
        const tb = b.lastSeen ? new Date(b.lastSeen).getTime() : 0;
        return tb - ta;
      });
  }, [profiles, myUid]);

  const unifiedCards = useMemo(() => {
    const convByPartner: Record<string, Conversation> = {};
    for (const c of conversations) {
      const partnerUid = c.userA === myUid ? c.userB : c.userA;
      convByPartner[partnerUid] = c;
    }

    const list: HomeThreadCard[] = otherPeople.map((person) => {
      const conv = convByPartner[person.uid] ?? null;
      const unread = conv ? unreadByConv[conv.id] || 0 : 0;
      const isTypingHere = Boolean(
        conv && person.isTyping && person.typingConvId === conv.id
      );

      let preview = 'কথা শুরু করতে ট্যাপ করুন';
      if (isTypingHere) {
        preview = 'লিখছেন...';
      } else if (conv && conv.lastMessageType !== 'none') {
        const prefix = conv.lastMessageSenderUid === myUid ? 'আপনি: ' : '';
        if (conv.lastMessageType === 'image') {
          preview = `${prefix}${conv.lastMessageText || 'ছবি পাঠিয়েছেন'}`;
        } else if (conv.lastMessageType === 'voice') {
          preview = `${prefix}ভয়েস মেসেজ`;
        } else {
          preview = `${prefix}${conv.lastMessageText}`;
        }
      } else if (person.backAtText) {
        preview = person.backAtText;
      }

      const sortTime =
        conv && conv.lastMessageAt
          ? new Date(conv.lastMessageAt).getTime()
          : person.lastSeen
          ? new Date(person.lastSeen).getTime()
          : 0;

      const timeText =
        conv && conv.lastMessageType !== 'none'
          ? formatTimeBn(conv.lastMessageAt, bengaliNumerals)
          : formatLastSeenBn(person.lastSeen, bengaliNumerals);

      return {
        uid: person.uid,
        profile: person,
        conversation: conv,
        unread,
        sortTime,
        isTypingHere,
        preview,
        timeText,
      };
    });

    return list.sort((a, b) => {
      const aHasMsg = a.conversation && a.conversation.lastMessageType !== 'none' ? 1 : 0;
      const bHasMsg = b.conversation && b.conversation.lastMessageType !== 'none' ? 1 : 0;
      if (aHasMsg !== bHasMsg) return bHasMsg - aHasMsg;
      return b.sortTime - a.sortTime;
    });
  }, [otherPeople, conversations, myUid, unreadByConv, bengaliNumerals]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleCards = useMemo(() => {
    return unifiedCards.filter((item) => {
      if (filter === 'unread' && item.unread === 0) return false;
      if (
        filter === 'discover' &&
        item.conversation &&
        item.conversation.lastMessageType !== 'none'
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        item.profile.displayName.toLowerCase().includes(normalizedQuery) ||
        item.preview.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [unifiedCards, filter, normalizedQuery]);

  const totalUnread = useMemo(
    () => unifiedCards.reduce((acc, item) => acc + item.unread, 0),
    [unifiedCards]
  );

  return (
    <div className="flex h-full flex-col bg-[#FAF7F2] dark:bg-[#141615] overflow-hidden">
      {/* Messenger Home Header */}
      <header className="shrink-0 bg-white dark:bg-[#1D201E] border-b border-[#E5DEC9] dark:border-[#2F3431] px-4 sm:px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onOpenLanding && (
              <button
                type="button"
                onClick={onOpenLanding}
                aria-label="ল্যান্ডিং পেজে যান"
                title="আমরা ল্যান্ডিং পেজ"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] overflow-hidden shrink-0 hover:opacity-85 transition-opacity cursor-pointer"
              >
                <img src="/icon.svg" alt="আমরা" className="h-full w-full object-cover" />
              </button>
            )}
            <Avatar name={me.displayName} photoURL={me.photoURL} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight truncate">
                  হোম · সব চ্যাট
                </h2>
                <span className="text-xs text-[#5C5B55] dark:text-[#A3A198] tabular-nums whitespace-nowrap shrink-0">
                  ({toBengaliDigits(unifiedCards.length, bengaliNumerals)})
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenStatusSheet}
                className="flex items-center gap-1.5 text-xs text-[#5C5B55] dark:text-[#A3A198] hover:text-[#0F6E65] dark:hover:text-[#2DD4BF] cursor-pointer truncate"
              >
                <span className={`h-2 w-2 rounded-full ${myStatusMeta.dotColor} shrink-0`} />
                <span className="truncate">
                  {me.displayName} · {myStatusMeta.label}
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenPendingSheet}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookmarkCheck className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF]" />
              <span>উত্তর বাকি</span>
              {pendingRepliesCount > 0 && (
                <span className="min-w-[18px] h-[18px] rounded-full bg-[#C2410C] text-white text-[10px] font-semibold flex items-center justify-center px-1 tabular-nums">
                  {toBengaliDigits(pendingRepliesCount, bengaliNumerals)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenStatusSheet}
              title="আমার অবস্থা ও সময়"
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span className="hidden sm:inline">অবস্থা</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="সেটিংস"
              title="সেটিংস"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] text-[#5C5B55] dark:text-[#A3A198] cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Active Contacts Horizontal Strip (Messenger-style) */}
        {otherPeople.length > 0 && (
          <div className="mt-4 pt-3.5 border-t border-[#E5DEC9]/70 dark:border-[#2F3431]/70">
            <p className="text-[11px] font-medium text-[#5C5B55] dark:text-[#A3A198] mb-2.5">
              সক্রিয় পরিচিতজন ({toBengaliDigits(otherPeople.length, bengaliNumerals)}) · ক্লিক করলেই চ্যাট খুলবে
            </p>
            <div className="flex items-center gap-3 overflow-x-auto pb-1 amra-scroll">
              {otherPeople.map((person) => {
                const status = getAvailabilityMeta(person.availability);
                return (
                  <button
                    key={person.uid}
                    type="button"
                    onClick={() => onSelectPartner(person.uid)}
                    className="group flex flex-col items-center gap-1.5 w-16 shrink-0 cursor-pointer"
                  >
                    <div className="relative">
                      <Avatar name={person.displayName} photoURL={person.photoURL} size="md" />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-[#1D201E] ${status.dotColor}`}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[#1C1E1C] dark:text-[#F3F1EB] group-hover:text-[#0F6E65] dark:group-hover:text-[#2DD4BF] truncate w-full text-center">
                      {person.displayName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Search + Segmented Filter Bar */}
      <div className="shrink-0 px-4 sm:px-6 pt-4 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="home-chat-search" className="sr-only">
            মানুষ বা কথোপকথন খুঁজুন
          </label>
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E6C64]" aria-hidden="true" />
          <input
            id="home-chat-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="মানুষ বা কথোপকথন খুঁজুন..."
            className="w-full min-h-[44px] rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] pl-10 pr-10 py-2 text-sm text-[#1C1E1C] dark:text-[#F3F1EB] placeholder:text-[#6E6C64] dark:placeholder:text-[#A3A198]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="খোঁজা মুছুন"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center text-[#6E6C64] hover:text-[#1C1E1C] dark:hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#F2ECE1] dark:bg-[#262A27] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === 'all'
                ? 'bg-white dark:bg-[#1D201E] text-[#1C1E1C] dark:text-[#F3F1EB] shadow-sm'
                : 'text-[#5C5B55] dark:text-[#A3A198]'
            }`}
          >
            সব চ্যাট ({toBengaliDigits(unifiedCards.length, bengaliNumerals)})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === 'unread'
                ? 'bg-white dark:bg-[#1D201E] text-[#1C1E1C] dark:text-[#F3F1EB] shadow-sm'
                : 'text-[#5C5B55] dark:text-[#A3A198]'
            }`}
          >
            অপঠিত ({toBengaliDigits(totalUnread, bengaliNumerals)})
          </button>
          <button
            type="button"
            onClick={() => setFilter('discover')}
            className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === 'discover'
                ? 'bg-white dark:bg-[#1D201E] text-[#1C1E1C] dark:text-[#F3F1EB] shadow-sm'
                : 'text-[#5C5B55] dark:text-[#A3A198]'
            }`}
          >
            নতুন চ্যাট
          </button>
        </div>
      </div>

      {/* Scrollable Multi-Chat Grid */}
      <div className="flex-1 overflow-y-auto amra-scroll px-4 sm:px-6 pb-6">
        {visibleCards.length === 0 ? (
          <div className="mt-4 rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-7 max-w-xl mx-auto text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F6E65]/10 text-[#0F6E65] dark:bg-[#2DD4BF]/12 dark:text-[#2DD4BF]">
              <UserPlus className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold">
                {normalizedQuery
                  ? 'এই নামে কোনো চ্যাট বা ব্যবহারকারী পাওয়া যায়নি'
                  : filter === 'unread'
                  ? 'কোনো অপঠিত মেসেজ বাকি নেই'
                  : 'অন্যান্য ব্যবহারকারীদের আমন্ত্রণ জানান'}
              </h3>
              <p className="text-xs sm:text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                বন্ধুদের বা পরিবারের সদস্যদের নিচের লিংকটি পাঠান অথবা আরেকটি ব্রাউজার ট্যাব থেকে নতুন অ্যাকাউন্ট খুলুন, তাহলেই হোমে সব চ্যাট একসাথে দেখা যাবে।
              </p>
            </div>
            <button
              type="button"
              onClick={onCopyInvite}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white px-5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedInvite ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copiedInvite ? 'লিংক কপি হয়েছে!' : 'আমন্ত্রণ লিংক কপি করুন'}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {visibleCards.map((item) => {
              const statusMeta = getAvailabilityMeta(item.profile.availability);
              return (
                <div
                  key={item.uid}
                  className="rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-4 flex flex-col justify-between gap-4 hover:border-[#0F6E65]/45 dark:hover:border-[#2DD4BF]/40 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectPartner(item.uid)}
                    className="flex items-start gap-3 text-left cursor-pointer"
                  >
                    <div className="relative shrink-0">
                      <Avatar
                        name={item.profile.displayName}
                        photoURL={item.profile.photoURL}
                        size="lg"
                      />
                      <span
                        className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-[#1D201E] ${statusMeta.dotColor}`}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#1C1E1C] dark:text-[#F3F1EB] truncate">
                          {item.profile.displayName}
                        </p>
                        <span className="text-[11px] text-[#5C5B55] dark:text-[#A3A198] whitespace-nowrap shrink-0 tabular-nums">
                          {item.timeText}
                        </span>
                      </div>

                      <p className={`mt-0.5 text-[11px] font-medium ${statusMeta.textColor}`}>
                        {statusMeta.label}
                      </p>

                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <p
                          className={`text-xs truncate ${
                            item.isTypingHere
                              ? 'font-semibold text-[#0F6E65] dark:text-[#2DD4BF]'
                              : item.unread > 0
                              ? 'font-semibold text-[#1C1E1C] dark:text-[#F3F1EB]'
                              : 'text-[#5C5B55] dark:text-[#A3A198]'
                          }`}
                        >
                          {item.preview}
                        </p>
                        {item.unread > 0 && (
                          <span className="min-w-[20px] h-[20px] rounded-full bg-[#0F6E65] text-white text-[10px] font-semibold flex items-center justify-center px-1.5 tabular-nums shrink-0">
                            {toBengaliDigits(item.unread, bengaliNumerals)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <div className="pt-3 border-t border-[#E5DEC9]/70 dark:border-[#2F3431]/70 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectPartner(item.uid)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F6E65]/10 dark:bg-[#2DD4BF]/12 hover:bg-[#0F6E65] hover:text-white dark:hover:bg-[#178277] text-[#0F6E65] dark:text-[#2DD4BF] px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>মেসেজ</span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onQuickCall('audio', item.uid)}
                        aria-label={`${item.profile.displayName}-কে অডিও কল`}
                        title="অডিও কল"
                        className="flex h-11 w-11 items-center justify-center rounded-full text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/10 cursor-pointer"
                      >
                        <Phone className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickCall('video', item.uid)}
                        aria-label={`${item.profile.displayName}-কে ভিডিও কল`}
                        title="ভিডিও কল"
                        className="flex h-11 w-11 items-center justify-center rounded-full text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/10 cursor-pointer"
                      >
                        <Video className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Always include an invite card at the end of the Messenger grid when < 4 contacts */}
            {unifiedCards.length < 4 && (
              <div className="rounded-3xl border border-dashed border-[#E5DEC9] dark:border-[#2F3431] bg-white/60 dark:bg-[#1D201E]/60 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-[#1C1E1C] dark:text-[#F3F1EB]">
                    আরও বন্ধুকে যুক্ত করুন
                  </p>
                  <p className="text-xs text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                    নতুন কেউ অ্যাকাউন্ট খুললেই স্বয়ংক্রিয়ভাবে আপনার এই হোম তালিকায় যুক্ত হয়ে যাবে।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCopyInvite}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-white dark:bg-[#1D201E] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] text-xs font-medium px-3.5 py-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedInvite ? <Check className="h-3.5 w-3.5 text-[#0F6E65]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{copiedInvite ? 'লিংক কপি হয়েছে!' : 'আমন্ত্রণ লিংক কপি করুন'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
