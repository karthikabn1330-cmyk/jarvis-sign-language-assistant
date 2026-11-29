import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Camera, CameraOff, AlertCircle, RefreshCw, Layers, Eye } from 'lucide-react';
import { mediaPipeService } from '../services/mediapipeService';
import { HandDetectionResult } from '../types';

interface CameraHandTrackerProps {
  onHandsDetected?: (result: HandDetectionResult) => void;
  heightClass?: string;
  showControls?: boolean;
  autoStart?: boolean;
}

export const CameraHandTracker: React.FC<CameraHandTrackerProps> = ({
  onHandsDetected,
  heightClass = 'h-[360px]',
  showControls = true,
  autoStart = false
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameId = useRef<number | null>(null);

  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [isLoadingModel, setIsLoadingModel] = useState<boolean>(false);
  const [modelReady, setModelReady] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [detectionState, setDetectionState] = useState<HandDetectionResult>({
    hands: [],
    leftHandDetected: false,
    rightHandDetected: false,
    bothHandsDetected: false,
    handCount: 0
  });

  // Initialize MediaPipe once
  useEffect(() => {
    let isMounted = true;
    const init = async () => {
      setIsLoadingModel(true);
      const ready = await mediaPipeService.initialize();
      if (isMounted) {
        setModelReady(ready);
        setIsLoadingModel(false);
        if (ready && autoStart) {
          startCamera();
        }
      }
    };
    init();

    return () => {
      isMounted = false;
      stopCamera();
    };
  }, [autoStart]);

  const detectFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !isCameraActive) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (video.readyState >= 2 && ctx) {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Perform real two-hand detection
      const nowMs = performance.now();
      const result = mediaPipeService.detectForVideo(video, nowMs);

      // Draw skeleton & landmarks if hands are present
      if (result.hands.length > 0) {
        mediaPipeService.drawLandmarks(ctx, result.hands, canvas.width, canvas.height, true);
      }

      setDetectionState(result);
      if (onHandsDetected) {
        onHandsDetected(result);
      }
    }

    animFrameId.current = requestAnimationFrame(detectFrame);
  }, [isCameraActive, onHandsDetected]);

  // Start continuous loop when camera is active
  useEffect(() => {
    if (isCameraActive) {
      animFrameId.current = requestAnimationFrame(detectFrame);
    } else {
      if (animFrameId.current) {
        cancelAnimationFrame(animFrameId.current);
      }
    }
    return () => {
      if (animFrameId.current) {
        cancelAnimationFrame(animFrameId.current);
      }
    };
  }, [isCameraActive, detectFrame]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Webcam media devices API is not supported in this browser environment.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        },
        audio: false
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsCameraActive(true);
    } catch (err: any) {
      console.error('Webcam start failed:', err);
      let msg = 'Failed to access webcam.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Camera permission denied. Please grant webcam permissions in your browser bar.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = 'No video camera detected on your device.';
      } else if (err.message) {
        msg = err.message;
      }
      setCameraError(msg);
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (animFrameId.current) {
      cancelAnimationFrame(animFrameId.current);
    }
    setIsCameraActive(false);
    setDetectionState({
      hands: [],
      leftHandDetected: false,
      rightHandDetected: false,
      bothHandsDetected: false,
      handCount: 0
    });
  };

  return (
    <div className="relative rounded-2xl bg-[#090e1a] border border-slate-800 overflow-hidden shadow-2xl flex flex-col">
      {/* Video Stream + Skeleton Overlay Container */}
      <div className={`relative w-full ${heightClass} bg-slate-950 flex items-center justify-center overflow-hidden`}>
        {/* Real HTML Video element (Mirrored horizontally for natural selfie view) */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover transform -scale-x-100 ${isCameraActive ? 'opacity-100' : 'opacity-0'}`}
        />

        {/* Real Skeleton Landmark Canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none z-10"
        />

        {/* Futuristic Cyber Viewfinder Grid & Corner Brackets */}
        {isCameraActive && (
          <div className="absolute inset-0 pointer-events-none z-20">
            <div className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-cyan-400"></div>
            <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-cyan-400"></div>
            <div className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-cyan-400"></div>
            <div className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-cyan-400"></div>
            
            {/* Real-time Hand Counter HUD Overlay */}
            <div className="absolute top-3 left-12 flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
              <span className="text-[10px] font-mono font-semibold tracking-wider text-cyan-300 bg-slate-950/80 px-2 py-0.5 rounded border border-cyan-500/30">
                LIVE CV FEED • 21-LANDMARKS
              </span>
            </div>
          </div>
        )}

        {/* Standby / Offline UI */}
        {!isCameraActive && !cameraError && (
          <div className="text-center p-6 z-10">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-center text-slate-500">
              <Camera className="w-8 h-8" />
            </div>
            <h4 className="text-base font-semibold text-slate-200 mb-1">
              Live Webcam Feed Standby
            </h4>
            <p className="text-xs text-slate-400 max-w-sm mb-4">
              Click &quot;Start Camera&quot; to begin real-time dual-hand landmark detection and sign classification.
            </p>
            {showControls && (
              <button
                onClick={startCamera}
                disabled={isLoadingModel}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm shadow-[0_0_20px_rgba(0,242,254,0.3)] transition-all cursor-pointer"
              >
                {isLoadingModel ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Loading MediaPipe Model...</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4" />
                    <span>Start Camera</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {/* Camera Permission / Error Banner */}
        {cameraError && (
          <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center z-30">
            <AlertCircle className="w-12 h-12 text-rose-400 mb-3" />
            <h5 className="text-sm font-bold text-rose-300 mb-1">Camera Access Notice</h5>
            <p className="text-xs text-slate-400 max-w-md mb-4">{cameraError}</p>
            <button
              onClick={startCamera}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
            >
              Retry Connection
            </button>
          </div>
        )}
      </div>

      {/* Real-time Hand Detection Status Bar */}
      <div className="bg-[#0b1222] border-t border-slate-800/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {/* Left Hand Indicator */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono border transition-all ${
            detectionState.leftHandDetected
              ? 'bg-cyan-950/70 border-cyan-500 text-cyan-300 shadow-[0_0_8px_rgba(0,242,254,0.3)]'
              : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}>
            <span className={`w-2 h-2 rounded-full ${detectionState.leftHandDetected ? 'bg-cyan-400' : 'bg-slate-700'}`}></span>
            <span>LEFT HAND: {detectionState.leftHandDetected ? 'DETECTED' : 'NONE'}</span>
          </div>

          {/* Right Hand Indicator */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono border transition-all ${
            detectionState.rightHandDetected
              ? 'bg-purple-950/70 border-purple-500 text-purple-300 shadow-[0_0_8px_rgba(168,85,247,0.3)]'
              : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}>
            <span className={`w-2 h-2 rounded-full ${detectionState.rightHandDetected ? 'bg-purple-400' : 'bg-slate-700'}`}></span>
            <span>RIGHT HAND: {detectionState.rightHandDetected ? 'DETECTED' : 'NONE'}</span>
          </div>

          {/* Both Hands Indicator */}
          {detectionState.bothHandsDetected && (
            <span className="text-[10px] uppercase font-mono px-2 py-1 rounded bg-emerald-950 border border-emerald-500/60 text-emerald-300 font-bold animate-pulse">
              DUAL-HAND LOCK
            </span>
          )}
        </div>

        {/* Toggle Controls */}
        {showControls && (
          <div className="flex items-center gap-2">
            {isCameraActive ? (
              <button
                onClick={stopCamera}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/40 text-rose-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <CameraOff className="w-3.5 h-3.5" />
                <span>Stop Camera</span>
              </button>
            ) : (
              <button
                onClick={startCamera}
                disabled={isLoadingModel}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/40 text-cyan-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Start Camera</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
