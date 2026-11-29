import React from 'react';
import { 
  Info, 
  Cpu, 
  Bot, 
  ShieldCheck, 
  Code2, 
  Sparkles, 
  CheckCircle2, 
  Layers, 
  Wifi, 
  Eye, 
  Mic, 
  Volume2,
  Lock
} from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-16">
      {/* Title */}
      <div className="border-b border-slate-800/80 pb-4">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold mb-1">
          <Info className="w-3.5 h-3.5" />
          <span>ACADEMIC INNOVATION SPECIFICATION</span>
        </div>
        <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
          About Project JARVIS
        </h2>
        <p className="text-xs text-slate-400">
          Third-Year Electronics & Computer Science (ECS) Academic Innovation & Engineering Architecture.
        </p>
      </div>

      {/* Project Overview Card */}
      <div className="p-6 md:p-8 rounded-3xl bg-[#090f1d] border border-cyan-500/20 shadow-2xl space-y-6">
        <div>
          <h3 className="text-xl font-bold text-cyan-300 mb-2">
            JARVIS — AI-Based Sign Language Communication Assistant
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed font-sans">
            &quot;Breaking Communication Barriers Through Intelligent Technology.&quot;
          </p>
        </div>

        {/* Problem vs Solution */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="text-xs font-mono uppercase tracking-wider text-rose-400 font-bold">
              The Objective
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Communication between sign language and spoken language channels has historically required human intermediaries or complex setups. Direct, real-time two-way translation enables direct, fluid interaction across personal, academic, and executive environments.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
              The JARVIS Solution
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              JARVIS creates an autonomous, bidirectional digital bridge between Sign Language and Spoken Voice channels. By leveraging edge computer vision for real-time dual-hand landmark tracking, browser-native machine learning classification, speech synthesis, and multilingual acoustic recognition, both modalities connect seamlessly.
            </p>
          </div>
        </div>
      </div>

      {/* Technology Stack Grid */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold font-mono tracking-wider text-slate-300 uppercase flex items-center gap-2">
          <Code2 className="w-4 h-4 text-cyan-400" />
          <span>Engineering Technology Stack</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {[
            { name: 'Computer Vision', detail: 'MediaPipe Tasks Vision (21 Landmarks)', color: 'text-cyan-400' },
            { name: 'Machine Learning', detail: 'Normalized Euclidean KNN Classifier', color: 'text-blue-400' },
            { name: 'Speech Synthesis', detail: 'Web Speech API SpeechSynthesis', color: 'text-emerald-400' },
            { name: 'Speech Recognition', detail: 'Web Speech API SpeechRecognition', color: 'text-purple-400' },
            { name: 'Frontend Architecture', detail: 'React 18 + TypeScript + Vite', color: 'text-sky-400' },
            { name: 'Styling & UI Design', detail: 'Tailwind CSS + Glassmorphism', color: 'text-teal-400' },
            { name: 'Data Persistence', detail: 'Client LocalStorage & IndexedDB', color: 'text-amber-400' },
            { name: 'Edge Compatibility', detail: 'Browser WASM / Zero Server Cost', color: 'text-indigo-400' },
          ].map((tech) => (
            <div key={tech.name} className="p-4 rounded-xl bg-[#090f1d] border border-slate-800">
              <div className={`text-xs font-bold font-mono mb-1 ${tech.color}`}>
                {tech.name}
              </div>
              <p className="text-[11px] text-slate-400">
                {tech.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Future Scope & Roadmap */}
      <div className="p-6 md:p-8 rounded-3xl bg-[#090f1d] border border-slate-800 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Academic Roadmap & Future Scope</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-300">
          <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800">
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">Expanded ISL Vocabulary:</strong> Scaling from the initial 10 demonstration phrases to a comprehensive 1,000+ sign repository.
            </div>
          </div>
          <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800">
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">Dynamic Temporal Recognition:</strong> Implementing LSTM / GRU recurrent neural networks to capture continuous hand motion trajectories over time.
            </div>
          </div>
          <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800">
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">Continuous Sentence Translation:</strong> Modeling ISL Topic-Comment grammatical restructuring with NLP transformers.
            </div>
          </div>
          <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800">
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">Multi-Lingual Regional Support:</strong> Adding Hindi, Tamil, Telugu, and other Indian regional languages to speech engines.
            </div>
          </div>
        </div>
      </div>

      {/* Cloud Deployment & Backend ML Pipeline Architecture */}
      <div className="p-6 md:p-8 rounded-3xl bg-[#090f1d] border border-blue-500/30 space-y-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-blue-950/80 border border-blue-500/40 text-blue-400">
            <Cpu className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-mono text-cyan-400 uppercase tracking-wider font-semibold">
              Deployment & Backend Architecture
            </div>
            <h3 className="text-xl font-bold text-white">
              Vercel Deployment & Scalable Backend Pipeline
            </h3>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          JARVIS is built with an enterprise client-server decoupled architecture ready for immediate Vercel hosting and external Python ML backend integration:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Frontend Deployment: Vercel */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-cyan-500/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-mono text-cyan-300">
                Frontend: Vercel Edge Network
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400">
                GLOBAL CDN
              </span>
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5 font-sans">
              <li>&bull; Connect GitHub repository directly to Vercel for zero-config auto-deploys</li>
              <li>&bull; Built with static Vite bundler for blazing-fast 50ms edge delivery</li>
              <li>&bull; MediaPipe WebAssembly runs 100% in client browser (zero server GPU costs)</li>
              <li>&bull; LocalStorage & IndexedDB maintain user-trained gesture records on the client</li>
              <li>&bull; Instant 1-click JSON export/import for backing up training datasets</li>
            </ul>
          </div>

          {/* Backend AI Node: Python / FastAPI */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-blue-500/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-mono text-blue-300">
                Backend: Python / FastAPI & Cloud Storage
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-400">
                RENDER / RAILWAY
              </span>
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5 font-sans">
              <li>&bull; Video Uploads: Streamed directly to Cloud Object Storage (Vercel Blob / S3 / Cloudinary)</li>
              <li>&bull; Model Training: Backend FastAPI worker runs PyTorch / LSTM / MediaPipe across batch videos</li>
              <li>&bull; Database: PostgreSQL / Supabase stores synchronized sign language records & vocabulary</li>
              <li>&bull; REST & WebSocket endpoints for continuous dynamic sentence recognition</li>
              <li>&bull; Host free backend instances on Render.com or Railway.app</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Privacy Notice Card */}
      <div className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800 flex items-start gap-3">
        <Lock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-emerald-300">Privacy & Data Governance:</strong> JARVIS processes camera frames and acoustic audio directly inside client browser memory using WebAssembly. No video streams, audio recordings, or training landmark vectors are transmitted to external cloud servers by default.
        </div>
      </div>
    </div>
  );
};
