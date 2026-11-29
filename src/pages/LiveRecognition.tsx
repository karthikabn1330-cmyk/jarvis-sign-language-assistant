import React, { useState, useEffect } from 'react';
import { 
  Scan, 
  Plus, 
  Trash2, 
  RotateCcw, 
  Database, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles,
  Layers,
  ChevronRight,
  BookmarkPlus,
  Video,
  Camera,
  Upload,
  Download
} from 'lucide-react';
import { CameraHandTracker } from '../components/CameraHandTracker';
import { VideoUploadAnalyzer } from '../components/VideoUploadAnalyzer';
import { signClassifier } from '../modules/signRecognition/classifier';
import { extractFeaturesFromHands } from '../modules/signRecognition/normalizer';
import { HandDetectionResult, SignSample } from '../types';

export const LiveRecognition: React.FC = () => {
  const [inputMode, setInputMode] = useState<'camera' | 'video'>('camera');
  const [samples, setSamples] = useState<SignSample[]>([]);
  const [newLabel, setNewLabel] = useState<string>('');
  const [currentDetection, setCurrentDetection] = useState<HandDetectionResult | null>(null);
  const [recognitionResult, setRecognitionResult] = useState<{
    label: string;
    confidence: number;
    distance: number;
    isKnown: boolean;
  }>({
    label: 'Awaiting hand in camera...',
    confidence: 0,
    distance: 0,
    isKnown: false
  });
  const [sampleSuccessNotice, setSampleSuccessNotice] = useState<string | null>(null);

  useEffect(() => {
    refreshSamples();
  }, []);

  const refreshSamples = () => {
    setSamples([...signClassifier.getSamples()]);
  };

  const handleHandsDetected = (detection: HandDetectionResult) => {
    setCurrentDetection(detection);

    if (detection.hands.length === 0) {
      setRecognitionResult({
        label: 'No Hands in Frame',
        confidence: 0,
        distance: 0,
        isKnown: false
      });
      return;
    }

    const res = signClassifier.classify(detection.hands);
    setRecognitionResult(res);
  };

  const handleCaptureSample = () => {
    if (!newLabel.trim()) {
      alert('Please enter a sign label name (e.g. "Hello", "Thank you", "Yes").');
      return;
    }

    if (!currentDetection || currentDetection.hands.length === 0) {
      alert('No hands detected in webcam. Please hold your hand in front of the camera.');
      return;
    }

    const { features, handsCount } = extractFeaturesFromHands(currentDetection.hands);
    if (features.length === 0) {
      alert('Could not extract landmarks from current frame. Try again.');
      return;
    }

    const saved = signClassifier.addSample(newLabel.trim(), features, handsCount);
    refreshSamples();
    setSampleSuccessNotice(`Sample saved for "${saved.label}" (${saved.handsCount} hand(s))`);
    setTimeout(() => setSampleSuccessNotice(null), 3000);
  };

  const handleDeleteLabel = (label: string) => {
    if (confirm(`Delete all training samples for "${label}"?`)) {
      signClassifier.deleteLabel(label);
      refreshSamples();
    }
  };

  const handleResetSeeds = () => {
    if (confirm('Reset training library to default verified sign examples?')) {
      signClassifier.resetToSeeds();
      refreshSamples();
    }
  };

  const handleExportDataset = () => {
    const allSamples = signClassifier.getSamples();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(allSamples, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `jarvis_sign_dataset_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportDataset = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (Array.isArray(imported)) {
          // Merge imported samples
          imported.forEach((item: any) => {
            if (item.label && item.features && item.handsCount) {
              signClassifier.addSample(item.label, item.features, item.handsCount);
            }
          });
          refreshSamples();
          alert(`Successfully imported ${imported.length} gesture records into the model!`);
        }
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  const handleClearAll = () => {
    if (confirm('Clear all training samples? Recognition will show "No training data available".')) {
      signClassifier.clearAll();
      setSamples([]);
    }
  };

  // Group samples by label
  const sampleCounts: Record<string, number> = {};
  samples.forEach(s => {
    sampleCounts[s.label] = (sampleCounts[s.label] || 0) + 1;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Title & Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold mb-1">
            <Scan className="w-3.5 h-3.5" />
            <span>MODULE A: COMPUTER VISION & CLASSIFICATION</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Sign Recognition & Dataset Trainer
          </h2>
          <p className="text-xs text-slate-400">
            Real-time MediaPipe Hand Landmarker (21 landmarks) + normalized Euclidean KNN classifier.
          </p>
        </div>

        {/* Mode Selector Tabs: Live Camera vs Upload Video */}
        <div className="flex items-center gap-2 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setInputMode('camera')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              inputMode === 'camera'
                ? 'bg-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(0,242,254,0.3)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Live Camera Mode</span>
          </button>

          <button
            onClick={() => setInputMode('video')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              inputMode === 'video'
                ? 'bg-gradient-to-r from-cyan-400 to-blue-600 text-slate-950 shadow-[0_0_15px_rgba(0,242,254,0.3)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Sign Video Mode</span>
          </button>
        </div>
      </div>

      {/* Conditionally Render Mode */}
      {inputMode === 'video' ? (
        <VideoUploadAnalyzer onSampleAdded={refreshSamples} />
      ) : (
        /* Main Grid: Left is Camera & Live Inference, Right is Sample Training Studio */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column (7 cols): Camera Viewfinder & Real-time Classification HUD */}
          <div className="lg:col-span-7 space-y-4">
            <CameraHandTracker
              onHandsDetected={handleHandsDetected}
              heightClass="h-[380px]"
              showControls={true}
            />

            {/* Real-Time Classification Telemetry Card */}
            <div className="p-5 rounded-2xl bg-[#090f1d] border border-cyan-500/30 shadow-xl space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400 uppercase tracking-wider">
                  Live Classifier Inference
                </span>
                <span className={`px-2 py-0.5 rounded font-bold ${
                  recognitionResult.isKnown
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-600'
                    : 'bg-slate-800 text-slate-400'
                }`}>
                  {recognitionResult.isKnown ? `${recognitionResult.confidence}% PROXIMITY` : 'UNMATCHED'}
                </span>
              </div>

              <div className="flex items-baseline justify-between">
                <div className="text-2xl md:text-3xl font-black text-cyan-300 font-mono tracking-tight">
                  {recognitionResult.label}
                </div>
                {recognitionResult.distance > 0 && recognitionResult.distance !== Infinity && (
                  <div className="text-xs font-mono text-slate-400">
                    L2 Dist: {recognitionResult.distance}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono">
                  Hands Detected: {currentDetection ? currentDetection.handCount : 0}
                </span>
                <span className="font-mono text-[11px] text-cyan-400">
                  Normalized Wrist-Origin Relative
                </span>
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): Dataset Collector & Sign Studio */}
          <div className="lg:col-span-5 space-y-5">
            {/* Capture Training Sample Box */}
            <div className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookmarkPlus className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-slate-200">
                    Record Training Sample
                  </h3>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400">
                  IN-BROWSER KNN
                </span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                1. Type sign label below &bull; 2. Hold your hand pose in camera &bull; 3. Click &quot;Capture Landmark Sample&quot;.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1">
                    Gesture / Sign Label Name:
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Hello, Thank you, Yes, Stop..."
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-sans"
                  />
                </div>

                <button
                  onClick={handleCaptureSample}
                  disabled={!currentDetection || currentDetection.hands.length === 0}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 hover:from-cyan-300 hover:to-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,242,254,0.25)] transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Capture Landmark Sample (63-dim)</span>
                </button>
              </div>

              {sampleSuccessNotice && (
                <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-mono flex items-center gap-2 animate-fade-in">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{sampleSuccessNotice}</span>
                </div>
              )}
            </div>

            {/* Quick Action Info Card */}
            <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 text-xs text-slate-300 space-y-1.5">
              <div className="text-cyan-400 font-bold font-mono flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Have a pre-recorded sign video?</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Switch to <strong>&quot;Upload Sign Video Mode&quot;</strong> in the top-right toggle to upload any MP4 video. The AI will scan frames across the video and train the gesture automatically!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Shared Stored Training Samples Library at Bottom */}
      <div className="p-6 rounded-3xl bg-[#090f1d] border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-200">
              Active Trained Gesture Dataset & Model Parameters
            </h3>
            <span className="text-xs font-mono text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
              {samples.length} vectors stored
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportDataset}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-500/40 text-cyan-300 text-xs font-semibold transition-colors cursor-pointer"
              title="Download all trained gesture records as JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Records (JSON)</span>
            </button>

            <label className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-blue-400" />
              <span>Import Records</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportDataset}
                className="hidden"
              />
            </label>

            <button
              onClick={handleResetSeeds}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
              <span>Reset Default Signs</span>
            </button>
            <button
              onClick={handleClearAll}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/40 border border-rose-800/60 text-rose-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          </div>
        </div>

        {Object.keys(sampleCounts).length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-2xl">
            No training data available. Please collect examples via webcam or video upload first.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {Object.entries(sampleCounts).map(([label, count]) => (
              <div
                key={label}
                className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-slate-100 font-mono">
                    {label}
                  </div>
                  <div className="text-[10px] text-cyan-400 font-mono">
                    {count} sample vector(s)
                  </div>
                </div>

                <button
                  onClick={() => handleDeleteLabel(label)}
                  className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                  title="Delete label"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
