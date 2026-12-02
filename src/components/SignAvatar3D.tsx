import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { Play, Pause, RotateCcw, Sun, Moon, Hand } from 'lucide-react';
import {
  buildSignPlan,
  HandFKPose,
  REST_LEFT,
  REST_RIGHT,
} from '../modules/signSimulation/signSequenceBuilder';

interface SignAvatar3DProps {
  text: string;
  subtitleOriginal?: string;
  subtitleRomanized?: string | null;
  heightClass?: string;
  autoPlay?: boolean;
}

interface FingerRig {
  root: THREE.Group;    // Knuckle (MCP) pivot
  pipGroup: THREE.Group;// Middle joint (PIP) pivot
  dipGroup: THREE.Group;// Tip joint (DIP) pivot
}

interface SculptedHandRig {
  root: THREE.Group;
  thumb: FingerRig;
  index: FingerRig;
  middle: FingerRig;
  ring: FingerRig;
  pinky: FingerRig;
  currentPose: HandFKPose;
}

function clonePose(p: HandFKPose): HandFKPose {
  return {
    pos: [...p.pos] as [number, number, number],
    rot: [...p.rot] as [number, number, number],
    thumb: { ...p.thumb },
    index: { ...p.index },
    middle: { ...p.middle },
    ring: { ...p.ring },
    pinky: { ...p.pinky },
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPose(cur: HandFKPose, tgt: HandFKPose, alpha: number) {
  for (let i = 0; i < 3; i++) {
    cur.pos[i] = lerp(cur.pos[i], tgt.pos[i], alpha);
    cur.rot[i] = lerp(cur.rot[i], tgt.rot[i], alpha);
  }
  const keys: ('thumb' | 'index' | 'middle' | 'ring' | 'pinky')[] = [
    'thumb',
    'index',
    'middle',
    'ring',
    'pinky',
  ];
  for (const k of keys) {
    cur[k].curl = lerp(cur[k].curl, tgt[k].curl, alpha);
    cur[k].spread = lerp(cur[k].spread || 0, tgt[k].spread || 0, alpha);
  }
}

/**
 * Builds one realistic sculpted anatomical 3D human hand using CapsuleGeometry segments,
 * rounded palm body, fleshy thumb pad, wrist stub, and natural fingernail accents.
 * side: 'right' (signer's right hand -> thumb on -X facing viewer) or 'left' (thumb on +X facing viewer)
 */
function buildSculptedHumanHand(
  side: 'right' | 'left',
  skinMat: THREE.Material,
  creaseMat: THREE.Material,
  nailMat: THREE.Material,
  cuffMat: THREE.Material
): SculptedHandRig {
  const mirrorSign = side === 'right' ? 1 : -1;
  const root = new THREE.Group();

  // 1. Wrist & Forearm Stub (grounds orientation clearly as a human hand from front view)
  const forearmGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.72, 20);
  const forearm = new THREE.Mesh(forearmGeo, skinMat);
  forearm.position.set(0, -0.4, 0);
  forearm.castShadow = true;
  root.add(forearm);

  const cuffGeo = new THREE.CylinderGeometry(0.29, 0.3, 0.14, 20);
  const cuff = new THREE.Mesh(cuffGeo, cuffMat);
  cuff.position.set(0, -0.7, 0);
  root.add(cuff);

  // 2. Sculpted Anatomical Palm (layered rounded capsules + palm pad + knuckle ridge)
  const palmCenter = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.44, 12, 20), skinMat);
  palmCenter.scale.set(1.45, 1.0, 0.56);
  palmCenter.position.set(0, 0.34, 0);
  palmCenter.castShadow = true;
  root.add(palmCenter);

  // Outer hypothenar edge (pinky side cushion)
  const hypoPad = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 10, 16), skinMat);
  hypoPad.scale.set(0.95, 1.0, 0.85);
  hypoPad.position.set(0.28 * mirrorSign, 0.3, 0.02);
  root.add(hypoPad);

  // Fleshy thumb base pad (thenar eminence)
  const thenarPad = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 18), skinMat);
  thenarPad.scale.set(1.05, 1.35, 0.88);
  thenarPad.position.set(-0.26 * mirrorSign, 0.2, 0.08);
  root.add(thenarPad);

  // Subtle palm crease accent
  const palmBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.56, 8, 16), creaseMat);
  palmBridge.rotation.z = Math.PI / 2;
  palmBridge.scale.set(1, 1, 0.72);
  palmBridge.position.set(0.02 * mirrorSign, 0.64, 0);
  root.add(palmBridge);

  // Helper to construct a tapered 3-segment sculpted finger
  const makeFinger = (
    basePos: [number, number, number],
    baseRotZ: number,
    lengths: [number, number, number],
    radii: [number, number, number],
    isThumb: boolean = false
  ): FingerRig => {
    const mcp = new THREE.Group();
    mcp.position.set(basePos[0] * mirrorSign, basePos[1], basePos[2]);
    mcp.rotation.z = baseRotZ * mirrorSign;

    const createSegment = (len: number, r: number, addNail: boolean) => {
      const seg = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 10, 16), skinMat);
      seg.position.y = len * 0.5 + r * 0.2;
      seg.castShadow = true;
      const g = new THREE.Group();
      g.add(seg);

      // Subtle dorsal fingernail plate on tip segment
      if (addNail) {
        const nail = new THREE.Mesh(new THREE.BoxGeometry(r * 1.15, len * 0.75, r * 0.35), nailMat);
        nail.position.set(0, len * 0.75, -r * 0.82);
        g.add(nail);
      }
      return g;
    };

    const proxGroup = createSegment(lengths[0], radii[0], false);
    mcp.add(proxGroup);

    const pipGroup = new THREE.Group();
    pipGroup.position.set(0, lengths[0] + radii[0] * 0.45, 0);
    const midGroup = createSegment(lengths[1], radii[1], false);
    pipGroup.add(midGroup);
    mcp.add(pipGroup);

    const dipGroup = new THREE.Group();
    dipGroup.position.set(0, lengths[1] + radii[1] * 0.45, 0);
    const distGroup = createSegment(lengths[2], radii[2], true);
    dipGroup.add(distGroup);
    pipGroup.add(dipGroup);

    // For thumb, rotate slightly inward toward palm so curling looks natural
    if (isThumb) {
      mcp.rotation.y = 0.55 * mirrorSign;
    }

    root.add(mcp);
    return { root: mcp, pipGroup, dipGroup };
  };

  const thumb = makeFinger([-0.36, 0.24, 0.12], 0.52, [0.22, 0.2, 0.16], [0.115, 0.1, 0.088], true);
  const index = makeFinger([-0.27, 0.68, 0.0], 0.08, [0.28, 0.22, 0.17], [0.095, 0.085, 0.075]);
  const middle = makeFinger([-0.08, 0.72, 0.0], 0.02, [0.32, 0.25, 0.18], [0.098, 0.088, 0.076]);
  const ring = makeFinger([0.11, 0.69, 0.0], -0.04, [0.29, 0.23, 0.17], [0.092, 0.082, 0.072]);
  const pinky = makeFinger([0.28, 0.63, 0.0], -0.12, [0.22, 0.17, 0.14], [0.082, 0.074, 0.065]);

  return {
    root,
    thumb,
    index,
    middle,
    ring,
    pinky,
    currentPose: clonePose(side === 'right' ? REST_RIGHT : REST_LEFT),
  };
}

