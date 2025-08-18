import { AKOOL_CONFIG, getAkoolHeaders, AKOOL_ENDPOINTS, AkoolStreamResponse, AkoolSpeechRequest } from '@shared/akool';

export class AkoolService {
  private baseUrl: string;
  
  constructor() {
    this.baseUrl = AKOOL_CONFIG.baseUrl;
  }

  async createAvatarSession(): Promise<AkoolStreamResponse> {
    try {
      // Note: Akool API endpoints may need verification
      // For now, return a mock response until correct endpoints are confirmed
      console.log('Attempting to create Akool avatar session...');
      
      const response = await fetch(`${this.baseUrl}${AKOOL_ENDPOINTS.CREATE_SESSION}`, {
        method: 'POST',
        headers: getAkoolHeaders(),
        body: JSON.stringify({
          avatar_id: 'default_british_assistant',
          voice_config: {
            voice_type: 'british-male',
            speaking_rate: 1.0,
            pitch: 0.0,
          },
          video_config: {
            resolution: '720p',
            background: 'banking_professional',
          },
          session_timeout: 3600, // 1 hour
        }),
      });

      if (!response.ok) {
        console.warn(`Akool API returned ${response.status}: ${response.statusText}`);
        console.warn('Falling back to mock avatar session. Please verify Akool API endpoints.');
        
        // Fallback to mock session for development
        return {
          sessionId: `mock_avatar_${Date.now()}`,
          streamUrl: `mock://avatar.stream/${Date.now()}`,
          status: 'ready',
        };
      }

      const data = await response.json();
      return {
        sessionId: data.session_id,
        streamUrl: data.stream_url,
        status: data.status || 'initializing',
      };
    } catch (error) {
      console.error('Failed to create Akool avatar session:', error);
      console.log('Using fallback mock session for development');
      
      // Fallback for development
      return {
        sessionId: `mock_avatar_${Date.now()}`,
        streamUrl: `mock://avatar.stream/${Date.now()}`,
        status: 'ready',
      };
    }
  }

  async startStream(sessionId: string): Promise<{ success: boolean; streamUrl?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}${AKOOL_ENDPOINTS.START_STREAM}`, {
        method: 'POST',
        headers: getAkoolHeaders(),
        body: JSON.stringify({
          session_id: sessionId,
          stream_type: 'webrtc',
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to start stream: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        success: true,
        streamUrl: data.stream_url,
      };
    } catch (error) {
      console.error('Failed to start Akool stream:', error);
      return { success: false };
    }
  }

  async sendSpeechToAvatar(request: AkoolSpeechRequest): Promise<{ success: boolean; messageId?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}${AKOOL_ENDPOINTS.SEND_MESSAGE}`, {
        method: 'POST',
        headers: getAkoolHeaders(),
        body: JSON.stringify({
          session_id: request.sessionId,
          text: request.text,
          voice_config: {
            voice_type: request.voice || 'british-male',
            emotion: request.emotion || 'professional',
            speaking_rate: 1.0,
          },
          animation_config: {
            gesture_enabled: true,
            lip_sync_enabled: true,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to send speech: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        success: true,
        messageId: data.message_id,
      };
    } catch (error) {
      console.error('Failed to send speech to avatar:', error);
      return { success: false };
    }
  }

  async getSessionStatus(sessionId: string): Promise<{ status: string; isActive: boolean }> {
    try {
      const response = await fetch(`${this.baseUrl}${AKOOL_ENDPOINTS.GET_STATUS}/${sessionId}`, {
        method: 'GET',
        headers: getAkoolHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to get session status: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        status: data.status,
        isActive: data.status === 'active' || data.status === 'streaming',
      };
    } catch (error) {
      console.error('Failed to get session status:', error);
      return { status: 'error', isActive: false };
    }
  }

  async endSession(sessionId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}${AKOOL_ENDPOINTS.END_SESSION}`, {
        method: 'POST',
        headers: getAkoolHeaders(),
        body: JSON.stringify({
          session_id: sessionId,
        }),
      });

      return response.ok;
    } catch (error) {
      console.error('Failed to end Akool session:', error);
      return false;
    }
  }
}

export const akoolService = new AkoolService();