export type AvailabilityStatus = 'available' | 'busy' | 'sleeping' | 'reply_later';

export type MessageType = 'text' | 'image' | 'voice' | 'auto_note' | 'call_log';

export type DeliveryStatus = 'sent' | 'delivered' | 'seen';

export type CallType = 'audio' | 'video';

export type CallStatus = 'ringing' | 'active' | 'ended' | 'declined' | 'missed';

export type TimestampValue = string | Date | null;

export const LIMITS = {
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 60,
  BACK_AT_MAX: 80,
  PHOTO_URL_MAX: 1500,
  MESSAGE_TEXT_MAX: 4000,
  MEDIA_URL_MAX: 1500,
  REPLY_PREVIEW_MAX: 300,
  WAVEFORM_MAX_SAMPLES: 64,
  VOICE_MAX_SECONDS: 1800,
} as const;

export interface Conversation {
  id: string;
  userA: string;
  userB: string;
  lastMessageText: string;
  lastMessageType: MessageType | 'none';
  lastMessageSenderUid: string;
  lastMessageAt: TimestampValue;
  createdAt: TimestampValue;
  updatedAt: TimestampValue;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  availability: AvailabilityStatus;
  backAtText: string;
  isTyping: boolean;
  typingConvId: string;
  typingAt?: TimestampValue;
  lastSeen: TimestampValue;
  createdAt: TimestampValue;
  updatedAt: TimestampValue;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderUid: string;
  recipientUid: string;
  type: MessageType;
  text: string;
  mediaUrl: string;
  mediaDuration: number;
  waveform: number[];
  replyToId: string;
  replyToSenderUid: string;
  replyToText: string;
  replyToType: MessageType | 'none';
  status: DeliveryStatus;
  deliveredAt?: TimestampValue;
  seenAt?: TimestampValue;
  isEdited: boolean;
  editedAt?: TimestampValue;
  isDeleted: boolean;
  replyLaterFlag: boolean;
  replyLaterBy: string;
  replyLaterResolved: boolean;
  createdAt: TimestampValue;
  updatedAt: TimestampValue;
}

export interface CallSession {
  id: string;
  conversationId: string;
  callerUid: string;
  calleeUid: string;
  type: CallType;
  status: CallStatus;
  offerSdp: string;
  offerType: 'offer' | '';
  answerSdp: string;
  answerType: 'answer' | '';
  durationSeconds: number;
  createdAt: TimestampValue;
  updatedAt: TimestampValue;
  endedAt?: TimestampValue;
}

export interface AppPreferences {
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  browserNotificationsEnabled: boolean;
  bengaliNumerals: boolean;
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: 'light',
  soundEnabled: true,
  browserNotificationsEnabled: false,
  bengaliNumerals: true,
};

export interface AvailabilityInfo {
  value: AvailabilityStatus;
  label: string;
  shortDesc: string;
  dotColor: string;
  textColor: string;
  surfaceColor: string;
}

export const AVAILABILITY_OPTIONS: AvailabilityInfo[] = [
  {
    value: 'available',
    label: 'এখন ফ্রি',
    shortDesc: 'কথা বলার জন্য ফ্রি আছি',
    dotColor: 'bg-emerald-600 dark:bg-emerald-400',
    textColor: 'text-emerald-800 dark:text-emerald-300',
    surfaceColor: 'bg-emerald-500/10 border-emerald-600/20 dark:bg-emerald-400/10 dark:border-emerald-400/20',
  },
  {
    value: 'busy',
    label: 'ব্যস্ত আছি',
    shortDesc: 'কাজে আছি, সময় পেলে দেখব',
    dotColor: 'bg-amber-600 dark:bg-amber-400',
    textColor: 'text-amber-800 dark:text-amber-300',
    surfaceColor: 'bg-amber-500/10 border-amber-600/20 dark:bg-amber-400/10 dark:border-amber-400/20',
  },
  {
    value: 'sleeping',
    label: 'ঘুমাচ্ছি',
    shortDesc: 'বিশ্রামে আছি, জাগলে কথা হবে',
    dotColor: 'bg-indigo-600 dark:bg-indigo-400',
    textColor: 'text-indigo-800 dark:text-indigo-300',
    surfaceColor: 'bg-indigo-500/10 border-indigo-600/20 dark:bg-indigo-400/10 dark:border-indigo-400/20',
  },
  {
    value: 'reply_later',
    label: 'পরে উত্তর দিব',
    shortDesc: 'মেসেজ দেখেছি, গুছিয়ে উত্তর দিচ্ছি',
    dotColor: 'bg-orange-600 dark:bg-orange-400',
    textColor: 'text-orange-800 dark:text-orange-300',
    surfaceColor: 'bg-orange-500/10 border-orange-600/20 dark:bg-orange-400/10 dark:border-orange-400/20',
  },
];

