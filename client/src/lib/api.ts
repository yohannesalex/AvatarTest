import { apiRequest, API_BASE } from './queryClient';

const API_PREFIX = '/api/v1';

export const api = {
  verification: {
    start: (olbId: string) =>
      apiRequest('POST', `${API_PREFIX}/verification/start`, { olb_id: olbId }),
    
    submitName: (sessionId: string, name: string) =>
      apiRequest('POST', `${API_PREFIX}/verification/name`, { session_id: sessionId, name }),
    
    submitOlbId: (sessionId: string, olbId: string, name?: string) =>
      apiRequest('POST', `${API_PREFIX}/verification/olb-id`, { session_id: sessionId, olb_id: olbId, name }),
    
    sendOtp: (sessionId: string) =>
      apiRequest('POST', `${API_PREFIX}/verification/send-otp`, { session_id: sessionId }),
    
    verifyOtp: (sessionId: string, otp: string) =>
      apiRequest('POST', `${API_PREFIX}/verification/verify-otp`, { session_id: sessionId, otp }),
    
    enrollFace: (sessionId: string, file: File | Blob) => {
      const form = new FormData();
      form.append('session_id', sessionId);
      // Ensure a filename for Blob if not File
      if (file instanceof File) {
        form.append('file', file);
      } else {
        form.append('file', file, 'capture.jpg');
      }
      return fetch(`${API_BASE}${API_PREFIX}/verification/enroll-face`, { method: 'POST', body: form });
    },
    
    matchFace: (sessionId: string, file: File | Blob) => {
      const form = new FormData();
      form.append('session_id', sessionId);
      if (file instanceof File) {
        form.append('file', file);
      } else {
        form.append('file', file, 'capture.jpg');
      }
      return fetch(`${API_BASE}${API_PREFIX}/verification/match-face`, { method: 'POST', body: form });
    },
  },
  
  account: {
    getBalance: (sessionId: string) =>
      apiRequest('GET', `${API_PREFIX}/verification/balance/${sessionId}`, null),
  },
  
  conversation: {
    getMessages: (sessionId: string) =>
      apiRequest('GET', `${API_PREFIX}/verification/conversation/${sessionId}`, null),
    // Removed sendMessage POST call to avoid 405; speech goes through akool.speak
  },
  
  akool: {
    createSession: (opts?: { avatar_id?: string; resolution?: '720P' | '1080P' | '4K' }) => {
      const params = new URLSearchParams();
      if (opts?.avatar_id) params.set('avatar_id', opts.avatar_id);
      if (opts?.resolution) params.set('resolution', opts.resolution);
      const qs = params.toString();
      return apiRequest('POST', `${API_PREFIX}/verification/akool/session${qs ? `?${qs}` : ''}`, {});
    },
    openStream: (sessionId: string) => apiRequest('POST', `${API_PREFIX}/verification/akool/session/${sessionId}/open`, {}),
    getDetail: (sessionId: string) => apiRequest('GET', `${API_PREFIX}/verification/akool/session/${sessionId}/detail`, null),
    speak: (sessionId: string, text: string, voice?: string) => apiRequest('POST', `${API_PREFIX}/verification/akool/session/${sessionId}/speak`, voice ? { text, voice } : { text }),
    close: (sessionId: string) => apiRequest('POST', `${API_PREFIX}/verification/akool/session/${sessionId}/close`, {}),
  },
};
