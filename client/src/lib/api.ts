import { apiRequest } from './queryClient';

export const api = {
  verification: {
    start: (olbId: string) => 
      apiRequest('POST', '/api/verification/start', { olb_id: olbId }),
    
    submitName: (sessionId: string, name: string) =>
      apiRequest('POST', '/api/verification/name', { sessionId, name }),
    
    submitOlbId: (sessionId: string, olbId: string, name?: string) =>
      apiRequest('POST', '/api/verification/olb-id', { sessionId, olb_id: olbId, name }),
    
    sendOtp: (sessionId: string) =>
      apiRequest('POST', '/api/verification/send-otp', { sessionId }),
    
    verifyOtp: (sessionId: string, otp: string) =>
      apiRequest('POST', '/api/verification/verify-otp', { sessionId, otp }),
    
    enrollFace: (sessionId: string, faceData: any) =>
      apiRequest('POST', '/api/verification/enroll-face', { sessionId, faceData }),
    
    matchFace: (sessionId: string, faceData: any) =>
      apiRequest('POST', '/api/verification/match-face', { sessionId, faceData }),
  },
  
  account: {
    getBalance: (sessionId: string) =>
      apiRequest('GET', `/api/account/balance/${sessionId}`, null),
  },
  
  conversation: {
    getMessages: (sessionId: string) =>
      apiRequest('GET', `/api/conversation/${sessionId}`, null),
  },
};
