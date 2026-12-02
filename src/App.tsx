import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { MeetingMode } from './pages/MeetingMode';
import { LiveRecognition } from './pages/LiveRecognition';
import { SignToSpeech } from './pages/SignToSpeech';
import { SpeechToText } from './pages/SpeechToText';
import { TextToSign } from './pages/TextToSign';
import { DictionaryPage } from './pages/DictionaryPage';
import { AboutPage } from './pages/AboutPage';
import { ActivePage, AppDeviceStatus, ConversationMessage } from './types';
import { mediaPipeService } from './services/mediapipeService';
import { speechService } from './services/speechService';
import { signClassifier } from './modules/signRecognition/classifier';

export const App: React.FC = () => {
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [targetSignSearch, setTargetSignSearch] = useState<string>('');
  const [messages, setMessages] = useState<ConversationMessage[]>([]);

  const [deviceStatus, setDeviceStatus] = useState<AppDeviceStatus>({
    cameraActive: false,
    micActive: false,
    handsDetectedCount: 0,
    leftHandActive: false,
    rightHandActive: false,
    ttsAvailable: speechService.isTTSAvailable(),
    sttAvailable: speechService.isSTTAvailable(),
    mediaPipeReady: false,
  });

  useEffect(() => {
    signClassifier.loadMLPModel();
    const timer = setInterval(() => {
      const status = mediaPipeService.getStatus();
      setDeviceStatus(prev => ({
        ...prev,
        mediaPipeReady: status.isReady,
      }));
    }, 1500);
    return () => clearInterval(timer);
  }, []);

  const handleAddMessage = (msg: Omit<ConversationMessage, 'id' | 'timestamp'>) => {
    const newMessage: ConversationMessage = {
      ...msg,
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const handleClearMessages = () => {
    setMessages([]);
  };

  const handleForwardToSignFromSpeech = (text: string) => {
    setTargetSignSearch(text);
    setActivePage('text-to-sign');
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col font-sans">
      <Navbar activePage={activePage} onNavigate={setActivePage} />

      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        <Sidebar activePage={activePage} onNavigate={setActivePage} />

        <main className="flex-1 p-4 lg:p-8 overflow-y-auto min-h-[calc(100vh-65px)]">
          {activePage === 'dashboard' && (
            <Dashboard
              deviceStatus={deviceStatus}
              onNavigate={setActivePage}
              recentMessages={messages}
              onClearHistory={handleClearMessages}
            />
          )}

          {activePage === 'meeting' && (
            <MeetingMode
              messages={messages}
              onAddMessage={handleAddMessage}
              onClearMessages={handleClearMessages}
            />
          )}

          {activePage === 'recognition' && <LiveRecognition />}

          {activePage === 'sign-to-speech' && (
            <SignToSpeech onAddMessage={handleAddMessage} />
          )}

          {activePage === 'speech-to-text' && (
            <SpeechToText
              onNavigate={setActivePage}
              onAddMessage={handleAddMessage}
              onSendToSign={handleForwardToSignFromSpeech}
            />
          )}

          {activePage === 'text-to-sign' && (
            <TextToSign initialSearchText={targetSignSearch} />
          )}

          {activePage === 'dictionary' && <DictionaryPage />}

          {activePage === 'about' && <AboutPage />}
        </main>
      </div>

      <footer className="border-t border-slate-800/80 bg-[#070b14] px-4 lg:px-8 py-3 text-xs text-slate-500 flex items-center justify-between">
        <span>JARVIS — Indian Sign Language &amp; Multilingual Assistant</span>
        <span className="text-slate-400">2-Hand ISL Recognition &bull; 3D Sign Video</span>
      </footer>
    </div>
  );
};

export default App;
