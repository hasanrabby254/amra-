'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { getRtcConfiguration } from '@/lib/webrtc-config';
import { formatCallSummaryDurationBn, mapMediaErrorBn } from '@/lib/bengali';
import {
  startIncomingRingtone,
  startOutgoingRingback,
  stopRingtone,
} from '@/lib/sounds';
import { mapCallRow, type CallSession, type CallType, type UserProfile } from '@/lib/types';

export type CallPhase = 'idle' | 'outgoing' | 'incoming' | 'active';

interface UseWebRTCCallOptions {
  myUid: string | null;
  partner: UserProfile | null;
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
  partner,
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
  const activeCallRef = useRef<CallSession | null>(null);
  const durationRef = useRef<number>(0);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const addedCandidateIdsRef = useRef<Set<string>>(new Set());
  const handledIncomingIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  const cleanupResources = useCallback(() => {
    stopRingtone();
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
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

  const postCallLogMessage = useCallback(async (senderUid: string, text: string) => {
    const msgId = makeSafeId('calllog');
    const now = new Date().toISOString();
    await supabase.from('messages').insert({
      id: msgId,
      sender_uid: senderUid,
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
  }, []);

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
      event.streams[0]?.getTracks().forEach((track) => {
        remote.addTrack(track);
      });
      setRemoteStream(new MediaStream(remote.getTracks()));
    };

    return pc;
  }, []);

  // Listen for incoming ringing calls for the current user
  useEffect(() => {
    if (!myUid) return;

    const handleIncomingRow = (row: Record<string, unknown>) => {
      const call = mapCallRow(row);
      if (call.status !== 'ringing') {
        if (
          activeCallRef.current &&
          activeCallRef.current.id === call.id &&
          activeCallRef.current.calleeUid === myUid &&
          activeCallRef.current.status === 'ringing'
        ) {
          cleanupResources();
        }
        return;
      }

      const createdMs = call.createdAt ? new Date(call.createdAt).getTime() : Date.now();
      if (Date.now() - createdMs > 120_000) return;

      if (!activeCallRef.current && !handledIncomingIdsRef.current.has(call.id)) {
        handledIncomingIdsRef.current.add(call.id);
        setActiveCall(call);
        setPhase('incoming');
        if (soundEnabled) {
          startIncomingRingtone();
        }
        onNotifyIncoming?.(call.type, partner?.displayName || 'বন্ধু');
      }
    };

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
      .subscribe();

    return () => {
      void supabase.removeChannel(incomingChannel);
    };
  }, [myUid, partner?.displayName, soundEnabled, cleanupResources, onNotifyIncoming]);

  const attachCallDocListener = useCallback(
    (callId: string, pc?: RTCPeerConnection) => {
      if (callChannelRef.current) {
        void supabase.removeChannel(callChannelRef.current);
      }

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
          async (payload) => {
            if (!payload.new || typeof payload.new !== 'object') return;
            const data = mapCallRow(payload.new as Record<string, unknown>);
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
                return 'active';
              });
            } else if (
              data.status === 'ended' ||
              data.status === 'declined' ||
              data.status === 'missed'
            ) {
              cleanupResources();
            }
          }
        )
        .subscribe();

      callChannelRef.current = channel;
    },
    [cleanupResources, flushPendingCandidates, startDurationTimer]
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

      supabase
        .from('call_candidates')
        .select('*')
        .eq('call_id', callId)
        .eq('kind', expectedKind)
        .then(({ data }) => {
          data?.forEach((row) => {
            void processRow(row as Record<string, unknown>);
          });
        });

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
        .subscribe();

      candChannelRef.current = channel;
    },
    []
  );

  const partnerUid = partner?.uid ?? null;

  const startCall = useCallback(
    async (type: CallType) => {
      if (!myUid || !partnerUid || activeCallRef.current) return;
      setCallError(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: type === 'video' ? { facingMode: 'user' } : false,
        });
        localStreamRef.current = stream;
        setLocalStream(stream);
        setFacingMode('user');
        setIsCameraOff(false);
        setIsMuted(false);

        const pc = setupPeerConnection(stream);
        const callId = makeSafeId('call');

        pc.onicecandidate = async (event) => {
          if (!event.candidate) return;
          const candId = makeSafeId('ice');
          try {
            await supabase.from('call_candidates').insert({
              id: candId,
              call_id: callId,
              kind: 'offer',
              sender_uid: myUid,
              caller_uid: myUid,
              callee_uid: partnerUid,
              candidate: event.candidate.candidate,
              sdp_mid: event.candidate.sdpMid || '',
              sdp_mline_index: event.candidate.sdpMLineIndex ?? 0,
            });
          } catch {
            // Ignore candidate write failure if call ended
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        const now = new Date().toISOString();
        const { data: insertedCall, error: insertError } = await supabase
          .from('calls')
          .insert({
            id: callId,
            caller_uid: myUid,
            callee_uid: partnerUid,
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

        if (insertedCall) {
          setActiveCall(mapCallRow(insertedCall as Record<string, unknown>));
        }

        setPhase('outgoing');
        if (soundEnabled) {
          startOutgoingRingback();
        }

        attachCallDocListener(callId, pc);
        attachCandidatesListener(callId, 'answer', pc);
      } catch (err) {
        cleanupResources();
        setCallError(mapMediaErrorBn(err));
      }
    },
    [
      myUid,
      partnerUid,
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

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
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

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      const { error: updateErr } = await supabase
        .from('calls')
        .update({
          status: 'active',
          answer_sdp: answer.sdp || '',
          answer_type: 'answer',
          updated_at: new Date().toISOString(),
        })
        .eq('id', call.id);

      if (updateErr) {
        cleanupResources();
        setCallError('কল গ্রহণ করতে সমস্যা হয়েছে।');
        return;
      }

      attachCallDocListener(call.id, pc);
      attachCandidatesListener(call.id, 'offer', pc);

      setPhase('active');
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
    await postCallLogMessage(myUid, `${callTypeLabel} বাতিল করা হয়েছে`);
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
      await postCallLogMessage(call.callerUid, logText);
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
