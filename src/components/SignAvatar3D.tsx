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
  root: THREE.Group;
  pipGroup: THREE.Group;
  dipGroup: THREE.Group;
}

interface GlovedHandRig {
  root: THREE.Group;
  thumb: FingerRig;
  index: FingerRig;
  middle: FingerRig;
  ring: FingerRig;
  pinky: FingerRig;
  currentPose: HandFKPose;
  wristConnector: THREE.Mesh;
  mountPos: THREE.Vector3;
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
    'thumb', 'index', 'middle', 'ring', 'pinky',
  ];
  for (const k of keys) {
    cur[k].curl = lerp(cur[k].curl, tgt[k].curl, alpha);
    cur[k].spread = lerp(cur[k].spread || 0, tgt[k].spread || 0, alpha);
  }
}

/**
 * Enforces strict non-overlapping spatial separation between Right Hand (blue glove)
 * and Left Hand (emerald glove) so hands never intersect inside each other.
 */
function enforceNonOverlap(right: HandFKPose, left: HandFKPose) {
  const dy = Math.abs(right.pos[1] - left.pos[1]);
  const dz = Math.abs(right.pos[2] - left.pos[2]);

  // Clamp each hand cleanly within its natural workspace side when near same height/depth
  if (dy < 0.82 && dz < 0.58) {
    const minSepX = 0.84;
    const currentSep = left.pos[0] - right.pos[0];
    if (currentSep < minSepX) {
      const midX = 0.5 * (right.pos[0] + left.pos[0]);
      right.pos[0] = Math.min(-0.42, midX - minSepX * 0.5);
      left.pos[0] = Math.max(0.42, midX + minSepX * 0.5);
    }
  }
}

/**
 * Builds one ergonomic sculpted gloved 3D hand + anchored wrist/forearm connector
 */
function buildGlovedHand(
  side: 'right' | 'left',
  scene: THREE.Scene,
  gloveMat: THREE.Material,
  gloveAccentMat: THREE.Material,
  cuffMat: THREE.Material,
  mountPos: THREE.Vector3
): GlovedHandRig {
  const mirrorSign = side === 'right' ? 1 : -1;
  const root = new THREE.Group();

  // Wrist collar band rotated to align cleanly from back wall into palm base
  const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.16, 20), cuffMat);
  wristBand.rotation.x = Math.PI * 0.35;
  wristBand.position.set(0, -0.04, -0.06);
  root.add(wristBand);

  // Sculpted Gloved Palm
  const palmBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.44, 12, 20), gloveMat);
  palmBody.scale.set(1.42, 1.0, 0.55);
  palmBody.position.set(0, 0.34, 0);
  palmBody.castShadow = true;
  root.add(palmBody);

  // Outer edge pad
  const hypoPad = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.4, 10, 16), gloveMat);
  hypoPad.scale.set(0.95, 1.0, 0.82);
  hypoPad.position.set(0.27 * mirrorSign, 0.3, 0.02);
  root.add(hypoPad);

  // Thumb muscle pad
  const thenarPad = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 18), gloveMat);
  thenarPad.scale.set(1.05, 1.32, 0.86);
  thenarPad.position.set(-0.25 * mirrorSign, 0.2, 0.08);
  root.add(thenarPad);

  // Subtle glove grip / knuckle seam strip
  const knuckleAccent = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.54, 8, 16), gloveAccentMat);
  knuckleAccent.rotation.z = Math.PI / 2;
  knuckleAccent.scale.set(1, 1, 0.72);
  knuckleAccent.position.set(0.02 * mirrorSign, 0.64, 0.01);
  root.add(knuckleAccent);

  // Helper to construct a tapered 3-segment gloved finger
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

    const createSeg = (len: number, r: number, mat: THREE.Material) => {
      const seg = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 10, 16), mat);
      seg.position.y = len * 0.5 + r * 0.2;
      seg.castShadow = true;
      const g = new THREE.Group();
      g.add(seg);
      return g;
    };

    mcp.add(createSeg(lengths[0], radii[0], gloveMat));

    const pipGroup = new THREE.Group();
    pipGroup.position.set(0, lengths[0] + radii[0] * 0.45, 0);
    pipGroup.add(createSeg(lengths[1], radii[1], gloveMat));
    mcp.add(pipGroup);

    const dipGroup = new THREE.Group();
    dipGroup.position.set(0, lengths[1] + radii[1] * 0.45, 0);
    dipGroup.add(createSeg(lengths[2], radii[2], gloveAccentMat));
    pipGroup.add(dipGroup);

    if (isThumb) {
      mcp.rotation.y = 0.52 * mirrorSign;
    }

    root.add(mcp);
    return { root: mcp, pipGroup, dipGroup };
  };

  const thumb = makeFinger([-0.35, 0.24, 0.12], 0.5, [0.22, 0.2, 0.16], [0.112, 0.098, 0.086], true);
  const index = makeFinger([-0.26, 0.68, 0.0], 0.08, [0.28, 0.22, 0.17], [0.092, 0.082, 0.074]);
  const middle = makeFinger([-0.08, 0.72, 0.0], 0.02, [0.32, 0.25, 0.18], [0.095, 0.085, 0.076]);
  const ring = makeFinger([0.1, 0.69, 0.0], -0.04, [0.29, 0.23, 0.17], [0.09, 0.08, 0.07]);
  const pinky = makeFinger([0.27, 0.63, 0.0], -0.12, [0.22, 0.17, 0.14], [0.08, 0.072, 0.064]);

  // Vertical Back-Wall Wrist Socket (mounted flat on the vertical back wall, facing +Z forward)
  const wallSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.12, 24), cuffMat);
  wallSocket.rotation.x = Math.PI / 2;
  wallSocket.position.copy(mountPos);
  scene.add(wallSocket);

  const wallRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.024, 10, 28), gloveAccentMat);
  wallRing.position.set(mountPos.x, mountPos.y, mountPos.z + 0.06);
  scene.add(wallRing);

  const wristConnector = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 1, 18), cuffMat);
  wristConnector.castShadow = true;
  scene.add(wristConnector);

  scene.add(root);

  return {
    root,
    thumb,
    index,
    middle,
    ring,
    pinky,
    currentPose: clonePose(side === 'right' ? REST_RIGHT : REST_LEFT),
    wristConnector,
    mountPos,
  };
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const TMP_VEC = new THREE.Vector3();
const TMP_MID = new THREE.Vector3();
const TMP_WRIST = new THREE.Vector3();

