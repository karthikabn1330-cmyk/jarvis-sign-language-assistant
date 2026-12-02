import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Camera, CameraOff, AlertCircle, RefreshCw } from 'lucide-react';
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
  heightClass = 'h-[340px]',
  showControls = true,
  autoStart = false
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameId = useRef<number | null>(null);
  const onHandsDetectedRef = useRef(onHandsDetected);
  onHandsDetectedRef.current = onHandsDetected;

  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [isLoadingModel, setIsLoadingModel] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [detectionState, setDetectionState] = useState<HandDetectionResult>({
    hands: [],
    leftHandDetected: false,
    rightHandDetected: false,
    bothHandsDetected: false,
    handCount: 0
  });

  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Webcam is not supported in this browser.');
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
      let msg = 'Failed to open camera.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Camera permission denied. Please allow camera access in your browser.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = 'No camera device detected.';
      } else if (err.message) {
        msg = err.message;
      }
      setCameraError(msg);
      setIsCameraActive(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (animFrameId.current) {
      cancelAnimationFrame(animFrameId.current);
      animFrameId.current = null;
    }
    setIsCameraActive(false);
    setDetectionState({
      hands: [],
      leftHandDetected: false,
      rightHandDetected: false,
      bothHandsDetected: false,
      handCount: 0
    });
  }, []);

  // Initialize MediaPipe once
  useEffect(() => {
    let isMounted = true;
    const init = async () => {
      setIsLoadingModel(true);
      const ready = await mediaPipeService.initialize();
      if (isMounted) {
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
  }, [autoStart, startCamera, stopCamera]);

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

      const nowMs = performance.now();
      const result = mediaPipeService.detectForVideo(video, nowMs);

      if (result.hands.length > 0) {
        mediaPipeService.drawLandmarks(ctx, result.hands, canvas.width, canvas.height, true);
      }

      setDetectionState(result);
      if (onHandsDetectedRef.current) {
        onHandsDetectedRef.current(result);
      }
    }

    animFrameId.current = requestAnimationFrame(detectFrame);
  }, [isCameraActive]);

  useEffect(() => {
    if (isCameraActive) {
      animFrameId.current = requestAnimationFrame(detectFrame);
    } else if (animFrameId.current) {
      cancelAnimationFrame(animFrameId.current);
    }
    return () => {
      if (animFrameId.current) {
        cancelAnimationFrame(animFrameId.current);
      }
    };
  }, [isCameraActive, detectFrame]);

  return (
    <div className="relative rounded-2xl bg-[#090e1a] border border-slate-800 overflow-hidden shadow-lg flex flex-col">
      <div className={`relative w-full ${heightClass} bg-slate-950 flex items-center justify-center overflow-hidden`}>
        <video
          ref={videoRef}
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover transform -scale-x-100 ${isCameraActive ? 'opacity-100' : 'opacity-0'}`}
        />

        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none z-10"
        />

        {/* Camera Off Prompt */}
        {!isCameraActive && !cameraError && (
          <div className="text-center p-6 z-10">
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400">
              <Camera className="w-7 h-7" />
            </div>
            <h4 className="text-sm font-semibold text-slate-200 mb-1">
              Camera Ready
            </h4>
            <p className="text-xs text-slate-400 max-w-xs mb-4">
              Start your camera to detect 1-hand and 2-hand Indian Sign Language gestures.
            </p>
            {showControls && (
              <button
                onClick={startCamera}
                disabled={isLoadingModel}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-all cursor-pointer"
              >
                {isLoadingModel ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Loading Hand Tracker...</span>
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

        {/* Camera Permission / Error */}
        {cameraError && (
          <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center z-30">
            <AlertCircle className="w-10 h-10 text-rose-400 mb-3" />
            <h5 className="text-sm font-bold text-rose-300 mb-1">Camera Unavailable</h5>
            <p className="text-xs text-slate-400 max-w-md mb-4">{cameraError}</p>
            <button
              onClick={startCamera}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              Try Again
            </button>
          </div>
        )}
      </div>

      {/* Simple Clean Bottom Bar */}
      <div className="bg-[#0b1222] border-t border-slate-800/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          {isCameraActive ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {detectionState.handCount === 0
                  ? 'Show 1 or 2 hands'
                  : detectionState.bothHandsDetected
                  ? '2 Hands Detected'
                  : '1 Hand Detected'}
              </span>
            </>
          ) : (
            <span className="text-slate-500">Camera stopped</span>
          )}
        </div>

        {showControls && (
          <div>
            {isCameraActive ? (
              <button
                onClick={stopCamera}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/40 text-rose-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <CameraOff className="w-3.5 h-3.5" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                onClick={startCamera}
                disabled={isLoadingModel}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Start</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
