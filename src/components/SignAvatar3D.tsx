import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { Play, Pause, RotateCcw, Sun, Moon, Sparkles, Hand } from 'lucide-react';
import {
  buildSignSequence,
  REST_HAND_LEFT,
  REST_HAND_RIGHT,
  SignAnimationStep,
  Vec3,
} from '../modules/signSimulation/signSequenceBuilder';

interface SignAvatar3DProps {
  text: string;
  subtitleOriginal?: string;
  subtitleRomanized?: string | null;
  heightClass?: string;
  autoPlay?: boolean;
}

// Standard 20 skeletal segments for a 21-point hand
const BONE_PAIRS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [0, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [0, 13], [13, 14], [14, 15], [15, 16],// Ring
  [0, 17], [17, 18], [18, 19], [19, 20],// Pinky
  [5, 9], [9, 13], [13, 17],            // Palm knuckles bridge
];

// Palm triangle fan indices (using landmarks 0, 1, 5, 9, 13, 17)
const PALM_TRIANGLES = [
  0, 1, 5,
  0, 5, 9,
  0, 9, 13,
  0, 13, 17,
];

interface HandRig {
  group: THREE.Group;
  joints: THREE.Mesh[];
  bones: { mesh: THREE.Mesh; pair: [number, number]; radius: number }[];
  palmGeo: THREE.BufferGeometry;
  palmMesh: THREE.Mesh;
  currentPts: THREE.Vector3[];
  targetPts: THREE.Vector3[];
}

function toWorld(pt: Vec3): THREE.Vector3 {
  // MediaPipe has Y down and Z toward camera -> Three.js has Y up and Z toward viewer
  return new THREE.Vector3(pt[0] * 0.9, -pt[1] * 0.9 - 0.55, -pt[2] * 0.9);
}

function createHandRig(
  jointMat: THREE.Material,
  tipMat: THREE.Material,
  boneMat: THREE.Material,
  palmMat: THREE.Material,
  initialPose: Vec3[]
): HandRig {
  const group = new THREE.Group();
  const joints: THREE.Mesh[] = [];
  const currentPts: THREE.Vector3[] = initialPose.map(toWorld);
  const targetPts: THREE.Vector3[] = initialPose.map(toWorld);

  const jointGeo = new THREE.SphereGeometry(0.068, 16, 16);
  const wristGeo = new THREE.SphereGeometry(0.095, 16, 16);
  const tipGeo = new THREE.SphereGeometry(0.062, 16, 16);

  for (let i = 0; i < 21; i++) {
    const isWrist = i === 0;
    const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
    const mesh = new THREE.Mesh(
      isWrist ? wristGeo : isTip ? tipGeo : jointGeo,
      isTip ? tipMat : jointMat
    );
    mesh.position.copy(currentPts[i]);
    mesh.castShadow = true;
    group.add(mesh);
    joints.push(mesh);
  }

  const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 12);
  const bones = BONE_PAIRS.map(([a, b]) => {
    const isPalmEdge = a === 0 || b === 5 || b === 9 || b === 13;
    const radius = isPalmEdge ? 0.056 : 0.048;
    const mesh = new THREE.Mesh(unitCylGeo, boneMat);
    mesh.castShadow = true;
    group.add(mesh);
    return { mesh, pair: [a, b] as [number, number], radius };
  });

  // Palm soft surface mesh
  const palmGeo = new THREE.BufferGeometry();
  const palmPositions = new Float32Array(PALM_TRIANGLES.length * 3);
  palmGeo.setAttribute('position', new THREE.BufferAttribute(palmPositions, 3));
  const palmMesh = new THREE.Mesh(palmGeo, palmMat);
  group.add(palmMesh);

  return { group, joints, bones, palmGeo, palmMesh, currentPts, targetPts };
}

const UP_VEC = new THREE.Vector3(0, 1, 0);
const TMP_DIR = new THREE.Vector3();
const TMP_MID = new THREE.Vector3();

