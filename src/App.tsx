import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { CubeCanvas3D } from './components/CubeCanvas3D';
import { NetCompareCanvas3D } from './components/NetCompareCanvas3D';
import { SidePanel } from './components/SidePanel';
import { TextbookModal } from './components/TextbookModal';
import {
  EXPLORE_PRESETS,
  MISSIONS,
  centerOffset,
  generateRandomQuizSet,
} from './data/curriculum';
import {
  CUBE_NET_PRESETS,
  DEFAULT_FACE_COLORS,
  DEFAULT_FACE_LABELS,
  DEFAULT_FACE_SHOW_LABELS,
  DEFAULT_FACE_TRANSPARENT,
  getFaceDisplayLabel,
} from './data/cubeNets';
import type {
  AppMode,
  BlockTheme,
  CustomNetNode,
  ExploreTab,
  FaceColorMap,
  FaceId,
  FaceLabelMap,
  FaceShowLabelMap,
  FaceTransparentMap,
  GuideCubeSize,
  HighlightFeature,
  NetDimensions,
  NetPlacementCandidate,
  QuizQuestion,
  ToolMode,
  VoxelCoord,
  VoxelKey,
} from './types/cube';
import {
  GRID_SIZE,
  analyzeStructure,
  dedupeBlocks,
  isWithinBounds,
  makeBoxBlocks,
  toVoxelKey,
} from './utils/cubeMath';
import {
  buildEvaluatedCustomNet,
  computeNetLayout,
  computePlacementCandidates,
  presetToCustomNodes,
  removeFaceFromCustomNet,
} from './utils/netGeometry';
import { soundEngine } from './utils/sound';

interface NetHistorySnapshot {
  isCustomNet: boolean;
  activeNetId: string;
  customNetNodes: CustomNetNode[];
  netDimensions: NetDimensions;
  faceLabels: FaceLabelMap;
  faceShowLabels: FaceShowLabelMap;
  faceColors: FaceColorMap;
  faceTransparent: FaceTransparentMap;
}

const MAX_NET_HISTORY = 50;

