import { useState, useEffect, useRef, useCallback } from 'react';
import { apiRequest } from '@/lib/queryClient';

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

  const initializeAvatar = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, error: null }));

      // Create Akool avatar session
      const response = await apiRequest('POST', '/api/avatar/create-session', {});
      const data = await response.json();

      if (data.success) {
        setState(prev => ({
          ...prev,
          isInitialized: true,
          streamUrl: data.streamUrl,
          akoolSessionId: data.akoolSessionId,
        }));

        // Initialize WebRTC connection for avatar stream
        if (data.streamUrl) {
          await setupWebRTCConnection(data.streamUrl);
        }
      } else {
        throw new Error(data.message || 'Failed to initialize avatar');
      }
    } catch (error: any) {
      console.error('Avatar initialization error:', error);
      setState(prev => ({
        ...prev,
        error: error.message || 'Failed to initialize avatar',
        isInitialized: false,
      }));
    }
  }, []);

  const setupWebRTCConnection = useCallback(async (streamUrl: string) => {
    try {
      // Create RTCPeerConnection with STUN servers for better connectivity
      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ],
      });

      peerConnection.current = pc;

      // Handle incoming stream from Akool avatar
      pc.ontrack = (event) => {
        console.log('Received avatar stream:', event);
        if (videoRef.current && event.streams[0]) {
          videoRef.current.srcObject = event.streams[0];
          setState(prev => ({ ...prev, isStreaming: true }));
        }
      };

      pc.oniceconnectionstatechange = () => {
        console.log('ICE connection state:', pc.iceConnectionState);
        if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
          setState(prev => ({ ...prev, isStreaming: true }));
        } else if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
          setState(prev => ({ ...prev, isStreaming: false }));
        }
      };

      // Create offer and handle signaling
      // Note: This is a simplified WebRTC setup - in production, you'd need proper signaling
      // through the Akool API for SDP exchange
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // For now, we'll use a placeholder since Akool's exact WebRTC signaling isn't documented
      console.log('WebRTC offer created for Akool stream:', offer);
      
    } catch (error) {
      console.error('WebRTC setup error:', error);
      setState(prev => ({
        ...prev,
        error: 'Failed to establish video connection',
      }));
    }
  }, []);

  const cleanup = useCallback(() => {
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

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

  return {
    state,
    videoRef,
    initializeAvatar,
    cleanup,
  };
}