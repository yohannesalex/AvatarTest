import { AKOOL_CONFIG, fetchAkoolToken, getAkoolHeaders, AKOOL_ENDPOINTS, AkoolStreamResponse, AkoolSpeechRequest } from '@shared/akool';

export class AkoolService {
  private baseUrl: string;
  private token: string | null = null;
  
  constructor() {
    this.baseUrl = AKOOL_CONFIG.baseUrl;
  }
  /**
   * Fetches and caches an Akool API token.
   */
  private async initializeToken(): Promise<void> {
    if (!this.token) {
      if (process.env.AKOOL_OFFLINE === 'true') {
        this.token = 'MOCK_TOKEN';
        return;
      }
      this.token = await fetchAkoolToken();
    }
  }

  async createAvatarSession(): Promise<AkoolStreamResponse> {
    try {
      console.log('Attempting to create Akool avatar session...');
      await this.initializeToken();

      const response = await fetch(`${this.baseUrl}${AKOOL_ENDPOINTS.CREATE_SESSION}`, {
        method: 'POST',
        headers: getAkoolHeaders(this.token!),
        body: JSON.stringify({
          avatar_id: 'Kai_1080P_back',
        }),
      });

      const raw = await response.text();
      let data: any = {};
      try { data = JSON.parse(raw); } catch { console.warn('Akool create-session non-JSON response:', raw); }

      if (!response.ok) {
        throw new Error(`Akool create-session ${response.status} ${response.statusText} :: ${raw}`);
      }

      // Flexible extraction of fields (handle multiple possible shapes)
      const root = data.data || data;
      const sessionId = root.session_id || root._id || root.id || root.sessionId;
      const streamUrl = root.stream_url || root.streamUrl || root.stream_urls?.client_pull_stream_url || root.stream_urls?.client_chat_room_url;
      const status = root.status || 'initializing';

      if (!sessionId) {
        console.error('Akool create-session response missing session id. Raw:', raw);
        throw new Error('Akool response missing session id');
      }

      console.log(`Akool session created: ${sessionId} status=${status} streamUrl=${streamUrl || 'n/a'}`);

      return { sessionId, streamUrl, status };
    } catch (error) {
      console.error('Failed to create Akool avatar session:', error);
      throw error;
    }
  }

  async startStream(sessionId: string): Promise<{ success: boolean; streamUrl?: string }> {
    try {
      await this.initializeToken();
      // Attempt to start stream - send multiple key variants for compatibility
      const response = await fetch(`${this.baseUrl}${AKOOL_ENDPOINTS.START_STREAM}`, {
        method: 'POST',
        headers: getAkoolHeaders(this.token!),
        body: JSON.stringify({
          session_id: sessionId,
          id: sessionId,
          stream_type: 'webrtc',
        }),
      });

      const raw = await response.text();
      let data: any = {};
      try { data = JSON.parse(raw); } catch {}

      if (!response.ok) {
        console.warn('Akool start-stream failed', response.status, raw);
        return { success: false };
      }

      const root = data.data || data;
      const streamUrl = root.stream_url || root.streamUrl || root.stream_urls?.client_pull_stream_url || root.stream_urls?.client_chat_room_url;

      if (!streamUrl) {
        console.warn('Akool start-stream: no streamUrl in response, raw:', raw);
      } else {
        console.log('Akool stream started:', streamUrl);
      }

      return { success: true, streamUrl };
    } catch (error) {
      console.error('Failed to start Akool stream:', error);
      return { success: false };
    }
  }

  async sendSpeechToAvatar(request: AkoolSpeechRequest): Promise<{ success: boolean; messageId?: string }> {
    try {
      await this.initializeToken();
      const response = await fetch(`${this.baseUrl}${AKOOL_ENDPOINTS.SEND_MESSAGE}`, {
        method: 'POST',
        headers: getAkoolHeaders(this.token!),
        body: JSON.stringify({
          session_id: request.sessionId,
          id: request.sessionId,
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

      const raw = await response.text();
      let data: any = {};
      try { data = JSON.parse(raw); } catch {}

      if (!response.ok) {
        console.error('Akool send message failed', response.status, raw);
        return { success: false };
      }

      const root = data.data || data;
      const messageId = root.message_id || root.id;
      return { success: true, messageId };
    } catch (error) {
      console.error('Failed to send speech to avatar:', error);
      return { success: false };
    }
  }

  async getSessionStatus(sessionId: string): Promise<{ status: string; isActive: boolean }> {
    try {
      await this.initializeToken();
      // Use query param style (preferred) fallback if previously used path style
      const url = `${this.baseUrl}${AKOOL_ENDPOINTS.GET_STATUS}?id=${encodeURIComponent(sessionId)}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: getAkoolHeaders(this.token!),
      });

      const raw = await response.text();
      let data: any = {};
      try { data = JSON.parse(raw); } catch {}

      if (!response.ok) {
        console.error('Akool get status failed', response.status, raw);
        return { status: 'error', isActive: false };
      }

      const root = data.data || data;
      const status = root.status || 'unknown';
      return { status, isActive: ['active', 'streaming'].includes(status) };
    } catch (error) {
      console.error('Failed to get session status:', error);
      return { status: 'error', isActive: false };
    }
  }

  async endSession(sessionId: string): Promise<boolean> {
    try {
      await this.initializeToken();
      const response = await fetch(`${this.baseUrl}${AKOOL_ENDPOINTS.END_SESSION}`, {
        method: 'POST',
        headers: getAkoolHeaders(this.token!),
        body: JSON.stringify({ session_id: sessionId, id: sessionId }),
      });

      if (!response.ok) {
        console.warn('Akool end session failed', response.status);
      }
      return response.ok;
    } catch (error) {
      console.error('Failed to end Akool session:', error);
      return false;
    }
  }
}

export const akoolService = new AkoolService();