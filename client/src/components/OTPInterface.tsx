import { useState, useEffect } from 'react';
import { Smartphone, RotateCcw, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';

interface OTPInterfaceProps {
  onSubmitOTP: (otp: string) => void;
  onResendOTP: () => void;
  attemptsRemaining: number;
  isLoading?: boolean;
  error?: string | null;
}

export default function OTPInterface({ 
  onSubmitOTP, 
  onResendOTP, 
  attemptsRemaining, 
  isLoading = false,
  error 
}: OTPInterfaceProps) {
  const [otp, setOtp] = useState('');
  const [timeRemaining, setTimeRemaining] = useState(300); // 5 minutes

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeRemaining(prev => prev > 0 ? prev - 1 : 0);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubmit = () => {
    if (otp.length === 6) {
      onSubmitOTP(otp);
    }
  };

  const handleOTPChange = (value: string) => {
    setOtp(value);
    if (value.length === 6) {
      // Auto-submit when OTP is complete
      setTimeout(() => onSubmitOTP(value), 100);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-border-gray p-6" data-testid="otp-interface">
      <div className="flex items-center space-x-3 mb-6">
        <Smartphone className="text-trust-blue text-xl" />
        <h3 className="text-lg font-semibold text-gray-900" data-testid="text-otp-title">SMS Verification</h3>
      </div>
      
      <div className="space-y-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <Send className="text-green-600" />
            <div>
              <p className="text-sm font-medium text-green-900" data-testid="text-otp-sent">
                Code Sent Successfully
              </p>
              <p className="text-xs text-green-700">
                Check your registered mobile for a 6-digit code
              </p>
            </div>
          </div>
        </div>
        
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm font-medium text-red-900" data-testid="text-otp-error">
              {error}
            </p>
          </div>
        )}
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            6-Digit Verification Code
          </label>
          
          <div className="flex justify-center">
            <InputOTP 
              maxLength={6} 
              value={otp} 
              onChange={handleOTPChange}
              data-testid="input-otp"
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>
          
          <div className="flex justify-between items-center mt-2">
            <p className="text-xs text-gray-500" data-testid="text-otp-timer">
              Code expires in {formatTime(timeRemaining)}
            </p>
            <p className="text-xs text-gray-500" data-testid="text-otp-attempts">
              Attempts remaining: {attemptsRemaining}
            </p>
          </div>
        </div>
        
        <div className="flex space-x-3">
          <Button
            onClick={handleSubmit}
            disabled={otp.length !== 6 || isLoading}
            className="flex-1 bg-trust-blue text-white hover:bg-deep-blue flex items-center justify-center space-x-2"
            data-testid="button-verify-otp"
          >
            <Send className="h-4 w-4" />
            <span>{isLoading ? 'Verifying...' : 'Verify Code'}</span>
          </Button>
          
          <Button
            variant="outline"
            onClick={onResendOTP}
            disabled={isLoading || timeRemaining > 240} // Allow resend after 1 minute
            className="px-4 border-gray-300 text-gray-700 hover:bg-gray-50"
            data-testid="button-resend-otp"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
        
        {timeRemaining <= 240 && (
          <p className="text-xs text-blue-600 text-center">
            You can resend the code if you haven't received it
          </p>
        )}
      </div>
    </div>
  );
}
