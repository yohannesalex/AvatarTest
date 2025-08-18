import { useState } from 'react';
import { Volume2, Expand, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AvatarDisplayProps {
  isActive: boolean;
  isTyping: boolean;
}

export default function AvatarDisplay({ isActive, isTyping }: AvatarDisplayProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-border-gray overflow-hidden">
      <div className="bg-gradient-to-r from-trust-blue to-deep-blue p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-white">Virtual Assistant</h2>
            <p className="text-blue-100">Powered by AI • British Banking Standards</p>
          </div>
          <div className="flex items-center space-x-2 text-white">
            <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`}></div>
            <span className="text-sm">{isActive ? 'Live' : 'Offline'}</span>
          </div>
        </div>
      </div>
      
      {/* Avatar Video Container */}
      <div className="relative bg-gray-900 aspect-video flex items-center justify-center">
        {/* Placeholder for Akool Avatar Stream */}
        <div className="w-full h-full bg-gradient-to-b from-gray-800 to-gray-900 flex items-center justify-center webcam-overlay">
          <div className="text-center">
            <div className="w-32 h-32 bg-trust-blue rounded-full mx-auto mb-4 flex items-center justify-center shadow-2xl">
              <i className="fas fa-user text-white text-4xl"></i>
            </div>
            <p className="text-white text-lg font-medium">Brian's Bank Assistant</p>
            <p className="text-gray-300 text-sm mt-2">
              {isActive ? (isTyping ? 'Thinking...' : 'Ready to help') : 'Initializing secure connection...'}
            </p>
          </div>
        </div>
        
        {/* Avatar Controls */}
        <div className="absolute bottom-4 right-4 flex space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleMute}
            className="bg-black bg-opacity-50 text-white hover:bg-opacity-70"
            data-testid="button-toggle-audio"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleFullscreen}
            className="bg-black bg-opacity-50 text-white hover:bg-opacity-70"
            data-testid="button-toggle-fullscreen"
          >
            <Expand className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
