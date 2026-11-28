'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Phone,
  Video,
  ArrowDown,
  ArrowLeft,
  Bell,
  X,
  Clock,
  SlidersHorizontal,
  MessageCircle,
  Home,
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
  makeConversationId,
  mapConversationRow,
  mapMessageRow,
  mapProfileRow,
  type AppPreferences,
  type AvailabilityStatus,
  type ChatMessage,
  type Conversation,
  type MessageType,
  type UserProfile,
} from '@/lib/types';
import { useWebRTCCall } from '@/hooks/useWebRTCCall';
import type { RecordedVoiceResult } from '@/hooks/useAudioRecorder';
import { AuthScreen } from './AuthScreen';
import { LandingPage } from './LandingPage';
import { MessengerHomeView } from './MessengerHomeView';
import { Avatar } from './Avatar';
import { ConversationSidebar } from './ConversationSidebar';
import { StatusPanel } from './StatusPanel';
import { MessageBubble } from './MessageBubble';
import { ChatComposer } from './ChatComposer';
import { CallOverlay } from './CallOverlay';
import { SettingsModal } from './SettingsModal';
import { OfflineIndicator } from './OfflineIndicator';

const PREFS_STORAGE_KEY = 'amra_preferences_v1';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function AmraApp() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unauthView, setUnauthView] = useState<'landing' | 'auth'>(() => {
    if (typeof window === 'undefined') return 'landing';
    const param = new URLSearchParams(window.location.search).get('auth');
    return param === 'login' || param === 'register' ? 'auth' : 'landing';
  });
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>(() => {
    if (typeof window === 'undefined') return 'login';
    const param = new URLSearchParams(window.location.search).get('auth');
    return param === 'register' ? 'register' : 'login';
  });
  const [showLandingWhenSignedIn, setShowLandingWhenSignedIn] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('view') === 'landing';
  });

  const [profileChecked, setProfileChecked] = useState(false);
  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({});
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messagesLoaded, setMessagesLoaded] = useState(false);

  const [activePartnerUid, setActivePartnerUid] = useState<string | null>(null);
  const [mobileRootTab, setMobileRootTab] = useState<'home' | 'chats'>('home');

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

  const [statusSheetMode, setStatusSheetMode] = useState<'none' | 'status' | 'pending'>('none');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifBannerDismissed, setNotifBannerDismissed] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);
  const initialMessagesSnapRef = useRef(true);
  const seenMessageIdsRef = useRef<Set<string>>(new Set());
  const activeConvIdRef = useRef<string | null>(null);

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

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);

  // Auth listener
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
        setProfileChecked(false);
        setProfiles({});
        setConversations([]);
        setMessages([]);
        setMessagesLoaded(false);
        setActivePartnerUid(null);
        initialMessagesSnapRef.current = true;
        seenMessageIdsRef.current.clear();
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const myUid = authUser?.id ?? null;

  const activeConvId = useMemo(() => {
    if (!myUid || !activePartnerUid) return null;
    return makeConversationId(myUid, activePartnerUid);
  }, [myUid, activePartnerUid]);

  useEffect(() => {
    activeConvIdRef.current = activeConvId;
  }, [activeConvId]);

  // Ensure current user profile exists and subscribe to ALL registered user profiles
  const bootstrapMyProfile = useCallback(async (user: User) => {
    const fallbackName =
      (user.user_metadata?.display_name as string | undefined) ||
      user.email?.split('@')[0] ||
      'বন্ধু';

    await supabase.rpc('ensure_user_profile', {
      p_display_name: fallbackName,
    });

    const { data } = await supabase.from('profiles').select('*');
    if (data) {
      const map: Record<string, UserProfile> = {};
      data.forEach((row) => {
        const p = mapProfileRow(row as Record<string, unknown>);
        map[p.uid] = p;
      });
      setProfiles(map);
    }
    setProfileChecked(true);
  }, []);

  useEffect(() => {
    if (!authUser) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) void bootstrapMyProfile(authUser);
    });

    const channel = supabase
      .channel(`amra-all-profiles-${authUser.id}`)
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
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [authUser, bootstrapMyProfile]);

  const me = myUid ? profiles[myUid] ?? null : null;
  const activePartner = activePartnerUid ? profiles[activePartnerUid] ?? null : null;

  const hasMyProfile = Boolean(me);

  // Presence heartbeat (updates last_seen every 45s while signed in)
  useEffect(() => {
    if (!myUid || !hasMyProfile) return;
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
  }, [myUid, hasMyProfile]);

  // Subscribe to my conversations
  useEffect(() => {
    if (!myUid || !hasMyProfile) return;

    const loadConversations = () => {
      supabase
        .from('conversations')
        .select('*')
        .or(`user_a.eq.${myUid},user_b.eq.${myUid}`)
        .order('last_message_at', { ascending: false })
        .then(({ data }) => {
          if (!data) return;
          setConversations(
            data.map((row) => mapConversationRow(row as Record<string, unknown>))
          );
        });
    };

    loadConversations();

    const channel = supabase
      .channel(`amra-convs-${myUid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
        },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            const conv = mapConversationRow(payload.new as Record<string, unknown>);
            if (conv.userA !== myUid && conv.userB !== myUid) return;
            setConversations((prev) => {
              const filtered = prev.filter((c) => c.id !== conv.id);
              const next = [conv, ...filtered];
              next.sort((a, b) => {
                const ta = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
                const tb = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
                return tb - ta;
              });
              return next;
            });
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [myUid, hasMyProfile]);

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

  const profilesRef = useRef(profiles);
  useEffect(() => {
    profilesRef.current = profiles;
  }, [profiles]);

  const handleIncomingMessageEffects = useCallback(
    (msg: ChatMessage) => {
      if (!myUid) return;
      const isIncoming = msg.senderUid !== myUid;
      const isTabVisible =
        typeof document !== 'undefined' && document.visibilityState === 'visible';
      const isThisChatOpen = activeConvIdRef.current === msg.conversationId;

      if (!initialMessagesSnapRef.current && !seenMessageIdsRef.current.has(msg.id)) {
        if (isIncoming && msg.type !== 'call_log') {
          if (preferences.soundEnabled) {
            playIncomingMessageSound();
          }
          if (!isTabVisible || !isThisChatOpen) {
            if (!isTabVisible) {
              setUnreadCount((c) => c + 1);
            }
            const senderName =
              profilesRef.current[msg.senderUid]?.displayName || 'আমরা';
            const preview =
              msg.type === 'image'
                ? msg.text || 'একটি ছবি পাঠিয়েছেন'
                : msg.type === 'voice'
                ? 'একটি ভয়েস মেসেজ পাঠিয়েছেন'
                : msg.text;
            if (!isTabVisible) {
              void sendBrowserNotification(senderName, preview);
            }
          }
        }
      }
      seenMessageIdsRef.current.add(msg.id);

      if (isIncoming && !msg.isDeleted && msg.status !== 'seen') {
        const now = new Date().toISOString();
        if (isTabVisible && isThisChatOpen) {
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
    [myUid, preferences.soundEnabled, sendBrowserNotification]
  );

  // Subscribe to all my real-time messages across conversations
  useEffect(() => {
    if (!myUid || !hasMyProfile) return;

    const loadAllMyMessages = () => {
      supabase
        .from('messages')
        .select('*')
        .or(`sender_uid.eq.${myUid},recipient_uid.eq.${myUid}`)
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
    };

    loadAllMyMessages();

    const channel = supabase
      .channel(`amra-messages-${myUid}`)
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
              loadAllMyMessages();
              return;
            }
            setMessages((prev) => prev.filter((m) => m.id !== oldId));
            return;
          }

          if (payload.new && typeof payload.new === 'object') {
            const incoming = mapMessageRow(payload.new as Record<string, unknown>);
            if (incoming.senderUid !== myUid && incoming.recipientUid !== myUid) return;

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
  }, [myUid, hasMyProfile, handleIncomingMessageEffects]);

  // Mark messages in the active conversation as seen when opened or tab returns to foreground
  const markActiveConversationSeen = useCallback(() => {
    if (!myUid || !activeConvId) return;
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    const unseenIds = messages
      .filter(
        (m) =>
          m.conversationId === activeConvId &&
          m.senderUid !== myUid &&
          m.status !== 'seen' &&
          !m.isDeleted
      )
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
  }, [myUid, activeConvId, messages]);

  useEffect(() => {
    markActiveConversationSeen();
  }, [markActiveConversationSeen]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setUnreadCount(0);
        markActiveConversationSeen();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [markActiveConversationSeen]);

  // Update document title with unread badge
  useEffect(() => {
    if (unreadCount > 0) {
      document.title = `(${toBengaliDigits(unreadCount, preferences.bengaliNumerals)}) আমরা`;
    } else {
      document.title = 'আমরা: বাংলা মেসেঞ্জার ও অডিও-ভিডিও কল';
    }
  }, [unreadCount, preferences.bengaliNumerals]);

  // Allow closing status/pending sheet via Escape key
  useEffect(() => {
    if (statusSheetMode === 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStatusSheetMode('none');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [statusSheetMode]);

  const activeMessages = useMemo(() => {
    if (!activeConvId) return [];
    return messages.filter((m) => m.conversationId === activeConvId);
  }, [messages, activeConvId]);

  const scrollToBottom = useCallback((smooth = true) => {
    bottomAnchorRef.current?.scrollIntoView({
      behavior: smooth ? 'smooth' : 'auto',
    });
  }, []);

  useEffect(() => {
    if (!activeConvId) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 260) {
      scrollToBottom(activeMessages.length > 1);
    }
  }, [activeConvId, activeMessages.length, scrollToBottom]);

  const handleChatScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollDown(distance > 260);
  };

  // Multi-user WebRTC Call Hook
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
    myUid: hasMyProfile ? myUid : null,
    profiles,
    soundEnabled: preferences.soundEnabled,
    bengaliNumerals: preferences.bengaliNumerals,
    onNotifyIncoming: handleNotifyIncomingCall,
  });

  // Pending replies across ALL conversations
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

  // Conversation selection
  const handleSelectPartner = useCallback(
    async (partnerUid: string) => {
      if (!myUid || partnerUid === myUid) return;
      setActivePartnerUid(partnerUid);
      setReplyingTo(null);
      setEditingMessage(null);

      const { data } = await supabase.rpc('get_or_create_conversation', {
        p_partner_uid: partnerUid,
      });
      if (data && typeof data === 'object') {
        const conv = mapConversationRow(data as Record<string, unknown>);
        setConversations((prev) => {
          if (prev.some((c) => c.id === conv.id)) return prev;
          return [conv, ...prev];
        });
      }
    },
    [myUid]
  );

  const updateConversationPreview = useCallback(
    async (convId: string, partnerUid: string, type: MessageType, previewText: string) => {
      if (!myUid) return;
      const now = new Date().toISOString();
      await supabase.rpc('get_or_create_conversation', {
        p_partner_uid: partnerUid,
      });
      await supabase
        .from('conversations')
        .update({
          last_message_text: previewText.slice(0, 200),
          last_message_type: type,
          last_message_sender_uid: myUid,
          last_message_at: now,
          updated_at: now,
        })
        .eq('id', convId);
    },
    [myUid]
  );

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
      if (!myUid || !me || !activeConvId) return;
      if (me.isTyping === isTyping && (!isTyping || me.typingConvId === activeConvId)) return;
      const now = new Date().toISOString();
      supabase
        .from('profiles')
        .update({
          is_typing: isTyping,
          typing_conv_id: isTyping ? activeConvId : '',
          typing_at: now,
          last_seen: now,
          updated_at: now,
        })
        .eq('uid', myUid)
        .then(() => undefined);
    },
    [myUid, me, activeConvId]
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
    if (!myUid || !activePartnerUid || !activeConvId) return;
    const msgId = makeSafeId('msg');
    const replyFields = buildReplyFields();
    setReplyingTo(null);
    const now = new Date().toISOString();
    const cleanText = text.slice(0, LIMITS.MESSAGE_TEXT_MAX);

    await supabase.rpc('get_or_create_conversation', {
      p_partner_uid: activePartnerUid,
    });

    const { error } = await supabase.from('messages').insert({
      id: msgId,
      conversation_id: activeConvId,
      sender_uid: myUid,
      recipient_uid: activePartnerUid,
      type: 'text',
      text: cleanText,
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
    await updateConversationPreview(activeConvId, activePartnerUid, 'text', cleanText);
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
    if (!myUid || !activePartnerUid || !activeConvId) return;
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
      const cleanCaption = caption.slice(0, LIMITS.MESSAGE_TEXT_MAX);

      await supabase.rpc('get_or_create_conversation', {
        p_partner_uid: activePartnerUid,
      });

      const { error } = await supabase.from('messages').insert({
        id: msgId,
        conversation_id: activeConvId,
        sender_uid: myUid,
        recipient_uid: activePartnerUid,
        type: 'image',
        text: cleanCaption,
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
      await updateConversationPreview(
        activeConvId,
        activePartnerUid,
        'image',
        cleanCaption || 'ছবি পাঠিয়েছেন'
      );
      if (preferences.soundEnabled) playSentMessageSound();
      scrollToBottom(true);
    } finally {
      setUploadProgress(null);
    }
  };

  const handleSendVoice = async (recording: RecordedVoiceResult) => {
    if (!myUid || !activePartnerUid || !activeConvId) return;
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

      await supabase.rpc('get_or_create_conversation', {
        p_partner_uid: activePartnerUid,
      });

      const { error } = await supabase.from('messages').insert({
        id: msgId,
        conversation_id: activeConvId,
        sender_uid: myUid,
        recipient_uid: activePartnerUid,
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
      await updateConversationPreview(activeConvId, activePartnerUid, 'voice', 'ভয়েস মেসেজ');
      if (preferences.soundEnabled) playSentMessageSound();
      scrollToBottom(true);
    } finally {
      setUploadProgress(null);
    }
  };

  const handleReplyLater = async (msg: ChatMessage) => {
    if (!myUid) return;
    const now = new Date().toISOString();
    const otherUid = msg.senderUid === myUid ? msg.recipientUid : msg.senderUid;
    const convId = msg.conversationId || makeConversationId(myUid, otherUid);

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
    const noteText = 'দেখেছি, একটু পরে উত্তর দিচ্ছি';
    await supabase.from('messages').insert({
      id: noteId,
      conversation_id: convId,
      sender_uid: myUid,
      recipient_uid: otherUid,
      type: 'auto_note',
      text: noteText,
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
    await updateConversationPreview(convId, otherUid, 'auto_note', noteText);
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
    setStatusSheetMode('none');
    const targetMsg = messages.find((m) => m.id === messageId);
    if (targetMsg && myUid) {
      const otherUid =
        targetMsg.senderUid === myUid ? targetMsg.recipientUid : targetMsg.senderUid;
      if (otherUid && otherUid !== activePartnerUid) {
        setActivePartnerUid(otherUid);
      }
    }

    setTimeout(() => {
      const el = document.getElementById(`msg-${messageId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedMsgId(messageId);
        setTimeout(() => setHighlightedMsgId(null), 1600);
      }
    }, 80);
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
    if (!activeConvId) return;
    const { error } = await supabase.rpc('clear_conversation_messages', {
      p_conversation_id: activeConvId,
    });
    if (error) throw new Error('চ্যাট মুছতে সমস্যা হয়েছে।');
    setMessages((prev) => prev.filter((m) => m.conversationId !== activeConvId));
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

  if (!authUser) {
    return (
      <>
        <OfflineIndicator />
        {unauthView === 'landing' ? (
          <LandingPage
            onEnterAuth={(mode) => {
              setAuthInitialMode(mode);
              setUnauthView('auth');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <AuthScreen
            key={authInitialMode}
            initialMode={authInitialMode}
            externalError={authError}
            onClearExternalError={() => setAuthError(null)}
            onBackToLanding={() => {
              setUnauthView('landing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAuthenticated={() => {
              if (authUser) void bootstrapMyProfile(authUser);
            }}
          />
        )}
      </>
    );
  }

  if (!profileChecked || !me || !myUid) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#FAF7F2] dark:bg-[#141615] gap-3 p-6 text-center">
        <p className="text-sm text-[#5C5B55] dark:text-[#A3A198]">
          আপনার প্রোফাইল ও চ্যাট তালিকা লোড হচ্ছে...
        </p>
      </div>
    );
  }

  if (showLandingWhenSignedIn && webrtc.phase === 'idle') {
    return (
      <>
        <OfflineIndicator />
        <LandingPage
          isSignedIn
          onEnterApp={() => setShowLandingWhenSignedIn(false)}
          onEnterAuth={() => setShowLandingWhenSignedIn(false)}
        />
      </>
    );
  }

  const partnerMeta = getAvailabilityMeta(activePartner?.availability);
  const isPartnerTypingHere = Boolean(
    activePartner &&
      activePartner.isTyping &&
      activeConvId &&
      activePartner.typingConvId === activeConvId
  );

  const showNotifPrompt =
    !notifBannerDismissed &&
    !preferences.browserNotificationsEnabled &&
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'default';

  return (
    <div className="h-dvh bg-[#FAF7F2] dark:bg-[#141615] text-[#1C1E1C] dark:text-[#F3F1EB] flex flex-col overflow-hidden">
      <OfflineIndicator />

      {/* Responsive Messenger Shell */}
      <div className="flex-1 min-h-0 mx-auto w-full max-w-6xl lg:py-4 lg:px-4 flex gap-4">
        {/* Left Pane: Conversations & People List */}
        <aside
          className={`${
            activePartner
              ? 'hidden lg:flex'
              : mobileRootTab === 'chats'
              ? 'flex'
              : 'hidden lg:flex'
          } w-full lg:w-[340px] shrink-0 flex-col lg:rounded-3xl bg-white dark:bg-[#1D201E] lg:border border-[#E5DEC9] dark:border-[#2F3431] overflow-hidden shadow-sm`}
        >
          <ConversationSidebar
            me={me}
            myUid={myUid}
            profiles={profiles}
            conversations={conversations}
            messages={messages}
            activePartnerUid={activePartnerUid}
            pendingRepliesCount={pendingReplies.length}
            bengaliNumerals={preferences.bengaliNumerals}
            onSelectPartner={(uid) => void handleSelectPartner(uid)}
            onGoHome={() => {
              handleTypingChange(false);
              setActivePartnerUid(null);
              setMobileRootTab('home');
            }}
            onOpenLanding={() => {
              handleTypingChange(false);
              setShowLandingWhenSignedIn(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onQuickCall={(type, uid) => {
              void handleSelectPartner(uid);
              void webrtc.startCall(type, uid, makeConversationId(myUid, uid));
            }}
            onOpenStatusSheet={() => setStatusSheetMode('status')}
            onOpenPendingSheet={() => setStatusSheetMode('pending')}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </aside>

        {/* Right Pane: Messenger Home View OR Active 1-to-1 Conversation */}
        <main
          className={`${
            activePartner
              ? 'flex'
              : mobileRootTab === 'home'
              ? 'flex'
              : 'hidden lg:flex'
          } flex-1 min-w-0 flex-col bg-white dark:bg-[#1D201E] lg:rounded-3xl lg:border border-[#E5DEC9] dark:border-[#2F3431] overflow-hidden shadow-sm`}
        >
          {activePartner && activeConvId ? (
            <>
              {/* Active Chat Header */}
              <header className="shrink-0 bg-white/95 dark:bg-[#1D201E]/95 backdrop-blur-md border-b border-[#E5DEC9] dark:border-[#2F3431] px-2.5 sm:px-5 h-15 sm:h-16 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      handleTypingChange(false);
                      setActivePartnerUid(null);
                    }}
                    aria-label="হোমে ফিরে যান"
                    title="হোমে ফিরে যান"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>

                  <Avatar
                    name={activePartner.displayName}
                    photoURL={activePartner.photoURL}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-semibold truncate">
                      {activePartner.displayName}
                    </h2>
                    <div className="flex items-center gap-1.5 text-xs truncate">
                      {isPartnerTypingHere ? (
                        <span className="font-medium text-[#0F6E65] dark:text-[#2DD4BF]">
                          লিখছেন...
                        </span>
                      ) : (
                        <>
                          <span className={`font-medium ${partnerMeta.textColor}`}>
                            {partnerMeta.label}
                          </span>
                          {activePartner.backAtText && (
                            <>
                              <span aria-hidden="true" className="text-[#5C5B55] dark:text-[#A3A198]">
                                ·
                              </span>
                              <span className="text-[#5C5B55] dark:text-[#A3A198] truncate">
                                {activePartner.backAtText}
                              </span>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void webrtc.startCall('audio', activePartner.uid, activeConvId)
                    }
                    aria-label="অডিও কল করুন"
                    title="অডিও কল"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/10 transition-colors cursor-pointer"
                  >
                    <Phone className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void webrtc.startCall('video', activePartner.uid, activeConvId)
                    }
                    aria-label="ভিডিও কল করুন"
                    title="ভিডিও কল"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[#0F6E65] dark:text-[#2DD4BF] hover:bg-[#0F6E65]/10 transition-colors cursor-pointer"
                  >
                    <Video className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusSheetMode('status')}
                    aria-label="অবস্থা ও তথ্য"
                    title="অবস্থা ও বাকি উত্তর"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[#5C5B55] dark:text-[#A3A198] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
                  >
                    <SlidersHorizontal className="h-5 w-5" />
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

              {activePartner.availability !== 'available' && (
                <div className="shrink-0 bg-[#FAF7F2] dark:bg-[#141615] border-b border-[#E5DEC9] dark:border-[#2F3431] px-4 py-2 flex items-center gap-2 text-xs text-[#5C5B55] dark:text-[#A3A198]">
                  <Clock className="h-3.5 w-3.5 text-[#C2410C] dark:text-orange-300 shrink-0" />
                  <span className="truncate">
                    <strong className="text-[#1C1E1C] dark:text-[#F3F1EB] font-medium">
                      {activePartner.displayName}
                    </strong>{' '}
                    এখন {partnerMeta.label}
                    {activePartner.backAtText ? ` · ${activePartner.backAtText}` : ''}
                  </span>
                </div>
              )}

              {/* Chat Thread */}
              <div
                ref={scrollContainerRef}
                onScroll={handleChatScroll}
                className="relative flex-1 overflow-y-auto amra-scroll bg-[#FAF7F2] dark:bg-[#141615] px-3 sm:px-6 py-4"
              >
                {!messagesLoaded ? (
                  <div className="h-full flex items-center justify-center">
                    <p className="text-sm text-[#5C5B55] dark:text-[#A3A198]">মেসেজ লোড হচ্ছে...</p>
                  </div>
                ) : activeMessages.length === 0 ? (
                  <div className="h-full flex items-center justify-center p-4">
                    <div className="max-w-xs text-center space-y-2">
                      <p className="text-base font-semibold">কথাবার্তা শুরু করুন</p>
                      <p className="text-sm text-[#5C5B55] dark:text-[#A3A198] leading-relaxed">
                        এখানে কোনো তাড়াহুড়ো নেই। {activePartner.displayName}-কে একটি বার্তা, ছবি বা ভয়েস নোট পাঠাতে পারেন।
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {activeMessages.map((msg, index) => {
                      const prev = activeMessages[index - 1];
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
                            myUid={myUid}
                            senderName={
                              msg.senderUid === myUid
                                ? me.displayName
                                : activePartner.displayName
                            }
                            partnerName={activePartner.displayName}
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

              {/* Bottom Composer */}
              <ChatComposer
                key={`${activeConvId}_${editingMessage?.id ?? 'compose'}`}
                partnerName={activePartner.displayName}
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
            </>
          ) : (
            <MessengerHomeView
              me={me}
              myUid={myUid}
              profiles={profiles}
              conversations={conversations}
              messages={messages}
              pendingRepliesCount={pendingReplies.length}
              bengaliNumerals={preferences.bengaliNumerals}
              copiedInvite={copiedInvite}
              onCopyInvite={() => void handleCopyAppLink()}
              onSelectPartner={(uid) => void handleSelectPartner(uid)}
              onQuickCall={(type, uid) => {
                void handleSelectPartner(uid);
                void webrtc.startCall(type, uid, makeConversationId(myUid, uid));
              }}
              onOpenLanding={() => {
                handleTypingChange(false);
                setShowLandingWhenSignedIn(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenStatusSheet={() => setStatusSheetMode('status')}
              onOpenPendingSheet={() => setStatusSheetMode('pending')}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation when on Home / Chats Root */}
      {!activePartner && (
        <nav
          aria-label="মেসেঞ্জার নেভিগেশন"
          className="lg:hidden shrink-0 h-14 bg-white dark:bg-[#1D201E] border-t border-[#E5DEC9] dark:border-[#2F3431] grid grid-cols-2"
        >
          <button
            type="button"
            onClick={() => setMobileRootTab('home')}
            className={`flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
              mobileRootTab === 'home'
                ? 'text-[#0F6E65] dark:text-[#2DD4BF]'
                : 'text-[#5C5B55] dark:text-[#A3A198]'
            }`}
          >
            <Home className="h-4 w-4" />
            <span>হোম</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileRootTab('chats')}
            className={`flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
              mobileRootTab === 'chats'
                ? 'text-[#0F6E65] dark:text-[#2DD4BF]'
                : 'text-[#5C5B55] dark:text-[#A3A198]'
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            <span>চ্যাট ও সবাই</span>
          </button>
        </nav>
      )}

      {/* Responsive Modal / Bottom Sheet for My Status & Pending Replies */}
      {statusSheetMode !== 'none' && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setStatusSheetMode('none')}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1D201E] border border-[#E5DEC9] dark:border-[#2F3431] shadow-2xl overflow-hidden"
          >
            <div className="pt-3.5 pb-2.5 px-5 flex items-center justify-between border-b border-[#E5DEC9] dark:border-[#2F3431]">
              <span className="text-sm font-semibold">
                {statusSheetMode === 'status' ? 'অবস্থা ও সময়' : 'উত্তর বাকি আছে'}
              </span>
              <button
                type="button"
                onClick={() => setStatusSheetMode('none')}
                aria-label="বন্ধ করুন"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#5C5B55] hover:bg-[#F2ECE1] dark:hover:bg-[#262A27] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto amra-scroll p-5">
              <StatusPanel
                me={me}
                partner={activePartner}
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

      {/* Multi-user WebRTC Call Overlay */}
      <CallOverlay
        phase={webrtc.phase}
        activeCall={webrtc.activeCall}
        partner={webrtc.callPartner}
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
          hasActiveConversation={Boolean(activeConvId)}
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
