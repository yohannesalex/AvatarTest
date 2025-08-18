export interface VerificationState {
  sessionId: string | null;
  currentStep: VerificationStep;
  sessionType: 'first_visit' | 'returning_visit' | null;
  userId: string | null;
  isVerified: boolean;
  otpAttemptsRemaining: number;
  faceConfidence: number | null;
}

export type VerificationStep = 
  | 'initial'
  | 'name' 
  | 'olb_id' 
  | 'otp' 
  | 'face_enrollment' 
  | 'face_verification'
  | 'olb_confirmation'
  | 'complete'
  | 'failed';

export interface ConversationMessage {
  id: string;
  sender: 'assistant' | 'user';
  message: string;
  timestamp: Date;
}

export interface ProgressStep {
  id: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  step: VerificationStep;
}
