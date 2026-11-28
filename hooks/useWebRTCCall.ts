'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { getRtcConfiguration } from '@/lib/webrtc-config';
import { formatCallSummaryDurationBn, mapMediaErrorBn } from '@/lib/bengali';
import {
  startIncomingRingtone,
  startOutgoingRingback,
  stopRingtone,
} from '@/lib/sounds';
import {
  makeConversationId,
  mapCallRow,
  type CallSession,
  type CallType,
  type UserProfile,
} from '@/lib/types';

export type CallPhase = 'idle' | 'outgoing' | 'incoming' | 'active';

interface UseWebRTCCallOptions {
  myUid: string | null;
  profiles: Record<string, UserProfile>;
  soundEnabled: boolean;
  bengaliNumerals: boolean;
  onNotifyIncoming?: (callType: CallType, callerName: string) => void;
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function useWebRTCCall({
  myUid,
  profiles,
  soundEnabled,
  bengaliNumerals,
  onNotifyIncoming,
}: UseWebRTCCallOptions) {
  const [phase, setPhase] = useState<CallPhase>('idle');
  const [activeCall, setActiveCall] = useState<CallSession | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [callError, setCallError] = useState<string | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const callChannelRef = useRef<RealtimeChannel | null>(null);
  const candChannelRef = useRef<RealtimeChannel | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const syncPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeCallRef = useRef<CallSession | null>(null);
  const phaseRef = useRef<CallPhase>('idle');
  const durationRef = useRef<number>(0);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const addedCandidateIdsRef = useRef<Set<string>>(new Set());
  const handledIncomingIdsRef = useRef<Set<string>>(new Set());
  const profilesRef = useRef(profiles);

  useEffect(() => {
    profilesRef.current = profiles;
  }, [profiles]);

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const callPartner = useMemo(() => {
    if (!activeCall || !myUid) return null;
    const otherUid =
      activeCall.callerUid === myUid ? activeCall.calleeUid : activeCall.callerUid;
    return profiles[otherUid] ?? null;
  }, [activeCall, myUid, profiles]);

  const cleanupResources = useCallback(() => {
    stopRingtone();
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (syncPollRef.current) {
      clearInterval(syncPollRef.current);
      syncPollRef.current = null;
    }
    if (callChannelRef.current) {
      void supabase.removeChannel(callChannelRef.current);
      callChannelRef.current = null;
    }
    if (candChannelRef.current) {
      void supabase.removeChannel(candChannelRef.current);
      candChannelRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.oniceconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach((track) => track.stop());
      remoteStreamRef.current = null;
    }
    pendingCandidatesRef.current = [];
    addedCandidateIdsRef.current.clear();
    durationRef.current = 0;
    phaseRef.current = 'idle';
    activeCallRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setActiveCall(null);
    setIsMuted(false);
    setIsCameraOff(false);
    setDurationSeconds(0);
    setPhase('idle');
  }, []);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  const postCallLogMessage = useCallback(
    async (call: CallSession, senderUid: string, text: string) => {
      const recipientUid =
        senderUid === call.callerUid ? call.calleeUid : call.callerUid;
      const convId =
        call.conversationId || makeConversationId(call.callerUid, call.calleeUid);
      const msgId = makeSafeId('calllog');
      const now = new Date().toISOString();

      await supabase.rpc('get_or_create_conversation', {
        p_partner_uid: recipientUid,
      });

      await supabase.from('messages').insert({
        id: msgId,
        conversation_id: convId,
        sender_uid: senderUid,
        recipient_uid: recipientUid,
        type: 'call_log',
        text,
        media_url: '',
        media_duration: 0,
        waveform: [],
        reply_to_id: '',
        reply_to_sender_uid: '',
        reply_to_text: '',
        reply_to_type: 'none',
        status: 'sent',
        is_edited: false,
        is_deleted: false,
        reply_later_flag: false,
        reply_later_by: '',
        reply_later_resolved: false,
        created_at: now,
        updated_at: now,
      });

      await supabase
        .from('conversations')
        .update({
          last_message_text: text,
          last_message_type: 'call_log',
          last_message_sender_uid: senderUid,
          last_message_at: now,
          updated_at: now,
        })
        .eq('id', convId);
    },
    []
  );

  const startDurationTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    const startedAt = Date.now();
    durationRef.current = 0;
    setDurationSeconds(0);
    timerRef.current = setInterval(() => {
      const secs = Math.floor((Date.now() - startedAt) / 1000);
      durationRef.current = secs;
      setDurationSeconds(secs);
    }, 1000);
  }, []);

  const flushPendingCandidates = useCallback(async (pc: RTCPeerConnection) => {
    if (!pc.remoteDescription) return;
    const queued = [...pendingCandidatesRef.current];
    pendingCandidatesRef.current = [];
    for (const cand of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch {
        // Ignore stale candidate failures
      }
    }
  }, []);

  const setupPeerConnection = useCallback((stream: MediaStream): RTCPeerConnection => {
    const pc = new RTCPeerConnection(getRtcConfiguration());
    pcRef.current = pc;

    stream.getTracks().forEach((track) => {
      pc.addTrack(track, stream);
    });

    const remote = new MediaStream();
    remoteStreamRef.current = remote;
    setRemoteStream(remote);

    pc.ontrack = (event) => {
      const incomingTracks =
        event.streams && event.streams[0]
          ? event.streams[0].getTracks()
          : event.track
          ? [event.track]
          : [];

      let added = false;
      incomingTracks.forEach((track) => {
        if (!remote.getTracks().some((t) => t.id === track.id)) {
          remote.addTrack(track);
          added = true;
        }
      });

      if (added || incomingTracks.length > 0) {
        setRemoteStream(new MediaStream(remote.getTracks()));
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'failed') {
        setCallError(
          'কলের অডিও/ভিডিও সংযোগ স্থাপন করা যায়নি। দুইজন ভিন্ন মোবাইল নেটওয়ার্কে থাকলে সেটিংস থেকে TURN সার্ভার যোগ করুন।'
        );
      }
    };

    return pc;
  }, []);

  // Listen for incoming ringing calls from ANY user
  useEffect(() => {
    if (!myUid) return;

    const handleIncomingRow = (row: Record<string, unknown>) => {
      const call = mapCallRow(row);
      if (call.status !== 'ringing') {
        if (
          (call.status === 'ended' || call.status === 'declined' || call.status === 'missed') &&
          phaseRef.current === 'incoming' &&
          activeCallRef.current?.id === call.id
        ) {
          cleanupResources();
        }
        return;
      }

      const createdMs = call.createdAt ? new Date(call.createdAt).getTime() : Date.now();
      if (Date.now() - createdMs > 120_000) return;

      if (!activeCallRef.current && !handledIncomingIdsRef.current.has(call.id)) {
        handledIncomingIdsRef.current.add(call.id);
        activeCallRef.current = call;
        phaseRef.current = 'incoming';
        setActiveCall(call);
        setPhase('incoming');
        if (soundEnabled) {
          startIncomingRingtone();
        }
        const callerName = profilesRef.current[call.callerUid]?.displayName || 'বন্ধু';
        onNotifyIncoming?.(call.type, callerName);
      }
    };

    const fetchRinging = () => {
      supabase
        .from('calls')
        .select('*')
        .eq('callee_uid', myUid)
        .eq('status', 'ringing')
        .order('created_at', { ascending: false })
        .limit(1)
        .then(({ data }) => {
          if (data && data[0]) {
            handleIncomingRow(data[0] as Record<string, unknown>);
          }
        });
    };

    const incomingChannel = supabase
      .channel(`amra-incoming-calls-${myUid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'calls',
          filter: `callee_uid=eq.${myUid}`,
        },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            handleIncomingRow(payload.new as Record<string, unknown>);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          fetchRinging();
        }
      });

    return () => {
      void supabase.removeChannel(incomingChannel);
    };
  }, [myUid, soundEnabled, cleanupResources, onNotifyIncoming]);

  const processCallRowUpdate = useCallback(
    async (row: Record<string, unknown>, pc?: RTCPeerConnection) => {
      const data = mapCallRow(row);
      activeCallRef.current = data;
      setActiveCall(data);

      if (data.status === 'active') {
        stopRingtone();
        if (pc && data.answerSdp && !pc.currentRemoteDescription) {
          try {
            await pc.setRemoteDescription({
              type: 'answer',
              sdp: data.answerSdp,
            });
            await flushPendingCandidates(pc);
          } catch {
            // Ignore duplicate SDP state errors
          }
        }
        setPhase((prev) => {
          if (prev !== 'active') {
            startDurationTimer();
          }
          phaseRef.current = 'active';
          return 'active';
        });
      } else if (
        data.status === 'ended' ||
        data.status === 'declined' ||
        data.status === 'missed'
      ) {
        cleanupResources();
      }
    },
    [cleanupResources, flushPendingCandidates, startDurationTimer]
  );

  const attachCallDocListener = useCallback(
    (callId: string, pc?: RTCPeerConnection) => {
      if (callChannelRef.current) {
        void supabase.removeChannel(callChannelRef.current);
      }
      if (syncPollRef.current) {
        clearInterval(syncPollRef.current);
      }

      const fetchCallRow = () => {
        supabase
          .from('calls')
          .select('*')
          .eq('id', callId)
          .maybeSingle()
          .then(({ data }) => {
            if (data) {
              void processCallRowUpdate(data as Record<string, unknown>, pc);
            }
          });
      };

      const channel = supabase
        .channel(`amra-call-doc-${callId}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'calls',
            filter: `id=eq.${callId}`,
          },
          (payload) => {
            if (payload.new && typeof payload.new === 'object') {
              void processCallRowUpdate(payload.new as Record<string, unknown>, pc);
            }
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            fetchCallRow();
          }
        });

      callChannelRef.current = channel;

      syncPollRef.current = setInterval(() => {
        if (phaseRef.current === 'idle') return;
        fetchCallRow();
      }, 2500);
    },
    [processCallRowUpdate]
  );

  const attachCandidatesListener = useCallback(
    (callId: string, expectedKind: 'offer' | 'answer', pc: RTCPeerConnection) => {
      if (candChannelRef.current) {
        void supabase.removeChannel(candChannelRef.current);
      }

      const processRow = async (row: Record<string, unknown>) => {
        if (row.kind !== expectedKind) return;
        const candId = String(row.id ?? '');
        if (!candId || addedCandidateIdsRef.current.has(candId)) return;
        addedCandidateIdsRef.current.add(candId);

        const cand: RTCIceCandidateInit = {
          candidate: String(row.candidate ?? ''),
          sdpMid: row.sdp_mid ? String(row.sdp_mid) : undefined,
          sdpMLineIndex: Number(row.sdp_mline_index ?? 0),
        };

        if (pc.remoteDescription) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } catch {
            // Ignore late candidate
          }
        } else {
          pendingCandidatesRef.current.push(cand);
        }
      };

      const fetchExistingCandidates = () => {
        supabase
          .from('call_candidates')
          .select('*')
          .eq('call_id', callId)
          .eq('kind', expectedKind)
          .order('created_at', { ascending: true })
          .then(({ data }) => {
            data?.forEach((row) => {
              void processRow(row as Record<string, unknown>);
            });
          });
      };

      const channel = supabase
        .channel(`amra-call-cands-${callId}-${expectedKind}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'call_candidates',
            filter: `call_id=eq.${callId}`,
          },
          (payload) => {
            if (payload.new && typeof payload.new === 'object') {
              void processRow(payload.new as Record<string, unknown>);
            }
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            fetchExistingCandidates();
          }
        });

      candChannelRef.current = channel;

      const candPoll = setInterval(() => {
        if (
          phaseRef.current === 'idle' ||
          pcRef.current !== pc ||
          pc.iceConnectionState === 'connected' ||
          pc.iceConnectionState === 'completed'
        ) {
          clearInterval(candPoll);
          return;
        }
        fetchExistingCandidates();
      }, 2000);
    },
    []
  );

  const startCall = useCallback(
    async (type: CallType, calleeUid: string, conversationId?: string) => {
      if (!myUid || !calleeUid || myUid === calleeUid || activeCallRef.current) return;
      setCallError(null);

      const convId = conversationId || makeConversationId(myUid, calleeUid);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: type === 'video' ? { facingMode: 'user' } : false,
        });
        localStreamRef.current = stream;
        setLocalStream(stream);
        setFacingMode('user');
        setIsCameraOff(false);
        setIsMuted(false);

        const pc = setupPeerConnection(stream);
        const callId = makeSafeId('call');

        let callRowInserted = false;
        const bufferedLocalCandidates: RTCIceCandidate[] = [];

        const uploadLocalCandidate = async (candidate: RTCIceCandidate) => {
          const candId = makeSafeId('ice');
          try {
            await supabase.from('call_candidates').insert({
              id: candId,
              call_id: callId,
              kind: 'offer',
              sender_uid: myUid,
              caller_uid: myUid,
              callee_uid: calleeUid,
              candidate: candidate.candidate,
              sdp_mid: candidate.sdpMid || '',
              sdp_mline_index: candidate.sdpMLineIndex ?? 0,
            });
          } catch {
            // Ignore candidate write failure if call ended
          }
        };

        pc.onicecandidate = (event) => {
          if (!event.candidate) return;
          if (!callRowInserted) {
            bufferedLocalCandidates.push(event.candidate);
            return;
          }
          void uploadLocalCandidate(event.candidate);
        };

        const offer = await pc.createOffer();

        const now = new Date().toISOString();
        const { data: insertedCall, error: insertError } = await supabase
          .from('calls')
          .insert({
            id: callId,
            conversation_id: convId,
            caller_uid: myUid,
            callee_uid: calleeUid,
            type,
            status: 'ringing',
            offer_sdp: offer.sdp || '',
            offer_type: 'offer',
            answer_sdp: '',
            answer_type: '',
            duration_seconds: 0,
            created_at: now,
            updated_at: now,
          })
          .select('*')
          .single();

        if (insertError) {
          cleanupResources();
          setCallError('কল শুরু করা যায়নি। দয়া করে আবার চেষ্টা করুন।');
          return;
        }

        callRowInserted = true;

        if (insertedCall) {
          const mapped = mapCallRow(insertedCall as Record<string, unknown>);
          activeCallRef.current = mapped;
          setActiveCall(mapped);
        }

        phaseRef.current = 'outgoing';
        setPhase('outgoing');
        if (soundEnabled) {
          startOutgoingRingback();
        }

        attachCallDocListener(callId, pc);
        attachCandidatesListener(callId, 'answer', pc);

        await pc.setLocalDescription(offer);

        if (bufferedLocalCandidates.length > 0) {
          const toFlush = [...bufferedLocalCandidates];
          bufferedLocalCandidates.length = 0;
          toFlush.forEach((c) => void uploadLocalCandidate(c));
        }
      } catch (err) {
        cleanupResources();
        setCallError(mapMediaErrorBn(err));
      }
    },
    [
      myUid,
      soundEnabled,
      setupPeerConnection,
      cleanupResources,
      attachCallDocListener,
      attachCandidatesListener,
    ]
  );

  const acceptCall = useCallback(async () => {
    const call = activeCallRef.current;
    if (!call || !myUid) return;
    setCallError(null);
    stopRingtone();

    phaseRef.current = 'active';
    setPhase('active');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: call.type === 'video' ? { facingMode: 'user' } : false,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      setFacingMode('user');
      setIsCameraOff(false);
      setIsMuted(false);

      const pc = setupPeerConnection(stream);

      pc.onicecandidate = async (event) => {
        if (!event.candidate) return;
        const candId = makeSafeId('ice');
        try {
          await supabase.from('call_candidates').insert({
            id: candId,
            call_id: call.id,
            kind: 'answer',
            sender_uid: myUid,
            caller_uid: call.callerUid,
            callee_uid: call.calleeUid,
            candidate: event.candidate.candidate,
            sdp_mid: event.candidate.sdpMid || '',
            sdp_mline_index: event.candidate.sdpMLineIndex ?? 0,
          });
        } catch {
          // Ignore if call ended
        }
      };

      await pc.setRemoteDescription({
        type: 'offer',
        sdp: call.offerSdp,
      });

      attachCandidatesListener(call.id, 'offer', pc);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      const now = new Date().toISOString();
      const updatedLocalCall: CallSession = {
        ...call,
        status: 'active',
        answerSdp: answer.sdp || '',
        answerType: 'answer',
        updatedAt: now,
      };
      activeCallRef.current = updatedLocalCall;
      setActiveCall(updatedLocalCall);

      const { error: updateErr } = await supabase
        .from('calls')
        .update({
          status: 'active',
          answer_sdp: answer.sdp || '',
          answer_type: 'answer',
          updated_at: now,
        })
        .eq('id', call.id);

      if (updateErr) {
        cleanupResources();
        setCallError('কল গ্রহণ করতে সমস্যা হয়েছে।');
        return;
      }

      attachCallDocListener(call.id, pc);
      startDurationTimer();
    } catch (err) {
      cleanupResources();
      setCallError(mapMediaErrorBn(err));
    }
  }, [
    myUid,
    setupPeerConnection,
    cleanupResources,
    attachCallDocListener,
    attachCandidatesListener,
    startDurationTimer,
  ]);

  const declineCall = useCallback(async () => {
    const call = activeCallRef.current;
    if (!call || !myUid) {
      cleanupResources();
      return;
    }
    const callId = call.id;
    const callTypeLabel = call.type === 'video' ? 'ভিডিও কল' : 'অডিও কল';
    cleanupResources();

    const now = new Date().toISOString();
    await supabase
      .from('calls')
      .update({
        status: 'declined',
        duration_seconds: 0,
        ended_at: now,
        updated_at: now,
      })
      .eq('id', callId);
    await postCallLogMessage(call, myUid, `${callTypeLabel} বাতিল করা হয়েছে`);
  }, [myUid, cleanupResources, postCallLogMessage]);

  const endCall = useCallback(async () => {
    const call = activeCallRef.current;
    if (!call || !myUid) {
      cleanupResources();
      return;
    }
    const callId = call.id;
    const wasRinging = call.status === 'ringing';
    const callTypeLabel = call.type === 'video' ? 'ভিডিও কল' : 'অডিও কল';
    const finalDuration = durationRef.current;

    cleanupResources();

    try {
      const now = new Date().toISOString();
      await supabase
        .from('calls')
        .update({
          status: wasRinging ? 'missed' : 'ended',
          duration_seconds: wasRinging ? 0 : finalDuration,
          ended_at: now,
          updated_at: now,
        })
        .eq('id', callId);

      const logText = wasRinging
        ? `মিসড ${callTypeLabel}`
        : `${callTypeLabel} · ${formatCallSummaryDurationBn(finalDuration, bengaliNumerals)}`;
      await postCallLogMessage(call, call.callerUid, logText);
    } catch {
      // Ignore if peer already terminated call simultaneously
    }
  }, [myUid, bengaliNumerals, cleanupResources, postCallLogMessage]);

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const nextMuted = !isMuted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setIsMuted(nextMuted);
  }, [isMuted]);

  const toggleCamera = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const nextOff = !isCameraOff;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = !nextOff;
    });
    setIsCameraOff(nextOff);
  }, [isCameraOff]);

  const switchCamera = useCallback(async () => {
    const stream = localStreamRef.current;
    const pc = pcRef.current;
    if (!stream || !pc) return;

    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextMode } },
      });
      const newVideoTrack = newStream.getVideoTracks()[0];
      if (!newVideoTrack) return;

      const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) {
        await sender.replaceTrack(newVideoTrack);
      }

      stream.getVideoTracks().forEach((oldTrack) => {
        oldTrack.stop();
        stream.removeTrack(oldTrack);
      });
      stream.addTrack(newVideoTrack);
      newVideoTrack.enabled = !isCameraOff;

      setLocalStream(new MediaStream(stream.getTracks()));
      setFacingMode(nextMode);
    } catch (err) {
      setCallError(mapMediaErrorBn(err));
    }
  }, [facingMode, isCameraOff]);

  const toggleSpeaker = useCallback(() => {
    setIsSpeakerOn((prev) => !prev);
  }, []);

  return {
    phase,
    activeCall,
    callPartner,
    localStream,
    remoteStream,
    isMuted,
    isCameraOff,
    isSpeakerOn,
    durationSeconds,
    callError,
    clearCallError: () => setCallError(null),
    startCall,
    acceptCall,
    declineCall,
    endCall,
    toggleMute,
    toggleCamera,
    switchCamera,
    toggleSpeaker,
  };
}
