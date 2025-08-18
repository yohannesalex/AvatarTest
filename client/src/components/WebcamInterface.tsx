import { useEffect } from 'react';
import { Camera, RotateCcw, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWebcam } from '@/hooks/useWebcam';

interface WebcamInterfaceProps {
  onCapture: (faceData: any) => void;
  isEnrollment: boolean;
  onRetry?: () => void;
  isLoading?: boolean;
}

export default function WebcamInterface({ 
  onCapture, 
  isEnrollment, 
  onRetry, 
  isLoading = false 
}: WebcamInterfaceProps) {
  const {
    videoRef,
    canvasRef,
    isActive,
    error,
    startCamera,
    stopCamera,
    getFaceData,
  } = useWebcam();

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  const handleCapture = () => {
    const faceData = getFaceData();
    if (faceData) {
      onCapture(faceData);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-border-gray p-6" data-testid="webcam-interface">
      <div className="flex items-center space-x-3 mb-6">
        <Camera className="text-trust-blue text-xl" />
        <h3 className="text-lg font-semibold text-gray-900" data-testid="text-webcam-title">
          {isEnrollment ? 'Facial Recognition Setup' : 'Facial Recognition'}
        </h3>
      </div>
      
      <div className="space-y-4">
        {/* Camera Preview */}
        <div className="relative">
          <div className="aspect-square bg-gray-900 rounded-lg overflow-hidden relative">
            {error ? (
              <div className="w-full h-full bg-red-100 flex items-center justify-center">
                <div className="text-center text-red-600">
                  <AlertCircle className="mx-auto h-12 w-12 mb-4" />
                  <p className="text-lg font-medium">Camera Error</p>
                  <p className="text-sm mt-2">{error}</p>
                </div>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover webcam-overlay"
                  data-testid="video-webcam"
                />
                
                {!isActive && (
                  <div className="absolute inset-0 bg-gradient-to-b from-gray-800 to-gray-900 flex items-center justify-center webcam-overlay">
                    <div className="text-center text-white">
                      <Camera className="mx-auto h-16 w-16 mb-4 opacity-50" />
                      <p className="text-lg font-medium">Position your face in the frame</p>
                      <p className="text-sm opacity-75 mt-2">Look directly at the camera</p>
                    </div>
                  </div>
                )}
                
                {/* Face Detection Overlay */}
                {isActive && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-48 h-48 border-2 border-trust-blue rounded-full animate-pulse opacity-75"></div>
                  </div>
                )}
              </>
            )}
          </div>
          
          {/* Camera Status */}
          <div className="absolute top-4 left-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full text-sm" data-testid="text-camera-status">
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-400' : 'bg-red-400'}`}></div>
              <span>{isActive ? 'Camera Active' : 'Camera Inactive'}</span>
            </div>
          </div>
        </div>
        
        {/* Hidden canvas for face capture */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
        
        {/* Camera Status Info */}
        <div className={`border rounded-lg p-4 ${
          error 
            ? 'bg-red-50 border-red-200' 
            : isActive 
            ? 'bg-blue-50 border-blue-200'
            : 'bg-yellow-50 border-yellow-200'
        }`}>
          <div className="flex items-center space-x-3">
            {error ? (
              <AlertCircle className="text-red-600" />
            ) : isActive ? (
              <CheckCircle className="text-blue-600" />
            ) : (
              <Camera className="text-yellow-600" />
            )}
            <div>
              <p className={`text-sm font-medium ${
                error ? 'text-red-900' : isActive ? 'text-blue-900' : 'text-yellow-900'
              }`} data-testid="text-camera-info">
                {error 
                  ? 'Camera Access Error'
                  : isActive 
                  ? 'Face Detection Ready'
                  : 'Initializing Camera'
                }
              </p>
              <p className={`text-xs ${
                error ? 'text-red-700' : isActive ? 'text-blue-700' : 'text-yellow-700'
              }`}>
                {error
                  ? 'Please ensure camera permissions are granted'
                  : isActive
                  ? 'Please ensure good lighting and look directly at the camera'
                  : 'Please wait while we initialize the camera'
                }
              </p>
            </div>
          </div>
        </div>
        
        {/* Camera Controls */}
        <div className="flex space-x-3">
          <Button
            onClick={handleCapture}
            disabled={!isActive || isLoading || !!error}
            className="flex-1 bg-trust-blue text-white hover:bg-deep-blue flex items-center justify-center space-x-2"
            data-testid="button-capture-face"
          >
            <Camera className="h-4 w-4" />
            <span>{isLoading ? 'Processing...' : 'Capture Face'}</span>
          </Button>
          
          {onRetry && (
            <Button
              variant="outline"
              onClick={onRetry}
              disabled={isLoading}
              className="px-4 border-gray-300 hover:bg-gray-50"
              data-testid="button-retry-face"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
