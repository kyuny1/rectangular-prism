import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Eraser,
  Eye,
  Layers,
  PlusSquare,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  BlockTheme,
  CameraPreset,
  GuideCubeSize,
  HighlightFeature,
  ToolMode,
  VoxelCoord,
  VoxelKey,
} from '../types/cube';
import {
  GRID_SIZE,
  isWithinBounds,
  toVoxelKey,
} from '../utils/cubeMath';
import {
  createBeveledUnitCubeGeometry,
  createWoodTexture,
  createWorkbenchGroup,
} from '../three/proceduralAssets';

interface CubeCanvas3DProps {
  blocks: VoxelCoord[];
  lockedKeys: Set<VoxelKey>;
  interactive: boolean;
  toolMode: ToolMode;
  onToolModeChange: (mode: ToolMode) => void;
  blockTheme: BlockTheme;
  onBlockThemeChange: (theme: BlockTheme) => void;
  explodeFactor: number;
  onExplodeFactorChange: (value: number) => void;
  gyeonyangdoMode: boolean;
  onGyeonyangdoModeChange: (value: boolean) => void;
  guideCubeSize: GuideCubeSize;
  highlightFeature: HighlightFeature;
  soundEnabled: boolean;
  onSoundEnabledChange: (value: boolean) => void;
  onAddBlock: (coord: VoxelCoord) => void;
  onRemoveBlock: (coord: VoxelCoord) => void;
  onAttemptRemoveLocked?: () => void;
  toastMessage?: string | null;
}

// Pre-allocated math helpers (zero GC inside render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _normalMat = new THREE.Matrix3();
const _worldNormal = new THREE.Vector3();
const _mouse = new THREE.Vector2();

const CAMERA_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  iso: { pos: [10.4, 9.6, 11.2], target: [0, 0.8, 0] },
  front: { pos: [0, 3.0, 14.8], target: [0, 1.5, 0] },
  top: { pos: [0, 16.5, 0.01], target: [0, 0.2, 0] },
  side: { pos: [14.8, 3.0, 0], target: [0, 1.5, 0] },
};

const LAYER_COLORS = [
  '#38BDF8',
  '#F59E0B',
  '#10B981',
  '#F43F5E',
  '#6366F1',
  '#14B8A6',
  '#FB923C',
  '#84CC16',
  '#EC4899',
  '#0EA5E9',
];

function gridToWorldX(x: number): number {
  return x - (GRID_SIZE - 1) / 2;
}

function gridToWorldZ(z: number): number {
  return z - (GRID_SIZE - 1) / 2;
}

function gridToWorldY(y: number, explode: number): number {
  return y + 0.5 + y * explode * 0.65;
}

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

interface BlockRecord {
  coord: VoxelCoord;
  mesh: THREE.Mesh;
  edges: THREE.LineSegments;
  scaleAnim: number;
  isLocked: boolean;
}

