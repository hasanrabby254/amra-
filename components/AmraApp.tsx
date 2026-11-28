'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Phone,
  Video,
  Settings,
  BookmarkCheck,
  SlidersHorizontal,
  ArrowDown,
  Bell,
  Copy,
  Check,
  X,
  Clock,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  formatDateSeparatorBn,
  getDateKey,
  toBengaliDigits,
} from '@/lib/bengali';
import {
  compressImageFile,
  uploadMediaBlob,
} from '@/lib/media-utils';
import {
  playIncomingMessageSound,
  playSentMessageSound,
} from '@/lib/sounds';
import {
  DEFAULT_PREFERENCES,
  LIMITS,
  getAvailabilityMeta,
  mapMessageRow,
  mapProfileRow,
  mapRoomMetaRow,
  type AppPreferences,
  type AvailabilityStatus,
  type ChatMessage,
  type RoomMeta,
  type UserProfile,
} from '@/lib/types';
import { useWebRTCCall } from '@/hooks/useWebRTCCall';
import type { RecordedVoiceResult } from '@/hooks/useAudioRecorder';
import { AuthScreen } from './AuthScreen';
import { Avatar } from './Avatar';
import { StatusPanel } from './StatusPanel';
import { MessageBubble } from './MessageBubble';
import { ChatComposer } from './ChatComposer';
import { CallOverlay } from './CallOverlay';
import { SettingsModal } from './SettingsModal';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallButton } from './PWAInstallButton';

