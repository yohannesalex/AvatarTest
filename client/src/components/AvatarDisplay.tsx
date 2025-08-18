import { useState, useEffect } from 'react';
import { Volume2, Expand, VolumeX, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAkoolAvatar } from '@/hooks/useAkoolAvatar';

interface AvatarDisplayProps {
  isActive: boolean;
  isTyping: boolean;
  onAvatarReady?: (isReady: boolean) => void;
}

export default function AvatarDisplay({ isActive, isTyping, onAvatarReady }: AvatarDisplayProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { state: avatarState, videoRef, initializeAvatar, cleanup } = useAkoolAvatar();

  useEffect(() => {
    if (isActive && !avatarState.isInitialized) {
      initializeAvatar();
    }
  }, [isActive, avatarState.isInitialized, initializeAvatar]);

  useEffect(() => {
    if (onAvatarReady) {
      onAvatarReady(avatarState.isStreaming);
    }
  }, [avatarState.isStreaming, onAvatarReady]);

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
    }
    setIsMuted(!isMuted);
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (!isFullscreen) {
        videoRef.current.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    }
    setIsFullscreen(!isFullscreen);
  };

  const getStatusText = () => {
    if (avatarState.error) return 'Connection Error';
    if (!isActive) return 'Initializing secure connection...';
    if (avatarState.isInitialized && !avatarState.isStreaming) return 'Connecting to avatar...';
    if (avatarState.isStreaming) {
      return isTyping ? 'Speaking...' : 'Ready to help';
    }
    return 'Loading avatar...';
  };

  const getStatusIcon = () => {
    if (avatarState.error) return <AlertCircle className="w-4 h-4 text-red-400" />;
    if (!avatarState.isStreaming && isActive) return <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />;
    return <div className={`w-2 h-2 rounded-full ${avatarState.isStreaming ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`}></div>;
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-border-gray overflow-hidden">
      <div className="bg-gradient-to-r from-trust-blue to-deep-blue p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-white">Virtual Assistant</h2>
            <p className="text-blue-100">Powered by Akool AI • Live Avatar Technology</p>
          </div>
          <div className="flex items-center space-x-2 text-white">
            {getStatusIcon()}
            <span className="text-sm">
              {avatarState.isStreaming ? 'Live' : avatarState.error ? 'Error' : 'Connecting'}
            </span>
          </div>
        </div>
      </div>
      
      {/* Avatar Video Container */}
      <div className="relative bg-gray-900 aspect-video flex items-center justify-center">
        {/* Avatar Display */}
        <div className="w-full h-full bg-gradient-to-b from-gray-800 to-gray-900 flex items-center justify-center webcam-overlay">
          <div className="text-center">
            {avatarState.isStreaming ? (
              <>
                <div className="w-32 h-32 bg-trust-blue rounded-full mx-auto mb-4 flex items-center justify-center shadow-2xl relative">
                  <i className="fas fa-user text-white text-4xl"></i>
                  {/* Animated speaking indicator */}
                  {isTyping && (
                    <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  )}
                </div>
                <p className="text-white text-lg font-medium">Brian's Bank Assistant</p>
                <p className="text-green-400 text-sm mt-2 font-semibold">● LIVE AVATAR</p>
                <p className="text-gray-300 text-xs mt-1">
                  {isTyping ? 'Speaking...' : 'Ready to help with your verification'}
                </p>
              </>
            ) : avatarState.error ? (
              <>
                <AlertCircle className="w-16 h-16 text-amber-400 mx-auto mb-4" />
                <p className="text-amber-400 text-lg font-medium">Avatar Loading...</p>
                <p className="text-gray-300 text-sm mt-2">Text-based assistance active</p>
                <button
                  onClick={initializeAvatar}
                  className="mt-4 px-4 py-2 bg-trust-blue text-white rounded-lg hover:bg-deep-blue transition-colors"
                  data-testid="button-retry-avatar"
                >
                  Try Avatar Again
                </button>
              </>
            ) : (
              <>
                <div className="w-32 h-32 bg-trust-blue rounded-full mx-auto mb-4 flex items-center justify-center shadow-2xl">
                  {isActive ? (
                    <Loader2 className="text-white text-4xl animate-spin" />
                  ) : (
                    <i className="fas fa-user text-white text-4xl"></i>
                  )}
                </div>
                <p className="text-white text-lg font-medium">Brian's Bank Assistant</p>
                <p className="text-gray-300 text-sm mt-2">{getStatusText()}</p>
              </>
            )}
          </div>
        </div>
        
        {/* Avatar Controls */}
        <div className="absolute bottom-4 right-4 flex space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleMute}
            disabled={!avatarState.isStreaming}
            className="bg-black bg-opacity-50 text-white hover:bg-opacity-70 disabled:opacity-30"
            data-testid="button-toggle-audio"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleFullscreen}
            disabled={!avatarState.isStreaming}
            className="bg-black bg-opacity-50 text-white hover:bg-opacity-70 disabled:opacity-30"
            data-testid="button-toggle-fullscreen"
          >
            <Expand className="h-4 w-4" />
          </Button>
        </div>
        
        {/* Debug Info (Development Only) */}
        {process.env.NODE_ENV === 'development' && avatarState.akoolSessionId && (
          <div className="absolute top-4 left-4 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded">
            Akool Session: {avatarState.akoolSessionId.slice(0, 8)}...
          </div>
        )}
      </div>
    </div>
  );
}
