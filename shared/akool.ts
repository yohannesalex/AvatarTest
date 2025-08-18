// Akool Avatar Integration Types and Configuration

export interface AkoolConfig {
  clientId: string;
  secret: string;
  baseUrl: string;
}

export interface AkoolStreamResponse {
  sessionId: string;
  streamUrl: string;
  status: 'initializing' | 'ready' | 'streaming' | 'ended';
}

export interface AkoolSpeechRequest {
  sessionId: string;
  text: string;
  voice?: 'british-male' | 'british-female';
  emotion?: 'neutral' | 'friendly' | 'professional';
}

export interface AkoolWebRTCConfig {
  iceServers: RTCIceServer[];
  streamUrl: string;
  sessionId: string;
}

export const AKOOL_CONFIG: AkoolConfig = {
  clientId: 'P2oSphpxl0dUUuatzxarhg==',
  secret: 't6+MMoGxvI1fgatBXIAoUmsSxRrzVi/z',
  baseUrl: 'https://api.akool.com',
};

// Akool API endpoints
export const AKOOL_ENDPOINTS = {
  CREATE_SESSION: '/v1/avatar/session/create',
  START_STREAM: '/v1/avatar/stream/start',
  SEND_MESSAGE: '/v1/avatar/speak',
  END_SESSION: '/v1/avatar/session/end',
  GET_STATUS: '/v1/avatar/session/status',
};

export const getAkoolHeaders = (): Record<string, string> => ({
  'Authorization': `Bearer ${AKOOL_CONFIG.secret}`,
  'Content-Type': 'application/json',
  'X-Client-ID': AKOOL_CONFIG.clientId,
});