function updateHandRigGeometry(rig: HandRig, alpha: number) {
  for (let i = 0; i < 21; i++) {
    rig.currentPts[i].lerp(rig.targetPts[i], alpha);
    rig.joints[i].position.copy(rig.currentPts[i]);
  }

  for (const bone of rig.bones) {
    const p1 = rig.currentPts[bone.pair[0]];
    const p2 = rig.currentPts[bone.pair[1]];
    TMP_DIR.subVectors(p2, p1);
    const len = TMP_DIR.length();
    if (len < 0.0001) {
      bone.mesh.visible = false;
      continue;
    }
    bone.mesh.visible = true;
    TMP_MID.addVectors(p1, p2).multiplyScalar(0.5);
    bone.mesh.position.copy(TMP_MID);
    bone.mesh.scale.set(bone.radius, len, bone.radius);
    TMP_DIR.normalize();
    bone.mesh.quaternion.setFromUnitVectors(UP_VEC, TMP_DIR);
  }

  const posAttr = rig.palmGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < PALM_TRIANGLES.length; i++) {
    const pt = rig.currentPts[PALM_TRIANGLES[i]];
    posAttr.setXYZ(i, pt.x, pt.y, pt.z);
  }
  posAttr.needsUpdate = true;
  rig.palmGeo.computeVertexNormals();
}

