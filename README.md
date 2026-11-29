# JARVIS — AI-Based Sign Language Communication Assistant
### Third-Year Electronics & Computer Science (ECS) Academic Innovation Prototype

> **"Breaking Communication Barriers Through Intelligent Technology."**

---

## 1. Project Overview

**JARVIS** is an artificial intelligence-powered communication assistant engineered to establish a bidirectional bridge between deaf or non-speaking individuals and hearing executives. 

### Communication Workflows:
1. **Flow 1: Sign Language to Speech (Client $\to$ Executive)**
   - Webcam captures continuous hand movements.
   - MediaPipe Tasks Vision detects up to 2 hands and extracts 21 3D spatial landmarks per hand.
   - Landmarks are translated to the wrist origin and normalized by palm scale.
   - An in-browser $k$-Nearest Neighbors (KNN) classifier recognizes the sign gesture.
   - Recognized English labels are announced verbally via the browser `SpeechSynthesis` engine with an anti-spam cooldown.

2. **Flow 2: Speech to Sign Language (Executive $\to$ Client)**
   - Microphone captures acoustic speech from the hearing participant.
   - Web Speech API `SpeechRecognition` transcribes speech into text in real time.
   - The query is matched against the Indian Sign Language (ISL) verified dictionary.
   - Corresponding ISL reference media and linguistic syntax breakdowns are rendered.

---

## 2. Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React icons
- **Computer Vision:** `@mediapipe/tasks-vision` (Hand Landmarker 21 3D landmarks, dual-hand detection, skeleton drawing)
- **Machine Learning:** Normalized Euclidean feature extractor + $k$-Nearest Neighbors classifier
- **Speech Engine:** Web Speech API (`SpeechRecognition` for STT, `SpeechSynthesis` for TTS)
- **Data & Storage:** Local JSON Lexicon, Browser `LocalStorage`
- **Robotics Target Architecture:** Raspberry Pi 5 (central vision/AI host) + ESP32 (motor actuation & telemetry)

---

## 3. Website Pages & Modules

1. **Dashboard:** Hardware diagnostic telemetry (Camera, Mic, MediaPipe, Speech), welcome banner, quick module access, and recent dialogue logs.
2. **Professional Meeting Mode (Core Feature):** Split-screen executive boardroom interface:
   - **Left Panel (Deaf Client):** Live webcam, dual-hand tracking HUD, recognized sign, and Speak Result button.
   - **Right Panel (Hearing Executive):** Microphone speech recognition, manual text fallback, and sign language video player.
   - **Bottom Section:** Synchronized meeting transcript dialogue with timestamps and repeat audio controls.
3. **Live Sign Recognition & Dataset Trainer:** Interactive MediaPipe HUD showing live 21-point skeletons, Euclidean distance metrics, custom sign sample recording, and sample repository manager.
4. **Sign to Speech:** Continuous gesture-to-voice synthesizer with anti-spam cooldown, playback controls (Pause/Resume/Stop/Repeat), speed rate, and pitch modulation.
5. **Speech to Text:** Hearing person microphone speech capture, live transcript buffering, copy-to-clipboard, and direct forwarding to the sign visualizer.
6. **Text to Sign Language:** Lexicon search matching English sentences to verified ISL dictionary entries with grammatical Topic-Comment annotations.
7. **Sign Language Dictionary:** Comprehensive database categorized into Greetings, Business, Meetings, Numbers, and Professional communication with local entry creation.
8. **About Project:** Academic specification, problem statement, technology stack breakdown, privacy policy, and Raspberry Pi 5 + ESP32 robotics deployment architecture.

---

## 4. Local Execution Instructions

### Prerequisites
- Node.js (v18.0.0 or higher recommended, tested on Node v24)
- npm (tested on npm 11.6+)
- A modern web browser with Webcam and Microphone access (Google Chrome or Microsoft Edge recommended for full Web Speech API support)

### Run the Development Server
```bash
cd "C:\Users\karth\.gemini\antigravity\scratch\jarvis-sign-language-assistant"
npm run dev
```

The application will start on:
```
http://localhost:5173
```

---

## 5. Live Demonstration Guide for Viva / Presentation

1. **Dashboard Demonstration:** Show the live hardware status pills on the top navigation bar (CAM, HANDS, MIC, TTS).
2. **Meeting Mode Demonstration (The Main Scenario):**
   - Click **Start Meeting Mode**.
   - Click **Start Camera** on the left panel (allow webcam permissions).
   - Perform a supported sign (e.g., Open hand for "Hello" or Thumbs-up for "Good morning").
   - Watch the HUD lock onto the 21 landmarks, identify the sign, and automatically speak it aloud through the vocalizer.
   - On the right panel, click **Start Mic** or type *"Good morning. How is our project progressing?"* into the input box.
   - Watch the right panel display the transcript and load the corresponding sign demonstration.
   - Review the bottom transcript displaying the complete bidirectional conversation.
3. **Live Training Studio Demonstration:**
   - Navigate to **Live Recognition**.
   - Type a custom sign label (e.g., *"Agreement"*).
   - Hold your hand gesture in front of the camera and click **Capture Landmark Sample**.
   - Demonstrate the newly trained sign being recognized immediately by the lightweight KNN classifier!
4. **Dictionary Demonstration:**
   - Navigate to **ISL Dictionary** to show the categorized vocabulary and honest verification badges.

---

## 6. Academic Disclaimer & Future Scope

- **Indian Sign Language (ISL):** ISL has its own distinct spatial grammar, facial morphology, and syntax. The current prototype focuses on static pose classification and verified phrase matching.
- **Future Robotics Deployment:** The software is architected to run as a local web service on a Raspberry Pi 5 connected to an ESP32 microcontroller for mobile robotic assistance.