function applyFKToRig(rig: SculptedHandRig, side: 'right' | 'left') {
  const p = rig.currentPose;
  const mirrorSign = side === 'right' ? 1 : -1;

  rig.root.position.set(p.pos[0], p.pos[1], p.pos[2]);
  rig.root.rotation.set(p.rot[0], p.rot[1], p.rot[2]);

  const applyFinger = (f: FingerRig, spec: { curl: number; spread?: number }, baseAngle: number, isThumb = false) => {
    const c = Math.max(0, Math.min(1.5, spec.curl));
    if (isThumb) {
      f.root.rotation.x = c * 0.55;
      f.root.rotation.z = (baseAngle + (spec.spread || 0)) * mirrorSign;
      f.pipGroup.rotation.x = c * 0.75;
      f.dipGroup.rotation.x = c * 0.65;
    } else {
      f.root.rotation.x = c * 0.92;
      f.root.rotation.z = (baseAngle + (spec.spread || 0)) * mirrorSign;
      f.pipGroup.rotation.x = c * 1.15;
      f.dipGroup.rotation.x = c * 0.85;
    }
  };

  applyFinger(rig.thumb, p.thumb, 0.45, true);
  applyFinger(rig.index, p.index, 0.06);
  applyFinger(rig.middle, p.middle, 0.01);
  applyFinger(rig.ring, p.ring, -0.04);
  applyFinger(rig.pinky, p.pinky, -0.1);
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

  const plan = useMemo(() => buildSignPlan(text || 'What are you doing?', mode), [text, mode]);
  const steps = plan.steps;

  useEffect(() => {
    setActiveStepIdx(0);
    setIsPlaying(autoPlay);
  }, [text, mode, autoPlay]);

  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const activeStepIdxRef = useRef(activeStepIdx);
  activeStepIdxRef.current = activeStepIdx;
  const lightThemeRef = useRef(isLightTheme);
  lightThemeRef.current = isLightTheme;

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    bgLight: THREE.Color;
    bgDark: THREE.Color;
  } | null>(null);

  useEffect(() => {
    if (!isPlaying || steps.length === 0) return;
    const currentStep = steps[activeStepIdx] || steps[0];
    const stepDuration = Math.max(420, Math.round(currentStep.durationMs / speed));

    const timer = setTimeout(() => {
      if (activeStepIdx + 1 < steps.length) {
        setActiveStepIdx(activeStepIdx + 1);
      } else {
        setActiveStepIdx(0);
      }
    }, stepDuration);

    return () => clearTimeout(timer);
  }, [isPlaying, activeStepIdx, steps, speed]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 320;

    const scene = new THREE.Scene();
    const bgLight = new THREE.Color(0xf4f7fb);
    const bgDark = new THREE.Color(0x090f1d);
    scene.background = lightThemeRef.current ? bgLight : bgDark;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.05, 4.4);
    camera.lookAt(0, -0.1, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Warm studio 3-point lighting for natural human skin shading
    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    const keyLight = new THREE.DirectionalLight(0xfff6ed, 1.05);
    keyLight.position.set(2.5, 4.5, 5);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
    fillLight.position.set(-4, 1.5, 3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.3);
    rimLight.position.set(0, -2, -4);
    scene.add(rimLight);

    // Subtle desk/floor plane indicator
    const grid = new THREE.GridHelper(6, 12, 0x94a3b8, 0xcbd5e1);
    grid.position.y = -1.6;
    (grid.material as THREE.Material).opacity = 0.25;
    (grid.material as THREE.Material).transparent = true;
    scene.add(grid);

    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xeeb99d,
      roughness: 0.52,
      metalness: 0.04,
    });
    const creaseMat = new THREE.MeshStandardMaterial({
      color: 0xdfa284,
      roughness: 0.58,
      metalness: 0.02,
    });
    const nailMat = new THREE.MeshStandardMaterial({
      color: 0xf8dcd0,
      roughness: 0.3,
      metalness: 0.05,
    });
    const cuffMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.6,
    });

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const rightHandRig = buildSculptedHumanHand('right', skinMat, creaseMat, nailMat, cuffMat);
    const leftHandRig = buildSculptedHumanHand('left', skinMat, creaseMat, nailMat, cuffMat);
    stageGroup.add(rightHandRig.root);
    stageGroup.add(leftHandRig.root);

    sceneRefs.current = { scene, bgLight, bgDark };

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
      targetRotY = Math.max(-0.85, Math.min(0.85, targetRotY));
      prevX = e.clientX;
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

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
        const frameIdx = step.frames.length === 1
          ? 0
          : Math.floor((elapsed * 2.1 * speedRef.current) % step.frames.length);
        const kf = step.frames[frameIdx];

        const alpha = Math.min(0.24, 0.14 * speedRef.current);
        lerpPose(rightHandRig.currentPose, kf.right, alpha);
        lerpPose(leftHandRig.currentPose, kf.left, alpha);
      }

      applyFKToRig(rightHandRig, 'right');
      applyFKToRig(leftHandRig, 'left');

      stageGroup.rotation.y += (targetRotY - stageGroup.rotation.y) * 0.1;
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

  useEffect(() => {
    if (!sceneRefs.current) return;
    sceneRefs.current.scene.background = isLightTheme
      ? sceneRefs.current.bgLight
      : sceneRefs.current.bgDark;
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
      {/* 3D Human Dual-Hand Viewport */}
      <div className={`relative w-full ${heightClass} overflow-hidden select-none`}>
        <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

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
                {activeStep.type === 'word' ? activeStep.token : `Letter "${activeStep.token}"`}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-700 font-semibold">
                {activeStep.handsCount === 2 ? '2 Hands' : '1 Hand'}
              </span>
            </div>
          </div>
        )}

        {/* Mode & Theme Toggle */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            onClick={() => setMode(m => (m === 'smart' ? 'fingerspell' : 'smart'))}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold backdrop-blur-md cursor-pointer ${
              isLightTheme
                ? 'bg-white/90 border-slate-200 text-slate-700 hover:bg-slate-100'
                : 'bg-slate-950/80 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            {mode === 'smart' ? 'Natural ISL + Spelling' : 'Letters Only (A-Z)'}
          </button>

          <button
            onClick={() => setIsLightTheme(prev => !prev)}
            className={`p-1.5 rounded-lg border backdrop-blur-md cursor-pointer ${
              isLightTheme
                ? 'bg-white/90 border-slate-200 text-slate-600 hover:text-slate-900'
                : 'bg-slate-950/80 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            {isLightTheme ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Playback Controls */}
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
            title="Replay"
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

      {/* Synchronized Subtitles & ISL Sequence Bar */}
      <div
        className={`px-4 py-3 border-t space-y-2 ${
          isLightTheme ? 'bg-slate-50/90 border-slate-200' : 'bg-[#0b1222] border-slate-800'
        }`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-sm font-bold leading-snug">
              &quot;{plan.originalSentence}&quot;
            </div>
            {subtitleOriginal && subtitleOriginal !== plan.originalSentence && (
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

        {/* Clickable Word & Letter Sequence */}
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