export default function App() {
  const [mode, setMode] = useState<AppMode>('mission');
  const [textbookOpen, setTextbookOpen] = useState(false);

  // Shared 3D viewer controls
  const [toolMode, setToolMode] = useState<ToolMode>('add');
  const [blockTheme, setBlockTheme] = useState<BlockTheme>('wood');
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [gyeonyangdoMode, setGyeonyangdoMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Explore mode state (직육면체 탐구 vs 정육면체 탐구)
  const [exploreTab, setExploreTab] = useState<ExploreTab>('prism');
  const [explorePrismDims, setExplorePrismDims] = useState<NetDimensions>({
    width: 3,
    depth: 2,
    height: 2,
  });
  const [activeExploreCubeId, setActiveExploreCubeId] = useState('cube-2');
  const [highlightFeature, setHighlightFeature] =
    useState<HighlightFeature>('none');

  // Mission mode state
  const [activeMissionIndex, setActiveMissionIndex] = useState(0);
  const [missionBlocks, setMissionBlocks] = useState<VoxelCoord[]>(
    () => MISSIONS[0].initialBlocks,
  );
  const [completedMissionIds, setCompletedMissionIds] = useState<Set<string>>(
    () => new Set(),
  );

  // Sandbox mode state (centered on 10x10 board)
  const [sandboxBlocks, setSandboxBlocks] = useState<VoxelCoord[]>(() =>
    makeBoxBlocks(2, 1, 2, centerOffset(2), centerOffset(2)),
  );
  const [sandboxGuideSize, setSandboxGuideSize] = useState<GuideCubeSize>(2);
  const prevSandboxCubeRef = useRef<number | null>(null);

  // Quiz mode state (random 10-question sets covering 개념, 전개도, 겨냥도)
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(() =>
    generateRandomQuizSet(10),
  );
  const [quizSetNumber, setQuizSetNumber] = useState(1);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizNetFold, setQuizNetFold] = useState(0);
  const [quizNetSelectedFace, setQuizNetSelectedFace] = useState<FaceId | null>(
    null,
  );
  const [quizNetShowOpposite, setQuizNetShowOpposite] = useState(false);
  const [quizNetGyeonyangdo, setQuizNetGyeonyangdo] = useState(true);

  // Net & 겨냥도 comparison mode state
  const [activeNetId, setActiveNetId] = useState(CUBE_NET_PRESETS[0].id);
  const [isCustomNet, setIsCustomNet] = useState(false);
  const [isEditingNet, setIsEditingNet] = useState(false);
  const [customNetNodes, setCustomNetNodes] = useState<CustomNetNode[]>([
    { id: '가', parentId: null, attachDir: null, lx: 2, lz: 2 },
  ]);
  const [newFaceSize, setNewFaceSize] = useState<{ lx: number; lz: number }>({
    lx: 2,
    lz: 2,
  });
  const [netDimensions, setNetDimensions] = useState<NetDimensions>({
    width: 2,
    depth: 2,
    height: 2,
  });
  const [faceLabels, setFaceLabels] = useState<FaceLabelMap>(() => ({
    ...DEFAULT_FACE_LABELS,
  }));
  const [faceShowLabels, setFaceShowLabels] = useState<FaceShowLabelMap>(() => ({
    ...DEFAULT_FACE_SHOW_LABELS,
  }));
  const [faceColors, setFaceColors] = useState<FaceColorMap>(() => ({
    ...DEFAULT_FACE_COLORS,
  }));
  const [faceTransparent, setFaceTransparent] = useState<FaceTransparentMap>(
    () => ({
      ...DEFAULT_FACE_TRANSPARENT,
    }),
  );
  const [netPast, setNetPast] = useState<NetHistorySnapshot[]>([]);
  const [netFuture, setNetFuture] = useState<NetHistorySnapshot[]>([]);
  const netPastRef = useRef<NetHistorySnapshot[]>(netPast);
  netPastRef.current = netPast;
  const netFutureRef = useRef<NetHistorySnapshot[]>(netFuture);
  netFutureRef.current = netFuture;

  const netStateRef = useRef<NetHistorySnapshot>({
    isCustomNet,
    activeNetId,
    customNetNodes,
    netDimensions,
    faceLabels,
    faceShowLabels,
    faceColors,
    faceTransparent,
  });
  netStateRef.current = {
    isCustomNet,
    activeNetId,
    customNetNodes,
    netDimensions,
    faceLabels,
    faceShowLabels,
    faceColors,
    faceTransparent,
  };

  const pushNetHistory = useCallback(() => {
    const snap = netStateRef.current;
    const cloned: NetHistorySnapshot = {
      isCustomNet: snap.isCustomNet,
      activeNetId: snap.activeNetId,
      customNetNodes: snap.customNetNodes.map((n) => ({ ...n })),
      netDimensions: { ...snap.netDimensions },
      faceLabels: { ...snap.faceLabels },
      faceShowLabels: { ...snap.faceShowLabels },
      faceColors: { ...snap.faceColors },
      faceTransparent: { ...snap.faceTransparent },
    };
    setNetPast((prev) => [...prev.slice(-(MAX_NET_HISTORY - 1)), cloned]);
    setNetFuture([]);
  }, []);

  const [foldProgress, setFoldProgress] = useState(0.35);
  const [foldRequest, setFoldRequest] = useState<{
    target: number;
    nonce: number;
  } | null>(null);
  const [selectedFace, setSelectedFace] = useState<FaceId | null>(null);
  const [showOpposite, setShowOpposite] = useState(true);
  const [netGyeonyangdoMode, setNetGyeonyangdoMode] = useState(true);
  const [celebrateNonce, setCelebrateNonce] = useState(0);
  const [celebrationBanner, setCelebrationBanner] = useState<string | null>(
    null,
  );
  const celebrationTimerRef = useRef<number | null>(null);
  const hasEvaluatedFoldRef = useRef(false);

  const selectedTextbookNet = useMemo(
    () =>
      CUBE_NET_PRESETS.find((n) => n.id === activeNetId) ?? CUBE_NET_PRESETS[0],
    [activeNetId],
  );

  const customNetEval = useMemo(
    () => buildEvaluatedCustomNet(customNetNodes, faceLabels),
    [customNetNodes, faceLabels],
  );

  const activeNetPreset = useMemo(() => {
    if (!isCustomNet) return selectedTextbookNet;
    return customNetEval.preset;
  }, [isCustomNet, selectedTextbookNet, customNetEval]);

  const effectiveNetDimensions = useMemo<NetDimensions>(() => {
    if (isCustomNet && customNetEval.resolvedDimensions) {
      return customNetEval.resolvedDimensions;
    }
    return netDimensions;
  }, [isCustomNet, customNetEval.resolvedDimensions, netDimensions]);

  const netPlacementCandidates = useMemo<NetPlacementCandidate[]>(() => {
    if (!isEditingNet) return [];
    const computed = computeNetLayout(activeNetPreset, effectiveNetDimensions);
    return computePlacementCandidates(computed, newFaceSize);
  }, [isEditingNet, activeNetPreset, effectiveNetDimensions, newFaceSize]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (celebrationTimerRef.current) {
        window.clearTimeout(celebrationTimerRef.current);
      }
    };
  }, []);

  // Evaluate custom net when student folds it all the way to 100% — triggers sound + 3D celebration!
  useEffect(() => {
    if (mode !== 'net' || !isCustomNet) {
      hasEvaluatedFoldRef.current = false;
      return;
    }
    if (foldProgress < 0.5) {
      hasEvaluatedFoldRef.current = false;
      return;
    }
    if (foldProgress >= 0.98 && !hasEvaluatedFoldRef.current) {
      hasEvaluatedFoldRef.current = true;
      if (customNetEval.preset.isValid && customNetEval.resolvedDimensions) {
        const d = customNetEval.resolvedDimensions;
        const isCube = d.width === d.depth && d.depth === d.height;
        const shapeLabel = isCube ? '정육면체' : '직육면체';
        soundEngine.playSuccess();
        setCelebrateNonce((n) => n + 1);
        setCelebrationBanner(
          `완성! ${d.width}×${d.depth}×${d.height} cm ${shapeLabel}를 만들었어요!`,
        );
        if (celebrationTimerRef.current) {
          window.clearTimeout(celebrationTimerRef.current);
        }
        celebrationTimerRef.current = window.setTimeout(() => {
          setCelebrationBanner(null);
        }, 4200);
      } else {
        soundEngine.playMismatch();
      }
    }
  }, [mode, isCustomNet, foldProgress, customNetEval]);

  const handleSoundChange = useCallback((enabled: boolean) => {
    setSoundEnabled(enabled);
    soundEngine.setEnabled(enabled);
  }, []);

  // Derive active 3D scene blocks, locked keys, guide box, and highlights from current mode
  const currentMission = MISSIONS[activeMissionIndex] ?? MISSIONS[0];
  const currentExploreCube =
    EXPLORE_PRESETS.find(
      (p) => p.category === 'cube' && p.id === activeExploreCubeId,
    ) ??
    EXPLORE_PRESETS.find((p) => p.category === 'cube') ??
    EXPLORE_PRESETS[0];
  const currentQuestion = quizQuestions[quizIndex] ?? quizQuestions[0];

  const isQuizNetStage =
    mode === 'quiz' &&
    currentQuestion?.sceneType === 'net' &&
    Boolean(currentQuestion.netScene);

  const activeQuizNetPreset = useMemo(() => {
    if (!currentQuestion?.netScene) return CUBE_NET_PRESETS[0];
    return (
      CUBE_NET_PRESETS.find((n) => n.id === currentQuestion.netScene!.presetId) ??
      CUBE_NET_PRESETS[0]
    );
  }, [currentQuestion]);

  // Sync interactive 3D net/겨냥도 viewer whenever active quiz question changes
  useEffect(() => {
    if (mode !== 'quiz') return;
    if (currentQuestion?.sceneType === 'net' && currentQuestion.netScene) {
      setQuizNetFold(currentQuestion.netScene.initialFold);
      setQuizNetSelectedFace(currentQuestion.netScene.selectedFace ?? null);
      setQuizNetShowOpposite(currentQuestion.netScene.showOpposite ?? false);
      setQuizNetGyeonyangdo(currentQuestion.netScene.gyeonyangdoMode);
    }
  }, [mode, currentQuestion, quizSetNumber]);

  const exploreBlocks = useMemo<VoxelCoord[]>(() => {
    if (exploreTab === 'prism') {
      return makeBoxBlocks(
        explorePrismDims.width,
        explorePrismDims.height,
        explorePrismDims.depth,
        centerOffset(explorePrismDims.width),
        centerOffset(explorePrismDims.depth),
      );
    }
    return currentExploreCube.blocks;
  }, [exploreTab, explorePrismDims, currentExploreCube]);

  const activeBlocks = useMemo<VoxelCoord[]>(() => {
    if (mode === 'explore') return exploreBlocks;
    if (mode === 'mission') return missionBlocks;
    if (mode === 'sandbox') return sandboxBlocks;
    return currentQuestion.sceneBlocks;
  }, [mode, exploreBlocks, missionBlocks, sandboxBlocks, currentQuestion]);

  const lockedKeys = useMemo<Set<VoxelKey>>(() => {
    if (mode !== 'mission') return new Set();
    return new Set(
      currentMission.lockedBlocks.map((b) => toVoxelKey(b.x, b.y, b.z)),
    );
  }, [mode, currentMission]);

  const activeGuideSize = useMemo<GuideCubeSize>(() => {
    if (mode === 'mission') return currentMission.defaultGuideSize;
    if (mode === 'sandbox') return sandboxGuideSize;
    if (mode === 'quiz') return currentQuestion.guideSize;
    return 0;
  }, [mode, currentMission, sandboxGuideSize, currentQuestion]);

  const activeHighlight = useMemo<HighlightFeature>(() => {
    if (mode === 'explore') return highlightFeature;
    if (mode === 'quiz') return currentQuestion.highlightFeature ?? 'none';
    return 'none';
  }, [mode, highlightFeature, currentQuestion]);

  const isInteractive = mode === 'mission' || mode === 'sandbox';

  // Live geometric evaluation of the active structure
  const analysis = useMemo(
    () => analyzeStructure(activeBlocks),
    [activeBlocks],
  );

  // Mission completion evaluation
  const missionSucceeded = useMemo(() => {
    if (mode !== 'mission') return false;
    return currentMission.checkSuccess(missionBlocks, analysis);
  }, [mode, currentMission, missionBlocks, analysis]);

  useEffect(() => {
    if (mode === 'mission' && missionSucceeded) {
      setCompletedMissionIds((prev) => {
        if (prev.has(currentMission.id)) return prev;
        soundEngine.playSuccess();
        const next = new Set(prev);
        next.add(currentMission.id);
        return next;
      });
    }
  }, [mode, missionSucceeded, currentMission.id]);

  // Celebratory chime when completing a cube >= 2x2x2 in Sandbox
  useEffect(() => {
    if (mode !== 'sandbox') {
      prevSandboxCubeRef.current = null;
      return;
    }
    const currSize =
      analysis.isCube && analysis.cubeSize && analysis.cubeSize >= 2
        ? analysis.cubeSize
        : null;
    if (currSize !== null && prevSandboxCubeRef.current !== currSize) {
      soundEngine.playSuccess();
    }
    prevSandboxCubeRef.current = currSize;
  }, [mode, analysis.isCube, analysis.cubeSize]);

  // Mode switcher resets transient visual overrides gracefully
  const handleModeChange = useCallback((nextMode: AppMode) => {
    setMode(nextMode);
    setExplodeFactor(0);
    setGyeonyangdoMode(false);
    setToolMode('add');
    if (nextMode !== 'explore') {
      setHighlightFeature('none');
    }
  }, []);

  // Add / Remove block handlers
  const handleAddBlock = useCallback(
    (coord: VoxelCoord) => {
      if (!isWithinBounds(coord.x, coord.y, coord.z)) return;
      const key = toVoxelKey(coord.x, coord.y, coord.z);
      const updater = (prev: VoxelCoord[]) => {
        if (prev.some((b) => toVoxelKey(b.x, b.y, b.z) === key)) return prev;
        soundEngine.playPlace(coord.y);
        return [...prev, coord];
      };
      if (mode === 'mission') {
        setMissionBlocks(updater);
      } else if (mode === 'sandbox') {
        setSandboxBlocks(updater);
      }
    },
    [mode],
  );

  const handleRemoveBlock = useCallback(
    (coord: VoxelCoord) => {
      const key = toVoxelKey(coord.x, coord.y, coord.z);
      const updater = (prev: VoxelCoord[]) => {
        const next = prev.filter((b) => toVoxelKey(b.x, b.y, b.z) !== key);
        if (next.length !== prev.length) {
          soundEngine.playRemove();
        }
        return next;
      };
      if (mode === 'mission') {
        setMissionBlocks(updater);
      } else if (mode === 'sandbox') {
        setSandboxBlocks(updater);
      }
    },
    [mode],
  );

  const handleAttemptRemoveLocked = useCallback(() => {
    showToast('문제에 기본으로 주어진 쌓기나무는 지울 수 없어요.');
  }, [showToast]);

  // Mission controls
  const handleSelectMission = useCallback((index: number) => {
    const target = MISSIONS[index];
    if (!target) return;
    setActiveMissionIndex(index);
    setMissionBlocks(target.initialBlocks);
    setExplodeFactor(0);
    setToolMode('add');
  }, []);

  const handleResetMission = useCallback(() => {
    setMissionBlocks(currentMission.initialBlocks);
    setExplodeFactor(0);
    setToolMode('add');
    soundEngine.playRemove();
  }, [currentMission]);

  const handleFillNextMissionLayer = useCallback(() => {
    const off3 = centerOffset(3);
    setMissionBlocks((prev) => {
      const keySet = new Set(prev.map((b) => toVoxelKey(b.x, b.y, b.z)));
      // Find lowest layer (0, 1, or 2) that is missing blocks in the centered 3x3 region
      for (let y = 0; y < 3; y++) {
        const missingInLayer: VoxelCoord[] = [];
        for (let z = off3; z < off3 + 3; z++) {
          for (let x = off3; x < off3 + 3; x++) {
            if (!keySet.has(toVoxelKey(x, y, z))) {
              missingInLayer.push({ x, y, z });
            }
          }
        }
        if (missingInLayer.length > 0) {
          soundEngine.playPlace(y);
          return dedupeBlocks([...prev, ...missingInLayer]);
        }
      }
      return prev;
    });
  }, []);

  // Sandbox controls
  const handleApplySandboxPreset = useCallback(
    (presetBlocks: VoxelCoord[], guide: GuideCubeSize) => {
      setSandboxBlocks(presetBlocks);
      setSandboxGuideSize(guide);
      setExplodeFactor(0);
      soundEngine.playPlace(1);
    },
    [],
  );

  const handleClearBoard = useCallback(() => {
    setSandboxBlocks([]);
    setExplodeFactor(0);
    soundEngine.playRemove();
  }, []);

  const handleTopDownCellClick = useCallback((x: number, z: number) => {
    setSandboxBlocks((prev) => {
      const colBlocks = prev.filter((b) => b.x === x && b.z === z);
      const occupiedYs = new Set(colBlocks.map((b) => b.y));
      // Find lowest empty y in 0..3
      for (let y = 0; y < GRID_SIZE; y++) {
        if (!occupiedYs.has(y)) {
          soundEngine.playPlace(y);
          return [...prev, { x, y, z }];
        }
      }
      // If column is full (4 blocks), reset column to 0
      soundEngine.playRemove();
      return prev.filter((b) => !(b.x === x && b.z === z));
    });
  }, []);

  // Quiz controls
  const handleSubmitQuizAnswer = useCallback(
    (questionId: string, optionIndex: number) => {
      setQuizAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
      const q = quizQuestions.find((item) => item.id === questionId);
      if (q && q.correctIndex === optionIndex) {
        soundEngine.playSuccess();
      } else {
        soundEngine.playRemove();
      }
      if (q?.sceneType === 'net') {
        setQuizNetShowOpposite(true);
      }
    },
    [quizQuestions],
  );

  const handleResetQuiz = useCallback(() => {
    setQuizAnswers({});
    setQuizIndex(0);
    setExplodeFactor(0);
  }, []);

  const handleGenerateNewQuizSet = useCallback(() => {
    setQuizQuestions((prev) =>
      generateRandomQuizSet(
        10,
        prev.map((q) => q.id),
      ),
    );
    setQuizSetNumber((n) => n + 1);
    setQuizAnswers({});
    setQuizIndex(0);
    setExplodeFactor(0);
    soundEngine.playPlace(2);
    showToast('전개도·겨냥도 포함 새로운 랜덤 10문제를 만들었어요!');
  }, [showToast]);

  // Custom 6-face net builder & history-tracked handlers
  const handleSelectNetPreset = useCallback(
    (id: string) => {
      const snap = netStateRef.current;
      if (!snap.isCustomNet && snap.activeNetId === id) return;
      pushNetHistory();
      setIsCustomNet(false);
      setIsEditingNet(false);
      setActiveNetId(id);
      setSelectedFace(null);
      setCelebrationBanner(null);
      hasEvaluatedFoldRef.current = false;
    },
    [pushNetHistory],
  );

  const handleNetDimensionsChange = useCallback(
    (dims: NetDimensions) => {
      const curr = netStateRef.current.netDimensions;
      if (
        curr.width === dims.width &&
        curr.depth === dims.depth &&
        curr.height === dims.height
      ) {
        return;
      }
      pushNetHistory();
      setNetDimensions(dims);
    },
    [pushNetHistory],
  );

  const handleUpdateFaceLabel = useCallback(
    (faceId: FaceId, value: string) => {
      const trimmed = value.slice(0, 3);
      if (netStateRef.current.faceLabels[faceId] === trimmed) return;
      pushNetHistory();
      setFaceLabels((prev) => ({ ...prev, [faceId]: trimmed }));
    },
    [pushNetHistory],
  );

  const handleApplyFaceLabelPreset = useCallback(
    (presetMap: FaceLabelMap) => {
      const curr = netStateRef.current.faceLabels;
      const unchanged = (Object.keys(presetMap) as FaceId[]).every(
        (k) => curr[k] === presetMap[k],
      );
      if (unchanged) return;
      pushNetHistory();
      setFaceLabels({ ...presetMap });
      soundEngine.playPlace(1);
    },
    [pushNetHistory],
  );

  const handleToggleFaceShowLabel = useCallback(
    (faceId: FaceId) => {
      pushNetHistory();
      setFaceShowLabels((prev) => ({ ...prev, [faceId]: !prev[faceId] }));
    },
    [pushNetHistory],
  );

  const handleSetAllFaceShowLabels = useCallback(
    (visible: boolean) => {
      const curr = netStateRef.current.faceShowLabels;
      const allIds = Object.keys(curr) as FaceId[];
      if (allIds.every((k) => curr[k] === visible)) return;
      pushNetHistory();
      setFaceShowLabels({
        가: visible,
        나: visible,
        다: visible,
        라: visible,
        마: visible,
        바: visible,
      });
    },
    [pushNetHistory],
  );

  const handleUpdateFaceColor = useCallback(
    (faceId: FaceId, colorHex: string) => {
      const normalized = colorHex.toUpperCase();
      if (netStateRef.current.faceColors[faceId].toUpperCase() === normalized) {
        return;
      }
      pushNetHistory();
      setFaceColors((prev) => ({ ...prev, [faceId]: normalized }));
    },
    [pushNetHistory],
  );

  const handleResetFaceColors = useCallback(
    (whiteMode = false) => {
      const target: FaceColorMap = whiteMode
        ? {
            가: '#FFFFFF',
            나: '#FFFFFF',
            다: '#FFFFFF',
            라: '#FFFFFF',
            마: '#FFFFFF',
            바: '#FFFFFF',
          }
        : { ...DEFAULT_FACE_COLORS };
      const curr = netStateRef.current.faceColors;
      const allIds = Object.keys(target) as FaceId[];
      if (
        allIds.every((k) => curr[k].toUpperCase() === target[k].toUpperCase())
      ) {
        return;
      }
      pushNetHistory();
      setFaceColors(target);
      soundEngine.playPlace(1);
    },
    [pushNetHistory],
  );

  const handleToggleFaceTransparent = useCallback(
    (faceId: FaceId) => {
      pushNetHistory();
      setFaceTransparent((prev) => ({ ...prev, [faceId]: !prev[faceId] }));
    },
    [pushNetHistory],
  );

  const handleSetAllFaceTransparent = useCallback(
    (transparent: boolean) => {
      const curr = netStateRef.current.faceTransparent;
      const allIds = Object.keys(curr) as FaceId[];
      if (allIds.every((k) => curr[k] === transparent)) return;
      pushNetHistory();
      setFaceTransparent({
        가: transparent,
        나: transparent,
        다: transparent,
        라: transparent,
        마: transparent,
        바: transparent,
      });
    },
    [pushNetHistory],
  );

  const handleStartCustomNet = useCallback(
    (copyCurrentPreset = false) => {
      const snap = netStateRef.current;
      if (copyCurrentPreset || !snap.isCustomNet) {
        pushNetHistory();
      }
      if (copyCurrentPreset) {
        setCustomNetNodes(presetToCustomNodes(selectedTextbookNet, netDimensions));
      } else if (!isCustomNet && customNetNodes.length === 0) {
        setCustomNetNodes([
          {
            id: '가',
            parentId: null,
            attachDir: null,
            lx: newFaceSize.lx,
            lz: newFaceSize.lz,
          },
        ]);
      }
      setIsCustomNet(true);
      setIsEditingNet(true);
      setFoldProgress(0);
      setSelectedFace(null);
      setCelebrationBanner(null);
      hasEvaluatedFoldRef.current = false;
    },
    [
      pushNetHistory,
      selectedTextbookNet,
      netDimensions,
      isCustomNet,
      customNetNodes.length,
      newFaceSize.lx,
      newFaceSize.lz,
    ],
  );

  const handleToggleEditingNet = useCallback((editing: boolean) => {
    setIsEditingNet(editing);
    if (editing) {
      setFoldProgress(0);
      setCelebrationBanner(null);
      hasEvaluatedFoldRef.current = false;
    }
  }, []);

  const handleAddNetFace = useCallback(
    (candidate: NetPlacementCandidate) => {
      const prev = netStateRef.current.customNetNodes;
      if (prev.length >= 6) return;
      if (prev.some((n) => n.id === candidate.nextFaceId)) return;
      pushNetHistory();
      const next: CustomNetNode[] = [
        ...prev,
        {
          id: candidate.nextFaceId,
          parentId: candidate.parentId,
          attachDir: candidate.attachDir,
          lx: candidate.lx,
          lz: candidate.lz,
        },
      ];
      soundEngine.playPlace(next.length - 1);
      setCustomNetNodes(next);
      setSelectedFace(candidate.nextFaceId);
      setCelebrationBanner(null);
      hasEvaluatedFoldRef.current = false;
    },
    [pushNetHistory],
  );

  const handleUpdateCustomFaceSize = useCallback(
    (faceId: FaceId, lx: number, lz: number) => {
      const clampedLx = Math.max(1, Math.min(5, lx));
      const clampedLz = Math.max(1, Math.min(5, lz));
      const target = netStateRef.current.customNetNodes.find(
        (n) => n.id === faceId,
      );
      if (!target || (target.lx === clampedLx && target.lz === clampedLz)) {
        return;
      }
      pushNetHistory();
      setCustomNetNodes((prev) =>
        prev.map((n) =>
          n.id === faceId ? { ...n, lx: clampedLx, lz: clampedLz } : n,
        ),
      );
      setCelebrationBanner(null);
      hasEvaluatedFoldRef.current = false;
    },
    [pushNetHistory],
  );

  const handleRemoveNetFace = useCallback(
    (faceId: FaceId) => {
      const prev = netStateRef.current.customNetNodes;
      if (faceId === '가' && prev.length > 1) {
        const rootName = getFaceDisplayLabel(netStateRef.current.faceLabels, '가');
        showToast(
          `기준 면(${rootName})을 지우려면 '0면부터' 버튼을 눌러 주세요.`,
        );
        return;
      }
      const next = removeFaceFromCustomNet(prev, faceId);
      if (next.length !== prev.length) {
        pushNetHistory();
        soundEngine.playRemove();
        setCustomNetNodes(next);
        setSelectedFace(null);
        setCelebrationBanner(null);
        hasEvaluatedFoldRef.current = false;
      }
    },
    [pushNetHistory, showToast],
  );

  const handleUndoNetFace = useCallback(() => {
    const prev = netStateRef.current.customNetNodes;
    if (prev.length === 0) return;
    pushNetHistory();
    soundEngine.playRemove();
    setCustomNetNodes(prev.slice(0, -1));
    setSelectedFace(null);
    setCelebrationBanner(null);
    hasEvaluatedFoldRef.current = false;
  }, [pushNetHistory]);

  const handleClearCustomNet = useCallback(() => {
    if (netStateRef.current.customNetNodes.length === 0) return;
    pushNetHistory();
    setCustomNetNodes([]);
    setSelectedFace(null);
    setFoldProgress(0);
    setIsEditingNet(true);
    setCelebrationBanner(null);
    hasEvaluatedFoldRef.current = false;
    soundEngine.playRemove();
  }, [pushNetHistory]);

  const handleNetHistoryUndo = useCallback(() => {
    const prevPast = netPastRef.current;
    if (prevPast.length === 0) return;
    const target = prevPast[prevPast.length - 1];
    const curr = netStateRef.current;
    const currClone: NetHistorySnapshot = {
      isCustomNet: curr.isCustomNet,
      activeNetId: curr.activeNetId,
      customNetNodes: curr.customNetNodes.map((n) => ({ ...n })),
      netDimensions: { ...curr.netDimensions },
      faceLabels: { ...curr.faceLabels },
      faceShowLabels: { ...curr.faceShowLabels },
      faceColors: { ...curr.faceColors },
      faceTransparent: { ...curr.faceTransparent },
    };
    setNetPast(prevPast.slice(0, -1));
    setNetFuture([
      ...netFutureRef.current.slice(-(MAX_NET_HISTORY - 1)),
      currClone,
    ]);
    setIsCustomNet(target.isCustomNet);
    setActiveNetId(target.activeNetId);
    setCustomNetNodes(target.customNetNodes.map((n) => ({ ...n })));
    setNetDimensions({ ...target.netDimensions });
    setFaceLabels({ ...target.faceLabels });
    setFaceShowLabels({ ...target.faceShowLabels });
    setFaceColors({ ...target.faceColors });
    setFaceTransparent({ ...target.faceTransparent });
    setIsEditingNet(target.isCustomNet && foldProgress < 0.04);
    setSelectedFace(null);
    setCelebrationBanner(null);
    hasEvaluatedFoldRef.current = false;
    soundEngine.playRemove();
  }, [foldProgress]);

  const handleNetHistoryRedo = useCallback(() => {
    const prevFuture = netFutureRef.current;
    if (prevFuture.length === 0) return;
    const target = prevFuture[prevFuture.length - 1];
    const curr = netStateRef.current;
    const currClone: NetHistorySnapshot = {
      isCustomNet: curr.isCustomNet,
      activeNetId: curr.activeNetId,
      customNetNodes: curr.customNetNodes.map((n) => ({ ...n })),
      netDimensions: { ...curr.netDimensions },
      faceLabels: { ...curr.faceLabels },
      faceShowLabels: { ...curr.faceShowLabels },
      faceColors: { ...curr.faceColors },
      faceTransparent: { ...curr.faceTransparent },
    };
    setNetFuture(prevFuture.slice(0, -1));
    setNetPast([
      ...netPastRef.current.slice(-(MAX_NET_HISTORY - 1)),
      currClone,
    ]);
    setIsCustomNet(target.isCustomNet);
    setActiveNetId(target.activeNetId);
    setCustomNetNodes(target.customNetNodes.map((n) => ({ ...n })));
    setNetDimensions({ ...target.netDimensions });
    setFaceLabels({ ...target.faceLabels });
    setFaceShowLabels({ ...target.faceShowLabels });
    setFaceColors({ ...target.faceColors });
    setFaceTransparent({ ...target.faceTransparent });
    setIsEditingNet(target.isCustomNet && foldProgress < 0.04);
    setSelectedFace(null);
    setCelebrationBanner(null);
    hasEvaluatedFoldRef.current = false;
    soundEngine.playPlace(1);
  }, [foldProgress]);

  // Keyboard shortcuts for Undo (Ctrl/Cmd+Z) and Redo (Ctrl/Cmd+Y / Ctrl/Cmd+Shift+Z) in Net mode
  useEffect(() => {
    if (mode !== 'net') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleNetHistoryUndo();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleNetHistoryRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, handleNetHistoryUndo, handleNetHistoryRedo]);

  const handleNetFoldChange = useCallback(
    (value: number) => {
      setFoldProgress(value);
      if (value >= 0.04 && isEditingNet) {
        setIsEditingNet(false);
      } else if (value === 0 && isCustomNet) {
        setIsEditingNet(true);
      }
    },
    [isEditingNet, isCustomNet],
  );

  const handleRequestFoldTest = useCallback(() => {
    setIsEditingNet(false);
    setNetGyeonyangdoMode(true);
    setSelectedFace(null);
    setCelebrationBanner(null);
    hasEvaluatedFoldRef.current = false;
    setFoldRequest({ target: 1, nonce: Date.now() });
  }, []);

  const handleUnfoldToEdit = useCallback(() => {
    setIsEditingNet(true);
    setCelebrationBanner(null);
    hasEvaluatedFoldRef.current = false;
    setFoldRequest({ target: 0, nonce: Date.now() });
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F4F6F9]">
      <TopBar
        activeMode={mode}
        onModeChange={handleModeChange}
        onOpenTextbook={() => setTextbookOpen(true)}
      />

      <main className="flex flex-1 flex-col md:flex-row min-h-0 overflow-hidden">
        {/* Left / Primary Zone: Unobstructed 3D Interactive Stage */}
        {mode === 'net' || isQuizNetStage ? (
          <NetCompareCanvas3D
            preset={isQuizNetStage ? activeQuizNetPreset : activeNetPreset}
            dimensions={
              isQuizNetStage && currentQuestion.netScene
                ? currentQuestion.netScene.dimensions
                : effectiveNetDimensions
            }
            faceLabels={isQuizNetStage ? DEFAULT_FACE_LABELS : faceLabels}
            faceShowLabels={
              isQuizNetStage ? DEFAULT_FACE_SHOW_LABELS : faceShowLabels
            }
            faceColors={isQuizNetStage ? DEFAULT_FACE_COLORS : faceColors}
            faceTransparent={
              isQuizNetStage ? DEFAULT_FACE_TRANSPARENT : faceTransparent
            }
            foldProgress={isQuizNetStage ? quizNetFold : foldProgress}
            onFoldProgressChange={
              isQuizNetStage ? setQuizNetFold : handleNetFoldChange
            }
            selectedFace={isQuizNetStage ? quizNetSelectedFace : selectedFace}
            onSelectFace={
              isQuizNetStage ? setQuizNetSelectedFace : setSelectedFace
            }
            showOpposite={isQuizNetStage ? quizNetShowOpposite : showOpposite}
            onShowOppositeChange={
              isQuizNetStage ? setQuizNetShowOpposite : setShowOpposite
            }
            gyeonyangdoMode={
              isQuizNetStage ? quizNetGyeonyangdo : netGyeonyangdoMode
            }
            onGyeonyangdoModeChange={
              isQuizNetStage ? setQuizNetGyeonyangdo : setNetGyeonyangdoMode
            }
            isCustomNet={isQuizNetStage ? false : isCustomNet}
            isEditingNet={isQuizNetStage ? false : isEditingNet}
            candidates={isQuizNetStage ? [] : netPlacementCandidates}
            onAddNetFace={isQuizNetStage ? () => {} : handleAddNetFace}
            toastMessage={toastMessage}
            foldRequest={isQuizNetStage ? null : foldRequest}
            celebrateNonce={isQuizNetStage ? 0 : celebrateNonce}
            celebrationBanner={isQuizNetStage ? null : celebrationBanner}
          />
        ) : (
          <CubeCanvas3D
            blocks={activeBlocks}
            lockedKeys={lockedKeys}
            interactive={isInteractive}
            toolMode={toolMode}
            onToolModeChange={setToolMode}
            blockTheme={blockTheme}
            onBlockThemeChange={setBlockTheme}
            explodeFactor={explodeFactor}
            onExplodeFactorChange={setExplodeFactor}
            gyeonyangdoMode={gyeonyangdoMode}
            onGyeonyangdoModeChange={setGyeonyangdoMode}
            guideCubeSize={activeGuideSize}
            highlightFeature={activeHighlight}
            soundEnabled={soundEnabled}
            onSoundEnabledChange={handleSoundChange}
            onAddBlock={handleAddBlock}
            onRemoveBlock={handleRemoveBlock}
            onAttemptRemoveLocked={handleAttemptRemoveLocked}
            toastMessage={toastMessage}
          />
        )}

        {/* Right Zone: Structured Curriculum & Mission Deck */}
        <SidePanel
          mode={mode}
          analysis={analysis}
          exploreTab={exploreTab}
          onExploreTabChange={(tab) => {
            setExploreTab(tab);
            setExplodeFactor(0);
          }}
          explorePrismDims={explorePrismDims}
          onExplorePrismDimsChange={(dims) => {
            setExplorePrismDims(dims);
            setExplodeFactor(0);
          }}
          activeExploreCubeId={activeExploreCubeId}
          onSelectExploreCubePreset={(id) => {
            setActiveExploreCubeId(id);
            setExplodeFactor(0);
          }}
          highlightFeature={highlightFeature}
          onHighlightFeatureChange={setHighlightFeature}
          activeMissionIndex={activeMissionIndex}
          completedMissionIds={completedMissionIds}
          onSelectMission={handleSelectMission}
          onResetMission={handleResetMission}
          onFillNextMissionLayer={handleFillNextMissionLayer}
          missionSucceeded={missionSucceeded}
          guideCubeSize={sandboxGuideSize}
          onGuideCubeSizeChange={setSandboxGuideSize}
          onApplySandboxPreset={handleApplySandboxPreset}
          onClearBoard={handleClearBoard}
          onTopDownCellClick={handleTopDownCellClick}
          quizQuestions={quizQuestions}
          quizSetNumber={quizSetNumber}
          quizIndex={quizIndex}
          quizAnswers={quizAnswers}
          onSelectQuizIndex={(idx) => {
            setQuizIndex(idx);
            setExplodeFactor(0);
          }}
          onSubmitQuizAnswer={handleSubmitQuizAnswer}
          onResetQuiz={handleResetQuiz}
          onGenerateNewQuizSet={handleGenerateNewQuizSet}
          activeNetPreset={activeNetPreset}
          onSelectNetPreset={handleSelectNetPreset}
          netDimensions={netDimensions}
          onNetDimensionsChange={handleNetDimensionsChange}
          faceLabels={faceLabels}
          onUpdateFaceLabel={handleUpdateFaceLabel}
          onApplyFaceLabelPreset={handleApplyFaceLabelPreset}
          faceShowLabels={faceShowLabels}
          onToggleFaceShowLabel={handleToggleFaceShowLabel}
          onSetAllFaceShowLabels={handleSetAllFaceShowLabels}
          faceColors={faceColors}
          onUpdateFaceColor={handleUpdateFaceColor}
          onResetFaceColors={handleResetFaceColors}
          faceTransparent={faceTransparent}
          onToggleFaceTransparent={handleToggleFaceTransparent}
          onSetAllFaceTransparent={handleSetAllFaceTransparent}
          canUndoNet={netPast.length > 0}
          canRedoNet={netFuture.length > 0}
          onUndoNetHistory={handleNetHistoryUndo}
          onRedoNetHistory={handleNetHistoryRedo}
          selectedFace={selectedFace}
          onSelectFace={setSelectedFace}
          showOpposite={showOpposite}
          foldProgress={foldProgress}
          onFoldProgressChange={handleNetFoldChange}
          isCustomNet={isCustomNet}
          isEditingNet={isEditingNet}
          candidates={netPlacementCandidates}
          newFaceSize={newFaceSize}
          onNewFaceSizeChange={setNewFaceSize}
          onUpdateCustomFaceSize={handleUpdateCustomFaceSize}
          onStartCustomNet={handleStartCustomNet}
          onToggleEditingNet={handleToggleEditingNet}
          onAddNetFace={handleAddNetFace}
          onRemoveNetFace={handleRemoveNetFace}
          onUndoNetFace={handleUndoNetFace}
          onClearCustomNet={handleClearCustomNet}
          onRequestFoldTest={handleRequestFoldTest}
          onUnfoldToEdit={handleUnfoldToEdit}
        />
      </main>

      <TextbookModal
        open={textbookOpen}
        onClose={() => setTextbookOpen(false)}
      />
    </div>
  );
}