export const BACK_AT_PRESETS = [
  '১৫ মিনিট পর ফিরব',
  '১ ঘণ্টা পর ফিরব',
  'রাত ৮টায় ফিরব',
  'সকালে ফিরব',
];

export function getAvailabilityMeta(status: AvailabilityStatus | undefined): AvailabilityInfo {
  return (
    AVAILABILITY_OPTIONS.find((item) => item.value === status) ?? AVAILABILITY_OPTIONS[0]
  );
}

export function makeConversationId(uid1: string, uid2: string): string {
  return uid1 < uid2 ? `${uid1}__${uid2}` : `${uid2}__${uid1}`;
}

export function mapConversationRow(row: Record<string, unknown>): Conversation {
  return {
    id: String(row.id ?? ''),
    userA: String(row.user_a ?? ''),
    userB: String(row.user_b ?? ''),
    lastMessageText: String(row.last_message_text ?? ''),
    lastMessageType: (row.last_message_type as MessageType | 'none') ?? 'none',
    lastMessageSenderUid: String(row.last_message_sender_uid ?? ''),
    lastMessageAt: (row.last_message_at as string | null) ?? null,
    createdAt: (row.created_at as string | null) ?? null,
    updatedAt: (row.updated_at as string | null) ?? null,
  };
}

export function mapProfileRow(row: Record<string, unknown>): UserProfile {
  return {
    uid: String(row.uid ?? ''),
    displayName: String(row.display_name ?? 'বন্ধু'),
    photoURL: String(row.photo_url ?? ''),
    availability: (row.availability as AvailabilityStatus) ?? 'available',
    backAtText: String(row.back_at_text ?? ''),
    isTyping: Boolean(row.is_typing),
    typingConvId: String(row.typing_conv_id ?? ''),
    typingAt: (row.typing_at as string | null) ?? null,
    lastSeen: (row.last_seen as string | null) ?? null,
    createdAt: (row.created_at as string | null) ?? null,
    updatedAt: (row.updated_at as string | null) ?? null,
  };
}

export function mapMessageRow(row: Record<string, unknown>): ChatMessage {
  return {
    id: String(row.id ?? ''),
    conversationId: String(row.conversation_id ?? ''),
    senderUid: String(row.sender_uid ?? ''),
    recipientUid: String(row.recipient_uid ?? ''),
    type: (row.type as MessageType) ?? 'text',
    text: String(row.text ?? ''),
    mediaUrl: String(row.media_url ?? ''),
    mediaDuration: Number(row.media_duration ?? 0),
    waveform: Array.isArray(row.waveform) ? (row.waveform as number[]) : [],
    replyToId: String(row.reply_to_id ?? ''),
    replyToSenderUid: String(row.reply_to_sender_uid ?? ''),
    replyToText: String(row.reply_to_text ?? ''),
    replyToType: (row.reply_to_type as MessageType | 'none') ?? 'none',
    status: (row.status as DeliveryStatus) ?? 'sent',
    deliveredAt: (row.delivered_at as string | null) ?? null,
    seenAt: (row.seen_at as string | null) ?? null,
    isEdited: Boolean(row.is_edited),
    editedAt: (row.edited_at as string | null) ?? null,
    isDeleted: Boolean(row.is_deleted),
    replyLaterFlag: Boolean(row.reply_later_flag),
    replyLaterBy: String(row.reply_later_by ?? ''),
    replyLaterResolved: Boolean(row.reply_later_resolved),
    createdAt: (row.created_at as string | null) ?? null,
    updatedAt: (row.updated_at as string | null) ?? null,
  };
}

export function mapCallRow(row: Record<string, unknown>): CallSession {
  return {
    id: String(row.id ?? ''),
    conversationId: String(row.conversation_id ?? ''),
    callerUid: String(row.caller_uid ?? ''),
    calleeUid: String(row.callee_uid ?? ''),
    type: (row.type as CallType) ?? 'audio',
    status: (row.status as CallStatus) ?? 'ringing',
    offerSdp: String(row.offer_sdp ?? ''),
    offerType: (row.offer_type as 'offer' | '') ?? '',
    answerSdp: String(row.answer_sdp ?? ''),
    answerType: (row.answer_type as 'answer' | '') ?? '',
    durationSeconds: Number(row.duration_seconds ?? 0),
    createdAt: (row.created_at as string | null) ?? null,
    updatedAt: (row.updated_at as string | null) ?? null,
    endedAt: (row.ended_at as string | null) ?? null,
  };
}
