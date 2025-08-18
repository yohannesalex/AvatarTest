import { useState, useEffect } from 'react';
import { University, Shield } from 'lucide-react';
import AvatarDisplay from '@/components/AvatarDisplay';
import ConversationInterface from '@/components/ConversationInterface';
import VerificationPanel from '@/components/VerificationPanel';
import { useVerification } from '@/hooks/useVerification';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function BankingApp() {
  const [isTyping, setIsTyping] = useState(false);
  const [balance, setBalance] = useState<string | null>(null);

  const {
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
  } = useVerification();

  useEffect(() => {
    // Auto-start with demo OLB ID
    if (state.currentStep === 'initial') {
      addMessage('assistant', 'Hello and welcome to Brian\'s Bank. I\'m your virtual assistant.');
    }
  }, [state.currentStep, addMessage]);

  const handleStartDemo = async () => {
    try {
      setIsTyping(true);
      await startVerification('12345678');
    } catch (err) {
      console.error('Failed to start verification:', err);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSendMessage = (message: string) => {
    addMessage('user', message);
    
    // Simple message processing for demo
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
    }, 1500);
  };

  const handleGetBalance = async () => {
    try {
      const data = await getBalance();
      setBalance(data.balance);
    } catch (err) {
      console.error('Failed to get balance:', err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-light-gray to-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-border-gray">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-trust-blue rounded-lg flex items-center justify-center">
                <University className="text-white text-lg" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900" data-testid="text-bank-title">
                  Brian's Bank
                </h1>
                <p className="text-sm text-gray-500">Secure Identity Verification</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Shield className="text-green-600 h-4 w-4" />
                <span>256-bit SSL Encrypted</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {state.currentStep === 'initial' ? (
          /* Initial Welcome Screen */
          <div className="text-center py-12" data-testid="welcome-screen">
            <div className="max-w-md mx-auto">
              <div className="w-24 h-24 bg-trust-blue rounded-full flex items-center justify-center mx-auto mb-6">
                <University className="text-white text-3xl" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">Welcome to Brian's Bank</h2>
              <p className="text-gray-600 mb-8">
                Secure identity verification with advanced facial recognition technology
              </p>
              <Button 
                onClick={handleStartDemo}
                disabled={loading}
                className="bg-trust-blue text-white hover:bg-deep-blue px-8 py-3 text-lg"
                data-testid="button-start-verification"
              >
                {loading ? 'Starting...' : 'Start Verification'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Avatar and Conversation Panel */}
            <div className="lg:col-span-2 space-y-6">
              <AvatarDisplay 
                isActive={state.sessionId !== null} 
                isTyping={isTyping} 
              />
              <ConversationInterface
                messages={messages}
                onSendMessage={handleSendMessage}
                isTyping={isTyping}
                sessionId={state.sessionId}
              />
            </div>

            {/* Verification Panel */}
            <div>
              <VerificationPanel
                state={state}
                onSubmitName={submitName}
                onSubmitOlbId={submitOlbId}
                onSendOTP={sendOtp}
                onVerifyOTP={verifyOtp}
                onEnrollFace={enrollFace}
                onMatchFace={matchFace}
                onGetBalance={handleGetBalance}
                loading={loading}
                error={error}
              />
            </div>
          </div>
        )}

        {/* Balance Display */}
        {balance && (
          <Card className="mt-8 max-w-md mx-auto" data-testid="balance-display">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="text-green-600 text-2xl" />
              </div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Account Balance</h2>
              
              <div className="bg-gradient-to-r from-trust-blue to-deep-blue rounded-xl p-6 text-white my-6">
                <div className="text-center">
                  <p className="text-blue-100 text-sm mb-2">Current Account Balance</p>
                  <p className="text-4xl font-bold" data-testid="text-balance-amount">£{balance}</p>
                  <p className="text-blue-100 text-sm mt-2">Available immediately</p>
                </div>
              </div>
              
              <div className="flex space-x-4 justify-center">
                <Button className="bg-trust-blue text-white hover:bg-deep-blue">
                  Continue to Banking
                </Button>
                <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-50">
                  End Session
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-border-gray mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="font-semibold text-gray-900 mb-4">Security & Privacy</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li><a href="#" className="hover:text-trust-blue transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-trust-blue transition-colors">Security Information</a></li>
                <li><a href="#" className="hover:text-trust-blue transition-colors">Cookie Policy</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-4">Support</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li><a href="#" className="hover:text-trust-blue transition-colors">Help Centre</a></li>
                <li><a href="#" className="hover:text-trust-blue transition-colors">Contact Us</a></li>
                <li><a href="#" className="hover:text-trust-blue transition-colors">Technical Support</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-4">About</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li><a href="#" className="hover:text-trust-blue transition-colors">Brian's Bank</a></li>
                <li><a href="#" className="hover:text-trust-blue transition-colors">AI Technology</a></li>
                <li><a href="#" className="hover:text-trust-blue transition-colors">Accessibility</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border-gray mt-8 pt-8 flex flex-col sm:flex-row justify-between items-center">
            <p className="text-sm text-gray-500">&copy; 2024 Brian's Bank. All rights reserved.</p>
            <div className="flex items-center space-x-4 mt-4 sm:mt-0">
              <span className="text-sm text-gray-500">Regulated by the FCA</span>
              <span className="text-sm text-gray-500">Member of FSCS</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