export const CubeCanvas3D: React.FC<CubeCanvas3DProps> = ({
  blocks,
  lockedKeys,
  interactive,
  toolMode,
  onToolModeChange,
  blockTheme,
  onBlockThemeChange,
  explodeFactor,
  onExplodeFactorChange,
  gyeonyangdoMode,
  onGyeonyangdoModeChange,
  guideCubeSize,
  highlightFeature,
  soundEnabled,
  onSoundEnabledChange,
  onAddBlock,
  onRemoveBlock,
  onAttemptRemoveLocked,
  toastMessage,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPreset>('iso');
  const [webglError, setWebglError] = useState(false);

  // Store latest props in refs so WebGL lifecycle never tears down on React updates
  const propsRef = useRef({
    blocks,
    lockedKeys,
    interactive,
    toolMode,
    blockTheme,
    explodeFactor,
    gyeonyangdoMode,
    guideCubeSize,
    highlightFeature,
    onAddBlock,
    onRemoveBlock,
    onAttemptRemoveLocked,
  });
  propsRef.current = {
    blocks,
    lockedKeys,
    interactive,
    toolMode,
    blockTheme,
    explodeFactor,
    gyeonyangdoMode,
    guideCubeSize,
    highlightFeature,
    onAddBlock,
    onRemoveBlock,
    onAttemptRemoveLocked,
  };

  // Scene bridge methods exposed from the mount effect
  const sceneApiRef = useRef<{
    syncBlocks: () => void;
    syncVisuals: () => void;
    syncGuideAndHighlights: () => void;
    setCameraPreset: (preset: CameraPreset) => void;
    requestRender: () => void;
  } | null>(null);

  // Keyboard shortcut 'H' to toggle dock (Cinema / Zen inspection)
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

  // Main WebGL mount lifecycle (initialized strictly once)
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
    renderer.toneMappingExposure = 1.06;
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

    // Scene setup with studio sky-gray backdrop & horizon-matched fog
    const scene = new THREE.Scene();
    const bgColor = new THREE.Color('#EEF2F7');
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2('#EEF2F7', 0.011);

    // Studio Environment Reflection (RoomEnvironment on all devices)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 140);
    camera.position.set(...CAMERA_TARGETS.iso.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_TARGETS.iso.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 4.5;
    controls.maxDistance = 28.0;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();

    // Balanced 3-point Studio Lighting Rig (warm key + cool sky/ground fill + crisp rim)
    const hemiLight = new THREE.HemisphereLight('#F0F7FF', '#CBD5E1', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF6E8', 1.45);
    keyLight.position.set(10.0, 16.0, 9.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 38;
    const d = 8.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#DBEAFE', 0.55);
    rimLight.position.set(-10, 7, -9);
    scene.add(rimLight);

    // Subtle studio table surface plane extending toward horizon fog
    const floorGeo = new THREE.CircleGeometry(64, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#E5ECF4',
      roughness: 0.94,
      metalness: 0.0,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.265;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    // Multi-part wooden workbench tray
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const workbench = createWorkbenchGroup(maxAnisotropy, isSoftwareGl);
    scene.add(workbench.group);

    // Shared procedural geometries & materials for unit cubes
    const unitCubeGeo = createBeveledUnitCubeGeometry();
    const unitEdgesGeo = new THREE.EdgesGeometry(
      new THREE.BoxGeometry(0.985, 0.985, 0.985),
    );
    const woodTexLight = createWoodTexture('#E8C99B', '#9D7544', maxAnisotropy);
    const woodTexLocked = createWoodTexture('#D6A76C', '#7C5427', maxAnisotropy);
    const woodTexNeutral = createWoodTexture('#FFFFFF', '#94A3B8', maxAnisotropy);

    const materials = {
      wood: new THREE.MeshStandardMaterial({
        map: woodTexLight,
        roughness: 0.52,
        metalness: 0.03,
      }),
      woodLocked: new THREE.MeshStandardMaterial({
        map: woodTexLocked,
        roughness: 0.58,
        metalness: 0.04,
      }),
      sky: new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        map: woodTexNeutral,
        roughness: 0.36,
        metalness: 0.08,
      }),
      skyLocked: new THREE.MeshStandardMaterial({
        color: '#0284C7',
        map: woodTexNeutral,
        roughness: 0.42,
        metalness: 0.08,
      }),
      layers: LAYER_COLORS.map(
        (hex) =>
          new THREE.MeshStandardMaterial({
            color: hex,
            map: woodTexNeutral,
            roughness: 0.46,
            metalness: 0.04,
          }),
      ),
      gyeonyangdoWood: new THREE.MeshStandardMaterial({
        color: '#7DD3FC',
        transparent: true,
        opacity: 0.28,
        roughness: 0.25,
        metalness: 0.05,
        depthWrite: false,
      }),
      highlightMuted: new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        transparent: true,
        opacity: 0.34,
        roughness: 0.7,
        metalness: 0.02,
        depthWrite: false,
      }),
      edgeSolid: new THREE.LineBasicMaterial({
        color: '#475569',
        transparent: true,
        opacity: 0.32,
      }),
      edgeGyeonyangdo: new THREE.LineBasicMaterial({
        color: '#0369A1',
        transparent: true,
        opacity: 0.65,
      }),
    };

    const blocksGroup = new THREE.Group();
    scene.add(blocksGroup);

    const overlayGroup = new THREE.Group();
    scene.add(overlayGroup);

    const guideGroup = new THREE.Group();
    scene.add(guideGroup);

    // Ghost hover preview cube
    const ghostGeo = new THREE.BoxGeometry(0.99, 0.99, 0.99);
    const ghostAddMat = new THREE.MeshBasicMaterial({
      color: '#0EA5E9',
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const ghostRemoveMat = new THREE.MeshBasicMaterial({
      color: '#EF4444',
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const ghostMesh = new THREE.Mesh(ghostGeo, ghostAddMat);
    ghostMesh.visible = false;
    const ghostOutline = new THREE.LineSegments(
      new THREE.EdgesGeometry(ghostGeo),
      new THREE.LineBasicMaterial({ color: '#0284C7' }),
    );
    ghostMesh.add(ghostOutline);
    scene.add(ghostMesh);

    // Block registry
    const blockMap = new Map<VoxelKey, BlockRecord>();

    // Smooth transition state
    let currentExplode = propsRef.current.explodeFactor;
    let cameraTransition: {
      pos: THREE.Vector3;
      target: THREE.Vector3;
    } | null = null;

    // On-demand render scheduler (with software WebGL fence pacing)
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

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

        let needsMoreFrames = false;

        // 1. Smoothly damp layer explosion Y offsets
        const targetExplode = propsRef.current.explodeFactor;
        if (Math.abs(currentExplode - targetExplode) > 0.002) {
          currentExplode = THREE.MathUtils.damp(
            currentExplode,
            targetExplode,
            10,
            dt,
          );
          needsMoreFrames = true;
        } else {
          currentExplode = targetExplode;
        }

        // 2. Update block transforms & pop-in scales
        for (const rec of blockMap.values()) {
          const targetY = gridToWorldY(rec.coord.y, currentExplode);
          if (Math.abs(rec.mesh.position.y - targetY) > 0.001) {
            rec.mesh.position.y = targetY;
          }
          if (rec.scaleAnim < 0.995) {
            rec.scaleAnim = THREE.MathUtils.damp(rec.scaleAnim, 1, 14, dt);
            rec.mesh.scale.setScalar(rec.scaleAnim);
            needsMoreFrames = true;
          } else if (rec.scaleAnim !== 1) {
            rec.scaleAnim = 1;
            rec.mesh.scale.setScalar(1);
          }
        }

        // 3. Smoothly damp scripted camera preset transitions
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

          const distPos = camera.position.distanceTo(cameraTransition.pos);
          const distTgt = controls.target.distanceTo(cameraTransition.target);
          if (distPos < 0.02 && distTgt < 0.02) {
            camera.position.copy(cameraTransition.pos);
            controls.target.copy(cameraTransition.target);
            cameraTransition = null;
          } else {
            needsMoreFrames = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    // Cancel camera preset transitions immediately when user drags orbit controls
    controls.addEventListener('start', () => {
      cameraTransition = null;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    function getMaterialForBlock(y: number, isLocked: boolean): THREE.Material {
      const {
        blockTheme: theme,
        gyeonyangdoMode: xray,
        highlightFeature: hFeature,
      } = propsRef.current;
      if (xray) return materials.gyeonyangdoWood;
      if (hFeature === 'edges' || hFeature === 'vertices') {
        return materials.highlightMuted;
      }
      if (theme === 'layer') {
        return materials.layers[y % materials.layers.length];
      }
      if (theme === 'sky') {
        return isLocked ? materials.skyLocked : materials.sky;
      }
      return isLocked ? materials.woodLocked : materials.wood;
    }

    function syncVisuals() {
      const {
        gyeonyangdoMode: xray,
        lockedKeys: lKeys,
        highlightFeature: hFeature,
      } = propsRef.current;
      const isTranslucent =
        xray || hFeature === 'edges' || hFeature === 'vertices';
      for (const [key, rec] of blockMap.entries()) {
        rec.isLocked = lKeys.has(key);
        rec.mesh.material = getMaterialForBlock(rec.coord.y, rec.isLocked);
        rec.mesh.castShadow = !isSoftwareGl && !isTranslucent;
        rec.edges.material = xray
          ? materials.edgeGyeonyangdo
          : materials.edgeSolid;
      }
      requestRender();
    }

    function syncBlocks() {
      const { blocks: nextBlocks, lockedKeys: lKeys } = propsRef.current;
      const nextMap = new Map<VoxelKey, VoxelCoord>();
      for (const b of nextBlocks) {
        nextMap.set(toVoxelKey(b.x, b.y, b.z), b);
      }

      // Remove deleted blocks
      for (const [key, rec] of blockMap.entries()) {
        if (!nextMap.has(key)) {
          blocksGroup.remove(rec.mesh);
          blockMap.delete(key);
        }
      }

      // Add newly created blocks
      for (const [key, coord] of nextMap.entries()) {
        if (!blockMap.has(key)) {
          const isLocked = lKeys.has(key);
          const mesh = new THREE.Mesh(
            unitCubeGeo,
            getMaterialForBlock(coord.y, isLocked),
          );
          mesh.position.set(
            gridToWorldX(coord.x),
            gridToWorldY(coord.y, currentExplode),
            gridToWorldZ(coord.z),
          );
          mesh.castShadow = !isSoftwareGl && !propsRef.current.gyeonyangdoMode;
          mesh.receiveShadow = !isSoftwareGl;
          mesh.userData = { isBlock: true, coord };

          const edges = new THREE.LineSegments(
            unitEdgesGeo,
            propsRef.current.gyeonyangdoMode
              ? materials.edgeGyeonyangdo
              : materials.edgeSolid,
          );
          mesh.add(edges);

          const startScale = isSoftwareGl ? 1 : 0.25;
          mesh.scale.setScalar(startScale);
          blocksGroup.add(mesh);

          blockMap.set(key, {
            coord,
            mesh,
            edges,
            scaleAnim: startScale,
            isLocked,
          });
        }
      }

      syncVisuals();
      syncGuideAndHighlights();
      requestRender();
    }

    function clearGroup(grp: THREE.Group) {
      while (grp.children.length > 0) {
        const child = grp.children[0];
        grp.remove(child);
        if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.LineSegments) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      }
    }

    function syncGuideAndHighlights() {
      const {
        guideCubeSize: gSize,
        highlightFeature: hFeature,
        blocks: currBlocks,
        gyeonyangdoMode: xray,
      } = propsRef.current;

      // 1. Target cube guide wireframe (centered cleanly on the 10x10 board)
      clearGroup(guideGroup);
      if (gSize >= 2) {
        const offset = Math.floor((GRID_SIZE - gSize) / 2);
        const centerX = gridToWorldX(offset) + (gSize - 1) / 2;
        const centerZ = gridToWorldZ(offset) + (gSize - 1) / 2;
        const centerY = gSize / 2;

        const boxGeo = new THREE.BoxGeometry(gSize + 0.03, gSize + 0.03, gSize + 0.03);
        const edgesGeo = new THREE.EdgesGeometry(boxGeo);
        boxGeo.dispose();

        const dashedMat = new THREE.LineDashedMaterial({
          color: '#0284C7',
          dashSize: 0.14,
          gapSize: 0.09,
          transparent: true,
          opacity: 0.85,
        });
        const guideLines = new THREE.LineSegments(edgesGeo, dashedMat);
        guideLines.computeLineDistances();
        guideLines.position.set(centerX, centerY, centerZ);
        guideGroup.add(guideLines);
      }

      // 2. Feature highlights (면 6개, 모서리 12개, 꼭짓점 8개) + 겨냥도 outer dashed edges
      clearGroup(overlayGroup);
      if (currBlocks.length > 0 && (hFeature !== 'none' || xray)) {
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        let minZ = Infinity;
        let maxZ = -Infinity;
        for (const b of currBlocks) {
          if (b.x < minX) minX = b.x;
          if (b.x > maxX) maxX = b.x;
          if (b.y < minY) minY = b.y;
          if (b.y > maxY) maxY = b.y;
          if (b.z < minZ) minZ = b.z;
          if (b.z > maxZ) maxZ = b.z;
        }
        const spanX = maxX - minX + 1;
        const spanY = maxY - minY + 1;
        const spanZ = maxZ - minZ + 1;
        const cx = (gridToWorldX(minX) + gridToWorldX(maxX)) / 2;
        const cy = minY + spanY / 2;
        const cz = (gridToWorldZ(minZ) + gridToWorldZ(maxZ)) / 2;

        if (xray) {
          // Outer bounding 겨냥도 wireframe: dashed hidden lines (depthTest: false) + solid visible lines
          const boundBox = new THREE.BoxGeometry(spanX + 0.02, spanY + 0.02, spanZ + 0.02);
          const edgeGeo1 = new THREE.EdgesGeometry(boundBox);
          const edgeGeo2 = new THREE.EdgesGeometry(boundBox);
          boundBox.dispose();

          const hiddenMat = new THREE.LineDashedMaterial({
            color: '#0F172A',
            dashSize: 0.12,
            gapSize: 0.08,
            transparent: true,
            opacity: 0.55,
            depthTest: false,
          });
          const hiddenLines = new THREE.LineSegments(edgeGeo1, hiddenMat);
          hiddenLines.computeLineDistances();
          hiddenLines.position.set(cx, cy, cz);
          hiddenLines.renderOrder = 10;
          overlayGroup.add(hiddenLines);

          const visibleMat = new THREE.LineBasicMaterial({
            color: '#0F172A',
            transparent: true,
            opacity: 0.9,
          });
          const visibleLines = new THREE.LineSegments(edgeGeo2, visibleMat);
          visibleLines.position.set(cx, cy, cz);
          visibleLines.renderOrder = 11;
          overlayGroup.add(visibleLines);
        }

        if (hFeature === 'faces') {
          // 6 distinctly colored high-contrast faces so students can easily count all 6 square faces
          const faceColors = [
            '#8B5CF6', // +X 오른쪽 (보라)
            '#10B981', // -X 왼쪽 (초록)
            '#06B6D4', // +Y 윗면 (청록)
            '#2563EB', // -Y 밑면 (파랑)
            '#FACC15', // +Z 앞면 (노랑)
            '#F97316', // -Z 뒷면 (주황)
          ];
          const faceMats = faceColors.map(
            (hex) =>
              new THREE.MeshStandardMaterial({
                color: hex,
                transparent: true,
                opacity: 0.78,
                roughness: 0.42,
                metalness: 0.04,
                polygonOffset: true,
                polygonOffsetFactor: -1,
                polygonOffsetUnits: -1,
              }),
          );
          const faceBoxGeo = new THREE.BoxGeometry(
            spanX + 0.045,
            spanY + 0.045,
            spanZ + 0.045,
          );
          const faceMesh = new THREE.Mesh(faceBoxGeo, faceMats);
          faceMesh.position.set(cx, cy, cz);
          overlayGroup.add(faceMesh);

          // Crisp dark outline framing each of the 6 colored faces
          const borderGeo = new THREE.EdgesGeometry(faceBoxGeo);
          const borderLines = new THREE.LineSegments(
            borderGeo,
            new THREE.LineBasicMaterial({ color: '#0F172A' }),
          );
          borderLines.position.set(cx, cy, cz);
          overlayGroup.add(borderLines);
        } else if (hFeature === 'edges') {
          // Bold color-coded parallel edge groups: 가로 4개(파랑), 높이 4개(빨강), 세로 4개(초록)
          const matX = new THREE.MeshStandardMaterial({
            color: '#2563EB',
            emissive: '#1D4ED8',
            emissiveIntensity: 0.35,
            roughness: 0.25,
          });
          const matY = new THREE.MeshStandardMaterial({
            color: '#E11D48',
            emissive: '#BE123C',
            emissiveIntensity: 0.35,
            roughness: 0.25,
          });
          const matZ = new THREE.MeshStandardMaterial({
            color: '#059669',
            emissive: '#047857',
            emissiveIntensity: 0.35,
            roughness: 0.25,
          });
          const hx = spanX / 2 + 0.02;
          const hy = spanY / 2 + 0.02;
          const hz = spanZ / 2 + 0.02;
          const r = 0.072;

          // 4 edges along X (가로)
          for (const sy of [-hy, hy]) {
            for (const sz of [-hz, hz]) {
              const g = new THREE.CylinderGeometry(r, r, spanX + 0.04, 12);
              const m = new THREE.Mesh(g, matX.clone());
              m.rotation.z = Math.PI / 2;
              m.position.set(cx, cy + sy, cz + sz);
              overlayGroup.add(m);
            }
          }
          // 4 edges along Y (높이)
          for (const sx of [-hx, hx]) {
            for (const sz of [-hz, hz]) {
              const g = new THREE.CylinderGeometry(r, r, spanY + 0.04, 12);
              const m = new THREE.Mesh(g, matY.clone());
              m.position.set(cx + sx, cy, cz + sz);
              overlayGroup.add(m);
            }
          }
          // 4 edges along Z (세로)
          for (const sx of [-hx, hx]) {
            for (const sy of [-hy, hy]) {
              const g = new THREE.CylinderGeometry(r, r, spanZ + 0.04, 12);
              const m = new THREE.Mesh(g, matZ.clone());
              m.rotation.x = Math.PI / 2;
              m.position.set(cx + sx, cy + sy, cz);
              overlayGroup.add(m);
            }
          }
          matX.dispose();
          matY.dispose();
          matZ.dispose();
        } else if (hFeature === 'vertices') {
          // Crisp dark frame connecting all 8 vertices so corners are unmistakable
          const frameBox = new THREE.BoxGeometry(
            spanX + 0.03,
            spanY + 0.03,
            spanZ + 0.03,
          );
          const frameEdges = new THREE.EdgesGeometry(frameBox);
          frameBox.dispose();
          const frameLines = new THREE.LineSegments(
            frameEdges,
            new THREE.LineBasicMaterial({ color: '#1E293B' }),
          );
          frameLines.position.set(cx, cy, cz);
          overlayGroup.add(frameLines);

          const hx = spanX / 2 + 0.025;
          const hy = spanY / 2 + 0.025;
          const hz = spanZ / 2 + 0.025;
          for (const sx of [-hx, hx]) {
            for (const sy of [-hy, hy]) {
              for (const sz of [-hz, hz]) {
                const g = new THREE.SphereGeometry(0.175, 20, 20);
                const m = new THREE.Mesh(
                  g,
                  new THREE.MeshStandardMaterial({
                    color: '#EF4444',
                    emissive: '#B91C1C',
                    emissiveIntensity: 0.45,
                    roughness: 0.2,
                  }),
                );
                m.position.set(cx + sx, cy + sy, cz + sz);
                overlayGroup.add(m);
              }
            }
          }
        }
      }

      requestRender();
    }

    // Raycasting helpers
    const raycaster = new THREE.Raycaster();
    let lastMoveCheck = 0;
    let pointerDownPos = { x: 0, y: 0 };

    function computeRaycastTarget(
      clientX: number,
      clientY: number,
      forceRemoveMode: boolean,
    ): { action: 'add' | 'remove'; coord: VoxelCoord } | null {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_mouse, camera);
      const targets: THREE.Object3D[] = [
        ...Array.from(blockMap.values()).map((r) => r.mesh),
        workbench.raycastSurface,
      ];
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length === 0) return null;

      const hit = hits[0];
      const isRemove = forceRemoveMode || propsRef.current.toolMode === 'remove';

      if (hit.object.userData.isBlock) {
        const baseCoord = hit.object.userData.coord as VoxelCoord;
        if (isRemove) {
          return { action: 'remove', coord: baseCoord };
        }
        if (hit.face) {
          _normalMat.getNormalMatrix(hit.object.matrixWorld);
          _worldNormal
            .copy(hit.face.normal)
            .applyMatrix3(_normalMat)
            .normalize();
          const nx = baseCoord.x + Math.round(_worldNormal.x);
          const ny = baseCoord.y + Math.round(_worldNormal.y);
          const nz = baseCoord.z + Math.round(_worldNormal.z);
          if (isWithinBounds(nx, ny, nz)) {
            return { action: 'add', coord: { x: nx, y: ny, z: nz } };
          }
        }
        return null;
      }

      if (hit.object.userData.isBoard && !isRemove) {
        const gx = Math.floor(hit.point.x + GRID_SIZE / 2);
        const gz = Math.floor(hit.point.z + GRID_SIZE / 2);
        if (isWithinBounds(gx, 0, gz)) {
          return { action: 'add', coord: { x: gx, y: 0, z: gz } };
        }
      }

      return null;
    }

    function updateHoverGhost(e: PointerEvent) {
      if (!propsRef.current.interactive) {
        if (ghostMesh.visible) {
          ghostMesh.visible = false;
          requestRender();
        }
        return;
      }

      const now = performance.now();
      if (now - lastMoveCheck < 35) return;
      lastMoveCheck = now;

      const result = computeRaycastTarget(e.clientX, e.clientY, false);
      if (!result) {
        if (ghostMesh.visible) {
          ghostMesh.visible = false;
          renderer.domElement.style.cursor = 'grab';
          requestRender();
        }
        return;
      }

      const { action, coord } = result;
      ghostMesh.visible = true;
      ghostMesh.position.set(
        gridToWorldX(coord.x),
        gridToWorldY(coord.y, currentExplode),
        gridToWorldZ(coord.z),
      );
      if (action === 'remove') {
        ghostMesh.material = ghostRemoveMat;
        (ghostOutline.material as THREE.LineBasicMaterial).color.set('#DC2626');
        ghostMesh.scale.setScalar(1.03);
      } else {
        ghostMesh.material = ghostAddMat;
        (ghostOutline.material as THREE.LineBasicMaterial).color.set('#0284C7');
        ghostMesh.scale.setScalar(1.0);
      }
      renderer.domElement.style.cursor = 'pointer';
      requestRender();
    }

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // Ignore orbit drags

      const isRightClick = e.button === 2;
      if (e.button !== 0 && !isRightClick) return;

      const result = computeRaycastTarget(e.clientX, e.clientY, isRightClick);
      if (!result) return;

      if (result.action === 'add') {
        propsRef.current.onAddBlock(result.coord);
      } else {
        const key = toVoxelKey(result.coord.x, result.coord.y, result.coord.z);
        if (propsRef.current.lockedKeys.has(key)) {
          propsRef.current.onAttemptRemoveLocked?.();
        } else {
          propsRef.current.onRemoveBlock(result.coord);
        }
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onPointerLeave = () => {
      if (ghostMesh.visible) {
        ghostMesh.visible = false;
        requestRender();
      }
    };

    renderer.domElement.addEventListener('pointermove', updateHoverGhost);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    // ResizeObserver for crisp responsive viewport filling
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

    // Expose bridge methods
    sceneApiRef.current = {
      syncBlocks,
      syncVisuals,
      syncGuideAndHighlights,
      setCameraPreset: (preset: CameraPreset) => {
        const cfg = CAMERA_TARGETS[preset];
        cameraTransition = {
          pos: _vec3A.set(...cfg.pos).clone(),
          target: _vec3B.set(...cfg.target).clone(),
        };
        requestRender();
      },
      requestRender,
    };

    // Initial sync & shader pre-warm on GPU
    syncBlocks();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', updateHoverGhost);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      );
      controls.dispose();
      clearGroup(overlayGroup);
      clearGroup(guideGroup);
      unitCubeGeo.dispose();
      unitEdgesGeo.dispose();
      ghostGeo.dispose();
      ghostAddMat.dispose();
      ghostRemoveMat.dispose();
      (ghostOutline.geometry as THREE.BufferGeometry).dispose();
      (ghostOutline.material as THREE.Material).dispose();
      floorGeo.dispose();
      floorMat.dispose();
      woodTexLight.dispose();
      woodTexLocked.dispose();
      woodTexNeutral.dispose();
      materials.wood.dispose();
      materials.woodLocked.dispose();
      materials.sky.dispose();
      materials.skyLocked.dispose();
      materials.layers.forEach((m) => m.dispose());
      materials.gyeonyangdoWood.dispose();
      materials.highlightMuted.dispose();
      materials.edgeSolid.dispose();
      materials.edgeGyeonyangdo.dispose();
      workbench.disposables.forEach((item) => item.dispose());
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
  }, []);

  // Sync React props to Three.js scene without re-mounting WebGL
  useEffect(() => {
    sceneApiRef.current?.syncBlocks();
  }, [blocks, lockedKeys]);

  useEffect(() => {
    sceneApiRef.current?.syncVisuals();
  }, [blockTheme, gyeonyangdoMode, highlightFeature]);

  useEffect(() => {
    sceneApiRef.current?.syncGuideAndHighlights();
  }, [guideCubeSize, highlightFeature, gyeonyangdoMode, blocks]);

  useEffect(() => {
    sceneApiRef.current?.requestRender();
  }, [explodeFactor]);

  const handleCameraPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    sceneApiRef.current?.setCameraPreset(preset);
  };

  return (
    <div className="relative flex-1 w-full h-full min-h-[420px] bg-[#EEF2F7] overflow-hidden select-none">
      {/* Dedicated isolated WebGL canvas mount node */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Graceful fallback if WebGL is unavailable */}
      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#EEF2F7] p-6">
          <div className="max-w-sm rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <Box className="mx-auto mb-3 h-8 w-8 text-sky-600" />
            <p className="text-base font-semibold text-slate-900">
              3D 화면을 표시할 수 없어요
            </p>
            <p className="mt-1.5 text-sm text-slate-600">
              브라우저의 하드웨어 가속을 켜거나 새로고침해 주세요.
            </p>
          </div>
        </div>
      )}

      {/* Subtle top-left contextual interaction guide (clean text, zero pill clutter) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex items-center gap-2 text-xs font-medium text-slate-600">
        <span>
          {interactive
            ? '클릭하여 쌓기 · 우클릭 지우기 · 드래그하여 회전'
            : '드래그하여 360° 회전 · 스크롤하여 확대/축소'}
        </span>
      </div>

      {/* Transient feedback banner (e.g. locked block notice) */}
      {toastMessage && (
        <div
          role="status"
          className="pointer-events-none absolute top-12 left-1/2 z-20 -translate-x-1/2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 shadow-sm whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (opaque surface over WebGL, zero side occlusion) */}
      <div
        className={`absolute left-1/2 bottom-4 z-20 -translate-x-1/2 flex flex-col items-center transition-transform duration-200 ease-out ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-34px)]'
        }`}
        style={{ maxWidth: 'min(860px, 94%)' }}
      >
        {/* Collapse / Expand toggle tab */}
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          className="mb-1.5 flex items-center gap-1.5 rounded-t-lg border border-slate-200 bg-white px-3.5 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0 cursor-pointer"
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

        {/* Main horizontal dock bar */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-md">
          {/* Stacking / Erasing segmented control (shown when interactive) */}
          {interactive && (
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onToolModeChange('add')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  toolMode === 'add'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PlusSquare className="h-3.5 w-3.5" />
                <span>쌓기</span>
              </button>
              <button
                type="button"
                onClick={() => onToolModeChange('remove')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  toolMode === 'remove'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eraser className="h-3.5 w-3.5" />
                <span>지우기</span>
              </button>
            </div>
          )}

          {/* Camera perspective presets */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['iso', '겨냥도'],
                ['top', '위'],
                ['front', '앞'],
                ['side', '옆'],
              ] as [CameraPreset, string][]
            ).map(([preset, label]) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleCameraPreset(preset)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activePreset === preset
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
              title="기본 시점으로 되돌리기"
              aria-label="기본 시점으로 되돌리기"
              className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Layer explosion slider */}
          <div className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            <label
              htmlFor="explode-slider"
              className="text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0"
            >
              층별 분해
            </label>
            <input
              id="explode-slider"
              type="range"
              min={0}
              max={100}
              value={Math.round(explodeFactor * 100)}
              onChange={(e) =>
                onExplodeFactorChange(Number(e.target.value) / 100)
              }
              className="studio-slider w-20"
            />
            <span className="font-mono-num w-8 text-right text-xs font-semibold text-slate-600">
              {Math.round(explodeFactor * 100)}%
            </span>
          </div>

          {/* Block visual material switcher */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['wood', '원목'],
                ['layer', '층별색'],
              ] as [BlockTheme, string][]
            ).map(([theme, label]) => (
              <button
                key={theme}
                type="button"
                onClick={() => onBlockThemeChange(theme)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  blockTheme === theme
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 겨냥도 투시 toggle & sound toggle */}
          <div className="flex items-center gap-1.5">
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
              <span>겨냥도 투시</span>
            </button>

            <button
              type="button"
              onClick={() => onSoundEnabledChange(!soundEnabled)}
              title={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
              aria-label={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
