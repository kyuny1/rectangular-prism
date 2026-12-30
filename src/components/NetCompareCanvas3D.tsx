import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  FlipHorizontal2,
  FoldVertical,
  Play,
  RotateCcw,
  Sparkles,
  UnfoldVertical,
} from 'lucide-react';
import type {
  BoxFaceSlot,
  CameraPreset,
  CubeNetPreset,
  FaceColorMap,
  FaceId,
  FaceLabelMap,
  FaceShowLabelMap,
  FaceTransparentMap,
  NetDimensions,
  NetPlacementCandidate,
} from '../types/cube';
import {
  DEFAULT_FACE_COLORS,
  DEFAULT_FACE_SHOW_LABELS,
  DEFAULT_FACE_TRANSPARENT,
  FACE_COLORS,
  getContrastTextColor,
  getFaceDisplayLabel,
} from '../data/cubeNets';
import {
  type ComputedNetFace,
  analyzeNetLayout,
} from '../utils/netGeometry';
import { createContactShadowTexture } from '../three/proceduralAssets';

interface NetCompareCanvas3DProps {
  preset: CubeNetPreset;
  dimensions: NetDimensions;
  faceLabels: FaceLabelMap;
  faceShowLabels?: FaceShowLabelMap;
  faceColors?: FaceColorMap;
  faceTransparent?: FaceTransparentMap;
  foldProgress: number; // 0 (flat net 전개도) -> 1 (folded prism 겨냥도)
  onFoldProgressChange: (value: number) => void;
  selectedFace: FaceId | null;
  onSelectFace: (face: FaceId | null) => void;
  showOpposite: boolean;
  onShowOppositeChange: (value: boolean) => void;
  gyeonyangdoMode: boolean;
  onGyeonyangdoModeChange: (value: boolean) => void;
  isCustomNet: boolean;
  isEditingNet: boolean;
  candidates: NetPlacementCandidate[];
  onAddNetFace: (candidate: NetPlacementCandidate) => void;
  toastMessage?: string | null;
  foldRequest?: { target: number; nonce: number } | null;
  celebrateNonce?: number;
  celebrationBanner?: string | null;
}

const THICKNESS = 0.045;

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _mouse = new THREE.Vector2();

const CAMERA_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  iso: { pos: [5.6, 5.8, 6.6], target: [0, 0.75, 0] },
  front: { pos: [0, 1.5, 8.2], target: [0, 0.9, 0] },
  top: { pos: [0, 9.6, 0.01], target: [0, 0.1, 0] },
  side: { pos: [8.2, 1.5, 0], target: [0, 0.9, 0] },
};

const EDIT_PLANE_CAMERA: {
  pos: [number, number, number];
  target: [number, number, number];
} = {
  pos: [0, 9.2, 3.9],
  target: [0, 0, 0],
};

const CONFETTI_COLORS = [
  '#2563EB',
  '#F97316',
  '#10B981',
  '#8B5CF6',
  '#FACC15',
  '#0891B2',
  '#F43F5E',
];

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function computeUnitScale(
  dims: NetDimensions,
  faces: ComputedNetFace[],
): number {
  let maxDim = Math.max(dims.width, dims.depth, dims.height);
  for (const f of faces) {
    maxDim = Math.max(maxDim, f.lx, f.lz);
  }
  return Math.min(0.95, 2.35 / Math.max(1.5, maxDim));
}

