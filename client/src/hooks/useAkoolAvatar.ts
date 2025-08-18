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
      console.log('Initializing Akool avatar...');

      // For now, simulate avatar initialization since Akool API endpoints need verification
      // This provides a working interface while you configure the correct Akool endpoints
      setTimeout(() => {
        setState(prev => ({
          ...prev,
          isInitialized: true,
          isStreaming: true,
          streamUrl: 'mock://avatar.stream',
          akoolSessionId: `mock_${Date.now()}`,
        }));
      }, 1000);

      // Uncomment when Akool API endpoints are verified:
      /*
      const response = await apiRequest('POST', '/api/avatar/create-session', {});
      const data = await response.json();

      if (data.success) {
        setState(prev => ({
          ...prev,
          isInitialized: true,
          streamUrl: data.streamUrl,
          akoolSessionId: data.akoolSessionId,
        }));

        if (data.streamUrl && !data.streamUrl.startsWith('mock://')) {
          await setupWebRTCConnection(data.streamUrl);
        }
      } else {
        throw new Error(data.message || 'Failed to initialize avatar');
      }
      */
    } catch (error: any) {
      console.error('Avatar initialization error:', error);
      setState(prev => ({
        ...prev,
        error: error.message || 'Avatar connection unavailable - using text mode',
        isInitialized: true, // Still allow text-based interaction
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