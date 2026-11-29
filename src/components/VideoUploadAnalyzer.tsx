import React, { useRef, useState, useEffect } from 'react';
import { 
  Upload, 
  Play, 
  Pause, 
  RotateCcw, 
  CheckCircle2, 
  Layers, 
  Sparkles, 
  Video as VideoIcon, 
  AlertCircle,
  BookmarkPlus
} from 'lucide-react';
import { mediaPipeService } from '../services/mediapipeService';
import { signClassifier } from '../modules/signRecognition/classifier';
import { extractFeaturesFromHands } from '../modules/signRecognition/normalizer';
import { dictionaryService } from '../data/islDictionary';
import { HandDetectionResult } from '../types';

interface VideoUploadAnalyzerProps {
  onSampleAdded: () => void;
}

export const VideoUploadAnalyzer: React.FC<VideoUploadAnalyzerProps> = ({ onSampleAdded }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);

  const [signLabel, setSignLabel] = useState<string>('');
  const [category, setCategory] = useState<string>('Greetings');
  const [detectionState, setDetectionState] = useState<HandDetectionResult>({
    hands: [],
    leftHandDetected: false,
    rightHandDetected: false,
    bothHandsDetected: false,
    handCount: 0
  });

  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [autoExtracting, setAutoExtracting] = useState<boolean>(false);
  const [extractedSamplesCount, setExtractedSamplesCount] = useState<number>(0);

  // Clean up object URL when component unmounts or video changes
  useEffect(() => {
    return () => {
      if (videoSrc) {
        URL.revokeObjectURL(videoSrc);
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [videoSrc]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setStatusMessage({ text: 'Please select a valid video file (.mp4, .webm, .mov).', type: 'error' });
      return;
    }

    if (videoSrc) {
      URL.revokeObjectURL(videoSrc);
    }

    const url = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoSrc(url);
    setIsPlaying(false);
    setCurrentTime(0);
    setExtractedSamplesCount(0);
    setStatusMessage({ text: `Loaded "${file.name}". Ready for MediaPipe AI motion analysis.`, type: 'info' });
  };

  const processFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (video.readyState >= 2) {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Perform real MediaPipe detection on current video frame
      // Timestamp must be monotonically increasing or based on currentTime * 1000
      const timestampMs = Math.round(video.currentTime * 1000);
      const result = mediaPipeService.detectForVideo(video, timestampMs);

      if (result.hands.length > 0) {
        // Draw landmarks & skeleton on the video canvas (not mirrored for uploaded videos)
        mediaPipeService.drawLandmarks(ctx, result.hands, canvas.width, canvas.height, false);
      }

      setDetectionState(result);
      setCurrentTime(video.currentTime);
    }

    if (!video.paused && !video.ended) {
      animFrameRef.current = requestAnimationFrame(processFrame);
    } else {
      setIsPlaying(false);
    }
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().then(() => {
        setIsPlaying(true);
        animFrameRef.current = requestAnimationFrame(processFrame);
      }).catch(err => {
        console.error('Video play error:', err);
      });
    } else {
      video.pause();
      setIsPlaying(false);
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const time = parseFloat(e.target.value);
    video.currentTime = time;
    setCurrentTime(time);
    // Trigger single frame process
    setTimeout(processFrame, 50);
  };

  // 1. Capture Landmark from Current Video Frame
  const handleCaptureCurrentFrame = () => {
    if (!signLabel.trim()) {
      setStatusMessage({ text: 'Please enter a sign label name (e.g. "Thank you", "Hello").', type: 'error' });
      return;
    }

    if (detectionState.hands.length === 0) {
      setStatusMessage({ text: 'No hands detected at the current video timestamp. Pause the video at a frame where hand gestures are clearly visible.', type: 'error' });
      return;
    }

    const { features, handsCount } = extractFeaturesFromHands(detectionState.hands);
    if (features.length === 0) {
      setStatusMessage({ text: 'Could not compute landmark features. Try another frame.', type: 'error' });
      return;
    }

    const sample = signClassifier.addSample(signLabel.trim(), features, handsCount);
    onSampleAdded();
    setExtractedSamplesCount(prev => prev + 1);
    setStatusMessage({ 
      text: `Captured sample #${extractedSamplesCount + 1} for "${sample.label}" at ${currentTime.toFixed(2)}s (${handsCount} hand(s)).`,
      type: 'success'
    });
  };

  // 2. Auto-Extract Across Video Timeline
  const handleAutoExtractMotion = async () => {
    const video = videoRef.current;
    if (!video) return;

    if (!signLabel.trim()) {
      setStatusMessage({ text: 'Please enter a sign label name before auto-extracting motion.', type: 'error' });
      return;
    }

    setAutoExtracting(true);
    video.pause();
    setIsPlaying(false);

    const duration = video.duration || 3;
    // Step through 10-15 evenly spaced keyframes across duration
    const steps = 12;
    const stepInterval = duration / (steps + 1);
    let captured = 0;

    for (let i = 1; i <= steps; i++) {
      const seekTime = i * stepInterval;
      video.currentTime = seekTime;

      // Wait for seeked frame to render
      await new Promise(r => setTimeout(r, 150));

      const timestampMs = Math.round(seekTime * 1000);
      const result = mediaPipeService.detectForVideo(video, timestampMs);

      if (result.hands.length > 0) {
        const { features, handsCount } = extractFeaturesFromHands(result.hands);
        if (features.length > 0) {
          signClassifier.addSample(signLabel.trim(), features, handsCount);
          captured++;
        }
      }
    }

    setAutoExtracting(false);
    onSampleAdded();
    setExtractedSamplesCount(prev => prev + captured);

    if (captured > 0) {
      setStatusMessage({ 
        text: `Successfully extracted & trained ${captured} landmark gesture samples across the video timeline for "${signLabel}"!`, 
        type: 'success' 
      });
    } else {
      setStatusMessage({ 
        text: 'No clear hand landmarks were detected across the video. Ensure good lighting and unobstructed hand visibility.', 
        type: 'error' 
      });
    }
  };

  // 3. Save Uploaded Video into Dictionary for Text-to-Sign Playback
  const handleRegisterAsDictionaryMedia = () => {
    if (!signLabel.trim()) {
      setStatusMessage({ text: 'Please enter a sign phrase/label to add to the ISL Dictionary.', type: 'error' });
      return;
    }

    if (!videoSrc) {
      setStatusMessage({ text: 'No video loaded.', type: 'error' });
      return;
    }

    // Add entry to ISL dictionary with current object URL
    dictionaryService.addEntry({
      phrase: signLabel.trim(),
      label: signLabel.toUpperCase().trim(),
      category: category as any,
      videoUrl: videoSrc,
      isVerifiedAvailable: true,
      description: `User-uploaded video demonstration: "${signLabel}". Hand trajectory analyzed and trained.`,
      grammarNote: 'Custom uploaded gesture reference.'
    });

    setStatusMessage({
      text: `"${signLabel}" is now added to the ISL Dictionary! When you speak or test this phrase in Meeting Mode or Text-to-Sign, your uploaded video will play!`,
      type: 'success'
    });
  };

  return (
    <div className="p-6 rounded-3xl bg-[#090f1d] border border-cyan-500/30 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-cyan-300 text-xs font-mono font-semibold mb-1">
            <Upload className="w-3.5 h-3.5" />
            <span>VIDEO GESTURE EXTRACTION & TRAINING PIPELINE</span>
          </div>
          <h3 className="text-xl font-bold text-white">
            Upload Sign Language Video for AI Landmark Motion Analysis
          </h3>
          <p className="text-xs text-slate-400">
            Upload recorded video &bull; MediaPipe extracts 21-joint skeletons across frames &bull; Train the classifier or bind video to Dictionary.
          </p>
        </div>
      </div>

      {/* File Upload Drop Zone */}
      {!videoSrc ? (
        <div className="border-2 border-dashed border-cyan-500/40 hover:border-cyan-400 rounded-3xl p-8 text-center bg-slate-950/60 transition-colors">
          <input
            type="file"
            id="videoUploadInput"
            accept="video/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <label htmlFor="videoUploadInput" className="cursor-pointer flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-cyan-950/60 border border-cyan-500/40 flex items-center justify-center text-cyan-400 mb-3 shadow-[0_0_20px_rgba(0,242,254,0.2)]">
              <Upload className="w-8 h-8" />
            </div>
            <h4 className="text-base font-bold text-slate-200 mb-1">
              Select or Drop Sign Language Video File
            </h4>
            <p className="text-xs text-slate-400 max-w-md mb-4">
              Supported formats: MP4, WebM, MOV. The AI will inspect hand trajectories frame-by-frame and extract 3D joint coordinates.
            </p>
            <span className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs shadow-lg transition-all">
              Choose Video File
            </span>
          </label>
        </div>
      ) : (
        /* Video Player & Motion Extraction Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Video + Canvas Frame Viewer (7 cols) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative w-full h-[360px] bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden flex items-center justify-center">
              <video
                ref={videoRef}
                src={videoSrc}
                playsInline
                onLoadedMetadata={(e) => {
                  setVideoDuration(e.currentTarget.duration);
                  processFrame();
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onEnded={() => setIsPlaying(false)}
                className="w-full h-full object-contain"
              />

              {/* Skeleton Canvas Overlay */}
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10"
              />

              {/* Live Detection HUD */}
              <div className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur-md px-3 py-1 rounded-lg border border-cyan-500/40 z-20 flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${detectionState.handCount > 0 ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'}`}></span>
                <span className="text-[11px] font-mono text-cyan-300">
                  {detectionState.handCount > 0 ? `${detectionState.handCount} Hand(s) Extracted` : 'No Hands Detected'}
                </span>
                {detectionState.bothHandsDetected && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 bg-emerald-950 text-emerald-300 rounded border border-emerald-600">
                    Dual Hand Lock
                  </span>
                )}
              </div>
            </div>

            {/* Video Scrubber & Playback Controls */}
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={togglePlay}
                  className="p-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition-all cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                </button>

                <div className="flex-1 space-y-1">
                  <input
                    type="range"
                    min="0"
                    max={videoDuration || 1}
                    step="0.05"
                    value={currentTime}
                    onChange={handleSeek}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>{currentTime.toFixed(2)}s</span>
                    <span>{videoDuration.toFixed(2)}s</span>
                  </div>
                </div>

                <label htmlFor="changeVideoInput" className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono cursor-pointer">
                  Change Video
                </label>
                <input
                  type="file"
                  id="changeVideoInput"
                  accept="video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          {/* AI Landmark Extraction & Model Training Controls (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold font-mono tracking-wider text-cyan-400 uppercase flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>1. Label Gesture & Train AI</span>
              </h4>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Sign Meaning / Label Name:
                </label>
                <input
                  type="text"
                  placeholder="e.g. 'Hello', 'Thank you', 'Yes', 'Welcome'..."
                  value={signLabel}
                  onChange={(e) => setSignLabel(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              {/* Extraction Action 1: Capture Current Frame */}
              <button
                onClick={handleCaptureCurrentFrame}
                disabled={detectionState.handCount === 0 || !signLabel.trim()}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 hover:from-cyan-300 hover:to-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-[0_0_15px_rgba(0,242,254,0.2)] cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
                <span>Capture Sample from Paused Frame</span>
              </button>

              {/* Extraction Action 2: Auto-Extract Across Full Timeline */}
              <button
                onClick={handleAutoExtractMotion}
                disabled={autoExtracting || !signLabel.trim()}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-cyan-300 border border-cyan-500/40 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                {autoExtracting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></span>
                    <span>Scanning Keyframes Across Video...</span>
                  </>
                ) : (
                  <>
                    <Layers className="w-4 h-4 text-cyan-400" />
                    <span>Auto-Extract All Gesture Frames (Sequence)</span>
                  </>
                )}
              </button>

              <p className="text-[10px] text-slate-400 leading-relaxed">
                Extracts landmark geometry at key intervals across the video clip and saves them into the KNN classifier model.
              </p>
            </div>

            {/* Bind Video to Dictionary for Speech-to-Sign */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold font-mono tracking-wider text-emerald-400 uppercase flex items-center gap-2">
                <VideoIcon className="w-4 h-4" />
                <span>2. Bind Video to ISL Dictionary</span>
              </h4>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Category:
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="Greetings">Greetings</option>
                  <option value="Business communication">Business communication</option>
                  <option value="Meetings">Meetings</option>
                  <option value="Numbers">Numbers</option>
                  <option value="Common expressions">Common expressions</option>
                  <option value="Professional communication">Professional communication</option>
                </select>
              </div>

              <button
                onClick={handleRegisterAsDictionaryMedia}
                disabled={!signLabel.trim()}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-[0_0_15px_rgba(16,185,129,0.25)] cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save as Verified Video Demonstration</span>
              </button>

              <p className="text-[10px] text-slate-400 leading-relaxed">
                When you speak this phrase in <strong>Professional Meeting Mode</strong> or search it in <strong>Text-to-Sign</strong>, this exact video will play as the verified sign demonstration!
              </p>
            </div>

            {/* Status Notifications */}
            {statusMessage && (
              <div className={`p-3 rounded-xl border text-xs font-mono flex items-start gap-2 ${
                statusMessage.type === 'success' 
                  ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                  : statusMessage.type === 'error'
                  ? 'bg-rose-950/80 border-rose-500/50 text-rose-300'
                  : 'bg-cyan-950/80 border-cyan-500/50 text-cyan-300'
              }`}>
                {statusMessage.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                {statusMessage.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                {statusMessage.type === 'info' && <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />}
                <span>{statusMessage.text}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