function applyFKAndAnchorWrist(rig: GlovedHandRig, side: 'right' | 'left') {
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

  // Connect back-wall socket directly forward to wrist heel
  TMP_WRIST.set(p.pos[0], p.pos[1] - 0.02, p.pos[2] - 0.06);
  TMP_VEC.subVectors(TMP_WRIST, rig.mountPos);
  const len = Math.max(0.05, TMP_VEC.length());
  TMP_MID.addVectors(rig.mountPos, TMP_WRIST).multiplyScalar(0.5);
  rig.wristConnector.position.copy(TMP_MID);
  rig.wristConnector.scale.set(1, len, 1);
  TMP_VEC.normalize();
  rig.wristConnector.quaternion.setFromUnitVectors(UP_AXIS, TMP_VEC);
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
    backWallMat: THREE.MeshStandardMaterial;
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

    // Eye-level straight-on front camera facing the signing hands
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.08, 4.4);
    camera.lookAt(0, -0.05, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.82));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
    keyLight.position.set(2.0, 3.5, 5.5);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.55);
    fillLight.position.set(-4, 1.5, 4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.35);
    rimLight.position.set(0, -2, 2);
    scene.add(rimLight);

    // Vertical studio back wall behind the hands (wrists attach to this wall!)
    const backWallMat = new THREE.MeshStandardMaterial({
      color: lightThemeRef.current ? 0xe2e8f0 : 0x111a2e,
      roughness: 0.9,
      metalness: 0.04,
    });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), backWallMat);
    backWall.position.set(0, 0, -0.98);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Subtle vertical studio grid on the back wall
    const wallGrid = new THREE.GridHelper(6, 12, 0x94a3b8, 0xcbd5e1);
    wallGrid.rotation.x = Math.PI / 2;
    wallGrid.position.set(0, 0, -0.96);
    (wallGrid.material as THREE.Material).opacity = 0.25;
    (wallGrid.material as THREE.Material).transparent = true;
    scene.add(wallGrid);

    // Distinct high-contrast matte ergonomic glove materials
    const rightGloveMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb, // Cobalt Blue Glove (Right Hand)
      roughness: 0.45,
      metalness: 0.08,
    });
    const rightAccentMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      roughness: 0.35,
      metalness: 0.1,
    });

    const leftGloveMat = new THREE.MeshStandardMaterial({
      color: 0x059669, // Emerald Green Glove (Left Hand)
      roughness: 0.45,
      metalness: 0.08,
    });
    const leftAccentMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      roughness: 0.35,
      metalness: 0.1,
    });

    const cuffMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.65,
    });

    // Two wrists mounted ON THE VERTICAL BACK WALL (z = -0.92), extending forward (+Z)
    const rightMount = new THREE.Vector3(-0.88, -0.3, -0.92);
    const leftMount = new THREE.Vector3(0.88, -0.3, -0.92);

    const rightHandRig = buildGlovedHand('right', scene, rightGloveMat, rightAccentMat, cuffMat, rightMount);
    const leftHandRig = buildGlovedHand('left', scene, leftGloveMat, leftAccentMat, cuffMat, leftMount);

    sceneRefs.current = { scene, bgLight, bgDark, backWallMat };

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

        // Strictly prevent gloves from overlapping / passing inside each other!
        enforceNonOverlap(rightHandRig.currentPose, leftHandRig.currentPose);
      }

      applyFKAndAnchorWrist(rightHandRig, 'right');
      applyFKAndAnchorWrist(leftHandRig, 'left');

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObs.disconnect();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (!sceneRefs.current) return;
    sceneRefs.current.scene.background = isLightTheme
      ? sceneRefs.current.bgLight
      : sceneRefs.current.bgDark;
    sceneRefs.current.backWallMat.color.setHex(isLightTheme ? 0xe2e8f0 : 0x111a2e);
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
      {/* 3D Gloved Dual-Hand Viewport */}
      <div className={`relative w-full ${heightClass} overflow-hidden select-none`}>
        <div ref={containerRef} className="w-full h-full" />

        {activeStep && (
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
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

            {/* Glove Color Legend */}
            <div
              className={`px-2.5 py-1 rounded-lg backdrop-blur-md border text-[10px] font-semibold flex items-center gap-2.5 w-fit ${
                isLightTheme
                  ? 'bg-white/85 border-slate-200 text-slate-700'
                  : 'bg-slate-950/80 border-slate-700 text-slate-300'
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-blue-600" /> Right Hand
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-600" /> Left Hand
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
