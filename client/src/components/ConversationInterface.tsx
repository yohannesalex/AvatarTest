import { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConversationMessage } from '@/types/verification';
// import { useWebSocket } from '@/hooks/useWebSocket';

interface ConversationInterfaceProps {
  messages: ConversationMessage[];
  onSendMessage: (message: string) => void;
  isTyping: boolean;
  sessionId: string | null;
}

export default function ConversationInterface({ 
  messages, 
  onSendMessage, 
  isTyping, 
  sessionId 
}: ConversationInterfaceProps) {
  const [inputMessage, setInputMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Temporarily disabled WebSocket to fix connection issues
  // const { sendMessage: sendWebSocketMessage } = useWebSocket((message) => {
  //   if (message.type === 'avatar_response') {
  //     console.log('Avatar response:', message.message);
  //   }
  // });
  const sendWebSocketMessage = () => {}; // Placeholder

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = () => {
    if (inputMessage.trim() && sessionId) {
      onSendMessage(inputMessage.trim());
      
      // Send message via WebSocket for real-time avatar response
      sendWebSocketMessage({
        type: 'conversation_message',
        sessionId,
        message: inputMessage.trim(),
      });
      
      setInputMessage('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const toggleVoiceRecording = () => {
    if (!isRecording) {
      startVoiceRecognition();
    } else {
      stopVoiceRecognition();
    }
  };

  const startVoiceRecognition = () => {
    if ('webkitSpeechRecognition' in window) {
      const recognition = new (window as any).webkitSpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-GB';

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputMessage(transcript);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } else {
      alert('Voice recognition is not supported in this browser.');
    }
  };

  const stopVoiceRecognition = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
  };

  const clearInput = () => {
    setInputMessage('');
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-border-gray">
      <div className="p-6 border-b border-border-gray">
        <h3 className="text-lg font-semibold text-gray-900">Conversation</h3>
        <p className="text-sm text-gray-600">Speak naturally or type your responses</p>
      </div>
      
      {/* Chat Messages */}
      <div className="h-96 overflow-y-auto p-6 space-y-4" data-testid="conversation-messages">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex items-start space-x-3 animate-fade-in ${
              message.sender === 'user' ? 'justify-end' : ''
            }`}
          >
            {message.sender === 'assistant' && (
              <div className="w-8 h-8 bg-trust-blue rounded-full flex items-center justify-center flex-shrink-0">
                <i className="fas fa-robot text-white text-xs"></i>
              </div>
            )}
            
            <div className="flex-1">
              <div className={`rounded-lg p-4 border ${
                message.sender === 'assistant'
                  ? 'bg-blue-50 border-blue-200'
                  : 'bg-gray-100 border-gray-200 ml-12'
              }`}>
                <p className="text-gray-900" data-testid={`message-${message.sender}`}>
                  {message.message}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  {message.timestamp.toLocaleTimeString()}
                </p>
              </div>
            </div>

            {message.sender === 'user' && (
              <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center flex-shrink-0">
                <i className="fas fa-user text-white text-xs"></i>
              </div>
            )}
          </div>
        ))}

        {/* Typing Indicator */}
        {isTyping && (
          <div className="flex items-start space-x-3 animate-fade-in" data-testid="typing-indicator">
            <div className="w-8 h-8 bg-trust-blue rounded-full flex items-center justify-center flex-shrink-0">
              <i className="fas fa-robot text-white text-xs"></i>
            </div>
            <div className="flex-1">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <div className="flex space-x-1">
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></span>
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></span>
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></span>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-border-gray p-6">
        <div className="flex space-x-4">
          <div className="flex-1 relative">
            <Input
              type="text"
              placeholder="Type your response or use voice input..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              className="pr-10"
              data-testid="input-message"
            />
            {inputMessage && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearInput}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-trust-blue p-1"
                data-testid="button-clear-input"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          
          <Button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim()}
            className="bg-trust-blue text-white hover:bg-deep-blue flex items-center space-x-2"
            data-testid="button-send-message"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </Button>
          
          <Button
            variant="outline"
            onClick={toggleVoiceRecording}
            className={`border-gray-300 ${isRecording ? 'bg-red-100 text-red-600' : 'text-gray-700'}`}
            data-testid="button-toggle-voice"
          >
            {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
        </div>
        
        <p className="text-xs text-gray-500 mt-2">
          {isRecording ? 'Listening...' : 'Press and hold the microphone for voice input'}
        </p>
      </div>
    </div>
  );
}