function createFacePanelTexture(
  computed: ComputedNetFace,
  displayLabel: string,
  showSymbol: boolean,
  customColorHex: string,
  highlightState: 'normal' | 'selected' | 'opposite' | 'dimmed' | 'overlap' | 'mismatch',
  showRoleLabel: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const { node: face, lx, lz, connected } = computed;
  const pxPerCm = 96;
  const width = Math.max(160, Math.min(512, Math.round(lx * pxPerCm)));
  const height = Math.max(160, Math.min(512, Math.round(lz * pxPerCm)));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const baseFill =
      highlightState === 'overlap' ? '#EF4444' : customColorHex || face.colorHex;
    const contrast =
      highlightState === 'overlap' ? '#FFFFFF' : getContrastTextColor(baseFill);
    const isLightBg = contrast === '#0F172A';
    const textColor = contrast;
    const subColor =
      highlightState === 'overlap'
        ? '#FEE2E2'
        : isLightBg
          ? '#334155'
          : 'rgba(255, 255, 255, 0.9)';

    ctx.fillStyle = baseFill;
    ctx.fillRect(0, 0, width, height);

    if (highlightState === 'dimmed') {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.54)';
      ctx.fillRect(0, 0, width, height);
    }

    // 1 cm x 1 cm grid lines matching true cm dimensions
    ctx.strokeStyle = isLightBg
      ? 'rgba(15, 23, 42, 0.16)'
      : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < lx; i++) {
      const gx = (i / lx) * width;
      ctx.beginPath();
      ctx.moveTo(gx, 10);
      ctx.lineTo(gx, height - 10);
      ctx.stroke();
    }
    for (let j = 1; j < lz; j++) {
      const gy = (j / lz) * height;
      ctx.beginPath();
      ctx.moveTo(10, gy);
      ctx.lineTo(width - 10, gy);
      ctx.stroke();
    }

    // Edges: dashed for crease (점선), solid for cut edge (실선)
    const pad = 6;
    const drawEdge = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      isCrease: boolean,
    ) => {
      ctx.save();
      ctx.beginPath();
      if (isCrease) {
        ctx.setLineDash([12, 9]);
        ctx.strokeStyle = isLightBg ? '#334155' : '#FFFFFF';
        ctx.lineWidth = 5;
      } else {
        ctx.setLineDash([]);
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 7.5;
      }
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    drawEdge(pad, pad, width - pad, pad, connected.north);
    drawEdge(pad, height - pad, width - pad, height - pad, connected.south);
    drawEdge(width - pad, pad, width - pad, height - pad, connected.east);
    drawEdge(pad, pad, pad, height - pad, connected.west);

    // Highlight border ring for selected / opposite / mismatch face
    const minSide = Math.min(width, height);
    if (
      highlightState === 'selected' ||
      highlightState === 'opposite' ||
      highlightState === 'mismatch'
    ) {
      ctx.save();
      ctx.strokeStyle =
        highlightState === 'selected'
          ? isLightBg
            ? '#0F172A'
            : '#FFFFFF'
          : highlightState === 'mismatch'
            ? '#F43F5E'
            : '#F59E0B';
      ctx.lineWidth = highlightState === 'mismatch' ? 9 : 7;
      if (highlightState === 'opposite' || highlightState === 'mismatch') {
        ctx.setLineDash([12, 8]);
      }
      ctx.strokeRect(14, 14, width - 28, height - 28);
      ctx.restore();

      if (height >= 180) {
        const badgeW = Math.min(width - 36, 120);
        ctx.fillStyle =
          highlightState === 'mismatch'
            ? 'rgba(190, 18, 60, 0.9)'
            : 'rgba(15, 23, 42, 0.82)';
        ctx.fillRect(width / 2 - badgeW / 2, 20, badgeW, 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13px "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          highlightState === 'selected'
            ? '선택한 면'
            : highlightState === 'mismatch'
              ? '크기 확인'
              : '마주 보는 면',
          width / 2,
          32,
        );
      }
    }

    if (showSymbol) {
      const baseLetterSize = Math.round(Math.max(42, Math.min(78, minSide * 0.34)));
      const lenFactor =
        displayLabel.length >= 3 ? 0.66 : displayLabel.length === 2 ? 0.82 : 1;
      const letterSize = Math.round(baseLetterSize * lenFactor);
      const subSize = Math.round(Math.max(16, Math.min(23, minSide * 0.11)));

      ctx.fillStyle = highlightState === 'dimmed' ? '#334155' : textColor;
      ctx.font = `700 ${letterSize}px "Noto Sans KR", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(displayLabel, width / 2, height / 2 - subSize * 0.5);

      ctx.fillStyle = highlightState === 'dimmed' ? '#475569' : subColor;
      ctx.font = `600 ${subSize}px "Noto Sans KR", sans-serif`;
      const subLabel = showRoleLabel
        ? `${face.roleLabel} (${lx}×${lz})`
        : `${lx}×${lz} cm`;
      ctx.fillText(subLabel, width / 2, height / 2 + baseLetterSize * 0.56);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createCandidateSlotTexture(
  cand: NetPlacementCandidate,
  nextLabel: string,
  accentHex: string,
  hovered: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const pxPerCm = 88;
  const width = Math.max(150, Math.min(440, Math.round(cand.lx * pxPerCm)));
  const height = Math.max(150, Math.min(440, Math.round(cand.lz * pxPerCm)));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const accentColor =
      accentHex === '#FFFFFF' ? '#0284C7' : accentHex || FACE_COLORS[cand.nextFaceId] || '#0284C7';
    ctx.fillStyle = hovered
      ? 'rgba(224, 242, 254, 0.98)'
      : 'rgba(241, 245, 249, 0.90)';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.strokeStyle = hovered ? accentColor : '#0284C7';
    ctx.lineWidth = hovered ? 8 : 5;
    if (!hovered) {
      ctx.setLineDash([12, 8]);
    }
    ctx.strokeRect(8, 8, width - 16, height - 16);
    ctx.restore();

    const minSide = Math.min(width, height);
    const plusSize = Math.round(Math.max(38, Math.min(64, minSide * 0.34)));
    const labelSize = Math.round(Math.max(17, Math.min(24, minSide * 0.13)));

    ctx.fillStyle = hovered ? accentColor : '#0369A1';
    ctx.font = `700 ${plusSize}px "Noto Sans KR", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', width / 2, height / 2 - labelSize * 0.65);

    ctx.fillStyle = hovered ? '#0F172A' : '#334155';
    ctx.font = `700 ${labelSize}px "Noto Sans KR", sans-serif`;
    ctx.fillText(
      `${nextLabel} (${cand.lx}×${cand.lz})`,
      width / 2,
      height / 2 + plusSize * 0.52,
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

interface HingeBinding {
  pivot: THREE.Group;
  axis: 'x' | 'z';
  sign: 1 | -1;
}

interface FaceVisualBinding {
  computed: ComputedNetFace;
  mesh: THREE.Mesh;
  topMat: THREE.MeshStandardMaterial;
  bottomMat: THREE.MeshStandardMaterial;
  sideMat: THREE.MeshStandardMaterial;
}

interface CandidateSlotBinding {
  candidate: NetPlacementCandidate;
  mesh: THREE.Mesh;
  normalTex: THREE.CanvasTexture;
  hoverTex: THREE.CanvasTexture;
  mat: THREE.MeshBasicMaterial;
}

interface GyeonyangdoEdgeBinding {
  faceA: BoxFaceSlot;
  faceB: BoxFaceSlot;
  solidMesh: THREE.Mesh;
  dashedGroup: THREE.Group;
}

interface BoxMetrics {
  hw: number;
  hh: number;
  hd: number;
  cy: number;
}

interface CelebrationParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
}

function createSegmentMesh(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
  renderOrder: number,
  extraLength = 0,
): { mesh: THREE.Mesh; geo: THREE.CylinderGeometry } {
  const dir = p1.clone().sub(p0);
  const len = Math.max(0.01, dir.length() + extraLength);
  const geo = new THREE.CylinderGeometry(radius, radius, len, 7);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(p0).add(p1).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(_upAxis, dir.normalize());
  mesh.renderOrder = renderOrder;
  return { mesh, geo };
}

function buildCameraAwareGyeonyangdo(
  dims: NetDimensions,
  scale: number,
): {
  edges: GyeonyangdoEdgeBinding[];
  group: THREE.Group;
  metrics: BoxMetrics;
  disposables: Array<{ dispose: () => void }>;
} {
  const pad = 0.024;
  const hw = (dims.width * scale) / 2 + pad;
  const hh = (dims.height * scale) / 2 + pad;
  const hd = (dims.depth * scale) / 2 + pad;
  const cy = (dims.height * scale) / 2 + THICKNESS / 2;

  const v = [
    new THREE.Vector3(-hw, cy - hh, -hd),
    new THREE.Vector3(+hw, cy - hh, -hd),
    new THREE.Vector3(+hw, cy - hh, +hd),
    new THREE.Vector3(-hw, cy - hh, +hd),
    new THREE.Vector3(-hw, cy + hh, -hd),
    new THREE.Vector3(+hw, cy + hh, -hd),
    new THREE.Vector3(+hw, cy + hh, +hd),
    new THREE.Vector3(-hw, cy + hh, +hd),
  ];

  const edgeSpecs: Array<[number, number, BoxFaceSlot, BoxFaceSlot]> = [
    [0, 1, 'bottom', 'back'],
    [1, 2, 'bottom', 'right'],
    [2, 3, 'bottom', 'front'],
    [3, 0, 'bottom', 'left'],
    [4, 5, 'top', 'back'],
    [5, 6, 'top', 'right'],
    [6, 7, 'top', 'front'],
    [7, 4, 'top', 'left'],
    [0, 4, 'back', 'left'],
    [1, 5, 'back', 'right'],
    [2, 6, 'front', 'right'],
    [3, 7, 'front', 'left'],
  ];

  const solidMat = new THREE.MeshBasicMaterial({
    color: '#0F172A',
    depthTest: false,
    transparent: true,
    opacity: 0.96,
  });
  const dashedMat = new THREE.MeshBasicMaterial({
    color: '#0F172A',
    depthTest: false,
    transparent: true,
    opacity: 0.85,
  });

  const disposables: Array<{ dispose: () => void }> = [solidMat, dashedMat];
  const group = new THREE.Group();
  const edges: GyeonyangdoEdgeBinding[] = [];

  for (const [i0, i1, faceA, faceB] of edgeSpecs) {
    const p0 = v[i0];
    const p1 = v[i1];

    const { mesh: solidMesh, geo: solidGeo } = createSegmentMesh(
      p0,
      p1,
      0.022,
      solidMat,
      16,
      0.02,
    );
    disposables.push(solidGeo);
    group.add(solidMesh);

    const dashedGroup = new THREE.Group();
    const totalLen = p0.distanceTo(p1);
    const dir = p1.clone().sub(p0).normalize();
    const inset = Math.min(0.08, totalLen * 0.1);
    const usable = Math.max(0.1, totalLen - inset * 2);
    const dashLen = 0.14;
    const gapLen = 0.11;
    const step = dashLen + gapLen;
    const count = Math.max(2, Math.floor((usable + gapLen) / step));
    const actualStep = usable / count;
    const actualDash = Math.min(dashLen, actualStep * 0.58);

    for (let k = 0; k < count; k++) {
      const s0 = inset + k * actualStep;
      const s1 = Math.min(totalLen - inset, s0 + actualDash);
      if (s1 - s0 < 0.02) continue;
      const a = p0.clone().addScaledVector(dir, s0);
      const b = p0.clone().addScaledVector(dir, s1);
      const { mesh: dashMesh, geo: dashGeo } = createSegmentMesh(
        a,
        b,
        0.017,
        dashedMat,
        15,
      );
      disposables.push(dashGeo);
      dashedGroup.add(dashMesh);
    }
    dashedGroup.visible = false;
    group.add(dashedGroup);

    edges.push({ faceA, faceB, solidMesh, dashedGroup });
  }

  return { edges, group, metrics: { hw, hh, hd, cy }, disposables };
}

export const NetCompareCanvas3D: React.FC<NetCompareCanvas3DProps> = ({
  preset,
  dimensions,
  faceLabels,
  faceShowLabels = DEFAULT_FACE_SHOW_LABELS,
  faceColors = DEFAULT_FACE_COLORS,
  faceTransparent = DEFAULT_FACE_TRANSPARENT,
  foldProgress,
  onFoldProgressChange,
  selectedFace,
  onSelectFace,
  showOpposite,
  onShowOppositeChange,
  gyeonyangdoMode,
  onGyeonyangdoModeChange,
  isCustomNet,
  isEditingNet,
  candidates,
  onAddNetFace,
  toastMessage,
  foldRequest,
  celebrateNonce = 0,
  celebrationBanner = null,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPreset>('iso');
  const [animTarget, setAnimTarget] = useState<number | null>(null);
  const [webglError, setWebglError] = useState(false);

  const propsRef = useRef({
    preset,
    dimensions,
    faceLabels,
    faceShowLabels,
    faceColors,
    faceTransparent,
    foldProgress,
    selectedFace,
    showOpposite,
    gyeonyangdoMode,
    isCustomNet,
    isEditingNet,
    candidates,
    onSelectFace,
    onAddNetFace,
  });
  propsRef.current = {
    preset,
    dimensions,
    faceLabels,
    faceShowLabels,
    faceColors,
    faceTransparent,
    foldProgress,
    selectedFace,
    showOpposite,
    gyeonyangdoMode,
    isCustomNet,
    isEditingNet,
    candidates,
    onSelectFace,
    onAddNetFace,
  };

  const apiRef = useRef<{
    rebuildNet: () => void;
    refreshMaterials: () => void;
    setCameraPreset: (p: CameraPreset) => void;
    setCameraToEditPlane: () => void;
    triggerCelebration: () => void;
    requestRender: () => void;
  } | null>(null);

  // Smooth auto-fold / auto-unfold animation
  useEffect(() => {
    if (animTarget === null) return;
    let rafId = 0;
    let last = performance.now();
    let current = foldProgress;

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const speed = 0.85;
      if (Math.abs(animTarget - current) <= speed * dt) {
        onFoldProgressChange(animTarget);
        setAnimTarget(null);
        return;
      }
      current += Math.sign(animTarget - current) * speed * dt;
      onFoldProgressChange(Number(current.toFixed(3)));
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [animTarget]);

  // External fold animation trigger (from SidePanel "접어서 확인하기" button)
  const lastFoldNonceRef = useRef(0);
  useEffect(() => {
    if (!foldRequest || foldRequest.nonce === lastFoldNonceRef.current) return;
    lastFoldNonceRef.current = foldRequest.nonce;
    if (foldRequest.target >= 0.9) {
      setActivePreset('iso');
      apiRef.current?.setCameraPreset('iso');
    } else if (foldRequest.target === 0 && isEditingNet) {
      apiRef.current?.setCameraToEditPlane();
    }
    setAnimTarget(foldRequest.target);
  }, [foldRequest, isEditingNet]);

  // Smoothly frame flat plane when entering custom net editing mode
  const prevEditingRef = useRef(isEditingNet);
  useEffect(() => {
    if (isEditingNet && !prevEditingRef.current) {
      apiRef.current?.setCameraToEditPlane();
    }
    prevEditingRef.current = isEditingNet;
  }, [isEditingNet]);

  // Trigger 3D celebratory confetti & prism bounce on valid completion
  const lastCelebrateRef = useRef(0);
  useEffect(() => {
    if (celebrateNonce > 0 && celebrateNonce !== lastCelebrateRef.current) {
      lastCelebrateRef.current = celebrateNonce;
      apiRef.current?.triggerCelebration();
    }
  }, [celebrateNonce]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored,
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EEF2F7');
    scene.fog = new THREE.FogExp2('#EEF2F7', 0.015);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 120);
    camera.position.set(...CAMERA_TARGETS.iso.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_TARGETS.iso.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 4.2;
    controls.maxDistance = 24.0;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();

    const hemiLight = new THREE.HemisphereLight('#F0F7FF', '#CBD5E1', 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF6E8', 1.35);
    keyLight.position.set(7.5, 13.0, 7.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 30;
    const d = 9.0;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#DBEAFE', 0.55);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    const floorGeo = new THREE.CircleGeometry(44, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#E5ECF4',
      roughness: 0.94,
      metalness: 0.0,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.04;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(13, 13);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.34,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -0.02;
    scene.add(shadowMesh);

    const gridHelper = new THREE.GridHelper(18, 18, '#CBD5E1', '#DCE3EC');
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    const rootAnchor = new THREE.Group();
    scene.add(rootAnchor);

    const builderSlotsGroup = new THREE.Group();
    rootAnchor.add(builderSlotsGroup);

    const gyeonyangdoContainer = new THREE.Group();
    gyeonyangdoContainer.visible = false;
    scene.add(gyeonyangdoContainer);

    const celebrationGroup = new THREE.Group();
    scene.add(celebrationGroup);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    let hinges: HingeBinding[] = [];
    let faceBindings: FaceVisualBinding[] = [];
    let candidateBindings: CandidateSlotBinding[] = [];
    let hoveredCandidateKey: string | null = null;
    let gyeonyangdoEdges: GyeonyangdoEdgeBinding[] = [];
    let boxMetrics: BoxMetrics = { hw: 1, hh: 1, hd: 1, cy: 1 };
    let flatOffset = { x: 0, z: 0 };
    let netDisposables: Array<{ dispose: () => void }> = [];
    let overlappingIdSet = new Set<FaceId>();
    let mismatchedIdSet = new Set<FaceId>();
    let lastFoldedGyeonyangdo = false;
    let lastRevealErrors = false;

    // Celebration burst state
    let celebrationParticles: CelebrationParticle[] = [];
    let celebrationDisposables: Array<{ dispose: () => void }> = [];
    let celebrationElapsed = -1;
    const CELEBRATION_DURATION = 2.2;

    let currentFold = propsRef.current.foldProgress;
    let cameraTransition: {
      pos: THREE.Vector3;
      target: THREE.Vector3;
    } | null = null;

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function clearCelebration() {
      while (celebrationGroup.children.length > 0) {
        celebrationGroup.remove(celebrationGroup.children[0]);
      }
      celebrationDisposables.forEach((o) => o.dispose());
      celebrationDisposables = [];
      celebrationParticles = [];
      celebrationElapsed = -1;
      rootAnchor.scale.set(1, 1, 1);
      gyeonyangdoContainer.scale.set(1, 1, 1);
    }

    function triggerCelebration() {
      clearCelebration();
      celebrationElapsed = 0;

      const geo = new THREE.BoxGeometry(0.11, 0.11, 0.032);
      celebrationDisposables.push(geo);
      const mats = CONFETTI_COLORS.map((hex) => {
        const m = new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.35,
          metalness: 0.1,
          transparent: true,
          opacity: 1,
        });
        celebrationDisposables.push(m);
        return m;
      });

      const originY = boxMetrics.cy + boxMetrics.hh * 0.6;
      const count = 44;
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(geo, mats[i % mats.length]);
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const speed = 1.6 + Math.random() * 2.2;
        mesh.position.set(
          (Math.random() - 0.5) * 0.35,
          originY + Math.random() * 0.25,
          (Math.random() - 0.5) * 0.35,
        );
        mesh.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI,
        );
        celebrationGroup.add(mesh);
        celebrationParticles.push({
          mesh,
          vx: Math.cos(angle) * speed,
          vy: 2.8 + Math.random() * 2.4,
          vz: Math.sin(angle) * speed,
          rx: (Math.random() - 0.5) * 9,
          ry: (Math.random() - 0.5) * 9,
          rz: (Math.random() - 0.5) * 9,
        });
      }
      requestRender();
    }

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateFaceTransparency(isFoldedGyeonyangdo: boolean) {
      const transparentMap = propsRef.current.faceTransparent;
      for (const b of faceBindings) {
        const isFaceTransparent = Boolean(transparentMap[b.computed.node.id]);

        if (isFaceTransparent) {
          b.topMat.transparent = true;
          b.topMat.opacity = 0.24;
          b.topMat.depthWrite = false;

          b.bottomMat.transparent = true;
          b.bottomMat.opacity = 0.24;
          b.bottomMat.depthWrite = false;

          b.sideMat.transparent = true;
          b.sideMat.opacity = 0.34;
          b.sideMat.depthWrite = false;

          b.mesh.renderOrder = 4;
          b.mesh.castShadow = false;
        } else if (isFoldedGyeonyangdo) {
          b.topMat.transparent = true;
          b.topMat.opacity = 0.78;
          b.topMat.depthWrite = true;

          b.bottomMat.transparent = true;
          b.bottomMat.opacity = 0.78;
          b.bottomMat.depthWrite = true;

          b.sideMat.transparent = true;
          b.sideMat.opacity = 0.72;
          b.sideMat.depthWrite = true;

          b.mesh.renderOrder = 1;
          b.mesh.castShadow = false;
        } else {
          b.topMat.transparent = false;
          b.topMat.opacity = 1;
          b.topMat.depthWrite = true;

          b.bottomMat.transparent = false;
          b.bottomMat.opacity = 1;
          b.bottomMat.depthWrite = true;

          b.sideMat.transparent = false;
          b.sideMat.opacity = 1;
          b.sideMat.depthWrite = true;

          b.mesh.renderOrder = 0;
          b.mesh.castShadow = !isSoftwareGl;
        }

        b.topMat.needsUpdate = true;
        b.bottomMat.needsUpdate = true;
        b.sideMat.needsUpdate = true;
      }
    }

    function updateGyeonyangdoEdgeVisibility() {
      if (!gyeonyangdoContainer.visible || gyeonyangdoEdges.length === 0) return;

      const { hw, hh, hd, cy } = boxMetrics;
      const cx = camera.position.x;
      const cyCam = camera.position.y;
      const cz = camera.position.z;

      const faceVisible: Record<BoxFaceSlot, boolean> = {
        top: cyCam - (cy + hh) > 0,
        bottom: -(cyCam - (cy - hh)) > 0,
        front: cz - hd > 0,
        back: -(cz + hd) > 0,
        right: cx - hw > 0,
        left: -(cx + hw) > 0,
      };

      for (const edge of gyeonyangdoEdges) {
        const isEdgeVisible =
          faceVisible[edge.faceA] || faceVisible[edge.faceB];
        edge.solidMesh.visible = isEdgeVisible;
        edge.dashedGroup.visible = !isEdgeVisible;
      }
    }

    function applyFoldTransforms(fold: number) {
      const angle = (fold * Math.PI) / 2;
      for (const h of hinges) {
        if (h.axis === 'x') {
          h.pivot.rotation.x = h.sign * angle;
        } else {
          h.pivot.rotation.z = h.sign * angle;
        }
      }
      const t = 1 - fold;
      rootAnchor.position.set(
        flatOffset.x * t,
        THICKNESS / 2,
        flatOffset.z * t,
      );

      const {
        preset: p,
        gyeonyangdoMode: xray,
        isEditingNet: editing,
        isCustomNet: custom,
      } = propsRef.current;

      builderSlotsGroup.visible = editing && fold < 0.04;

      const isFoldedGyeonyangdo = p.isValid && xray && fold >= 0.95;
      gyeonyangdoContainer.visible = isFoldedGyeonyangdo;

      if (isFoldedGyeonyangdo !== lastFoldedGyeonyangdo) {
        lastFoldedGyeonyangdo = isFoldedGyeonyangdo;
        updateFaceTransparency(isFoldedGyeonyangdo);
      }

      // Reveal mismatch/overlap error highlights in custom mode once student folds past 50%
      const revealErrors = !custom || fold >= 0.5;
      if (revealErrors !== lastRevealErrors) {
        lastRevealErrors = revealErrors;
        refreshMaterials();
      }
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        let needsMore = false;

        const targetFold = propsRef.current.foldProgress;
        if (Math.abs(currentFold - targetFold) > 0.0015) {
          currentFold = THREE.MathUtils.damp(currentFold, targetFold, 12, dt);
          needsMore = true;
        } else {
          currentFold = targetFold;
        }
        applyFoldTransforms(currentFold);

        // Update 3D celebration confetti & bounce animation
        if (celebrationElapsed >= 0) {
          celebrationElapsed += dt;
          if (celebrationElapsed >= CELEBRATION_DURATION) {
            clearCelebration();
          } else {
            const p = celebrationElapsed / CELEBRATION_DURATION;
            const bounce =
              celebrationElapsed < 0.95
                ? 1 +
                  0.075 *
                    Math.sin(celebrationElapsed * Math.PI * 3) *
                    Math.exp(-celebrationElapsed * 3.2)
                : 1;
            rootAnchor.scale.set(bounce, bounce, bounce);
            gyeonyangdoContainer.scale.set(bounce, bounce, bounce);

            const fade = p > 0.65 ? Math.max(0, 1 - (p - 0.65) / 0.35) : 1;
            for (const cp of celebrationParticles) {
              cp.vy -= 5.4 * dt;
              cp.mesh.position.x += cp.vx * dt;
              cp.mesh.position.y = Math.max(0.06, cp.mesh.position.y + cp.vy * dt);
              cp.mesh.position.z += cp.vz * dt;
              cp.mesh.rotation.x += cp.rx * dt;
              cp.mesh.rotation.y += cp.ry * dt;
              cp.mesh.rotation.z += cp.rz * dt;
              cp.mesh.scale.setScalar(0.5 + 0.5 * fade);
              const mat = cp.mesh.material as THREE.MeshStandardMaterial;
              mat.opacity = fade;
            }
            needsMore = true;
          }
        }

        if (cameraTransition) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            cameraTransition.pos.x,
            7,
            dt,
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            cameraTransition.pos.y,
            7,
            dt,
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            cameraTransition.pos.z,
            7,
            dt,
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            cameraTransition.target.x,
            7,
            dt,
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            cameraTransition.target.y,
            7,
            dt,
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            cameraTransition.target.z,
            7,
            dt,
          );

          if (
            camera.position.distanceTo(cameraTransition.pos) < 0.02 &&
            controls.target.distanceTo(cameraTransition.target) < 0.02
          ) {
            camera.position.copy(cameraTransition.pos);
            controls.target.copy(cameraTransition.target);
            cameraTransition = null;
          } else {
            needsMore = true;
          }
        }

        controls.update();
        updateGyeonyangdoEdgeVisibility();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('start', () => {
      cameraTransition = null;
    });
    controls.addEventListener('change', () => requestRender());

    function refreshMaterials() {
      const {
        preset: currPreset,
        faceLabels: labels,
        faceShowLabels: showLabelsMap,
        faceColors: colorsMap,
        selectedFace: sel,
        showOpposite: showOpp,
        gyeonyangdoMode: xray,
        isCustomNet: custom,
        isEditingNet: editing,
        foldProgress: fold,
      } = propsRef.current;

      const selectedNode = sel
        ? currPreset.faces.find((f) => f.id === sel) ?? null
        : null;
      const isFoldedGyeonyangdo = currPreset.isValid && xray && fold >= 0.95;
      const revealErrors = !custom || currentFold >= 0.5 || fold >= 0.5;
      lastFoldedGyeonyangdo = isFoldedGyeonyangdo;
      lastRevealErrors = revealErrors;

      for (const b of faceBindings) {
        let state:
          | 'normal'
          | 'selected'
          | 'opposite'
          | 'dimmed'
          | 'overlap'
          | 'mismatch' = 'normal';

        if (revealErrors && overlappingIdSet.has(b.computed.node.id)) {
          state = 'overlap';
        } else if (revealErrors && mismatchedIdSet.has(b.computed.node.id)) {
          state = 'mismatch';
        } else if (sel !== null) {
          if (sel === b.computed.node.id) {
            state = 'selected';
          } else if (
            !editing &&
            showOpp &&
            selectedNode &&
            selectedNode.oppositeId === b.computed.node.id
          ) {
            state = 'opposite';
          } else if (!editing) {
            state = 'dimmed';
          }
        }

        const showRoleLabel = !custom || (fold >= 0.5 && currPreset.isValid);
        const displayLabel = getFaceDisplayLabel(labels, b.computed.node.id);
        const showSymbol = showLabelsMap[b.computed.node.id] !== false;
        const customColor =
          colorsMap[b.computed.node.id] ?? b.computed.node.colorHex;
        const oldTop = b.topMat.map;
        const oldBottom = b.bottomMat.map;
        const tex = createFacePanelTexture(
          b.computed,
          displayLabel,
          showSymbol,
          customColor,
          state,
          showRoleLabel,
          maxAnisotropy,
        );
        b.topMat.map = tex;
        b.bottomMat.map = tex;

        if (oldTop && oldTop !== oldBottom) oldTop.dispose();
        if (oldBottom) oldBottom.dispose();
        netDisposables.push(tex);
      }

      // Also refresh '+' candidate slot labels & accent colors if active
      for (const cb of candidateBindings) {
        const nextLabel = getFaceDisplayLabel(labels, cb.candidate.nextFaceId);
        const accentHex =
          colorsMap[cb.candidate.nextFaceId] ??
          FACE_COLORS[cb.candidate.nextFaceId] ??
          '#0284C7';
        const oldNormal = cb.normalTex;
        const oldHover = cb.hoverTex;
        const nextNormal = createCandidateSlotTexture(
          cb.candidate,
          nextLabel,
          accentHex,
          false,
          maxAnisotropy,
        );
        const nextHover = createCandidateSlotTexture(
          cb.candidate,
          nextLabel,
          accentHex,
          true,
          maxAnisotropy,
        );
        cb.normalTex = nextNormal;
        cb.hoverTex = nextHover;
        const isHov = cb.candidate.key === hoveredCandidateKey;
        cb.mat.map = isHov ? nextHover : nextNormal;
        cb.mat.needsUpdate = true;
        oldNormal.dispose();
        oldHover.dispose();
        netDisposables.push(nextNormal, nextHover);
      }

      updateFaceTransparency(isFoldedGyeonyangdo);
      requestRender();
    }

    function rebuildNet() {
      for (let i = rootAnchor.children.length - 1; i >= 0; i--) {
        const child = rootAnchor.children[i];
        if (child !== builderSlotsGroup) {
          rootAnchor.remove(child);
        }
      }
      while (builderSlotsGroup.children.length > 0) {
        builderSlotsGroup.remove(builderSlotsGroup.children[0]);
      }
      while (gyeonyangdoContainer.children.length > 0) {
        gyeonyangdoContainer.remove(gyeonyangdoContainer.children[0]);
      }

      netDisposables.forEach((dObj) => dObj.dispose());
      netDisposables = [];
      hinges = [];
      faceBindings = [];
      candidateBindings = [];
      hoveredCandidateKey = null;
      gyeonyangdoEdges = [];

      const {
        preset: currPreset,
        dimensions: dims,
        isEditingNet: editing,
        candidates: cands,
      } = propsRef.current;

      const analysis = analyzeNetLayout(currPreset, dims);
      const computedList = analysis.computedFaces;
      const scale = computeUnitScale(dims, computedList);
      overlappingIdSet = new Set(analysis.overlappingIds);
      mismatchedIdSet = new Set(analysis.mismatchedIds);

      if (computedList.length > 0) {
        let minX = Infinity;
        let maxX = -Infinity;
        let minZ = Infinity;
        let maxZ = -Infinity;
        for (const item of computedList) {
          minX = Math.min(minX, item.flatCx - item.lx / 2);
          maxX = Math.max(maxX, item.flatCx + item.lx / 2);
          minZ = Math.min(minZ, item.flatCz - item.lz / 2);
          maxZ = Math.max(maxZ, item.flatCz + item.lz / 2);
        }
        flatOffset = {
          x: -((minX + maxX) / 2) * scale,
          z: -((minZ + maxZ) / 2) * scale,
        };
      } else {
        flatOffset = { x: 0, z: 0 };
      }

      const computedById = new Map<FaceId, ComputedNetFace>();
      const groupByFace = new Map<FaceId, THREE.Group>();

      for (const item of computedList) {
        computedById.set(item.node.id, item);
        const faceGroup = new THREE.Group();

        const panelW = Math.max(0.15, item.lx * scale - 0.02);
        const panelD = Math.max(0.15, item.lz * scale - 0.02);
        const panelGeo = new THREE.BoxGeometry(panelW, THICKNESS, panelD);

        const sideMat = new THREE.MeshStandardMaterial({
          color: '#64748B',
          roughness: 0.7,
          metalness: 0.05,
        });
        const topMat = new THREE.MeshStandardMaterial({
          roughness: 0.55,
          metalness: 0.02,
        });
        const bottomMat = new THREE.MeshStandardMaterial({
          roughness: 0.6,
          metalness: 0.02,
        });
        netDisposables.push(panelGeo, sideMat, topMat, bottomMat);

        const mesh = new THREE.Mesh(panelGeo, [
          sideMat,
          sideMat,
          topMat,
          bottomMat,
          sideMat,
          sideMat,
        ]);
        if (item.stackIndex > 0) {
          mesh.position.y = 0.024 * item.stackIndex;
        }
        mesh.receiveShadow = !isSoftwareGl;
        mesh.castShadow = !isSoftwareGl;
        mesh.userData = { faceId: item.node.id };

        faceGroup.add(mesh);
        groupByFace.set(item.node.id, faceGroup);
        faceBindings.push({
          computed: item,
          mesh,
          topMat,
          bottomMat,
          sideMat,
        });
      }

      for (const item of computedList) {
        const { node } = item;
        const faceGroup = groupByFace.get(node.id)!;
        if (node.parentId === null || node.attachDir === null) {
          rootAnchor.add(faceGroup);
          continue;
        }
        const parentComputed = computedById.get(node.parentId);
        const parentGroup = groupByFace.get(node.parentId);
        if (!parentComputed || !parentGroup) continue;

        const pivot = new THREE.Group();
        let axis: 'x' | 'z' = 'x';
        let sign: 1 | -1 = 1;

        const pHalfX = (parentComputed.lx * scale) / 2;
        const pHalfZ = (parentComputed.lz * scale) / 2;
        const cHalfX = (item.lx * scale) / 2;
        const cHalfZ = (item.lz * scale) / 2;

        if (node.attachDir === 'north') {
          pivot.position.set(0, 0, -pHalfZ);
          faceGroup.position.set(0, 0, -cHalfZ);
          axis = 'x';
          sign = 1;
        } else if (node.attachDir === 'south') {
          pivot.position.set(0, 0, pHalfZ);
          faceGroup.position.set(0, 0, cHalfZ);
          axis = 'x';
          sign = -1;
        } else if (node.attachDir === 'east') {
          pivot.position.set(pHalfX, 0, 0);
          faceGroup.position.set(cHalfX, 0, 0);
          axis = 'z';
          sign = 1;
        } else {
          pivot.position.set(-pHalfX, 0, 0);
          faceGroup.position.set(-cHalfX, 0, 0);
          axis = 'z';
          sign = -1;
        }

        pivot.add(faceGroup);
        parentGroup.add(pivot);
        hinges.push({ pivot, axis, sign });
      }

      if (editing && cands.length > 0) {
        const labels = propsRef.current.faceLabels;
        const colorsMap = propsRef.current.faceColors;
        for (const cand of cands) {
          const slotW = Math.max(0.18, cand.lx * scale - 0.04);
          const slotD = Math.max(0.18, cand.lz * scale - 0.04);
          const slotGeo = new THREE.PlaneGeometry(slotW, slotD);
          const nextLabel = getFaceDisplayLabel(labels, cand.nextFaceId);
          const accentHex =
            colorsMap[cand.nextFaceId] ??
            FACE_COLORS[cand.nextFaceId] ??
            '#0284C7';
          const normalTex = createCandidateSlotTexture(
            cand,
            nextLabel,
            accentHex,
            false,
            maxAnisotropy,
          );
          const hoverTex = createCandidateSlotTexture(
            cand,
            nextLabel,
            accentHex,
            true,
            maxAnisotropy,
          );
          const mat = new THREE.MeshBasicMaterial({
            map: normalTex,
            transparent: true,
            opacity: 0.94,
            side: THREE.DoubleSide,
          });
          netDisposables.push(slotGeo, normalTex, hoverTex, mat);

          const slotMesh = new THREE.Mesh(slotGeo, mat);
          slotMesh.rotation.x = -Math.PI / 2;
          slotMesh.position.set(cand.flatCx * scale, 0.008, cand.flatCz * scale);
          slotMesh.userData = { candidateKey: cand.key };
          builderSlotsGroup.add(slotMesh);

          candidateBindings.push({
            candidate: cand,
            mesh: slotMesh,
            normalTex,
            hoverTex,
            mat,
          });
        }
      }

      const wireframeDims = analysis.resolvedDimensions ?? dims;
      const gyeo = buildCameraAwareGyeonyangdo(wireframeDims, scale);
      gyeonyangdoEdges = gyeo.edges;
      boxMetrics = gyeo.metrics;
      gyeonyangdoContainer.add(gyeo.group);
      netDisposables.push(...gyeo.disposables);

      refreshMaterials();
      applyFoldTransforms(currentFold);
      requestRender();
    }

    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };

    const updateMouseCoords = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouse, camera);
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const { isEditingNet: editing, foldProgress: fold } = propsRef.current;
      updateMouseCoords(e);

      if (editing && fold < 0.04 && candidateBindings.length > 0) {
        const candHits = raycaster.intersectObjects(
          candidateBindings.map((c) => c.mesh),
          false,
        );
        const nextHoverKey =
          candHits.length > 0
            ? (candHits[0].object.userData.candidateKey as string)
            : null;

        if (nextHoverKey !== hoveredCandidateKey) {
          hoveredCandidateKey = nextHoverKey;
          for (const cb of candidateBindings) {
            const isHov = cb.candidate.key === hoveredCandidateKey;
            cb.mat.map = isHov ? cb.hoverTex : cb.normalTex;
            cb.mat.needsUpdate = true;
            cb.mesh.position.y = isHov ? 0.024 : 0.008;
          }
          requestRender();
        }

        if (nextHoverKey) {
          renderer.domElement.style.cursor = 'pointer';
          return;
        }
      } else if (hoveredCandidateKey !== null) {
        hoveredCandidateKey = null;
      }

      const faceHits = raycaster.intersectObjects(
        faceBindings.map((b) => b.mesh),
        false,
      );
      renderer.domElement.style.cursor = faceHits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (
        Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) >
        6
      ) {
        return;
      }
      updateMouseCoords(e);

      const { isEditingNet: editing, foldProgress: fold } = propsRef.current;

      if (editing && fold < 0.04 && candidateBindings.length > 0) {
        const candHits = raycaster.intersectObjects(
          candidateBindings.map((c) => c.mesh),
          false,
        );
        if (candHits.length > 0) {
          const key = candHits[0].object.userData.candidateKey as string;
          const found = candidateBindings.find((c) => c.candidate.key === key);
          if (found) {
            propsRef.current.onAddNetFace(found.candidate);
            return;
          }
        }
      }

      const hits = raycaster.intersectObjects(
        faceBindings.map((b) => b.mesh),
        false,
      );
      if (hits.length > 0) {
        const hitFace = hits[0].object.userData.faceId as FaceId;
        propsRef.current.onSelectFace(
          propsRef.current.selectedFace === hitFace ? null : hitFace,
        );
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    apiRef.current = {
      rebuildNet,
      refreshMaterials,
      setCameraPreset: (p: CameraPreset) => {
        const cfg = CAMERA_TARGETS[p];
        cameraTransition = {
          pos: _vec3A.set(...cfg.pos).clone(),
          target: _vec3B.set(...cfg.target).clone(),
        };
        requestRender();
      },
      setCameraToEditPlane: () => {
        cameraTransition = {
          pos: _vec3A.set(...EDIT_PLANE_CAMERA.pos).clone(),
          target: _vec3B.set(...EDIT_PLANE_CAMERA.target).clone(),
        };
        requestRender();
      },
      triggerCelebration,
      requestRender,
    };

    rebuildNet();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      clearCelebration();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      );
      controls.dispose();
      netDisposables.forEach((item) => item.dispose());
      floorGeo.dispose();
      floorMat.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      gridHelper.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    apiRef.current?.rebuildNet();
  }, [
    preset,
    dimensions.width,
    dimensions.depth,
    dimensions.height,
    isCustomNet,
    isEditingNet,
    candidates,
  ]);

  useEffect(() => {
    apiRef.current?.refreshMaterials();
  }, [
    selectedFace,
    showOpposite,
    gyeonyangdoMode,
    isCustomNet,
    isEditingNet,
    faceLabels,
    faceShowLabels,
    faceColors,
    faceTransparent,
  ]);

  useEffect(() => {
    apiRef.current?.requestRender();
  }, [foldProgress]);

  const handleCameraPreset = (p: CameraPreset) => {
    setActivePreset(p);
    apiRef.current?.setCameraPreset(p);
  };

  const handleToggleFoldAnimation = () => {
    if (preset.faces.length === 0) return;
    const target = foldProgress >= 0.5 ? 0 : 1;
    if (target === 1) {
      setActivePreset('iso');
      apiRef.current?.setCameraPreset('iso');
    }
    setAnimTarget(target);
  };

  const foldPercent = Math.round(foldProgress * 100);
  const isCube =
    dimensions.width === dimensions.depth &&
    dimensions.depth === dimensions.height;
  const shapeName = isCube ? '정육면체' : '직육면체';
  const showGyeonyangdoLegend =
    preset.isValid && gyeonyangdoMode && foldPercent >= 95;

  return (
    <div className="relative flex-1 w-full h-full min-h-[420px] bg-[#EEF2F7] overflow-hidden select-none">
      <div ref={mountRef} className="w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#EEF2F7] p-6">
          <div className="max-w-sm rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <p className="text-base font-semibold text-slate-900">
              3D 전개도 화면을 표시할 수 없어요
            </p>
            <p className="mt-1.5 text-sm text-slate-600">
              브라우저의 하드웨어 가속을 켜거나 새로고침해 주세요.
            </p>
          </div>
        </div>
      )}

      {/* Quiet top-left state readout */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-600">
        {isCustomNet && foldPercent < 95 ? (
          <>
            <span className="font-semibold text-slate-900">
              직접 만들기 ({preset.faces.length}/6면)
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-600">
              {isEditingNet && foldPercent < 4
                ? '+ 빈 칸 클릭: 면 붙이기 · 만든 면 클릭: 가로·세로 수정'
                : `접어서 확인 중 (${foldPercent}%)`}
            </span>
          </>
        ) : (
          <>
            <span className="font-semibold text-slate-900">
              {preset.isValid
                ? `${shapeName} (${dimensions.width}×${dimensions.depth}×${dimensions.height} cm)`
                : '전개도 확인 결과'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num font-semibold text-sky-700">
              {foldPercent === 0
                ? '전개도 (0%)'
                : foldPercent === 100
                  ? preset.isValid
                    ? `${shapeName} 겨냥도 (100%)`
                    : '접기 완료 (모양 확인 필요)'
                  : `접는 중 (${foldPercent}%)`}
            </span>
            {showGyeonyangdoLegend && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-700">
                  보이는 모서리 실선 · 안 보이는 모서리 점선
                </span>
              </>
            )}
          </>
        )}
      </div>

      {/* Animated celebratory banner when student completes a valid prism */}
      <AnimatePresence>
        {celebrationBanner && (
          <motion.div
            key={celebrationBanner + celebrateNonce}
            initial={{ opacity: 0, y: -16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="pointer-events-none absolute top-14 left-1/2 z-30 -translate-x-1/2 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4 text-yellow-200 shrink-0" />
            <span>{celebrationBanner}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle toast feedback */}
      {toastMessage && !celebrationBanner && (
        <div className="pointer-events-none absolute top-14 left-1/2 z-30 -translate-x-1/2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white shadow-md whitespace-nowrap">
          {toastMessage}
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div
        className={`absolute left-1/2 bottom-4 z-20 -translate-x-1/2 flex flex-col items-center transition-transform duration-200 ease-out ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-34px)]'
        }`}
        style={{ maxWidth: 'min(900px, 94%)' }}
      >
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          className="mb-1.5 flex items-center gap-1.5 rounded-t-lg border border-slate-200 bg-white px-3.5 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              <span>도구 숨기기</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
              <span>도구 보기</span>
            </>
          )}
        </button>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-md">
          <button
            type="button"
            disabled={preset.faces.length === 0}
            onClick={handleToggleFoldAnimation}
            className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {foldProgress >= 0.5 ? (
              <>
                <UnfoldVertical className="h-3.5 w-3.5" />
                <span>전개도로 펼치기</span>
              </>
            ) : (
              <>
                <FoldVertical className="h-3.5 w-3.5" />
                <span>{isCustomNet ? '접어서 확인하기' : `${shapeName}로 접기`}</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <Play className="h-3 w-3 text-slate-400 shrink-0" />
            <label
              htmlFor="fold-slider"
              className="text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0"
            >
              접기
            </label>
            <input
              id="fold-slider"
              type="range"
              min={0}
              max={100}
              disabled={preset.faces.length === 0}
              value={foldPercent}
              onChange={(e) => {
                setAnimTarget(null);
                onFoldProgressChange(Number(e.target.value) / 100);
              }}
              className="studio-slider w-24"
            />
            <span className="font-mono-num w-9 text-right text-xs font-semibold text-slate-600">
              {foldPercent}%
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['iso', '겨냥도'],
                ['top', '위'],
                ['front', '앞'],
                ['side', '옆'],
              ] as [CameraPreset, string][]
            ).map(([p, label]) => (
              <button
                key={p}
                type="button"
                onClick={() => handleCameraPreset(p)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activePreset === p
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleCameraPreset('iso')}
              title="기본 시점"
              aria-label="기본 시점"
              className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onShowOppositeChange(!showOpposite)}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showOpposite
                  ? 'border-amber-500 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              <span>마주 보는 면</span>
            </button>

            <button
              type="button"
              onClick={() => onGyeonyangdoModeChange(!gyeonyangdoMode)}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                gyeonyangdoMode
                  ? 'border-sky-600 bg-sky-50 text-sky-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>겨냥도 (실선·점선)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
