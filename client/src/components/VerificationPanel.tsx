import { useState } from 'react';
import { IdCard, Check, Shield, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VerificationState, ProgressStep } from '@/types/verification';
import ProgressSteps from './ProgressSteps';
import OTPInterface from './OTPInterface';
import WebcamInterface from './WebcamInterface';

interface VerificationPanelProps {
  state: VerificationState;
  onSubmitName: (name: string) => void;
  onSubmitOlbId: (olbId: string, name?: string) => void;
  onSendOTP: () => void;
  onVerifyOTP: (otp: string) => void;
  onEnrollFace: (faceData: any) => void;
  onMatchFace: (faceData: any) => void;
  onGetBalance: () => void;
  loading: boolean;
  error: string | null;
}

export default function VerificationPanel({
  state,
  onSubmitName,
  onSubmitOlbId,
  onSendOTP,
  onVerifyOTP,
  onEnrollFace,
  onMatchFace,
  onGetBalance,
  loading,
  error,
}: VerificationPanelProps) {
  const [name, setName] = useState('');
  const [olbId, setOlbId] = useState('');
  const [showOTP, setShowOTP] = useState(false);

  const getProgressSteps = (): ProgressStep[] => {
    const steps: ProgressStep[] = [];

    if (state.sessionType === 'first_visit') {
      steps.push(
        {
          id: '1',
          title: 'Name Verification',
          status: state.currentStep === 'name' ? 'in_progress' : 
                 ['olb_id', 'otp', 'face_enrollment', 'complete'].includes(state.currentStep) ? 'completed' : 'pending',
          step: 'name',
        },
        {
          id: '2',
          title: 'OLB ID Verification',
          status: state.currentStep === 'olb_id' ? 'in_progress' : 
                 ['otp', 'face_enrollment', 'complete'].includes(state.currentStep) ? 'completed' : 'pending',
          step: 'olb_id',
        },
        {
          id: '3',
          title: 'SMS Verification',
          status: state.currentStep === 'otp' ? 'in_progress' : 
                 ['face_enrollment', 'complete'].includes(state.currentStep) ? 'completed' : 'pending',
          step: 'otp',
        },
        {
          id: '4',
          title: 'Facial Recognition Setup',
          status: state.currentStep === 'face_enrollment' ? 'in_progress' : 
                 state.currentStep === 'complete' ? 'completed' : 'pending',
          step: 'face_enrollment',
        }
      );
    } else if (state.sessionType === 'returning_visit') {
      steps.push(
        {
          id: '1',
          title: 'Facial Recognition',
          status: state.currentStep === 'face_verification' ? 'in_progress' : 
                 ['olb_confirmation', 'complete'].includes(state.currentStep) ? 'completed' : 
                 state.currentStep === 'failed' ? 'failed' : 'pending',
          step: 'face_verification',
        },
        {
          id: '2',
          title: 'OLB ID Confirmation',
          status: state.currentStep === 'olb_confirmation' ? 'in_progress' : 
                 state.currentStep === 'complete' ? 'completed' : 'pending',
          step: 'olb_confirmation',
        }
      );
    }

    return steps;
  };

  const handleNameSubmit = () => {
    if (name.trim()) {
      onSubmitName(name.trim());
    }
  };

  const handleOlbSubmit = () => {
    if (olbId.length === 8) {
      onSubmitOlbId(olbId, state.currentStep === 'olb_id' ? name : undefined);
    }
  };

  const handleSendOTP = async () => {
    await onSendOTP();
    setShowOTP(true);
  };

  const renderActiveForm = () => {
    switch (state.currentStep) {
      case 'name':
        return (
          <div className="bg-white rounded-xl shadow-lg border border-border-gray p-6" data-testid="form-name">
            <div className="flex items-center space-x-3 mb-6">
              <IdCard className="text-trust-blue text-xl" />
              <h3 className="text-lg font-semibold text-gray-900">Enter Your Name</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-sm font-medium text-gray-700">
                  Full Name
                </Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1"
                  data-testid="input-name"
                />
                <p className="text-xs text-gray-500 mt-2">Please enter your full legal name</p>
              </div>
              
              <Button
                onClick={handleNameSubmit}
                disabled={!name.trim() || loading}
                className="w-full bg-trust-blue text-white hover:bg-deep-blue flex items-center justify-center space-x-2"
                data-testid="button-submit-name"
              >
                <Check className="h-4 w-4" />
                <span>{loading ? 'Submitting...' : 'Submit Name'}</span>
              </Button>
            </div>
          </div>
        );

      case 'olb_id':
      case 'olb_confirmation':
        return (
          <div className="bg-white rounded-xl shadow-lg border border-border-gray p-6" data-testid="form-olb-id">
            <div className="flex items-center space-x-3 mb-6">
              <IdCard className="text-trust-blue text-xl" />
              <h3 className="text-lg font-semibold text-gray-900">
                {state.currentStep === 'olb_confirmation' ? 'Confirm OLB ID' : 'Enter OLB ID'}
              </h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="olb-id" className="text-sm font-medium text-gray-700">
                  8-Digit Online Banking ID
                </Label>
                <Input
                  id="olb-id"
                  type="text"
                  maxLength={8}
                  placeholder="12345678"
                  value={olbId}
                  onChange={(e) => setOlbId(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  className="mt-1 text-center text-2xl font-mono tracking-widest"
                  data-testid="input-olb-id"
                />
                <p className="text-xs text-gray-500 mt-2">Your unique 8-digit banking identifier</p>
              </div>
              
              <Button
                onClick={handleOlbSubmit}
                disabled={olbId.length !== 8 || loading}
                className="w-full bg-trust-blue text-white hover:bg-deep-blue flex items-center justify-center space-x-2"
                data-testid="button-submit-olb-id"
              >
                <Check className="h-4 w-4" />
                <span>{loading ? 'Verifying...' : 'Verify OLB ID'}</span>
              </Button>
            </div>
          </div>
        );

      case 'otp':
        return showOTP ? (
          <OTPInterface
            onSubmitOTP={onVerifyOTP}
            onResendOTP={handleSendOTP}
            attemptsRemaining={state.otpAttemptsRemaining}
            isLoading={loading}
            error={error}
          />
        ) : (
          <div className="bg-white rounded-xl shadow-lg border border-border-gray p-6" data-testid="form-send-otp">
            <div className="flex items-center space-x-3 mb-6">
              <IdCard className="text-trust-blue text-xl" />
              <h3 className="text-lg font-semibold text-gray-900">Send SMS Code</h3>
            </div>
            
            <div className="space-y-4">
              <p className="text-gray-700">
                We'll send a 6-digit verification code to your registered mobile number.
              </p>
              
              <Button
                onClick={handleSendOTP}
                disabled={loading}
                className="w-full bg-trust-blue text-white hover:bg-deep-blue flex items-center justify-center space-x-2"
                data-testid="button-send-otp"
              >
                <Check className="h-4 w-4" />
                <span>{loading ? 'Sending...' : 'Send Verification Code'}</span>
              </Button>
            </div>
          </div>
        );

      case 'face_enrollment':
        return (
          <WebcamInterface
            onCapture={onEnrollFace}
            isEnrollment={true}
            isLoading={loading}
          />
        );

      case 'face_verification':
        return (
          <WebcamInterface
            onCapture={onMatchFace}
            isEnrollment={false}
            isLoading={loading}
          />
        );

      case 'complete':
        return (
          <div className="bg-white rounded-xl shadow-lg border border-border-gray p-6" data-testid="form-complete">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="text-green-600 text-2xl" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Verification Complete</h3>
              <p className="text-gray-600 mb-4">You can now access your account information.</p>
              
              <Button
                onClick={onGetBalance}
                disabled={loading}
                className="bg-trust-blue text-white hover:bg-deep-blue"
                data-testid="button-get-balance"
              >
                {loading ? 'Loading...' : 'View Account Balance'}
              </Button>
            </div>
          </div>
        );

      case 'failed':
        return (
          <div className="bg-white rounded-xl shadow-lg border border-border-gray p-6" data-testid="form-failed">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <IdCard className="text-red-600 text-2xl" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Verification Failed</h3>
              <p className="text-gray-600 mb-4">
                We couldn't verify your identity. Please try again later or contact support.
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <ProgressSteps steps={getProgressSteps()} />
      
      {error && state.currentStep !== 'otp' && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="text-sm font-medium text-red-900" data-testid="text-verification-error">
            {error}
          </p>
        </div>
      )}
      
      {renderActiveForm()}

      {/* Security Information */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6" data-testid="security-info">
        <div className="flex items-start space-x-3">
          <Shield className="text-trust-blue text-xl mt-1" />
          <div>
            <h4 className="font-semibold text-gray-900 mb-2">Your Security Matters</h4>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>• All data encrypted with 256-bit SSL</li>
              <li>• Facial recognition data stored securely</li>
              <li>• GDPR compliant biometric handling</li>
              <li>• Session automatically expires</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
