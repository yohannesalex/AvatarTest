import { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '@/lib/api';
import flvjs from 'flv.js';
import AgoraRTC, { IRemoteVideoTrack, IRemoteAudioTrack, IAgoraRTCRemoteUser } from 'agora-rtc-sdk-ng';

export interface AkoolAvatarState {
  isInitialized: boolean;
  isStreaming: boolean;
  streamUrl: string | null;
  akoolSessionId: string | null;
  error: string | null;
}

export function useAkoolAvatar() {
  const [state, setState] = useState<AkoolAvatarState>({
    isInitialized: false,
    isStreaming: false,
    streamUrl: null,
    akoolSessionId: null,
    error: null,
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const flvPlayerRef = useRef<flvjs.Player | null>(null);
  const agoraClientRef = useRef<ReturnType<typeof AgoraRTC.createClient> | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null);
  const MAX_RECONNECT_ATTEMPTS = 5;
  const agoraJoinedRef = useRef(false);
  const remoteVideoReceivedRef = useRef(false);
  const remoteVideoTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const initStartedRef = useRef(false);
  const initializingRef = useRef(false);
  const hasAutoSpokenRef = useRef(false);
  const hasAutoGreetedRef = useRef(false);
  const dataStreamRef = useRef<any | null>(null);

  // Forward declaration to solve circular dependency between initializeAvatar and scheduleReconnect
  const initializeAvatarRef = useRef<((force?: boolean) => Promise<void>) | null>(null);

  const destroyPlayer = () => {
    if (flvPlayerRef.current) {
      try { flvPlayerRef.current.destroy(); } catch {}
      flvPlayerRef.current = null;
    }
  };

  const scheduleReconnect = useCallback(async (reason: string) => {
    if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
      setState(prev => ({ ...prev, isStreaming: false, error: `Stream lost (${reason}). Max reconnects reached.` }));
      return;
    }
    const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 8000);
    reconnectAttemptsRef.current += 1;
    console.warn(`[AKOOL] Reconnect triggered due to: ${reason}. Re-initializing in ${delay}ms (attempt ${reconnectAttemptsRef.current})`);
    
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    reconnectTimerRef.current = setTimeout(async () => {
      if (initializeAvatarRef.current) {
        await initializeAvatarRef.current(true);
      }
    }, delay);
  }, []);

  const initFlv = useCallback((url: string, isReconnect: boolean = false) => {
    if (!videoRef.current || !url) return;
    if (!flvjs.isSupported()) {
      console.warn('FLV not supported');
      return;
    }
    try {
      destroyPlayer();
      console.debug('[AKOOL][FLV] init player', { url, isReconnect });
      const player = flvjs.createPlayer(
        { type: 'flv', isLive: true, url },
        {
          enableStashBuffer: false,
          stashInitialSize: 0,
          autoCleanupSourceBuffer: true,
          lazyLoad: false,
          deferLoadAfterSourceOpen: false,
        }
      );
      flvPlayerRef.current = player;
      player.attachMediaElement(videoRef.current);
      player.load();
      const playResult = player.play();
      if (playResult && typeof (playResult as any).catch === 'function') {
        (playResult as Promise<void>).catch((err: any) => {
          console.warn('[AKOOL][FLV] play() blocked / failed (autoplay?)', err);
        });
      }
      if (!isReconnect) reconnectAttemptsRef.current = 0;

      const onError = (type: any, detail: any) => {
        console.warn('[AKOOL][FLV] ERROR', type, detail);
        scheduleReconnect(`error:${type}`);
      };
      const onEnded = () => {
        console.warn('[AKOOL][FLV] LOADING_COMPLETE (ended)');
        scheduleReconnect('ended');
      };
      player.on(flvjs.Events.ERROR, onError);
      player.on(flvjs.Events.LOADING_COMPLETE, onEnded);
    } catch (e) {
      console.warn('FLV init failed', e);
      scheduleReconnect('init-fail');
    }
  }, [scheduleReconnect]);

  const initWhep = useCallback(async (url: string) => {
    try {
      if (!videoRef.current) return;
      console.debug('[WHEP] init', url);
      destroyPlayer();
      if (peerConnection.current) { peerConnection.current.close(); }
      const pc = new RTCPeerConnection();
      peerConnection.current = pc;
      pc.ontrack = (ev) => {
        console.debug('[WHEP] ontrack kind=', ev.track.kind);
        const stream = ev.streams[0];
        if (videoRef.current && stream) {
          videoRef.current.srcObject = stream;
          setState(prev => ({ ...prev, isStreaming: true }));
        }
      };
      pc.oniceconnectionstatechange = () => {
        console.debug('[WHEP] ice state', pc.iceConnectionState);
        if (pc.iceConnectionState === 'failed') {
          setState(prev => ({ ...prev, error: 'WHEP ICE failed', isStreaming: false }));
        }
      };
      pc.addTransceiver('video', { direction: 'recvonly' });
      pc.addTransceiver('audio', { direction: 'recvonly' });
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const resp = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/sdp' }, body: offer.sdp || '' });
      if (!resp.ok) throw new Error('WHEP answer HTTP ' + resp.status);
      const answerSdp = await resp.text();
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
      console.debug('[WHEP] answer applied');
      setState(prev => ({ ...prev, isInitialized: true }));
    } catch (e: any) {
      console.error('[WHEP] init failed', e);
      setState(prev => ({ ...prev, error: 'WHEP init failed' }));
    }
  }, []);

  // Define fallback before initAgora so it can be used there
  const fallbackToDirectStream = useCallback(async (sessionId?: string) => {
    if (!sessionId) return false;
    try {
      console.warn('[AKOOL] Attempting fallback to direct stream (WHEP/FLV)...');
      try { await api.akool.openStream(sessionId); } catch {}
      const detailResp = await api.akool.getDetail(sessionId);
      const detail = await detailResp.json();
      const urls = (detail?.stream_urls || {}) as Record<string, string>;
      const whep = urls.whep || urls.whep_url || urls.client_whep_url;
      const flv = urls.client_pull_stream_url || urls.flv || urls.client_flv_url;

      if (whep && /\/whep\//i.test(whep)) {
        await initWhep(whep);
        return true;
      }
      if (flv) {
        setState(prev => ({ ...prev, isInitialized: true, streamUrl: flv }));
        initFlv(flv);
        return true;
      }
      console.warn('[AKOOL] No suitable direct stream URLs found in detail.');
      return false;
    } catch (e) {
      console.error('[AKOOL] Fallback to direct stream failed', e);
      return false;
    }
  }, [initFlv, initWhep]);

  const sendAkoolChat = useCallback(async (_text: string) => {
    // No-op: data stream sending not supported in this SDK.
    throw new Error('Agora data stream not supported');
  }, []);

  const initAgora = useCallback(async (appId: string, channel: string, token: string, uid: number, akoolSessionId?: string) => {
    try {
      if (agoraJoinedRef.current) {
        console.log('[AGORA] Already joined, skipping init.');
        return;
      }
      console.log('[AGORA] Initializing Agora client...', { appId, channel, uid });
      const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'h264' });
      agoraClientRef.current = client;

      // Fast fallback on decode exceptions
      client.on('exception', (evt: any) => {
        console.warn('[AGORA] exception', evt);
        const code = evt?.code || evt?.reason || evt?.msg;
        if ((code === 1005 || code === 3005) && !remoteVideoReceivedRef.current && akoolSessionId) {
          console.warn('[AGORA] Decode error detected, triggering direct-stream fallback');
          fallbackToDirectStream(akoolSessionId);
        }
      });

      client.on('stream-message', (uid: string | number, message: Uint8Array | string) => {
        try {
          const txt = typeof message === 'string' ? message : new TextDecoder().decode(message);
          console.log('[AGORA] stream-message received from', uid, ':', txt);
        } catch {}
      });

      client.on('user-published', async (user: IAgoraRTCRemoteUser, mediaType: 'audio' | 'video') => {
        console.log(`[AGORA] Event: user-published, User: ${user.uid}, MediaType: ${mediaType}`);
        try {
          await client.subscribe(user, mediaType);
          console.log(`[AGORA] Subscribed to ${mediaType} from user ${user.uid}`);
        } catch (e) {
          console.error(`[AGORA] Failed to subscribe to ${user.uid}`, e);
          return;
        }

        if (mediaType === 'video') {
          if (videoRef.current && user.videoTrack) {
            console.log(`[AGORA] Playing video track for user ${user.uid}`);
            user.videoTrack.play(videoRef.current);
            remoteVideoReceivedRef.current = true;
            if (remoteVideoTimeoutRef.current) {
              clearTimeout(remoteVideoTimeoutRef.current);
              remoteVideoTimeoutRef.current = null;
            }
            setState(prev => ({ ...prev, isStreaming: true, error: null }));
          } else {
            console.warn(`[AGORA] Video track received for ${user.uid}, but videoRef is not available.`);
          }
        }

        if (mediaType === 'audio') {
          if (user.audioTrack) {
            console.log(`[AGORA] Playing audio track for user ${user.uid}`);
            try { (user.audioTrack as any).setVolume?.(100); } catch {}
            user.audioTrack.play();
            // Auto-speak greeting once audio track is first subscribed
            if (!hasAutoGreetedRef.current) {
              hasAutoGreetedRef.current = true;
              const greet = async () => {
                const sid = akoolSessionId!; // non-null after join
                const say = async () => api.akool.speak(sid, "Hello, I'm your virtual assistant. How can I help you today?");
                try {
                  await say();
                } catch (e: any) {
                  console.warn('Akool speak attempt 1 failed', e);
                  await new Promise(r => setTimeout(r, 600));
                  try {
                    await say();
                  } catch (e2: any) {
                    console.warn('Akool speak attempt 2 failed', e2);
                    await new Promise(r => setTimeout(r, 1200));
                    try { await say(); } catch (e3) { console.warn('Akool speak final attempt failed', e3); }
                  }
                }
              };
              greet();
            }
          } else {
            console.warn(`[AGORA] Audio track received for ${user.uid}, but it's not available.`);
          }
        }
      });

      client.on('user-unpublished', (user: IAgoraRTCRemoteUser, mediaType: 'audio' | 'video') => {
        console.log(`[AGORA] Event: user-unpublished, User: ${user.uid}, MediaType: ${mediaType}`);
        if (mediaType === 'video') {
          setState(prev => ({ ...prev, isStreaming: false, error: 'Video stream ended' }));
          if (akoolSessionId) fallbackToDirectStream(akoolSessionId);
        }
      });

      client.on('connection-state-change', (curState, revState, reason) => {
        console.log(`[AGORA] Connection state changed from ${revState} to ${curState}, reason: ${reason}`);
      });

      // Handle token expiry by recreating the session
      client.on('token-privilege-will-expire', () => {
        console.warn('[AGORA] Token will expire soon. Recreating session...');
        setTimeout(async () => {
          try { agoraClientRef.current?.leave(); } catch {}
          agoraJoinedRef.current = false;
          if (initializeAvatarRef.current) initializeAvatarRef.current(true);
        }, 0);
      });
      client.on('token-privilege-did-expire', () => {
        console.warn('[AGORA] Token expired. Recreating session...');
        setTimeout(async () => {
          try { agoraClientRef.current?.leave(); } catch {}
          agoraJoinedRef.current = false;
          if (initializeAvatarRef.current) initializeAvatarRef.current(true);
        }, 0);
      });

      console.log(`[AGORA] Joining channel "${channel}"...`);
      await client.join(appId, channel, token || null, uid || null);
      agoraJoinedRef.current = true;
      console.log(`[AGORA] Successfully joined channel "${channel}" with UID ${uid}`);
      setState(prev => ({ ...prev, isInitialized: true }));

      if (remoteVideoTimeoutRef.current) clearTimeout(remoteVideoTimeoutRef.current);
      console.log(`[AGORA] Setting timeout for video track: 7s`);
      remoteVideoTimeoutRef.current = setTimeout(async () => {
        if (!remoteVideoReceivedRef.current) {
          console.warn('[AGORA] No remote video within timeout. Trying direct stream fallback...');
          const ok = await fallbackToDirectStream(akoolSessionId);
          if (!ok) {
            const errorMsg = 'No remote video track received. The avatar may be offline or experiencing issues.';
            console.error(`[AGORA] ${errorMsg}`);
            setState(prev => ({ ...prev, error: errorMsg, isStreaming: false }));
          }
        }
      }, 7000);

    } catch (e: any) {
      console.error('[AGORA] Agora initialization or join failed:', e);
      setState(prev => ({ ...prev, error: `Agora failed: ${e.message || 'Unknown error'}` }));
    }
  }, [fallbackToDirectStream]);

  const initializeAvatar = useCallback(async (force: boolean = false) => {
    if (!force && initStartedRef.current && state.akoolSessionId) return;
    if (initializingRef.current) return;
    initializingRef.current = true;
    if (!initStartedRef.current) initStartedRef.current = true;
    
    try {
      setState(prev => ({ ...prev, error: null }));
      console.debug('[AKOOL] createSession start');
      const res = await api.akool.createSession();
      const data = await res.json();
      console.debug('[AKOOL] createSession response', data);

      if (!data.success) {
        throw new Error(data.detail || 'Create session failed on backend');
      }
      
      const sessionId = data.session_id;
      if (!sessionId) throw new Error('No session id in response');
      
      const agora = data.agora;
      if (agora?.app_id && agora?.channel) {
        console.debug('[AKOOL] Agora credentials received, proceeding to join.');
        setState(prev => ({ ...prev, akoolSessionId: sessionId, streamUrl: null }));
        await initAgora(agora.app_id, agora.channel, agora.token, agora.uid, sessionId);
        return;
      }

      // If backend already provided a direct stream URL, use it
      const directStream = data.stream_url as string | null;
      setState(prev => ({ ...prev, akoolSessionId: sessionId }));
      if (directStream && /\/whep\//i.test(directStream)) {
        await initWhep(directStream);
        return;
      }
      if (directStream) {
        setState(prev => ({ ...prev, isInitialized: true, streamUrl: directStream, isStreaming: true }));
        initFlv(directStream);
        return;
      }

      // As a last resort, attempt to open and fetch direct stream
      const ok = await fallbackToDirectStream(sessionId);
      if (ok) return;

      throw new Error('No stream URL or Agora credentials available in response');

    } catch (error: any) {
      console.error('Avatar initialization error:', error);
      setState(prev => ({ ...prev, error: error.message || 'Avatar unavailable', isInitialized: true }));
      initializingRef.current = false;
    } finally {
      if (initializingRef.current) initializingRef.current = false;
    }
  }, [state.akoolSessionId, initFlv, initAgora, initWhep, fallbackToDirectStream]);

  // Assign the function to the ref after it's defined.
  initializeAvatarRef.current = initializeAvatar;

  const cleanup = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (remoteVideoTimeoutRef.current) {
      clearTimeout(remoteVideoTimeoutRef.current);
      remoteVideoTimeoutRef.current = null;
    }
    destroyPlayer();
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }
    if (agoraClientRef.current) {
      try { agoraClientRef.current.leave(); } catch {}
      agoraClientRef.current.removeAllListeners();
      agoraClientRef.current = null;
    }
    agoraJoinedRef.current = false;
    remoteVideoReceivedRef.current = false;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    reconnectAttemptsRef.current = 0;
    hasAutoSpokenRef.current = false;
    setState({
      isInitialized: false,
      isStreaming: false,
      streamUrl: null,
      akoolSessionId: null,
      error: null,
    });
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  useEffect(() => {
    if (!initStartedRef.current) {
      initializeAvatar();
    }
  }, [initializeAvatar]);

  useEffect(() => {
    // Try to unlock audio context on first user gesture to avoid autoplay blocks
    const unlock = () => { try { (AgoraRTC as any).resumeAudioContext?.(); } catch {} };
    window.addEventListener('pointerdown', unlock, { once: true } as any);
    window.addEventListener('click', unlock, { once: true } as any);
    return () => {
      window.removeEventListener('pointerdown', unlock as any);
      window.removeEventListener('click', unlock as any);
    };
  }, []);

  // Helper to send speak with text only (ignore any voice hints)
  const sendSpeak = useCallback(async (rawText: string) => {
    if (!state.akoolSessionId) return;
    const text = rawText;
    const say = async () => api.akool.speak(state.akoolSessionId!, text);
    try { await say(); }
    catch (e) {
      console.warn('Akool speak failed', e);
      await new Promise(r => setTimeout(r, 500));
      try { await say(); } catch (e2) { console.warn('Akool speak retry failed', e2); }
    }
  }, [state.akoolSessionId]);

  // Listen for global speak events from UI
  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent).detail || {};
      const text = detail.text as string;
      if (!text) return;
      sendSpeak(text);
    };
    window.addEventListener('akool:speak', handler as EventListener);
    return () => window.removeEventListener('akool:speak', handler as EventListener);
  }, [sendSpeak]);

  return {
    state,
    videoRef,
    initializeAvatar: (opts?: { force?: boolean }) => initializeAvatar(opts?.force),
    cleanup,
    speak: async (text: string) => {
      await sendSpeak(text);
    }
  };
}