export const SignAvatar3D: React.FC<SignAvatar3DProps> = ({
  text,
  subtitleOriginal,
  subtitleRomanized,
  heightClass = 'h-[320px]',
  autoPlay = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isLightTheme, setIsLightTheme] = useState<boolean>(true);
  const [mode, setMode] = useState<'smart' | 'fingerspell'>('smart');
  const [speed, setSpeed] = useState<number>(1.0);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);

  const steps: SignAnimationStep[] = useMemo(() => {
    const built = buildSignSequence(text || 'Hello', mode);
    return built.length > 0 ? built : buildSignSequence('Hello', 'smart');
  }, [text, mode]);

  // Reset timeline cleanly whenever input phrase or mode changes
  useEffect(() => {
    setActiveStepIdx(0);
    setIsPlaying(autoPlay);
  }, [text, mode, autoPlay]);

  // Refs synced to animation loop
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const activeStepIdxRef = useRef(activeStepIdx);
  activeStepIdxRef.current = activeStepIdx;
  const lightThemeRef = useRef(isLightTheme);
  lightThemeRef.current = isLightTheme;

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    rig1: HandRig;
    rig2: HandRig;
    bgColorLight: THREE.Color;
    bgColorDark: THREE.Color;
    grid: THREE.GridHelper;
  } | null>(null);

  // Playback timer driving steps & sub-frames
  useEffect(() => {
    if (!isPlaying || steps.length === 0) return;

    const currentStep = steps[activeStepIdx] || steps[0];
    const stepDuration = Math.max(380, Math.round(currentStep.durationMs / speed));

    const timer = setTimeout(() => {
      if (activeStepIdx + 1 < steps.length) {
        setActiveStepIdx(activeStepIdx + 1);
      } else {
        // Loop smoothly after short pause
        setActiveStepIdx(0);
      }
    }, stepDuration);

    return () => clearTimeout(timer);
  }, [isPlaying, activeStepIdx, steps, speed]);

  // Initialize Three.js WebGL stage once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 320;

    const scene = new THREE.Scene();
    const bgColorLight = new THREE.Color(0xf4f7fb);
    const bgColorDark = new THREE.Color(0x090f1d);
    scene.background = lightThemeRef.current ? bgColorLight : bgColorDark;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.55, 5.2);
    camera.lookAt(0, 0.25, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio 3-point lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.0);
    keyLight.position.set(3, 5, 4);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
    fillLight.position.set(-4, 2, 3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 0.35);
    rimLight.position.set(0, -3, -4);
    scene.add(rimLight);

    // Subtle floor grid
    const grid = new THREE.GridHelper(8, 16, 0x94a3b8, 0xcbd5e1);
    grid.position.y = -1.65;
    (grid.material as THREE.Material).opacity = 0.28;
    (grid.material as THREE.Material).transparent = true;
    scene.add(grid);

    // Materials: Sleek skin/studio ceramic aesthetic
    const jointMat = new THREE.MeshStandardMaterial({
      color: 0xe2a898,
      roughness: 0.45,
      metalness: 0.08,
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.3,
      metalness: 0.2,
    });
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xf1c2b2,
      roughness: 0.5,
      metalness: 0.05,
    });
    const palmMat = new THREE.MeshStandardMaterial({
      color: 0xeab6a6,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const rig1 = createHandRig(jointMat, tipMat, boneMat, palmMat, REST_HAND_LEFT);
    const rig2 = createHandRig(jointMat, tipMat, boneMat, palmMat, REST_HAND_RIGHT);
    stageGroup.add(rig1.group);
    stageGroup.add(rig2.group);

    sceneRefs.current = { scene, rig1, rig2, bgColorLight, bgColorDark, grid };

    // Mouse / Touch drag to inspect 3D angle
    let isDragging = false;
    let prevX = 0;
    let targetRotY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      targetRotY += (e.clientX - prevX) * 0.01;
      targetRotY = Math.max(-0.9, Math.min(0.9, targetRotY));
      prevX = e.clientX;
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for responsive container
    const resizeObs = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObs.observe(container);

    let animId = 0;
    const startTime = performance.now();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = (performance.now() - startTime) * 0.001;

      const curSteps = stepsRef.current;
      const idx = Math.min(activeStepIdxRef.current, Math.max(0, curSteps.length - 1));
      const step = curSteps[idx];

      if (step && step.frames.length > 0) {
        // Oscillate smoothly between keyframes if a word has 2-3 motion frames
        const frameCount = step.frames.length;
        const subIdx = frameCount === 1
          ? 0
          : Math.floor((elapsed * 2.2 * speedRef.current) % frameCount);
        const frame = step.frames[subIdx];

        if (frame.hand1 && frame.hand1.length === 21) {
          for (let i = 0; i < 21; i++) {
            rig1.targetPts[i].copy(toWorld(frame.hand1[i]));
          }
        }
        if (frame.hand2 && frame.hand2.length === 21) {
          for (let i = 0; i < 21; i++) {
            rig2.targetPts[i].copy(toWorld(frame.hand2[i]));
          }
        } else {
          // Rest second hand gently at bottom right when 1-hand sign is shown
          for (let i = 0; i < 21; i++) {
            rig2.targetPts[i].copy(toWorld(REST_HAND_RIGHT[i]));
          }
        }
      }

      // Smooth 60fps pose interpolation
      const lerpAlpha = Math.min(0.24, 0.14 * speedRef.current);
      updateHandRigGeometry(rig1, lerpAlpha);
      updateHandRigGeometry(rig2, lerpAlpha);

      // Gentle breathing / studio hover + user drag rotation
      stageGroup.rotation.y += (targetRotY - stageGroup.rotation.y) * 0.1;
      stageGroup.position.y = Math.sin(elapsed * 1.6) * 0.03;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObs.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
    };
  }, []);

  // Update Three.js theme background cleanly
  useEffect(() => {
    if (!sceneRefs.current) return;
    sceneRefs.current.scene.background = isLightTheme
      ? sceneRefs.current.bgColorLight
      : sceneRefs.current.bgColorDark;
  }, [isLightTheme]);

  const activeStep = steps[activeStepIdx] || steps[0];

  return (
    <div
      className={`relative rounded-2xl border overflow-hidden flex flex-col transition-colors ${
        isLightTheme
          ? 'bg-white border-slate-200 text-slate-800 shadow-sm'
          : 'bg-[#090f1d] border-slate-800 text-slate-100'
      }`}
    >
      {/* 3D WebGL Viewport */}
      <div className={`relative w-full ${heightClass} overflow-hidden select-none`}>
        <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Top-left Active Sign Badge */}
        {activeStep && (
          <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
            <div
              className={`px-3 py-1 rounded-xl backdrop-blur-md border flex items-center gap-2 ${
                isLightTheme
                  ? 'bg-white/90 border-slate-200 text-slate-900 shadow-sm'
                  : 'bg-slate-950/85 border-slate-700 text-white'
              }`}
            >
              <Hand className="w-3.5 h-3.5 text-cyan-600" />
              <span className="text-xs font-bold tracking-wide">
                {activeStep.type === 'word' ? activeStep.token.toUpperCase() : `Letter "${activeStep.token}"`}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-700 font-semibold">
                {activeStep.handsCount === 2 ? '2 Hands' : '1 Hand'}
              </span>
            </div>
          </div>
        )}

        {/* Top-right Controls: Mode + Theme */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            onClick={() => setMode(m => (m === 'smart' ? 'fingerspell' : 'smart'))}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold backdrop-blur-md transition-colors cursor-pointer ${
              isLightTheme
                ? 'bg-white/90 border-slate-200 text-slate-700 hover:bg-slate-100'
                : 'bg-slate-950/80 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Switch between Word Signs + Spelling vs Full Letter-by-Letter Spelling"
          >
            {mode === 'smart' ? 'Words + Letters' : 'Letters Only (A-Z)'}
          </button>

          <button
            onClick={() => setIsLightTheme(prev => !prev)}
            className={`p-1.5 rounded-lg border backdrop-blur-md transition-colors cursor-pointer ${
              isLightTheme
                ? 'bg-white/90 border-slate-200 text-slate-600 hover:text-slate-900'
                : 'bg-slate-950/80 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title={isLightTheme ? 'Dark background' : 'Light studio background'}
          >
            {isLightTheme ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Bottom-right Play/Pause/Speed pill */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
          <button
            onClick={() => setIsPlaying(p => !p)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            onClick={() => {
              setActiveStepIdx(0);
              setIsPlaying(true);
            }}
            className={`p-1.5 rounded-lg border backdrop-blur-md cursor-pointer ${
              isLightTheme
                ? 'bg-white/90 border-slate-200 text-slate-700 hover:bg-slate-100'
                : 'bg-slate-950/85 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Replay animation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setSpeed(s => (s === 1 ? 1.5 : s === 1.5 ? 0.75 : 1))}
            className={`px-2 py-1 rounded-lg border text-[11px] font-mono font-semibold backdrop-blur-md cursor-pointer ${
              isLightTheme
                ? 'bg-white/90 border-slate-200 text-slate-700 hover:bg-slate-100'
                : 'bg-slate-950/85 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            {speed}x
          </button>
        </div>
      </div>

      {/* Synchronized Subtitles & Word/Letter Sequence Strip */}
      <div
        className={`px-4 py-3 border-t space-y-2 ${
          isLightTheme ? 'bg-slate-50/90 border-slate-200' : 'bg-[#0b1222] border-slate-800'
        }`}
      >
        {/* Subtitle Text */}
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-sm font-bold leading-snug">
              &quot;{text || 'Hello'}&quot;
            </div>
            {subtitleOriginal && subtitleOriginal !== text && (
              <div className={`text-xs mt-0.5 ${isLightTheme ? 'text-slate-600' : 'text-slate-300'}`}>
                {subtitleOriginal}
                {subtitleRomanized && (
                  <span className="ml-2 text-cyan-600 font-medium">({subtitleRomanized})</span>
                )}
              </div>
            )}
          </div>
          {activeStep && (
            <div className={`text-[11px] ${isLightTheme ? 'text-slate-500' : 'text-slate-400'}`}>
              {activeStep.description}
            </div>
          )}
        </div>

        {/* Clickable Sequence Chips */}
        <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto pt-1">
          {steps.map((s, idx) => {
            const active = idx === activeStepIdx;
            return (
              <button
                key={s.id}
                onClick={() => {
                  setActiveStepIdx(idx);
                  setIsPlaying(false);
                }}
                className={`px-2 py-0.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-cyan-600 text-white shadow-sm scale-105'
                    : isLightTheme
                      ? 'bg-white border border-slate-200 text-slate-600 hover:border-cyan-400'
                      : 'bg-slate-900 border border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                {s.token}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