const PREFS_STORAGE_KEY = 'amra_preferences_v1';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function AmraApp() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [roomMeta, setRoomMeta] = useState<RoomMeta | null>(null);
  const [roomChecked, setRoomChecked] = useState(false);
  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messagesLoaded, setMessagesLoaded] = useState(false);

  const [preferences, setPreferences] = useState<AppPreferences>(() => {
    if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
    try {
      const raw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Partial<AppPreferences>) };
      }
    } catch {
      // Ignore storage read error
    }
    return DEFAULT_PREFERENCES;
  });
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);

  const [mobileSheet, setMobileSheet] = useState<'none' | 'status' | 'pending'>('none');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifBannerDismissed, setNotifBannerDismissed] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);
  const initialMessagesSnapRef = useRef(true);
  const seenMessageIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage write error
    }
  }, [preferences]);

  // Register PWA Service Worker
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);

  // Supabase Auth session & listener
  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setAuthUser(data.session?.user ?? null);
      setAuthReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setAuthUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setRoomMeta(null);
        setRoomChecked(false);
        setProfiles({});
        setMessages([]);
        setMessagesLoaded(false);
        initialMessagesSnapRef.current = true;
        seenMessageIdsRef.current.clear();
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Load and subscribe to room membership (strict 2-user isolation)
  const loadRoomMeta = useCallback(async (user: User) => {
    const { data } = await supabase
      .from('room_meta')
      .select('*')
      .eq('id', 'main')
      .maybeSingle();

    if (!data) {
      // Attempt claiming seat in case user verified email and logged in for the first time
      const fallbackName =
        (user.user_metadata?.display_name as string | undefined) ||
        user.email?.split('@')[0] ||
        'বন্ধু';
      const { error: claimErr } = await supabase.rpc('claim_room_seat', {
        p_display_name: fallbackName,
      });
      if (claimErr) {
        if (String(claimErr.message || '').toUpperCase().includes('ROOM_FULL')) {
          setAuthError('এই প্রাইভেট স্পেসটি ইতিমধ্যে দুইজন সদস্যের জন্য পূর্ণ হয়ে গেছে।');
          await supabase.auth.signOut();
          return;
        }
        setRoomChecked(true);
        return;
      }
      const { data: refetched } = await supabase
        .from('room_meta')
        .select('*')
        .eq('id', 'main')
        .maybeSingle();
      if (refetched) {
        setRoomMeta(mapRoomMetaRow(refetched as Record<string, unknown>));
      }
      setRoomChecked(true);
      return;
    }

    const mapped = mapRoomMetaRow(data as Record<string, unknown>);
    if (!mapped.memberUids.includes(user.id)) {
      if (mapped.isLocked || mapped.memberCount >= 2) {
        setAuthError('এই প্রাইভেট স্পেসটি ইতিমধ্যে দুইজন সদস্যের জন্য পূর্ণ হয়ে গেছে।');
        await supabase.auth.signOut();
        return;
      }
      const fallbackName =
        (user.user_metadata?.display_name as string | undefined) ||
        user.email?.split('@')[0] ||
        'বন্ধু';
      const { error: claimErr } = await supabase.rpc('claim_room_seat', {
        p_display_name: fallbackName,
      });
      if (claimErr) {
        setAuthError('এই প্রাইভেট স্পেসটি ইতিমধ্যে দুইজন সদস্যের জন্য পূর্ণ হয়ে গেছে।');
        await supabase.auth.signOut();
        return;
      }
      const { data: refetched } = await supabase
        .from('room_meta')
        .select('*')
        .eq('id', 'main')
        .maybeSingle();
      if (refetched) {
        setRoomMeta(mapRoomMetaRow(refetched as Record<string, unknown>));
      }
      setRoomChecked(true);
      return;
    }

    setRoomMeta(mapped);
    setRoomChecked(true);
  }, []);

  useEffect(() => {
    if (!authUser) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadRoomMeta(authUser);
    });

    const channel = supabase
      .channel(`amra-room-meta-${authUser.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_meta',
          filter: 'id=eq.main',
        },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            setRoomMeta(mapRoomMetaRow(payload.new as Record<string, unknown>));
            setRoomChecked(true);
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [authUser, loadRoomMeta]);

  const myUid = authUser?.id ?? null;
  const isMember = Boolean(
    myUid && roomMeta && roomMeta.memberUids.includes(myUid)
  );

  // Subscribe to both user profiles once verified as a room member
  useEffect(() => {
    if (!isMember) return;

    supabase
      .from('profiles')
      .select('*')
      .then(({ data }) => {
        if (!data) return;
        const map: Record<string, UserProfile> = {};
        data.forEach((row) => {
          const p = mapProfileRow(row as Record<string, unknown>);
          map[p.uid] = p;
        });
        setProfiles(map);
      });

    const channel = supabase
      .channel('amra-profiles-live')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
        },
        (payload) => {
          if (payload.eventType === 'DELETE' && payload.old && typeof payload.old === 'object') {
            const deletedUid = String((payload.old as Record<string, unknown>).uid ?? '');
            setProfiles((prev) => {
              const next = { ...prev };
              delete next[deletedUid];
              return next;
            });
            return;
          }
          if (payload.new && typeof payload.new === 'object') {
            const p = mapProfileRow(payload.new as Record<string, unknown>);
            setProfiles((prev) => ({ ...prev, [p.uid]: p }));
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isMember]);

  const me = myUid ? profiles[myUid] ?? null : null;
  const partner = useMemo(() => {
    if (!myUid) return null;
    const partnerEntry = Object.values(profiles).find((p) => p.uid !== myUid);
    return partnerEntry ?? null;
  }, [myUid, profiles]);

  const hasMyProfile = Boolean(me);

  // Presence heartbeat (updates last_seen every 45s while visible)
  useEffect(() => {
    if (!isMember || !myUid || !hasMyProfile) return;
    const beat = () => {
      const now = new Date().toISOString();
      supabase
        .from('profiles')
        .update({ last_seen: now, updated_at: now })
        .eq('uid', myUid)
        .then(() => undefined);
    };
    beat();
    const interval = setInterval(beat, 45_000);
    return () => clearInterval(interval);
  }, [isMember, myUid, hasMyProfile]);

  // Browser notification dispatcher
  const sendBrowserNotification = useCallback(
    async (title: string, body: string) => {
      if (!preferences.browserNotificationsEnabled) return;
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;

      try {
        const reg = await navigator.serviceWorker?.getRegistration();
        if (reg) {
          await reg.showNotification(title, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
          });
        } else {
          new Notification(title, { body, icon: '/pwa-192x192.png' });
        }
      } catch {
        // Ignore notification display failures
      }
    },
    [preferences.browserNotificationsEnabled]
  );

  const handleIncomingMessageEffects = useCallback(
    (msg: ChatMessage) => {
      if (!myUid) return;
      const isIncoming = msg.senderUid !== myUid;
      const isTabVisible =
        typeof document !== 'undefined' && document.visibilityState === 'visible';

      if (!initialMessagesSnapRef.current && !seenMessageIdsRef.current.has(msg.id)) {
        if (isIncoming && msg.type !== 'call_log') {
          if (preferences.soundEnabled) {
            playIncomingMessageSound();
          }
          if (!isTabVisible) {
            setUnreadCount((c) => c + 1);
            const preview =
              msg.type === 'image'
                ? msg.text || 'একটি ছবি পাঠিয়েছেন'
                : msg.type === 'voice'
                ? 'একটি ভয়েস মেসেজ পাঠিয়েছেন'
                : msg.text;
            void sendBrowserNotification(partner?.displayName || 'আমরা', preview);
          }
        }
      }
      seenMessageIdsRef.current.add(msg.id);

      if (isIncoming && !msg.isDeleted && msg.status !== 'seen') {
        const now = new Date().toISOString();
        if (isTabVisible) {
          supabase
            .from('messages')
            .update({
              status: 'seen',
              delivered_at: msg.deliveredAt ?? now,
              seen_at: now,
              updated_at: now,
            })
            .eq('id', msg.id)
            .then(() => undefined);
        } else if (msg.status === 'sent') {
          supabase
            .from('messages')
            .update({
              status: 'delivered',
              delivered_at: now,
              updated_at: now,
            })
            .eq('id', msg.id)
            .then(() => undefined);
        }
      }
    },
    [myUid, partner?.displayName, preferences.soundEnabled, sendBrowserNotification]
  );

  // Subscribe to real-time messages
  useEffect(() => {
    if (!isMember || !myUid) return;

    supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        const list = (data ?? []).map((row) =>
          mapMessageRow(row as Record<string, unknown>)
        );
        setMessages(list);
        setMessagesLoaded(true);
        list.forEach((msg) => handleIncomingMessageEffects(msg));
        initialMessagesSnapRef.current = false;
      });

    const channel = supabase
      .channel('amra-messages-live')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = String((payload.old as Record<string, unknown>)?.id ?? '');
            if (!oldId) {
              // Full clear_room_messages() reload
              supabase
                .from('messages')
                .select('*')
                .order('created_at', { ascending: true })
                .then(({ data }) => {
                  const list = (data ?? []).map((row) =>
                    mapMessageRow(row as Record<string, unknown>)
                  );
                  setMessages(list);
                });
              return;
            }
            setMessages((prev) => prev.filter((m) => m.id !== oldId));
            return;
          }

          if (payload.new && typeof payload.new === 'object') {
            const incoming = mapMessageRow(payload.new as Record<string, unknown>);
            setMessages((prev) => {
              const idx = prev.findIndex((m) => m.id === incoming.id);
              if (idx >= 0) {
                const updated = [...prev];
                updated[idx] = incoming;
                return updated;
              }
              const next = [...prev, incoming];
              next.sort((a, b) => {
                const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                return ta - tb;
              });
              return next;
            });
            handleIncomingMessageEffects(incoming);
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isMember, myUid, handleIncomingMessageEffects]);

  // Mark seen and clear unread badge when tab returns to foreground
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && myUid) {
        setUnreadCount(0);
        const unseenIds = messages
          .filter((m) => m.senderUid !== myUid && m.status !== 'seen' && !m.isDeleted)
          .map((m) => m.id);
        if (unseenIds.length > 0) {
          const now = new Date().toISOString();
          supabase
            .from('messages')
            .update({
              status: 'seen',
              delivered_at: now,
              seen_at: now,
              updated_at: now,
            })
            .in('id', unseenIds)
            .then(() => undefined);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [myUid, messages]);

  // Update document title with unread badge
  useEffect(() => {
    if (unreadCount > 0) {
      document.title = `(${toBengaliDigits(unreadCount, preferences.bengaliNumerals)}) আমরা`;
    } else {
      document.title = 'আমরা — দুইজনের নিজস্ব কথা বলার জায়গা';
    }
  }, [unreadCount, preferences.bengaliNumerals]);

  // Auto-scroll to bottom when new messages arrive if near bottom
  const scrollToBottom = useCallback((smooth = true) => {
    bottomAnchorRef.current?.scrollIntoView({
      behavior: smooth ? 'smooth' : 'auto',
    });
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 220) {
      scrollToBottom(messages.length > 1);
    }
  }, [messages.length, scrollToBottom]);

  const handleChatScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollDown(distance > 260);
  };

  // WebRTC Call Hook
  const handleNotifyIncomingCall = useCallback(
    (callType: 'audio' | 'video', callerName: string) => {
      if (document.hidden) {
        void sendBrowserNotification(
          `${callerName} কল করছেন`,
          callType === 'video' ? 'ভিডিও কল আসছে...' : 'অডিও কল আসছে...'
        );
      }
    },
    [sendBrowserNotification]
  );

  const webrtc = useWebRTCCall({
    myUid: isMember && myUid ? myUid : null,
    partner,
    soundEnabled: preferences.soundEnabled,
    bengaliNumerals: preferences.bengaliNumerals,
    onNotifyIncoming: handleNotifyIncomingCall,
  });

  // Pending replies list
  const pendingReplies = useMemo(() => {
    if (!myUid) return [];
    return messages.filter(
      (m) =>
        m.replyLaterFlag &&
        !m.replyLaterResolved &&
        m.replyLaterBy === myUid &&
        !m.isDeleted
    );
  }, [messages, myUid]);

  // Actions
  const handleUpdateStatus = async (status: AvailabilityStatus, backAtText: string) => {
    if (!myUid) return;
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('profiles')
      .update({
        availability: status,
        back_at_text: backAtText.slice(0, LIMITS.BACK_AT_MAX),
        last_seen: now,
        updated_at: now,
      })
      .eq('uid', myUid);
    if (error) throw new Error('অবস্থা আপডেট করা যায়নি।');
  };

  const handleTypingChange = useCallback(
    (isTyping: boolean) => {
      if (!myUid || !me) return;
      if (me.isTyping === isTyping) return;
      const now = new Date().toISOString();
      supabase
        .from('profiles')
        .update({
          is_typing: isTyping,
          typing_at: now,
          last_seen: now,
          updated_at: now,
        })
        .eq('uid', myUid)
        .then(() => undefined);
    },
    [myUid, me]
  );

  const buildReplyFields = () => {
    if (!replyingTo) {
      return {
        reply_to_id: '',
        reply_to_sender_uid: '',
        reply_to_text: '',
        reply_to_type: 'none' as const,
      };
    }
    const rawPreview =
      replyingTo.type === 'image'
        ? replyingTo.text || 'ছবি'
        : replyingTo.type === 'voice'
        ? 'ভয়েস মেসেজ'
        : replyingTo.text;
    return {
      reply_to_id: replyingTo.id,
      reply_to_sender_uid: replyingTo.senderUid,
      reply_to_text: rawPreview.slice(0, LIMITS.REPLY_PREVIEW_MAX),
      reply_to_type: replyingTo.type,
    };
  };

  const handleSendText = async (text: string) => {
    if (!myUid) return;
    const msgId = makeSafeId('msg');
    const replyFields = buildReplyFields();
    setReplyingTo(null);
    const now = new Date().toISOString();

    const { error } = await supabase.from('messages').insert({
      id: msgId,
      sender_uid: myUid,
      type: 'text',
      text: text.slice(0, LIMITS.MESSAGE_TEXT_MAX),
      media_url: '',
      media_duration: 0,
      waveform: [],
      ...replyFields,
      status: 'sent',
      is_edited: false,
      is_deleted: false,
      reply_later_flag: false,
      reply_later_by: '',
      reply_later_resolved: false,
      created_at: now,
      updated_at: now,
    });

    if (error) throw new Error('মেসেজ পাঠানো যায়নি।');
    if (preferences.soundEnabled) playSentMessageSound();
    scrollToBottom(true);
  };

  const handleSaveEdit = async (messageId: string, newText: string) => {
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('messages')
      .update({
        text: newText.slice(0, LIMITS.MESSAGE_TEXT_MAX),
        is_edited: true,
        edited_at: now,
        updated_at: now,
      })
      .eq('id', messageId);
    if (error) throw new Error('মেসেজ সম্পাদনা করা যায়নি।');
  };

  const handleDeleteMessage = async (msg: ChatMessage) => {
    const now = new Date().toISOString();
    await supabase
      .from('messages')
      .update({
        is_deleted: true,
        text: '',
        media_url: '',
        updated_at: now,
      })
      .eq('id', msg.id);
  };

  const handleSendImage = async (file: File, caption: string) => {
    if (!myUid) return;
    setUploadProgress(5);
    try {
      const compressed = await compressImageFile(file);
      const url = await uploadMediaBlob(
        `chat_images/${myUid}/${Date.now()}.jpg`,
        compressed,
        'image/jpeg',
        (pct) => setUploadProgress(pct)
      );

      const msgId = makeSafeId('img');
      const replyFields = buildReplyFields();
      setReplyingTo(null);
      const now = new Date().toISOString();

      const { error } = await supabase.from('messages').insert({
        id: msgId,
        sender_uid: myUid,
        type: 'image',
        text: caption.slice(0, LIMITS.MESSAGE_TEXT_MAX),
        media_url: url.slice(0, LIMITS.MEDIA_URL_MAX),
        media_duration: 0,
        waveform: [],
        ...replyFields,
        status: 'sent',
        is_edited: false,
        is_deleted: false,
        reply_later_flag: false,
        reply_later_by: '',
        reply_later_resolved: false,
        created_at: now,
        updated_at: now,
      });

      if (error) throw new Error('ছবি পাঠানো যায়নি।');
      if (preferences.soundEnabled) playSentMessageSound();
      scrollToBottom(true);
    } finally {
      setUploadProgress(null);
    }
  };

  const handleSendVoice = async (recording: RecordedVoiceResult) => {
    if (!myUid) return;
    setUploadProgress(5);
    try {
      const ext = recording.mimeType.includes('mp4') ? 'm4a' : 'webm';
      const url = await uploadMediaBlob(
        `chat_voice/${myUid}/${Date.now()}.${ext}`,
        recording.blob,
        recording.mimeType,
        (pct) => setUploadProgress(pct)
      );

      const msgId = makeSafeId('voice');
      const replyFields = buildReplyFields();
      setReplyingTo(null);
      const now = new Date().toISOString();

      const { error } = await supabase.from('messages').insert({
        id: msgId,
        sender_uid: myUid,
        type: 'voice',
        text: '',
        media_url: url.slice(0, LIMITS.MEDIA_URL_MAX),
        media_duration: recording.durationSec,
        waveform: recording.waveform.slice(0, LIMITS.WAVEFORM_MAX_SAMPLES),
        ...replyFields,
        status: 'sent',
        is_edited: false,
        is_deleted: false,
        reply_later_flag: false,
        reply_later_by: '',
        reply_later_resolved: false,
        created_at: now,
        updated_at: now,
      });

      if (error) throw new Error('ভয়েস মেসেজ পাঠানো যায়নি।');
      if (preferences.soundEnabled) playSentMessageSound();
      scrollToBottom(true);
    } finally {
      setUploadProgress(null);
    }
  };

  const handleReplyLater = async (msg: ChatMessage) => {
    if (!myUid) return;
    const now = new Date().toISOString();
    await supabase
      .from('messages')
      .update({
        reply_later_flag: true,
        reply_later_by: myUid,
        reply_later_resolved: false,
        updated_at: now,
      })
      .eq('id', msg.id);

    const noteId = makeSafeId('note');
    await supabase.from('messages').insert({
      id: noteId,
      sender_uid: myUid,
      type: 'auto_note',
      text: 'দেখেছি, একটু পরে উত্তর দিচ্ছি',
      media_url: '',
      media_duration: 0,
      waveform: [],
      reply_to_id: msg.id,
      reply_to_sender_uid: msg.senderUid,
      reply_to_text: (msg.text || 'মেসেজ').slice(0, LIMITS.REPLY_PREVIEW_MAX),
      reply_to_type: msg.type,
      status: 'sent',
      is_edited: false,
      is_deleted: false,
      reply_later_flag: false,
      reply_later_by: '',
      reply_later_resolved: false,
      created_at: now,
      updated_at: now,
    });
  };

  const handleResolvePending = async (messageId: string) => {
    if (!myUid) return;
    const now = new Date().toISOString();
    await supabase
      .from('messages')
      .update({
        reply_later_flag: true,
        reply_later_by: myUid,
        reply_later_resolved: true,
        updated_at: now,
      })
      .eq('id', messageId);
  };

  const handleJumpToMessage = (messageId: string) => {
    setMobileSheet('none');
    const el = document.getElementById(`msg-${messageId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(messageId);
      setTimeout(() => setHighlightedMsgId(null), 1600);
    }
  };

  const handleUpdateProfile = async (displayName: string, photoURL: string) => {
    if (!myUid) return;
    await supabase.auth.updateUser({
      data: { display_name: displayName },
    });
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: displayName.slice(0, LIMITS.DISPLAY_NAME_MAX),
        photo_url: photoURL.slice(0, LIMITS.PHOTO_URL_MAX),
        last_seen: now,
        updated_at: now,
      })
      .eq('uid', myUid);

    if (error) throw new Error('প্রোফাইল আপডেট করা যায়নি।');
  };

  const handleRequestBrowserNotifications = async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  };

  const handleClearChat = async () => {
    const { error } = await supabase.rpc('clear_room_messages');
    if (error) throw new Error('চ্যাট মুছতে সমস্যা হয়েছে।');
    setMessages([]);
  };

  const handleCopyAppLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      // Ignore clipboard fallback
    }
  };

  // Loading state while auth initializes
  if (!authReady) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#FAF7F2] dark:bg-[#141615] gap-3">
        <div className="h-12 w-12 rounded-2xl overflow-hidden shadow-sm">
          <img src="/icon.svg" alt="আমরা" className="h-full w-full" />
        </div>
        <p className="text-sm text-[#5C5B55] dark:text-[#A3A198]">আমরা লোড হচ্ছে...</p>
      </div>
    );
  }

  // Unauthenticated view
  if (!authUser) {
    return (
      <>
        <OfflineIndicator />
        <AuthScreen
          externalError={authError}
          onClearExternalError={() => setAuthError(null)}
          onSeatClaimed={() => {
            if (authUser) void loadRoomMeta(authUser);
          }}
        />
      </>
    );
  }

  // Loading room membership / profile
  if (!roomChecked || !me) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#FAF7F2] dark:bg-[#141615] gap-3 p-6 text-center">
        <p className="text-sm text-[#5C5B55] dark:text-[#A3A198]">
          আপনার ব্যক্তিগত রুম প্রস্তুত করা হচ্ছে...
        </p>
      </div>
    );
  }

  const partnerMeta = getAvailabilityMeta(partner?.availability);
  const showNotifPrompt =
    !notifBannerDismissed &&
    !preferences.browserNotificationsEnabled &&
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'default';

  return (
    <div className="h-dvh bg-[#FAF7F2] dark:bg-[#141615] text-[#1C1E1C] dark:text-[#F3F1EB] flex flex-col overflow-hidden">
      <OfflineIndicator />

      {/* Main Centered Desktop Two-Column Shell */}
      <div className="flex-1 min-h-0 mx-auto w-full max-w-6xl lg:py-4 lg:px-4 flex gap-4">
        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:flex lg:w-[340px] shrink-0 flex-col rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-[#E5DEC9] dark:border-[#2F3431] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img src="/icon.svg" alt="আমরা" className="h-8 w-8 rounded-xl" />
              <span className="text-lg font-bold tracking-tight">আমরা</span>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="সেটিংস"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto amra-scroll p-5">
            <StatusPanel
              me={me}
              partner={partner}
              pendingReplies={pendingReplies}
              bengaliNumerals={preferences.bengaliNumerals}
              onUpdateStatus={handleUpdateStatus}
              onJumpToMessage={handleJumpToMessage}
              onResolvePending={handleResolvePending}
            />
          </div>

          <div className="px-5 py-3.5 border-t border-[#E5DEC9] dark:border-[#2F3431] space-y-2.5 bg-[#FAF7F2]/60 dark:bg-[#141615]/60">
            <PWAInstallButton compact />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar name={me.displayName} photoURL={me.photoURL} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{me.displayName}</p>
                  <p className="text-[11px] text-[#5C5B55] dark:text-[#A3A198] truncate">
                    {getAvailabilityMeta(me.availability).label}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="text-xs font-medium text-[#0F6E65] dark:text-[#2DD4BF] hover:underline whitespace-nowrap cursor-pointer"
              >
                সেটিংস
              </button>
            </div>
          </div>
        </aside>

        {/* Main Chat Column */}
        <main className="flex-1 min-w-0 flex flex-col bg-white dark:bg-[#1D201E] lg:rounded-3xl lg:border border-[#E5DEC9] dark:border-[#2F3431] overflow-hidden shadow-sm">
          <header className="shrink-0 bg-white/95 dark:bg-[#1D201E]/95 backdrop-blur-md border-b border-[#E5DEC9] dark:border-[#2F3431] px-3 sm:px-5 h-15 sm:h-16 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              {partner ? (
                <>
                  <Avatar name={partner.displayName} photoURL={partner.photoURL} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h1 className="text-sm sm:text-base font-semibold truncate">
                        {partner.displayName}
                      </h1>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs truncate">
                      {partner.isTyping ? (
                        <span className="font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
                          লিখছেন...
                        </span>
                      ) : (
                        <>
                          <span className={`font-medium ${partnerMeta.textColor}`}>
                            {partnerMeta.label}
                          </span>
                          {partner.backAtText && (
                            <>
                              <span aria-hidden="true" className="text-[#5C5B55] dark:text-[#A3A198]">·</span>
                              <span className="text-[#5C5B55] dark:text-[#A3A198] truncate">
                                {partner.backAtText}
                              </span>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2.5">
                  <img src="/icon.svg" alt="আমরা" className="h-9 w-9 rounded-xl" />
                  <div>
                    <h1 className="text-sm sm:text-base font-semibold">আমরা</h1>
                    <p className="text-xs text-[#5C5B55] dark:text-[#A3A198]">
                      বন্ধুর যোগ দেওয়ার অপেক্ষায়
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {partner && (
                <>
                  <button
                    type="button"
                    onClick={() => webrtc.startCall('audio')}
                    aria-label="অডিও কল করুন"
                    title="অডিও কল"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/10 transition-colors cursor-pointer"
                  >
                    <Phone className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => webrtc.startCall('video')}
                    aria-label="ভিডিও কল করুন"
                    title="ভিডিও কল"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/10 transition-colors cursor-pointer"
                  >
                    <Video className="h-5 w-5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setMobileSheet('pending')}
                aria-label="উত্তর বাকি তালিকা"
                title="উত্তর বাকি আছে"
                className="relative lg:hidden flex h-11 w-11 items-center justify-center rounded-full text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
              >
                <BookmarkCheck className="h-5 w-5" />
                {pendingReplies.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] rounded-full bg-[#C2410C] text-white text-[10px] font-semibold flex items-center justify-center px-1 tabular-nums">
                    {toBengaliDigits(pendingReplies.length, preferences.bengaliNumerals)}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileSheet('status')}
                aria-label="আমার অবস্থা"
                title="আমার অবস্থা"
                className="lg:hidden flex h-11 w-11 items-center justify-center rounded-full text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
              >
                <SlidersHorizontal className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="সেটিংস"
                title="সেটিংস"
                className="lg:hidden flex h-11 w-11 items-center justify-center rounded-full text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
              >
                <Settings className="h-5 w-5" />
              </button>
            </div>
          </header>

          {showNotifPrompt && (
            <div className="shrink-0 bg-[#FAF7F2] dark:bg-[#141615] border-b border-[#E5DEC9] dark:border-[#2F3431] px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#5C5B55] dark:text-[#A3A198]">
                <Bell className="h-4 w-4 text-[#0F6E65] dark:text-[#2DD4BF] shrink-0" />
                <span>অন্য ট্যাবে থাকলে নতুন মেসেজ ও কলের নোটিফিকেশন পেতে চান?</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await handleRequestBrowserNotifications();
                    setPreferences((p) => ({ ...p, browserNotificationsEnabled: ok }));
                    setNotifBannerDismissed(true);
                  }}
                  className="rounded-lg bg-[#0F6E65] text-white px-3 py-1.5 font-medium hover:bg-[#0B5750] cursor-pointer"
                >
                  হ্যাঁ, চালু করুন
                </button>
                <button
                  type="button"
                  onClick={() => setNotifBannerDismissed(true)}
                  aria-label="বাদ দিন"
                  className="p-1.5 text-[#5C5B55] hover:text-[#1C1E1C] dark:hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {partner && partner.availability !== 'available' && (
            <div className="lg:hidden shrink-0 bg-[#FAF7F2] dark:bg-[#141615] border-b border-[#E5DEC9] dark:border-[#2F3431] px-4 py-2 flex items-center gap-2 text-xs text-[#5C5B55] dark:text-[#A3A198]">
              <Clock className="h-3.5 w-3.5 text-[#C2410C] dark:text-orange-300 shrink-0" />
              <span className="truncate">
                <strong className="text-[#1C1E1C] dark:text-[#F3F1EB] font-medium">
                  {partner.displayName}
                </strong>{' '}
                এখন {partnerMeta.label}
                {partner.backAtText ? ` · ${partner.backAtText}` : ''}
              </span>
            </div>
          )}

          <div
            ref={scrollContainerRef}
            onScroll={handleChatScroll}
            className="relative flex-1 overflow-y-auto amra-scroll bg-[#FAF7F2] dark:bg-[#141615] px-3 sm:px-6 py-4"
          >
            {!partner ? (
              <div className="h-full flex items-center justify-center p-4">
                <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] p-6 text-center space-y-4">
                  <div className="mx-auto h-12 w-12 rounded-2xl overflow-hidden">
                    <img src="/icon.svg" alt="আমরা" className="h-full w-full" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">আপনার প্রাইভেট স্পেস তৈরি হয়েছে</h2>
                    <p className="mt-1.5 text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                      এই লিংকটি আপনার কাছের বন্ধু বা সঙ্গীকে পাঠান। তিনি অ্যাকাউন্ট খুললেই এখানে শুধু আপনাদের দুজনের কথোপকথন শুরু হবে এবং নিবন্ধন স্থায়ীভাবে বন্ধ হয়ে যাবে।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyAppLink}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F6E65] hover:bg-[#0B5750] text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    {copiedInvite ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copiedInvite ? 'লিংক কপি হয়েছে!' : 'আমন্ত্রণ লিংক কপি করুন'}</span>
                  </button>
                </div>
              </div>
            ) : !messagesLoaded ? (
              <div className="h-full flex items-center justify-center">
                <p className="text-sm text-[#5C5B55] dark:text-[#A3A198]">মেসেজ লোড হচ্ছে...</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex items-center justify-center p-4">
                <div className="max-w-xs text-center space-y-2">
                  <p className="text-base font-semibold">কথাবার্তা শুরু করুন</p>
                  <p className="text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                    এখানে কোনো তাড়াহুড়ো নেই। {partner.displayName}-কে একটি সুন্দর বার্তা বা ভয়েস নোট পাঠাতে পারেন।
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                {messages.map((msg, index) => {
                  const prev = messages[index - 1];
                  const prevKey = prev ? getDateKey(prev.createdAt) : '';
                  const currKey = getDateKey(msg.createdAt);
                  const showDateSep = currKey && currKey !== prevKey;

                  return (
                    <React.Fragment key={msg.id}>
                      {showDateSep && (
                        <div className="flex justify-center my-4">
                          <span className="text-[11px] font-medium text-[#5C5B55] dark:text-[#A3A198] bg-[#F2ECE1]/90 dark:bg-[#262A27]/90 border border-[#E5DEC9] dark:border-[#2F3431] rounded-lg px-3 py-1">
                            {formatDateSeparatorBn(msg.createdAt, preferences.bengaliNumerals)}
                          </span>
                        </div>
                      )}

                      <MessageBubble
                        message={msg}
                        isMine={msg.senderUid === myUid}
                        myUid={myUid!}
                        senderName={
                          msg.senderUid === myUid
                            ? me.displayName
                            : partner.displayName
                        }
                        partnerName={partner.displayName}
                        bengaliNumerals={preferences.bengaliNumerals}
                        isHighlighted={highlightedMsgId === msg.id}
                        onReply={(m) => {
                          setEditingMessage(null);
                          setReplyingTo(m);
                        }}
                        onStartEdit={(m) => {
                          setReplyingTo(null);
                          setEditingMessage(m);
                        }}
                        onDelete={handleDeleteMessage}
                        onReplyLater={handleReplyLater}
                        onResolvePending={handleResolvePending}
                        onJumpToMessage={handleJumpToMessage}
                      />
                    </React.Fragment>
                  );
                })}
                <div ref={bottomAnchorRef} />
              </div>
            )}

            {showScrollDown && (
              <button
                type="button"
                onClick={() => scrollToBottom(true)}
                aria-label="নিচে যান"
                className="sticky bottom-3 left-full -translate-x-2 flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] text-[#0F6E65] dark:text-[#2DD4BF] shadow-md hover:scale-105 transition-transform cursor-pointer"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            )}
          </div>

          {partner && myUid && (
            <ChatComposer
              key={editingMessage?.id ?? 'compose'}
              partnerName={partner.displayName}
              myUid={myUid}
              bengaliNumerals={preferences.bengaliNumerals}
              replyingTo={replyingTo}
              editingMessage={editingMessage}
              uploadProgress={uploadProgress}
              onCancelReply={() => setReplyingTo(null)}
              onCancelEdit={() => setEditingMessage(null)}
              onTypingChange={handleTypingChange}
              onSendText={handleSendText}
              onSaveEdit={handleSaveEdit}
              onSendImage={handleSendImage}
              onSendVoice={handleSendVoice}
            />
          )}
        </main>
      </div>

      {mobileSheet !== 'none' && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-black/50 backdrop-blur-sm flex items-end"
          onClick={() => setMobileSheet('none')}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[85dvh] flex flex-col rounded-t-3xl bg-white dark:bg-[#1D201E] border-t border-[#E5DEC9] dark:border-[#2F3431] shadow-2xl overflow-hidden"
          >
            <div className="pt-3 pb-2 px-5 flex items-center justify-between border-b border-[#E5DEC9] dark:border-[#2F3431]">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">
                  {mobileSheet === 'status' ? 'অবস্থা ও সময়' : 'উত্তর বাকি আছে'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheet('none')}
                aria-label="বন্ধ করুন"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#5C5B55] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto amra-scroll p-5">
              <StatusPanel
                me={me}
                partner={partner}
                pendingReplies={pendingReplies}
                bengaliNumerals={preferences.bengaliNumerals}
                onUpdateStatus={handleUpdateStatus}
                onJumpToMessage={handleJumpToMessage}
                onResolvePending={handleResolvePending}
              />
            </div>
          </div>
        </div>
      )}

      <CallOverlay
        phase={webrtc.phase}
        activeCall={webrtc.activeCall}
        partner={partner}
        localStream={webrtc.localStream}
        remoteStream={webrtc.remoteStream}
        isMuted={webrtc.isMuted}
        isCameraOff={webrtc.isCameraOff}
        isSpeakerOn={webrtc.isSpeakerOn}
        durationSeconds={webrtc.durationSeconds}
        callError={webrtc.callError}
        bengaliNumerals={preferences.bengaliNumerals}
        onClearError={webrtc.clearCallError}
        onAccept={webrtc.acceptCall}
        onDecline={webrtc.declineCall}
        onEnd={webrtc.endCall}
        onToggleMute={webrtc.toggleMute}
        onToggleCamera={webrtc.toggleCamera}
        onSwitchCamera={webrtc.switchCamera}
        onToggleSpeaker={webrtc.toggleSpeaker}
      />

      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          me={me}
          userEmail={authUser.email ?? null}
          preferences={preferences}
          onClose={() => setSettingsOpen(false)}
          onUpdateProfile={handleUpdateProfile}
          onUpdatePreferences={(next) =>
            setPreferences((prev) => ({ ...prev, ...next }))
          }
          onRequestBrowserNotifications={handleRequestBrowserNotifications}
          onClearChat={handleClearChat}
          onSignOut={async () => {
            setSettingsOpen(false);
            await supabase.auth.signOut();
          }}
        />
      )}
    </div>
  );
}
