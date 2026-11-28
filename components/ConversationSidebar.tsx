'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Settings,
  BookmarkCheck,
  SlidersHorizontal,
  MessageCircle,
  Users,
  Phone,
  Video,
  X,
  Home,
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
import { PWAInstallButton } from './PWAInstallButton';

interface ConversationSidebarProps {
  me: UserProfile;
  myUid: string;
  profiles: Record<string, UserProfile>;
  conversations: Conversation[];
  messages: ChatMessage[];
  activePartnerUid: string | null;
  pendingRepliesCount: number;
  bengaliNumerals: boolean;
  onSelectPartner: (partnerUid: string) => void;
  onGoHome?: () => void;
  onOpenLanding?: () => void;
  onQuickCall: (type: 'audio' | 'video', partnerUid: string) => void;
  onOpenStatusSheet: () => void;
  onOpenPendingSheet: () => void;
  onOpenSettings: () => void;
}

export function ConversationSidebar({
  me,
  myUid,
  profiles,
  conversations,
  messages,
  activePartnerUid,
  pendingRepliesCount,
  bengaliNumerals,
  onSelectPartner,
  onGoHome,
  onOpenLanding,
  onQuickCall,
  onOpenStatusSheet,
  onOpenPendingSheet,
  onOpenSettings,
}: ConversationSidebarProps) {
  const [tab, setTab] = useState<'chats' | 'people'>('chats');
  const [searchQuery, setSearchQuery] = useState('');

  const otherPeople = useMemo(() => {
    return Object.values(profiles)
      .filter((p) => p.uid !== myUid)
      .sort((a, b) => {
        const ta = a.lastSeen ? new Date(a.lastSeen).getTime() : 0;
        const tb = b.lastSeen ? new Date(b.lastSeen).getTime() : 0;
        return tb - ta;
      });
  }, [profiles, myUid]);

  const unreadByConv = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of messages) {
      if (m.senderUid !== myUid && !m.isDeleted && m.status !== 'seen' && m.conversationId) {
        map[m.conversationId] = (map[m.conversationId] || 0) + 1;
      }
    }
    return map;
  }, [messages, myUid]);

  const totalUnreadChats = useMemo(() => {
    return Object.values(unreadByConv).filter((c) => c > 0).length;
  }, [unreadByConv]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      const partnerUid = conv.userA === myUid ? conv.userB : conv.userA;
      const partner = profiles[partnerUid];
      if (!partner) return false;
      if (!normalizedQuery) return true;
      return partner.displayName.toLowerCase().includes(normalizedQuery);
    });
  }, [conversations, myUid, profiles, normalizedQuery]);

  const filteredPeople = useMemo(() => {
    if (!normalizedQuery) return otherPeople;
    return otherPeople.filter((p) =>
      p.displayName.toLowerCase().includes(normalizedQuery)
    );
  }, [otherPeople, normalizedQuery]);

  const unstartedFilteredPeople = useMemo(() => {
    const activeSet = new Set(
      conversations.map((c) => (c.userA === myUid ? c.userB : c.userA))
    );
    return filteredPeople.filter((p) => !activeSet.has(p.uid));
  }, [conversations, myUid, filteredPeople]);

  const myStatusMeta = getAvailabilityMeta(me.availability);

  return (
    <div className="flex h-full flex-col bg-white dark:bg-[#1D201E]">
      {/* Top Bar */}
      <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-[#E5DEC9] dark:border-[#2F3431] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenLanding}
            aria-label="ল্যান্ডিং পেজে যান"
            title="ল্যান্ডিং পেজে যান"
            className="shrink-0 rounded-xl hover:opacity-85 transition-opacity cursor-pointer"
          >
            <img src="/icon.svg" alt="আমরা" className="h-8 w-8 rounded-xl" />
          </button>
          <div className="min-w-0">
            <button
              type="button"
              onClick={onOpenLanding}
              title="ল্যান্ডিং পেজে যান"
              className="block text-left text-lg font-bold tracking-tight text-[#1C1E1C] dark:text-[#F3F1EB] hover:text-[#0F6E65] dark:hover:text-[#2DD4BF] leading-tight cursor-pointer"
            >
              আমরা
            </button>
            <button
              type="button"
              onClick={onOpenStatusSheet}
              className="flex items-center gap-1.5 text-[11px] text-[#5C5B55] dark:text-[#A3A198] hover:text-[#0F6E65] dark:hover:text-[#2DD4BF] cursor-pointer truncate"
            >
              <span className={`h-2 w-2 rounded-full ${myStatusMeta.dotColor} shrink-0`} />
              <span className="truncate">{myStatusMeta.label}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              aria-label="মেসেঞ্জার হোম"
              title="হোম (সব চ্যাট)"
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${
                activePartnerUid === null
                  ? 'bg-[#0F6E65]/12 text-[#0F6E65] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]'
                  : 'text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27]'
              }`}
            >
              <Home className="h-5 w-5" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPendingSheet}
            aria-label="উত্তর বাকি তালিকা"
            title="উত্তর বাকি আছে"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
          >
            <BookmarkCheck className="h-5 w-5" />
            {pendingRepliesCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[17px] h-[17px] rounded-full bg-[#C2410C] text-white text-[10px] font-semibold flex items-center justify-center px-1 tabular-nums">
                {toBengaliDigits(pendingRepliesCount, bengaliNumerals)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenStatusSheet}
            aria-label="আমার অবস্থা"
            title="আমার অবস্থা"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
          >
            <SlidersHorizontal className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="সেটিংস"
            title="সেটিংস"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Search & Tabs */}
      <div className="shrink-0 px-4 pt-3 pb-2 space-y-2.5 border-b border-[#E5DEC9]/60 dark:border-[#2F3431]/60">
        <div className="relative">
          <label htmlFor="sidebar-search" className="sr-only">
            মানুষ বা চ্যাট খুঁজুন
          </label>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E6C64]" aria-hidden="true" />
          <input
            id="sidebar-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="মানুষ বা চ্যাট খুঁজুন..."
            className="w-full min-h-[44px] rounded-xl border border-[#E5DEC9] dark:border-[#2F3431] bg-[#FAF7F2] dark:bg-[#141615] pl-9 pr-10 py-2 text-xs text-[#1C1E1C] dark:text-[#F3F1EB] placeholder:text-[#6E6C64] dark:placeholder:text-[#A3A198]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="খোঁজা মুছুন"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8E8C84] hover:text-[#1C1E1C] dark:hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F2ECE1] dark:bg-[#262A27] p-1">
          <button
            type="button"
            onClick={() => setTab('chats')}
            className={`min-h-[44px] rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'chats'
                ? 'bg-white dark:bg-[#1D201E] text-[#1C1E1C] dark:text-[#F3F1EB] shadow-sm'
                : 'text-[#5C5B55] dark:text-[#A3A198]'
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>চ্যাট</span>
            {totalUnreadChats > 0 && (
              <span className="min-w-[18px] h-[18px] rounded-full bg-[#0F6E65] text-white text-[10px] flex items-center justify-center px-1 tabular-nums">
                {toBengaliDigits(totalUnreadChats, bengaliNumerals)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab('people')}
            className={`min-h-[44px] rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'people'
                ? 'bg-white dark:bg-[#1D201E] text-[#1C1E1C] dark:text-[#F3F1EB] shadow-sm'
                : 'text-[#5C5B55] dark:text-[#A3A198]'
            }`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>সবাই ({toBengaliDigits(otherPeople.length, bengaliNumerals)})</span>
          </button>
        </div>
      </div>

      {/* Scrollable List */}
      <div className="flex-1 overflow-y-auto amra-scroll p-2.5 space-y-1">
        {tab === 'chats' ? (
          filteredConversations.length === 0 && unstartedFilteredPeople.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-3">
              <p className="text-sm font-medium text-[#1C1E1C] dark:text-[#F3F1EB]">
                {normalizedQuery ? 'কোনো চ্যাট পাওয়া যায়নি' : 'এখনো আর কেউ যুক্ত হননি'}
              </p>
              <p className="text-xs text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                আপনার বন্ধু বা পরিচিতদের অ্যাপের লিংক পাঠান, তারা অ্যাকাউন্ট খুললেই এখানে চ্যাটের জন্য চলে আসবেন।
              </p>
              {!normalizedQuery && (
                <button
                  type="button"
                  onClick={() => setTab('people')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white px-4 py-2 text-xs font-medium cursor-pointer"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>সবাইকে দেখুন ({toBengaliDigits(otherPeople.length, bengaliNumerals)})</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {filteredConversations.map((conv) => {
                const partnerUid = conv.userA === myUid ? conv.userB : conv.userA;
                const partner = profiles[partnerUid];
                if (!partner) return null;

                const isSelected = activePartnerUid === partnerUid;
                const unread = unreadByConv[conv.id] || 0;
                const statusMeta = getAvailabilityMeta(partner.availability);
                const isTypingHere = partner.isTyping && partner.typingConvId === conv.id;

                const preview = isTypingHere
                  ? 'লিখছেন...'
                  : conv.lastMessageType === 'none'
                  ? 'কথা শুরু করুন'
                  : `${conv.lastMessageSenderUid === myUid ? 'আপনি: ' : ''}${
                      conv.lastMessageType === 'image'
                        ? conv.lastMessageText || 'ছবি পাঠিয়েছেন'
                        : conv.lastMessageType === 'voice'
                        ? 'ভয়েস মেসেজ'
                        : conv.lastMessageText
                    }`;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => onSelectPartner(partnerUid)}
                    className={`w-full flex items-center gap-3 rounded-2xl p-2.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0F6E65]/10 dark:bg-[#2DD4BF]/12'
                        : 'hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <Avatar name={partner.displayName} photoURL={partner.photoURL} size="md" />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-[#1D201E] ${statusMeta.dotColor}`}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-sm truncate ${
                            unread > 0
                              ? 'font-bold text-[#1C1E1C] dark:text-[#F3F1EB]'
                              : 'font-semibold text-[#1C1E1C] dark:text-[#F3F1EB]'
                          }`}
                        >
                          {partner.displayName}
                        </p>
                        <span className="text-[10px] text-[#5C5B55] dark:text-[#A3A198] whitespace-nowrap shrink-0">
                          {formatTimeBn(conv.lastMessageAt, bengaliNumerals)}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p
                          className={`text-xs truncate ${
                            isTypingHere
                              ? 'font-medium text-[#0F6E65] dark:text-[#2DD4BF]'
                              : unread > 0
                              ? 'font-medium text-[#1C1E1C] dark:text-[#F3F1EB]'
                              : 'text-[#5C5B55] dark:text-[#A3A198]'
                          }`}
                        >
                          {preview}
                        </p>
                        {unread > 0 && (
                          <span className="min-w-[19px] h-[19px] rounded-full bg-[#0F6E65] text-white text-[10px] font-semibold flex items-center justify-center px-1.5 tabular-nums shrink-0">
                            {toBengaliDigits(unread, bengaliNumerals)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}

              {unstartedFilteredPeople.length > 0 && (
                <div className="pt-2 mt-2 border-t border-[#E5DEC9]/70 dark:border-[#2F3431]/70 space-y-1">
                  <p className="px-2.5 py-1 text-[11px] font-medium text-[#5C5B55] dark:text-[#A3A198]">
                    চ্যাট শুরু করুন ({toBengaliDigits(unstartedFilteredPeople.length, bengaliNumerals)})
                  </p>
                  {unstartedFilteredPeople.map((person) => {
                    const statusMeta = getAvailabilityMeta(person.availability);
                    const isSelected = activePartnerUid === person.uid;
                    return (
                      <button
                        key={person.uid}
                        type="button"
                        onClick={() => onSelectPartner(person.uid)}
                        className={`w-full flex items-center gap-3 rounded-2xl p-2.5 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#0F6E65]/10 dark:bg-[#2DD4BF]/12'
                            : 'hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <Avatar name={person.displayName} photoURL={person.photoURL} size="md" />
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-[#1D201E] ${statusMeta.dotColor}`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#1C1E1C] dark:text-[#F3F1EB] truncate">
                            {person.displayName}
                          </p>
                          <p className="text-[11px] text-[#5C5B55] dark:text-[#A3A198] truncate">
                            <span className={statusMeta.textColor}>{statusMeta.label}</span>
                            {' · '}
                            <span>নতুন চ্যাট শুরু করুন</span>
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )
        ) : filteredPeople.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-2">
            <p className="text-sm font-medium text-[#1C1E1C] dark:text-[#F3F1EB]">
              {normalizedQuery ? 'কাউকে পাওয়া যায়নি' : 'এখনো আর কেউ যুক্ত হননি'}
            </p>
            <p className="text-xs text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
              আপনার বন্ধু বা পরিচিতদের অ্যাপের লিংক পাঠান, তারা অ্যাকাউন্ট খুললেই এখানে সাথে সাথে চলে আসবেন।
            </p>
          </div>
        ) : (
          filteredPeople.map((person) => {
            const statusMeta = getAvailabilityMeta(person.availability);
            const isSelected = activePartnerUid === person.uid;
            return (
              <div
                key={person.uid}
                className={`flex items-center gap-2 rounded-2xl p-2.5 transition-colors ${
                  isSelected
                    ? 'bg-[#0F6E65]/10 dark:bg-[#2DD4BF]/12'
                    : 'hover:bg-[#FAF7F2] dark:hover:bg-[#262A27]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPartner(person.uid)}
                  className="flex flex-1 items-center gap-3 min-w-0 text-left cursor-pointer"
                >
                  <div className="relative shrink-0">
                    <Avatar name={person.displayName} photoURL={person.photoURL} size="md" />
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-[#1D201E] ${statusMeta.dotColor}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1C1E1C] dark:text-[#F3F1EB] truncate">
                      {person.displayName}
                    </p>
                    <p className="text-[11px] text-[#5C5B55] dark:text-[#A3A198] truncate">
                      <span className={statusMeta.textColor}>{statusMeta.label}</span>
                      {' · '}
                      {person.backAtText || formatLastSeenBn(person.lastSeen, bengaliNumerals)}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onQuickCall('audio', person.uid)}
                    aria-label={`${person.displayName}-কে অডিও কল`}
                    title="অডিও কল"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/12 cursor-pointer"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickCall('video', person.uid)}
                    aria-label={`${person.displayName}-কে ভিডিও কল`}
                    title="ভিডিও কল"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/12 cursor-pointer"
                  >
                    <Video className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Profile Footer */}
      <div className="shrink-0 px-4 py-3 border-t border-[#E5DEC9] dark:border-[#2F3431] space-y-2.5 bg-[#FAF7F2]/60 dark:bg-[#141615]/60">
        <PWAInstallButton compact />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar name={me.displayName} photoURL={me.photoURL} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate text-[#1C1E1C] dark:text-[#F3F1EB]">
                {me.displayName}
              </p>
              <button
                type="button"
                onClick={onOpenStatusSheet}
                className="text-[11px] text-[#5C5B55] dark:text-[#A3A198] hover:text-[#0F6E65] dark:hover:text-[#2DD4BF] truncate cursor-pointer"
              >
                {myStatusMeta.label} {me.backAtText ? `· ${me.backAtText}` : ''}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenStatusSheet}
            className="text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF] hover:underline whitespace-nowrap cursor-pointer"
          >
            অবস্থা বদলান
          </button>
        </div>
      </div>
    </div>
  );
}
