import { useState, useCallback } from 'react';
import { VerificationState, VerificationStep, ConversationMessage } from '@/types/verification';
import { apiRequest } from '@/lib/queryClient';

const initialState: VerificationState = {
  sessionId: null,
  currentStep: 'initial',
  sessionType: null,
  userId: null,
  isVerified: false,
  otpAttemptsRemaining: 3,
  faceConfidence: null,
};

export function useVerification() {
  const [state, setState] = useState<VerificationState>(initialState);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);

  const addMessage = useCallback((sender: 'assistant' | 'user', message: string) => {
    const newMessage: ConversationMessage = {
      id: Date.now().toString(),
      sender,
      message,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, newMessage]);
  }, []);

  const startVerification = useCallback(async (olbId: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiRequest('POST', '/api/verification/start', { olb_id: olbId });
      const data = await response.json();
      
      setState(prev => ({
        ...prev,
        sessionId: data.sessionId,
        currentStep: data.currentStep,
        sessionType: data.sessionType,
      }));
      
      if (data.sessionType === 'returning_visit') {
        addMessage('assistant', 'Let\'s verify your identity with facial recognition.');
      } else {
        addMessage('assistant', 'Let\'s verify your identity. We\'ll confirm your name, your 8-digit Online Banking ID, and send you a 6-digit security code.');
      }
      
      return data;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [addMessage]);

  const submitName = useCallback(async (name: string) => {
    if (!state.sessionId) throw new Error('No active session');
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiRequest('POST', '/api/verification/name', {
        sessionId: state.sessionId,
        name,
      });
      
      const data = await response.json();
      
      setState(prev => ({ ...prev, currentStep: data.nextStep }));
      addMessage('user', `My name is ${name}`);
      addMessage('assistant', `Thanks, ${name}. Now, what's your 8-digit Online Banking ID?`);
      
      return data;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [state.sessionId, addMessage]);

  const submitOlbId = useCallback(async (olbId: string, name?: string) => {
    if (!state.sessionId) throw new Error('No active session');
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiRequest('POST', '/api/verification/olb-id', {
        sessionId: state.sessionId,
        olb_id: olbId,
        name,
      });
      
      const data = await response.json();
      
      setState(prev => ({
        ...prev,
        currentStep: data.nextStep,
        userId: data.userId,
      }));
      
      addMessage('user', `My OLB ID is ${olbId}`);
      
      if (data.nextStep === 'otp') {
        addMessage('assistant', 'Great. I\'m sending a 6-digit security code to your registered mobile. Please read it out or type it in when you receive it.');
      } else if (data.nextStep === 'face_verification') {
        addMessage('assistant', 'Please look at the camera so I can verify your identity.');
      }
      
      return data;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [state.sessionId, addMessage]);

  const sendOtp = useCallback(async () => {
    if (!state.sessionId) throw new Error('No active session');
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiRequest('POST', '/api/verification/send-otp', {
        sessionId: state.sessionId,
      });
      
      const data = await response.json();
      return data;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [state.sessionId]);

  const verifyOtp = useCallback(async (otp: string) => {
    if (!state.sessionId) throw new Error('No active session');
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiRequest('POST', '/api/verification/verify-otp', {
        sessionId: state.sessionId,
        otp,
      });
      
      const data = await response.json();
      
      setState(prev => ({
        ...prev,
        currentStep: data.nextStep,
        otpAttemptsRemaining: data.attemptsRemaining || 3,
      }));
      
      addMessage('user', `The code is ${otp}`);
      addMessage('assistant', 'Perfect, I\'ve confirmed your identity. To make future sign-ins faster and more secure, I\'ll take a quick facial snapshot. Please look at the camera.');
      
      return data;
    } catch (err: any) {
      if (err.message.includes('attemptsRemaining')) {
        const attemptsData = JSON.parse(err.message.split(': ')[1]);
        setState(prev => ({
          ...prev,
          otpAttemptsRemaining: attemptsData.attemptsRemaining,
        }));
      }
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [state.sessionId, addMessage]);

  const enrollFace = useCallback(async (faceData: any) => {
    if (!state.sessionId) throw new Error('No active session');
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiRequest('POST', '/api/verification/enroll-face', {
        sessionId: state.sessionId,
        faceData,
      });
      
      const data = await response.json();
      
      setState(prev => ({
        ...prev,
        currentStep: 'complete',
        isVerified: true,
      }));
      
      addMessage('assistant', 'Face enrolled successfully. Next time, I\'ll use this to recognise you. You\'re verified and can now ask for your balance.');
      
      return data;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [state.sessionId, addMessage]);

  const matchFace = useCallback(async (faceData: any) => {
    if (!state.sessionId) throw new Error('No active session');
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiRequest('POST', '/api/verification/match-face', {
        sessionId: state.sessionId,
        faceData,
      });
      
      const data = await response.json();
      
      setState(prev => ({
        ...prev,
        currentStep: data.nextStep,
        faceConfidence: data.confidence,
        isVerified: data.success,
      }));
      
      if (data.success) {
        addMessage('assistant', 'Thanks. Your identity is verified by facial recognition. Please confirm your 8-digit Online Banking ID.');
      } else {
        addMessage('assistant', 'I can\'t verify your identity. For security, I have to end the session now.');
      }
      
      return data;
    } catch (err: any) {
      setError(err.message);
      setState(prev => ({
        ...prev,
        currentStep: 'failed',
      }));
      addMessage('assistant', 'I can\'t verify your identity. For security, I have to end the session now.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [state.sessionId, addMessage]);

  const getBalance = useCallback(async () => {
    if (!state.sessionId) throw new Error('No active session');
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiRequest('GET', `/api/account/balance/${state.sessionId}`, null);
      const data = await response.json();
      
      addMessage('assistant', `Your current account balance is £${data.balance}. Is there anything else I can help you with today?`);
      
      return data;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [state.sessionId, addMessage]);

  return {
    state,
    loading,
    error,
    messages,
    addMessage,
    startVerification,
    submitName,
    submitOlbId,
    sendOtp,
    verifyOtp,
    enrollFace,
    matchFace,
    getBalance,
  };
}
