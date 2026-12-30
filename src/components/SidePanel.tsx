import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Eye,
  EyeOff,
  FoldVertical,
  HelpCircle,
  Layers,
  Palette,
  Pencil,
  Redo2,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import type {
  AppMode,
  CubeNetPreset,
  ExploreTab,
  FaceColorMap,
  FaceId,
  FaceLabelMap,
  FaceShowLabelMap,
  FaceTransparentMap,
  GuideCubeSize,
  HighlightFeature,
  MissionDefinition,
  NetDimensions,
  NetPlacementCandidate,
  QuizQuestion,
  StructureAnalysis,
  VoxelCoord,
} from '../types/cube';
import { EXPLORE_PRESETS, MISSIONS } from '../data/curriculum';
import {
  CUBE_NET_PRESETS,
  FACE_COLOR_PALETTE,
  FACE_LABEL_PRESETS,
  FACE_ROLES,
  getContrastTextColor,
  getFaceDisplayLabel,
} from '../data/cubeNets';
import { ALL_FACE_IDS, analyzeNetLayout } from '../utils/netGeometry';
import { NetDiagrams2D } from './NetDiagrams2D';

interface SidePanelProps {
  mode: AppMode;
  analysis: StructureAnalysis;

  // Explore mode props (직육면체 탐구 vs 정육면체 탐구)
  exploreTab: ExploreTab;
  onExploreTabChange: (tab: ExploreTab) => void;
  explorePrismDims: NetDimensions;
  onExplorePrismDimsChange: (dims: NetDimensions) => void;
  activeExploreCubeId: string;
  onSelectExploreCubePreset: (presetId: string) => void;
  highlightFeature: HighlightFeature;
  onHighlightFeatureChange: (feature: HighlightFeature) => void;

  // Mission mode props
  activeMissionIndex: number;
  completedMissionIds: Set<string>;
  onSelectMission: (index: number) => void;
  onResetMission: () => void;
  onFillNextMissionLayer: () => void;
  missionSucceeded: boolean;

  // Sandbox mode props
  guideCubeSize: GuideCubeSize;
  onGuideCubeSizeChange: (size: GuideCubeSize) => void;
  onApplySandboxPreset: (blocks: VoxelCoord[], guide: GuideCubeSize) => void;
  onClearBoard: () => void;
  onTopDownCellClick: (x: number, z: number) => void;

  // Quiz mode props
  quizQuestions: QuizQuestion[];
  quizSetNumber: number;
  quizIndex: number;
  quizAnswers: Record<string, number>;
  onSelectQuizIndex: (index: number) => void;
  onSubmitQuizAnswer: (questionId: string, optionIndex: number) => void;
  onResetQuiz: () => void;
  onGenerateNewQuizSet: () => void;

  // Net & 겨냥도 compare mode props
  activeNetPreset: CubeNetPreset;
  onSelectNetPreset: (presetId: string) => void;
  netDimensions: NetDimensions;
  onNetDimensionsChange: (dims: NetDimensions) => void;
  faceLabels: FaceLabelMap;
  onUpdateFaceLabel: (faceId: FaceId, value: string) => void;
  onApplyFaceLabelPreset: (presetMap: FaceLabelMap) => void;
  faceShowLabels: FaceShowLabelMap;
  onToggleFaceShowLabel: (faceId: FaceId) => void;
  onSetAllFaceShowLabels: (visible: boolean) => void;
  faceColors: FaceColorMap;
  onUpdateFaceColor: (faceId: FaceId, colorHex: string) => void;
  onResetFaceColors: (whiteMode?: boolean) => void;
  faceTransparent: FaceTransparentMap;
  onToggleFaceTransparent: (faceId: FaceId) => void;
  onSetAllFaceTransparent: (transparent: boolean) => void;
  canUndoNet: boolean;
  canRedoNet: boolean;
  onUndoNetHistory: () => void;
  onRedoNetHistory: () => void;
  selectedFace: FaceId | null;
  onSelectFace: (face: FaceId | null) => void;
  showOpposite: boolean;
  foldProgress: number;
  onFoldProgressChange: (value: number) => void;
  isCustomNet: boolean;
  isEditingNet: boolean;
  candidates: NetPlacementCandidate[];
  newFaceSize: { lx: number; lz: number };
  onNewFaceSizeChange: (size: { lx: number; lz: number }) => void;
  onUpdateCustomFaceSize: (faceId: FaceId, lx: number, lz: number) => void;
  onStartCustomNet: (copyCurrentPreset?: boolean) => void;
  onToggleEditingNet: (editing: boolean) => void;
  onAddNetFace: (candidate: NetPlacementCandidate) => void;
  onRemoveNetFace: (faceId: FaceId) => void;
  onUndoNetFace: () => void;
  onClearCustomNet: () => void;
  onRequestFoldTest: () => void;
  onUnfoldToEdit: () => void;
}

const NET_DIM_PRESETS: { label: string; dims: NetDimensions }[] = [
  { label: '정육면체 2×2×2', dims: { width: 2, depth: 2, height: 2 } },
  { label: '직육면체 3×2×2', dims: { width: 3, depth: 2, height: 2 } },
  { label: '납작 4×3×1', dims: { width: 4, depth: 3, height: 1 } },
  { label: '길쭉 2×2×4', dims: { width: 2, depth: 2, height: 4 } },
];

export const SidePanel: React.FC<SidePanelProps> = ({
  mode,
  analysis,
  exploreTab,
  onExploreTabChange,
  explorePrismDims,
  onExplorePrismDimsChange,
  activeExploreCubeId,
  onSelectExploreCubePreset,
  highlightFeature,
  onHighlightFeatureChange,
  activeMissionIndex,
  completedMissionIds,
  onSelectMission,
  onResetMission,
  onFillNextMissionLayer,
  missionSucceeded,
  guideCubeSize,
  onGuideCubeSizeChange,
  onApplySandboxPreset,
  onClearBoard,
  onTopDownCellClick,
  quizQuestions,
  quizSetNumber,
  quizIndex,
  quizAnswers,
  onSelectQuizIndex,
  onSubmitQuizAnswer,
  onResetQuiz,
  onGenerateNewQuizSet,
  activeNetPreset,
  onSelectNetPreset,
  netDimensions,
  onNetDimensionsChange,
  faceLabels,
  onUpdateFaceLabel,
  onApplyFaceLabelPreset,
  faceShowLabels,
  onToggleFaceShowLabel,
  onSetAllFaceShowLabels,
  faceColors,
  onUpdateFaceColor,
  onResetFaceColors,
  faceTransparent,
  onToggleFaceTransparent,
  onSetAllFaceTransparent,
  canUndoNet,
  canRedoNet,
  onUndoNetHistory,
  onRedoNetHistory,
  selectedFace,
  onSelectFace,
  showOpposite,
  foldProgress,
  onFoldProgressChange,
  isCustomNet,
  isEditingNet,
  candidates,
  newFaceSize,
  onNewFaceSizeChange,
  onUpdateCustomFaceSize,
  onStartCustomNet,
  onToggleEditingNet,
  onAddNetFace,
  onRemoveNetFace,
  onUndoNetFace,
  onClearCustomNet,
  onRequestFoldTest,
  onUnfoldToEdit,
}) => {
  const [showHint, setShowHint] = useState(false);

  const currentMission: MissionDefinition =
    MISSIONS[activeMissionIndex] ?? MISSIONS[0];
  const currentQuestion: QuizQuestion =
    quizQuestions[quizIndex] ?? quizQuestions[0];
  const prismPresets = EXPLORE_PRESETS.filter((p) => p.category === 'prism');
  const cubePresets = EXPLORE_PRESETS.filter((p) => p.category === 'cube');
  const currentExploreCube =
    cubePresets.find((p) => p.id === activeExploreCubeId) ?? cubePresets[0];
  const matchedPrismPreset =
    prismPresets.find(
      (p) =>
        p.dimensions.width === explorePrismDims.width &&
        p.dimensions.depth === explorePrismDims.depth &&
        p.dimensions.height === explorePrismDims.height,
    ) ?? null;

  const handleMissionChange = (idx: number) => {
    setShowHint(false);
    onSelectMission(idx);
  };

  return (
    <aside className="flex w-full md:w-[400px] lg:w-[436px] shrink-0 flex-col border-t md:border-t-0 md:border-l border-slate-300 bg-slate-100/95 overflow-y-auto">
      <div className="flex flex-1 flex-col gap-4 p-4 md:p-5">
        {/* ==================== MODE 1: 개념 탐구 (직육면체 / 정육면체) ==================== */}
        {mode === 'explore' && (() => {
          const activeDims: NetDimensions =
            exploreTab === 'prism'
              ? explorePrismDims
              : currentExploreCube.dimensions;
          const isCurrentlyCube =
            activeDims.width === activeDims.depth &&
            activeDims.depth === activeDims.height;
          const totalBlocks =
            activeDims.width * activeDims.depth * activeDims.height;

          const updateExplorePrismDim = (
            key: keyof NetDimensions,
            delta: number,
          ) => {
            const nextVal = Math.max(
              1,
              Math.min(5, explorePrismDims[key] + delta),
            );
            if (nextVal === explorePrismDims[key]) return;
            onExplorePrismDimsChange({ ...explorePrismDims, [key]: nextVal });
          };

          const dynamicPrismDescription = matchedPrismPreset
            ? matchedPrismPreset.description
            : isCurrentlyCube
              ? `가로·세로·높이가 모두 ${activeDims.width} cm로 같아졌어요! 정사각형도 직사각형이므로 정육면체는 직육면체라고 할 수 있어요.`
              : `가로 ${activeDims.width} cm, 세로 ${activeDims.depth} cm, 높이 ${activeDims.height} cm인 직육면체예요. 마주 보는 두 면끼리 크기와 모양이 같은 합동 3쌍을 이루어요.`;

          return (
            <>
              {/* Mode header card */}
              <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-2.5">
                <p className="text-xs font-extrabold text-sky-800">
                  미래엔 초등 수학 5-2 · 5단원 직육면체
                </p>
                <h1 className="text-[22px] font-extrabold tracking-tight text-slate-950">
                  {exploreTab === 'prism'
                    ? '직육면체 탐구'
                    : '정육면체 탐구'}
                </h1>

                {/* Sub-tab switcher: 직육면체 탐구 vs 정육면체 탐구 */}
                <div
                  role="tablist"
                  aria-label="개념 탐구 주제 선택"
                  className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-300 bg-slate-200/80 p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={exploreTab === 'prism'}
                    onClick={() => onExploreTabChange('prism')}
                    className={`rounded-lg py-2.5 text-sm font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                      exploreTab === 'prism'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-slate-800 hover:bg-white/80'
                    }`}
                  >
                    직육면체 탐구
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={exploreTab === 'cube'}
                    onClick={() => onExploreTabChange('cube')}
                    className={`rounded-lg py-2.5 text-sm font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                      exploreTab === 'cube'
                        ? 'bg-sky-700 text-white shadow-xs'
                        : 'text-slate-800 hover:bg-white/80'
                    }`}
                  >
                    정육면체 탐구
                  </button>
                </div>

                <p className="text-[15px] leading-relaxed font-medium text-slate-800">
                  {exploreTab === 'prism' ? (
                    <>
                      직사각형 6개로 둘러싸인 입체도형을{' '}
                      <strong className="font-extrabold text-amber-900">
                        직육면체
                      </strong>
                      라고 해요. 가로·세로·높이를 바꾸거나 모형을 골라 성질을
                      확인해 보세요.
                    </>
                  ) : (
                    <>
                      정사각형 6개로 둘러싸인 입체도형을{' '}
                      <strong className="font-extrabold text-sky-900">
                        정육면체
                      </strong>
                      라고 해요. 모든 면과 모서리가 같은 특징을 3D 모형으로
                      관찰해 보세요.
                    </>
                  )}
                </p>
              </div>

              {/* Prism-only interactive 가로·세로·높이 adjuster */}
              {exploreTab === 'prism' && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-extrabold text-slate-950">
                      가로 · 세로 · 높이 조절
                    </span>
                    <span className="font-mono-num font-extrabold text-amber-900 whitespace-nowrap">
                      {activeDims.width}×{activeDims.depth}×{activeDims.height}{' '}
                      cm ({totalBlocks}개)
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['width', '가로', 'text-blue-800'],
                        ['depth', '세로', 'text-emerald-800'],
                        ['height', '높이', 'text-rose-800'],
                      ] as [keyof NetDimensions, string, string][]
                    ).map(([dimKey, label, colorClass]) => {
                      const val = explorePrismDims[dimKey];
                      return (
                        <div
                          key={dimKey}
                          className="rounded-lg border border-amber-200 bg-white px-2 py-2.5 flex flex-col items-center gap-2 shadow-2xs"
                        >
                          <span className={`text-xs font-extrabold ${colorClass}`}>
                            {label}
                          </span>
                          <div className="flex w-full items-center justify-between gap-1">
                            <button
                              type="button"
                              disabled={val <= 1}
                              onClick={() => updateExplorePrismDim(dimKey, -1)}
                              aria-label={`직육면체 ${label} 1cm 줄이기`}
                              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-sm font-extrabold text-slate-900 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                            >
                              −
                            </button>
                            <span className="font-mono-num text-sm font-extrabold text-slate-950 whitespace-nowrap">
                              {val}cm
                            </span>
                            <button
                              type="button"
                              disabled={val >= 5}
                              onClick={() => updateExplorePrismDim(dimKey, 1)}
                              aria-label={`직육면체 ${label} 1cm 늘리기`}
                              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-sm font-extrabold text-slate-900 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {isCurrentlyCube && (
                    <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold leading-relaxed text-sky-950">
                      가로·세로·높이가 모두 같아졌어요! 정육면체도 직육면체라고
                      할 수 있어요.
                    </p>
                  )}
                </div>
              )}

              {/* Preset selector for active sub-tab */}
              <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-2.5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  {exploreTab === 'prism'
                    ? '교과서 직육면체 모형'
                    : '교과서 정육면체 모형'}
                </h2>
                <div className="grid grid-cols-1 gap-2">
                  {(exploreTab === 'prism' ? prismPresets : cubePresets).map(
                    (preset) => {
                      const selected =
                        exploreTab === 'prism'
                          ? matchedPrismPreset?.id === preset.id
                          : preset.id === activeExploreCubeId;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            if (exploreTab === 'prism') {
                              onExplorePrismDimsChange(preset.dimensions);
                            } else {
                              onSelectExploreCubePreset(preset.id);
                            }
                          }}
                          className={`flex flex-col items-start rounded-xl border-2 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                            selected
                              ? exploreTab === 'prism'
                                ? 'border-amber-500 bg-amber-50 text-slate-950'
                                : 'border-sky-600 bg-sky-50 text-slate-950'
                              : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="text-[15px] font-extrabold">
                              {preset.label}
                            </span>
                            <span
                              className={`text-sm font-extrabold font-mono-num ${
                                exploreTab === 'prism'
                                  ? 'text-amber-800'
                                  : 'text-sky-800'
                              }`}
                            >
                              {preset.dimensions.width}×
                              {preset.dimensions.depth}×
                              {preset.dimensions.height} cm
                            </span>
                          </div>
                          <span className="mt-0.5 text-xs font-semibold text-slate-700">
                            {preset.subtitle}
                          </span>
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              {/* Component highlight controls */}
              <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3">
                <h2 className="text-sm font-extrabold text-slate-950">
                  구성 요소 강조해서 세어 보기
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['none', '기본 보기', '원목 상태'],
                      [
                        'faces',
                        '면 강조',
                        exploreTab === 'prism'
                          ? '직사각형 6개 (3쌍)'
                          : '합동 정사각형 6개',
                      ],
                      [
                        'edges',
                        '모서리 강조',
                        exploreTab === 'prism'
                          ? '4개씩 3쌍 (12개)'
                          : '길이 같은 12개',
                      ],
                      ['vertices', '꼭짓점 강조', '만나는 점 8개'],
                    ] as [HighlightFeature, string, string][]
                  ).map(([feat, label, countText]) => {
                    const active = highlightFeature === feat;
                    return (
                      <button
                        key={feat}
                        type="button"
                        onClick={() => onHighlightFeatureChange(feat)}
                        className={`flex flex-col items-start rounded-xl border-2 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? exploreTab === 'prism'
                              ? 'border-amber-600 bg-amber-600 text-white'
                              : 'border-sky-700 bg-sky-700 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        <span className="text-sm font-extrabold whitespace-nowrap">
                          {label}
                        </span>
                        <span
                          className={`mt-0.5 text-xs font-semibold ${
                            active
                              ? exploreTab === 'prism'
                                ? 'text-amber-50'
                                : 'text-sky-50'
                              : 'text-slate-700'
                          }`}
                        >
                          {countText}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {highlightFeature === 'faces' && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/80 p-3.5 space-y-2 text-sm text-slate-900">
                    <p className="font-extrabold text-slate-950">
                      {exploreTab === 'prism'
                        ? '마주 보는 면 3쌍은 서로 평행하고 합동이에요'
                        : '6개의 면이 모두 합동인 정사각형이에요'}
                    </p>
                    <div className="space-y-1.5 text-xs font-mono-num">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <span className="inline-block h-3 w-3 rounded-xs bg-[#06B6D4]" />
                          <span className="inline-block h-3 w-3 rounded-xs bg-[#2563EB]" />
                          <span className="font-sans font-bold text-slate-800">
                            윗면 · 밑면
                          </span>
                        </span>
                        <span className="font-extrabold text-slate-950">
                          {activeDims.width}×{activeDims.depth} cm (2개)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <span className="inline-block h-3 w-3 rounded-xs bg-[#FACC15]" />
                          <span className="inline-block h-3 w-3 rounded-xs bg-[#F97316]" />
                          <span className="font-sans font-bold text-slate-800">
                            앞면 · 뒷면
                          </span>
                        </span>
                        <span className="font-extrabold text-slate-950">
                          {activeDims.width}×{activeDims.height} cm (2개)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <span className="inline-block h-3 w-3 rounded-xs bg-[#10B981]" />
                          <span className="inline-block h-3 w-3 rounded-xs bg-[#8B5CF6]" />
                          <span className="font-sans font-bold text-slate-800">
                            왼쪽 · 오른쪽
                          </span>
                        </span>
                        <span className="font-extrabold text-slate-950">
                          {activeDims.depth}×{activeDims.height} cm (2개)
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {highlightFeature === 'edges' && (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed font-medium text-slate-800">
                    평행한 모서리끼리 색을 맞췄어요:{' '}
                    <strong className="text-blue-800 font-mono-num">
                      가로 {activeDims.width}cm(4개)
                    </strong>{' '}
                    ·{' '}
                    <strong className="text-emerald-800 font-mono-num">
                      세로 {activeDims.depth}cm(4개)
                    </strong>{' '}
                    ·{' '}
                    <strong className="text-rose-800 font-mono-num">
                      높이 {activeDims.height}cm(4개)
                    </strong>{' '}
                    = 12개
                  </p>
                )}

                {highlightFeature === 'vertices' && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-relaxed font-medium text-slate-900">
                    세 모서리가 만나는{' '}
                    <strong className="text-rose-800">빨간 공 8개</strong>가{' '}
                    {exploreTab === 'prism' ? '직육면체' : '정육면체'}의
                    꼭짓점이에요.
                  </p>
                )}
              </div>

              {/* Contextual mathematical explanation */}
              <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-slate-800 font-mono-num">
                  <span>
                    가로 {activeDims.width} · 세로 {activeDims.depth} · 높이{' '}
                    {activeDims.height} cm
                  </span>
                  <span className="text-sky-900">총 {totalBlocks}개</span>
                </div>
                <p className="text-[15px] leading-relaxed font-medium text-slate-900">
                  {exploreTab === 'prism'
                    ? dynamicPrismDescription
                    : currentExploreCube.description}
                </p>
                <div className="grid grid-cols-3 gap-2 rounded-lg border border-sky-200 bg-white p-2.5 text-center">
                  <div>
                    <div className="text-xs font-bold text-slate-700">면</div>
                    <div className="font-mono-num text-lg font-extrabold text-slate-950">
                      6개
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-700">모서리</div>
                    <div className="font-mono-num text-lg font-extrabold text-slate-950">
                      12개
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-700">꼭짓점</div>
                    <div className="font-mono-num text-lg font-extrabold text-slate-950">
                      8개
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 text-sm">
                  <span className="font-semibold text-slate-800">
                    {exploreTab === 'prism'
                      ? '모든 면이 정사각형이면?'
                      : '정육면체는 직육면체일까요?'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onExploreTabChange(
                        exploreTab === 'prism' ? 'cube' : 'prism',
                      )
                    }
                    className="rounded-lg bg-white border border-sky-300 px-3 py-1.5 text-xs font-extrabold text-sky-900 hover:bg-sky-100 whitespace-nowrap cursor-pointer"
                  >
                    {exploreTab === 'prism'
                      ? '정육면체와 비교 →'
                      : '직육면체와 비교 →'}
                  </button>
                </div>
              </div>
            </>
          );
        })()}

        {/* ==================== MODE 1.5: 전개도·겨냥도 비교 ==================== */}
        {mode === 'net' && (() => {
          const {
            computedFaces: computedNetFaces,
            overlappingIds,
            resolvedDimensions,
          } = analyzeNetLayout(activeNetPreset, netDimensions);
          const overlappingSet = new Set(overlappingIds);
          const effectiveDims = resolvedDimensions ?? netDimensions;
          const isCubeShape =
            effectiveDims.width === effectiveDims.depth &&
            effectiveDims.depth === effectiveDims.height;
          const shapeName = isCubeShape ? '정육면체' : '직육면체';
          const isFoldTested = !isCustomNet || foldProgress >= 0.95;
          const lbl = (id: FaceId) => getFaceDisplayLabel(faceLabels, id);

          const updateDim = (key: keyof NetDimensions, delta: number) => {
            const nextVal = Math.max(1, Math.min(5, netDimensions[key] + delta));
            if (nextVal === netDimensions[key]) return;
            onNetDimensionsChange({ ...netDimensions, [key]: nextVal });
          };

          const updateNewSize = (key: 'lx' | 'lz', delta: number) => {
            const nextVal = Math.max(1, Math.min(5, newFaceSize[key] + delta));
            if (nextVal === newFaceSize[key]) return;
            onNewFaceSizeChange({ ...newFaceSize, [key]: nextVal });
          };

          const selFace = selectedFace
            ? computedNetFaces.find((f) => f.node.id === selectedFace) ?? null
            : null;

          // Dynamically reflect user's custom face symbols in preset overlap warning
          const formattedPresetWarning = activeNetPreset.overlapWarning
            ? activeNetPreset.id === 'net-invalid-overlap'
              ? `접으면 ‘${lbl('나')}’ 면과 ‘${lbl('마')}’ 면이 뒷면에서 서로 겹치고, 앞면이 뻥 뚫려서 ${shapeName}가 되지 않아요!`
              : activeNetPreset.overlapWarning
            : undefined;

          return (
          <>
            {/* Header & Source Switcher Card */}
            <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3">
              <div>
                <p className="text-xs font-extrabold text-sky-800">
                  미래엔 초등 수학 5-2 · 겨냥도와 전개도 비교
                </p>
                <h1 className="mt-1 text-[22px] font-extrabold tracking-tight text-slate-950">
                  전개도와 겨냥도 비교하기
                </h1>
                <p className="mt-1 text-[15px] leading-relaxed font-medium text-slate-800">
                  {isCustomNet
                    ? '면 6개의 가로·세로와 기호를 직접 정해 붙여 보고, 접어서 직육면체가 되는지 확인해 보세요.'
                    : '가로·세로·높이와 면 기호를 바꾸며 교과서 전개도와 겨냥도를 비교해 보세요.'}
                </p>
              </div>

              {/* Source switcher: 전개도 직접 만들기 vs 교과서 모양 보기 */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-300 bg-slate-200/80 p-1">
                <button
                  type="button"
                  onClick={() => onStartCustomNet(false)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                    isCustomNet
                      ? 'bg-sky-700 text-white shadow-xs'
                      : 'text-slate-800 hover:bg-white/80'
                  }`}
                >
                  <Pencil className="h-4 w-4 shrink-0" />
                  <span>전개도 직접 만들기</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectNetPreset(CUBE_NET_PRESETS[0].id)}
                  className={`rounded-lg py-2.5 text-sm font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                    !isCustomNet
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-800 hover:bg-white/80'
                  }`}
                >
                  교과서 모양 보기
                </button>
              </div>

              {/* Undo / Redo Action Bar */}
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={!canUndoNet}
                  onClick={onUndoNetHistory}
                  title="실행 취소 (Ctrl+Z)"
                  className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-slate-300 bg-slate-50 px-3 py-2 text-sm font-extrabold text-slate-900 hover:border-sky-500 hover:bg-sky-50 hover:text-sky-900 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Undo2 className="h-4 w-4 shrink-0" />
                  <span>실행 취소</span>
                </button>
                <button
                  type="button"
                  disabled={!canRedoNet}
                  onClick={onRedoNetHistory}
                  title="다시 실행 (Ctrl+Y)"
                  className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-slate-300 bg-slate-50 px-3 py-2 text-sm font-extrabold text-slate-900 hover:border-sky-500 hover:bg-sky-50 hover:text-sky-900 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Redo2 className="h-4 w-4 shrink-0" />
                  <span>다시 실행</span>
                </button>
              </div>
            </div>

            {/* ===== CUSTOM MODE: Individual per-face sizing & manual fold verification ===== */}
            {isCustomNet ? (
              <div className="space-y-3.5">
                {/* 1. Size selector for NEXT face to place on '+' slot */}
                <div className="rounded-xl border border-sky-300 bg-sky-50 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-extrabold text-slate-950">
                      새로 붙일 면 크기
                    </span>
                    <span className="font-mono-num text-sm font-extrabold text-sky-900">
                      {activeNetPreset.faces.length} / 6면
                    </span>
                  </div>

                  {activeNetPreset.faces.length < 6 ? (
                    <>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(
                          [
                            ['lx', '가로', 'text-blue-800'],
                            ['lz', '세로', 'text-emerald-800'],
                          ] as ['lx' | 'lz', string, string][]
                        ).map(([dimKey, label, colorClass]) => {
                          const val = newFaceSize[dimKey];
                          return (
                            <div
                              key={dimKey}
                              className="rounded-xl border border-sky-200 bg-white px-3 py-2.5 flex flex-col items-center gap-2 shadow-2xs"
                            >
                              <span className={`text-xs font-extrabold ${colorClass}`}>
                                {label}
                              </span>
                              <div className="flex w-full items-center justify-between gap-1">
                                <button
                                  type="button"
                                  disabled={val <= 1}
                                  onClick={() => updateNewSize(dimKey, -1)}
                                  aria-label={`새 면 ${label} 1cm 줄이기`}
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-sm font-extrabold text-slate-900 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                                >
                                  −
                                </button>
                                <span className="font-mono-num text-sm font-extrabold text-slate-950 whitespace-nowrap">
                                  {val} cm
                                </span>
                                <button
                                  type="button"
                                  disabled={val >= 5}
                                  onClick={() => updateNewSize(dimKey, 1)}
                                  aria-label={`새 면 ${label} 1cm 늘리기`}
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-sm font-extrabold text-slate-900 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-800">
                        <span>+ 빈 칸을 눌러 이 크기의 면을 붙이세요.</span>
                        <button
                          type="button"
                          onClick={() =>
                            onNewFaceSizeChange({
                              lx: newFaceSize.lz,
                              lz: newFaceSize.lx,
                            })
                          }
                          className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-extrabold text-slate-900 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5" />
                          <span>가로↔세로</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm leading-relaxed font-semibold text-slate-800">
                      6개의 면을 모두 놓았어요! 아래 버튼으로 접어서 직육면체가
                      완성되는지 확인해 보세요.
                    </p>
                  )}

                  {/* Quick edit actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onToggleEditingNet(!isEditingNet)}
                      className={`flex items-center gap-1.5 rounded-lg border-2 px-3 py-2 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                        isEditingNet
                          ? 'border-sky-700 bg-sky-700 text-white'
                          : 'border-slate-300 bg-white text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{isEditingNet ? '평면 편집 중' : '평면 편집'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={activeNetPreset.faces.length === 0}
                      onClick={onUndoNetFace}
                      className="flex items-center gap-1.5 rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-slate-900 hover:bg-slate-100 disabled:opacity-40 whitespace-nowrap cursor-pointer"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      <span>마지막 면 삭제</span>
                    </button>

                    <button
                      type="button"
                      disabled={activeNetPreset.faces.length === 0}
                      onClick={onClearCustomNet}
                      className="ml-auto flex items-center gap-1.5 rounded-lg border-2 border-rose-300 bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-800 hover:bg-rose-100 disabled:opacity-40 whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>0면부터</span>
                    </button>
                  </div>
                </div>

                {/* 2. Individual per-face size & symbol editor for already-placed faces */}
                {computedNetFaces.length > 0 && (
                  <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-extrabold text-slate-950">
                        만든 면 개별 수정 (면 선택)
                      </span>
                      <span className="text-xs font-bold text-slate-700">
                        가로×세로
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {computedNetFaces.map((cf) => {
                        const isSel = selectedFace === cf.node.id;
                        const bg = faceColors[cf.node.id];
                        const fg = getContrastTextColor(bg);
                        const isLight = bg.toUpperCase() === '#FFFFFF';
                        const isTrans = faceTransparent[cf.node.id];
                        return (
                          <button
                            key={cf.node.id}
                            type="button"
                            onClick={() =>
                              onSelectFace(isSel ? null : cf.node.id)
                            }
                            style={{
                              backgroundColor: bg,
                              color: fg,
                            }}
                            className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-extrabold transition-all cursor-pointer ${
                              isTrans
                                ? 'border-2 border-dashed border-slate-700'
                                : isLight
                                  ? 'border border-slate-300'
                                  : ''
                            } ${
                              isSel
                                ? 'ring-2 ring-slate-950 ring-offset-2'
                                : 'opacity-95 hover:opacity-100'
                            }`}
                          >
                            <span className="truncate">{lbl(cf.node.id)}</span>
                            <span className="font-mono-num text-xs">
                              {cf.lx}×{cf.lz}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {selFace ? (
                      <div className="rounded-xl border border-slate-300 bg-slate-50 p-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="font-extrabold text-slate-950">
                            면 {lbl(selFace.node.id)} 설정
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateCustomFaceSize(
                                  selFace.node.id,
                                  selFace.lz,
                                  selFace.lx,
                                )
                              }
                              className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-extrabold text-slate-900 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                            >
                              <ArrowLeftRight className="h-3.5 w-3.5" />
                              <span>회전</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveNetFace(selFace.node.id)}
                              className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-extrabold text-rose-800 hover:bg-rose-100 whitespace-nowrap cursor-pointer"
                            >
                              지우기
                            </button>
                          </div>
                        </div>

                        {/* Inline symbol input + visibility & transparency quick toggles */}
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5">
                          <label
                            htmlFor="selected-face-symbol"
                            className="text-xs font-extrabold text-indigo-950 whitespace-nowrap"
                          >
                            면 기호 입력
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              id="selected-face-symbol"
                              type="text"
                              maxLength={3}
                              value={faceLabels[selFace.node.id]}
                              onChange={(e) =>
                                onUpdateFaceLabel(selFace.node.id, e.target.value)
                              }
                              onBlur={(e) => {
                                if (!e.target.value.trim()) {
                                  onUpdateFaceLabel(
                                    selFace.node.id,
                                    selFace.node.id,
                                  );
                                }
                              }}
                              placeholder={selFace.node.id}
                              className="w-20 rounded-md border-2 border-indigo-300 bg-white px-2 py-1 text-center text-sm font-extrabold text-slate-950 focus:border-indigo-600 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onToggleFaceShowLabel(selFace.node.id)
                              }
                              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                                faceShowLabels[selFace.node.id]
                                  ? 'border-indigo-300 bg-white text-indigo-950 hover:bg-indigo-100'
                                  : 'border-slate-400 bg-slate-700 text-white hover:bg-slate-800'
                              }`}
                            >
                              {faceShowLabels[selFace.node.id] ? (
                                <>
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>보임</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" />
                                  <span>숨김</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Quick color & transparency for selected face */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {FACE_COLOR_PALETTE.map((swatch) => {
                              const activeColor =
                                faceColors[selFace.node.id].toUpperCase() ===
                                swatch.hex.toUpperCase();
                              return (
                                <button
                                  key={swatch.hex}
                                  type="button"
                                  title={swatch.name}
                                  aria-label={`선택한 면 색깔 ${swatch.name}`}
                                  onClick={() =>
                                    onUpdateFaceColor(
                                      selFace.node.id,
                                      swatch.hex,
                                    )
                                  }
                                  style={{ backgroundColor: swatch.hex }}
                                  className={`h-5 w-5 rounded-md border transition-transform cursor-pointer ${
                                    swatch.hex === '#FFFFFF'
                                      ? 'border-slate-400'
                                      : 'border-slate-900/20'
                                  } ${
                                    activeColor
                                      ? 'scale-110 ring-2 ring-slate-950 ring-offset-1'
                                      : 'hover:scale-105'
                                  }`}
                                />
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onToggleFaceTransparent(selFace.node.id)
                            }
                            className={`flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                              faceTransparent[selFace.node.id]
                                ? 'border-sky-600 bg-sky-600 text-white'
                                : 'border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200'
                            }`}
                          >
                            <Droplet className="h-3.5 w-3.5" />
                            <span>
                              {faceTransparent[selFace.node.id]
                                ? '투명'
                                : '불투명'}
                            </span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex items-center justify-between rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
                            <span className="text-xs font-extrabold text-blue-800">
                              가로
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={selFace.lx <= 1}
                                onClick={() =>
                                  onUpdateCustomFaceSize(
                                    selFace.node.id,
                                    selFace.lx - 1,
                                    selFace.lz,
                                  )
                                }
                                className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-slate-100 text-sm font-extrabold text-slate-900 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                              >
                                −
                              </button>
                              <span className="font-mono-num text-sm font-extrabold text-slate-950 w-9 text-center">
                                {selFace.lx}cm
                              </span>
                              <button
                                type="button"
                                disabled={selFace.lx >= 5}
                                onClick={() =>
                                  onUpdateCustomFaceSize(
                                    selFace.node.id,
                                    selFace.lx + 1,
                                    selFace.lz,
                                  )
                                }
                                className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-slate-100 text-sm font-extrabold text-slate-900 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
                            <span className="text-xs font-extrabold text-emerald-800">
                              세로
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={selFace.lz <= 1}
                                onClick={() =>
                                  onUpdateCustomFaceSize(
                                    selFace.node.id,
                                    selFace.lx,
                                    selFace.lz - 1,
                                  )
                                }
                                className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-slate-100 text-sm font-extrabold text-slate-900 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                              >
                                −
                              </button>
                              <span className="font-mono-num text-sm font-extrabold text-slate-950 w-9 text-center">
                                {selFace.lz}cm
                              </span>
                              <button
                                type="button"
                                disabled={selFace.lz >= 5}
                                onClick={() =>
                                  onUpdateCustomFaceSize(
                                    selFace.node.id,
                                    selFace.lx,
                                    selFace.lz + 1,
                                  )
                                }
                                className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-slate-100 text-sm font-extrabold text-slate-900 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs font-semibold text-slate-700">
                        위 버튼이나 3D 평면에서 면을 선택하면 그 면만의 가로·세로와
                        기호를 따로 바꿀 수 있어요.
                      </p>
                    )}
                  </div>
                )}

                {/* 3. Manual fold verification CTA & Fold Result Card */}
                {foldProgress < 0.95 ? (
                  <button
                    type="button"
                    disabled={activeNetPreset.faces.length < 2}
                    onClick={onRequestFoldTest}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-3 text-sm font-extrabold text-white shadow-xs hover:bg-sky-800 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <FoldVertical className="h-4 w-4" />
                    <span>접어서 직육면체 되는지 확인하기</span>
                  </button>
                ) : activeNetPreset.isValid && resolvedDimensions ? (
                  <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 p-4 shadow-xs space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-900">
                      <Sparkles className="h-5 w-5 shrink-0 text-emerald-600" />
                      <span>
                        완성! {resolvedDimensions.width}×{resolvedDimensions.depth}×
                        {resolvedDimensions.height} cm {shapeName}예요!
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed font-medium text-emerald-950">
                      6개의 면이 빈틈이나 겹침 없이 꼭 맞았어요. 보이는 모서리는
                      실선, 안 보이는 모서리는 점선인 겨냥도를 돌려 보며 확인해
                      보세요.
                    </p>
                    <button
                      type="button"
                      onClick={onUnfoldToEdit}
                      className="w-full rounded-lg border-2 border-emerald-400 bg-white px-3 py-2 text-sm font-extrabold text-emerald-900 hover:bg-emerald-100/70 transition-colors cursor-pointer"
                    >
                      다시 펼쳐서 다른 전개도 만들기
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border-2 border-rose-300 bg-rose-50 p-4 shadow-xs space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-rose-900">
                      <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
                      <span>아직 직육면체가 되지 않았어요</span>
                    </div>
                    <p className="text-sm leading-relaxed font-medium text-rose-950">
                      {activeNetPreset.faces.length < 6
                        ? `지금은 면이 ${activeNetPreset.faces.length}개뿐이에요. 전개도를 펼쳐 6개의 면을 모두 붙여 보세요.`
                        : activeNetPreset.overlapWarning ??
                          '면들의 가로·세로 크기가 서로 맞지 않아 빈틈이나 어긋남이 생겼어요.'}
                    </p>
                    <button
                      type="button"
                      onClick={onUnfoldToEdit}
                      className="w-full rounded-lg bg-rose-700 px-3 py-2.5 text-sm font-extrabold text-white hover:bg-rose-800 transition-colors cursor-pointer"
                    >
                      다시 펼쳐서 면 크기·위치 고치기
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* ===== PRESET MODE: Global box dimension configurator ===== */
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-extrabold text-slate-950">
                    가로 · 세로 · 높이 설정
                  </span>
                  <span
                    className={`font-mono-num font-extrabold whitespace-nowrap ${
                      isCubeShape ? 'text-sky-900' : 'text-amber-900'
                    }`}
                  >
                    {shapeName} · {netDimensions.width}×{netDimensions.depth}×
                    {netDimensions.height} cm
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['width', '가로', 'text-blue-800'],
                      ['depth', '세로', 'text-emerald-800'],
                      ['height', '높이', 'text-rose-800'],
                    ] as [keyof NetDimensions, string, string][]
                  ).map(([dimKey, label, colorClass]) => {
                    const val = netDimensions[dimKey];
                    return (
                      <div
                        key={dimKey}
                        className="rounded-xl border border-amber-200 bg-white px-2 py-2.5 flex flex-col items-center gap-2 shadow-2xs"
                      >
                        <span className={`text-xs font-extrabold ${colorClass}`}>
                          {label}
                        </span>
                        <div className="flex w-full items-center justify-between gap-1">
                          <button
                            type="button"
                            disabled={val <= 1}
                            onClick={() => updateDim(dimKey, -1)}
                            aria-label={`${label} 1cm 줄이기`}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-sm font-extrabold text-slate-900 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                          >
                            −
                          </button>
                          <span className="font-mono-num text-sm font-extrabold text-slate-950 whitespace-nowrap">
                            {val}cm
                          </span>
                          <button
                            type="button"
                            disabled={val >= 5}
                            onClick={() => updateDim(dimKey, 1)}
                            aria-label={`${label} 1cm 늘리기`}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-sm font-extrabold text-slate-900 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {NET_DIM_PRESETS.map((p) => {
                    const active =
                      p.dims.width === netDimensions.width &&
                      p.dims.depth === netDimensions.depth &&
                      p.dims.height === netDimensions.height;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => onNetDimensionsChange(p.dims)}
                        className={`rounded-lg border-2 px-2.5 py-2 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-amber-200 bg-white text-slate-900 hover:bg-amber-100/60'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Per-Face Symbol, Color, and Transparency Customizer Card (works in BOTH Custom & Preset modes!) */}
            {(() => {
              const anyLabelVisible = ALL_FACE_IDS.some(
                (fid) => faceShowLabels[fid],
              );
              const allFacesTransparent = ALL_FACE_IDS.every(
                (fid) => faceTransparent[fid],
              );
              return (
                <div className="rounded-xl border border-indigo-300 bg-indigo-50/80 p-4 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-950">
                      <Palette className="h-4 w-4 text-indigo-700 shrink-0" />
                      <span>면별 기호 · 색깔 · 투명도 설정</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {FACE_LABEL_PRESETS.map((lp) => {
                        const isMatch = ALL_FACE_IDS.every(
                          (fid) => faceLabels[fid] === lp.map[fid],
                        );
                        return (
                          <button
                            key={lp.id}
                            type="button"
                            onClick={() => onApplyFaceLabelPreset(lp.map)}
                            className={`rounded-md border px-2 py-1 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                              isMatch
                                ? 'border-indigo-700 bg-indigo-700 text-white'
                                : 'border-indigo-200 bg-white text-indigo-950 hover:bg-indigo-100'
                            }`}
                          >
                            {lp.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Global quick actions: 기호 모두 보이기/숨기기, 모두 투명/불투명, 기본 색/전체 흰색 */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSetAllFaceShowLabels(!anyLabelVisible)}
                      className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                        anyLabelVisible
                          ? 'border-indigo-300 bg-white text-indigo-950 hover:bg-indigo-100'
                          : 'border-slate-700 bg-slate-800 text-white hover:bg-slate-900'
                      }`}
                    >
                      {anyLabelVisible ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>기호 모두 숨기기</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>기호 모두 보이기</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSetAllFaceTransparent(!allFacesTransparent)
                      }
                      className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                        allFacesTransparent
                          ? 'border-sky-700 bg-sky-700 text-white hover:bg-sky-800'
                          : 'border-sky-300 bg-white text-sky-950 hover:bg-sky-50'
                      }`}
                    >
                      <Droplet className="h-3.5 w-3.5" />
                      <span>
                        {allFacesTransparent ? '모두 불투명' : '모두 투명'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onResetFaceColors(false)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-extrabold text-slate-900 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                    >
                      기본 색
                    </button>

                    <button
                      type="button"
                      onClick={() => onResetFaceColors(true)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-extrabold text-slate-900 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                    >
                      전체 흰색
                    </button>
                  </div>

                  {/* 6 individual face customization cards */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {ALL_FACE_IDS.map((faceId) => {
                      const placedNode = activeNetPreset.faces.find(
                        (f) => f.id === faceId,
                      );
                      const roleHint =
                        placedNode?.roleLabel ?? FACE_ROLES[faceId];
                      const isPlaced = Boolean(placedNode);
                      const bg = faceColors[faceId];
                      const fg = getContrastTextColor(bg);
                      const isLabelShown = faceShowLabels[faceId];
                      const isTrans = faceTransparent[faceId];

                      return (
                        <div
                          key={faceId}
                          className={`overflow-hidden rounded-xl border-2 bg-white transition-opacity ${
                            isPlaced
                              ? 'border-slate-300 shadow-2xs'
                              : 'border-slate-200 opacity-75'
                          }`}
                        >
                          {/* Colored face header */}
                          <div
                            style={{ backgroundColor: bg, color: fg }}
                            className="flex items-center justify-between gap-1 border-b border-slate-200/80 px-2.5 py-1.5 text-xs font-extrabold"
                          >
                            <span className="truncate">
                              {faceId}면 · {roleHint}
                            </span>
                            {isTrans && (
                              <span
                                className="shrink-0 rounded px-1 py-0.5 text-xs leading-none font-extrabold border"
                                style={{
                                  borderColor:
                                    fg === '#0F172A'
                                      ? 'rgba(15,23,42,0.4)'
                                      : 'rgba(255,255,255,0.6)',
                                }}
                              >
                                투명
                              </span>
                            )}
                          </div>

                          <div className="p-2 space-y-2">
                            {/* Symbol input + Show/Hide toggle */}
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                maxLength={3}
                                aria-label={`${faceId}면 기호 입력`}
                                value={faceLabels[faceId]}
                                onChange={(e) =>
                                  onUpdateFaceLabel(faceId, e.target.value)
                                }
                                onBlur={(e) => {
                                  if (!e.target.value.trim()) {
                                    onUpdateFaceLabel(faceId, faceId);
                                  }
                                }}
                                placeholder={faceId}
                                className={`min-w-0 flex-1 rounded-md border border-slate-300 px-1.5 py-1 text-center text-sm font-extrabold focus:border-indigo-600 focus:bg-white focus:outline-none ${
                                  isLabelShown
                                    ? 'bg-slate-50 text-slate-950'
                                    : 'bg-slate-100 text-slate-400 line-through'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() => onToggleFaceShowLabel(faceId)}
                                title={
                                  isLabelShown
                                    ? `${faceId}면 기호 숨기기`
                                    : `${faceId}면 기호 보이기`
                                }
                                className={`flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                                  isLabelShown
                                    ? 'border-indigo-300 bg-indigo-50 text-indigo-950 hover:bg-indigo-100'
                                    : 'border-slate-600 bg-slate-700 text-white hover:bg-slate-800'
                                }`}
                              >
                                {isLabelShown ? (
                                  <>
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>보임</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5" />
                                    <span>숨김</span>
                                  </>
                                )}
                              </button>
                            </div>

                            {/* Opacity / Transparency toggle */}
                            <button
                              type="button"
                              onClick={() => onToggleFaceTransparent(faceId)}
                              className={`flex w-full items-center justify-center gap-1.5 rounded-md border px-2 py-1 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                                isTrans
                                  ? 'border-sky-600 bg-sky-600 text-white hover:bg-sky-700'
                                  : 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
                              }`}
                            >
                              {isTrans ? (
                                <>
                                  <Droplet className="h-3.5 w-3.5" />
                                  <span>투명 (속이 보임)</span>
                                </>
                              ) : (
                                <>
                                  <Layers className="h-3.5 w-3.5" />
                                  <span>불투명</span>
                                </>
                              )}
                            </button>

                            {/* Color palette swatches + custom color input */}
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              {FACE_COLOR_PALETTE.map((swatch) => {
                                const isActiveColor =
                                  bg.toUpperCase() ===
                                  swatch.hex.toUpperCase();
                                return (
                                  <button
                                    key={swatch.hex}
                                    type="button"
                                    title={`${faceId}면 색깔: ${swatch.name}`}
                                    aria-label={`${faceId}면 색깔 ${swatch.name}`}
                                    onClick={() =>
                                      onUpdateFaceColor(faceId, swatch.hex)
                                    }
                                    style={{ backgroundColor: swatch.hex }}
                                    className={`h-5 w-5 rounded-md border transition-transform cursor-pointer ${
                                      swatch.hex === '#FFFFFF'
                                        ? 'border-slate-400'
                                        : 'border-slate-900/20'
                                    } ${
                                      isActiveColor
                                        ? 'scale-110 ring-2 ring-slate-950 ring-offset-1'
                                        : 'hover:scale-105'
                                    }`}
                                  />
                                );
                              })}
                              <label
                                title={`${faceId}면 직접 색 고르기`}
                                className="relative flex h-5 w-5 items-center justify-center overflow-hidden rounded-md border border-slate-400 bg-white text-xs leading-none font-extrabold text-slate-800 hover:bg-slate-100 cursor-pointer"
                              >
                                +
                                <input
                                  type="color"
                                  aria-label={`${faceId}면 사용자 지정 색깔`}
                                  value={bg}
                                  onChange={(e) =>
                                    onUpdateFaceColor(faceId, e.target.value)
                                  }
                                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                />
                              </label>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs font-semibold text-indigo-950/90">
                    각 면마다 기호 보이기·숨기기, 색깔, 투명·불투명을 자유롭게
                    바꾸고 3D·2D 화면에서 바로 비교해 보세요.
                  </p>
                </div>
              );
            })()}

            {/* Synchronized 2D 전개도 + 2D 겨냥도 SVG */}
            <NetDiagrams2D
              preset={activeNetPreset}
              dimensions={effectiveDims}
              faceLabels={faceLabels}
              faceShowLabels={faceShowLabels}
              faceColors={faceColors}
              faceTransparent={faceTransparent}
              selectedFace={selectedFace}
              showOpposite={showOpposite}
              onSelectFace={onSelectFace}
              isCustomNet={isCustomNet}
              isEditingNet={isEditingNet}
              foldProgress={foldProgress}
              candidates={candidates}
              onAddNetFace={onAddNetFace}
            />

            {/* Quick fold jump buttons */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-300 bg-slate-200/80 p-1">
              {(
                [
                  [0, '전개도 (0%)'],
                  [0.5, '접는 중 (50%)'],
                  [1, '겨냥도 (100%)'],
                ] as [number, string][]
              ).map(([val, label]) => {
                const isActive = Math.abs(foldProgress - val) < 0.08;
                return (
                  <button
                    key={label}
                    type="button"
                    disabled={activeNetPreset.faces.length === 0}
                    onClick={() => onFoldProgressChange(val)}
                    className={`rounded-lg py-2 text-xs font-extrabold transition-colors whitespace-nowrap disabled:opacity-40 cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-800 hover:bg-white/70'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Opposite face inspector (in preset mode or after valid custom fold) */}
            {activeNetPreset.faces.length > 0 &&
              (!isCustomNet || (isFoldTested && activeNetPreset.isValid)) && (() => {
                const oppFace =
                  selFace?.node.oppositeId
                    ? computedNetFaces.find(
                        (f) => f.node.id === selFace.node.oppositeId,
                      ) ?? null
                    : null;
                return (
                  <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-extrabold text-slate-950">
                        면 선택하여 마주 보는 면 찾기
                      </span>
                      {selectedFace && (
                        <button
                          type="button"
                          onClick={() => onSelectFace(null)}
                          className="rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800 hover:bg-slate-200 cursor-pointer"
                        >
                          선택 해제
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {activeNetPreset.faces.map((f) => {
                        const isSel = selectedFace === f.id;
                        const isOpp =
                          showOpposite && selFace?.node.oppositeId === f.id;
                        const isDimmed =
                          selectedFace !== null && !isSel && !isOpp;
                        const isOverlapping = overlappingSet.has(f.id);
                        const bg = isOverlapping ? '#EF4444' : faceColors[f.id];
                        const fg = isOverlapping
                          ? '#FFFFFF'
                          : getContrastTextColor(bg);
                        const isLight = bg.toUpperCase() === '#FFFFFF';
                        const isTrans = faceTransparent[f.id];
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => onSelectFace(isSel ? null : f.id)}
                            style={{
                              backgroundColor: bg,
                              color: fg,
                              opacity: isDimmed ? 0.35 : 1,
                            }}
                            className={`h-9 rounded-lg px-1 text-sm font-extrabold transition-all truncate cursor-pointer ${
                              isTrans
                                ? 'border-2 border-dashed border-slate-700'
                                : isLight
                                  ? 'border border-slate-300'
                                  : ''
                            } ${
                              isSel
                                ? 'ring-2 ring-slate-950 ring-offset-2'
                                : isOpp
                                  ? 'ring-2 ring-amber-500 ring-offset-2'
                                  : 'hover:opacity-90'
                            }`}
                          >
                            {lbl(f.id)}
                          </button>
                        );
                      })}
                    </div>
                    {selFace ? (
                      <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed font-medium text-slate-900">
                        <strong className="font-extrabold text-sky-800">
                          면 {lbl(selFace.node.id)}({selFace.node.roleLabel} ·{' '}
                          {selFace.lx}×{selFace.lz} cm)
                        </strong>
                        {oppFace ? (
                          <>
                            과 마주 보는(평행한) 면은{' '}
                            <strong className="font-extrabold text-amber-800">
                              면 {lbl(oppFace.node.id)}({oppFace.node.roleLabel} ·{' '}
                              {oppFace.lx}×{oppFace.lz} cm)
                            </strong>
                            이에요. 두 면은 크기와 모양이 같은 합동이에요.
                          </>
                        ) : (
                          '은 접었을 때 다른 면과 겹쳐요.'
                        )}
                      </p>
                    ) : (
                      <p className="text-sm font-medium text-slate-700">
                        위 면 버튼을 클릭하면 평행하고 합동인 면을 바로 비교할 수
                        있어요.
                      </p>
                    )}
                  </div>
                );
              })()}

            {/* Textbook net preset selector (preset mode only) */}
            {!isCustomNet && (
              <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-slate-950">
                    전개도 모양 바꾸기
                  </h2>
                  <button
                    type="button"
                    onClick={() => onStartCustomNet(true)}
                    className="rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1 text-xs font-extrabold text-sky-900 hover:bg-sky-100 whitespace-nowrap cursor-pointer"
                  >
                    이 모양으로 직접 수정 →
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {CUBE_NET_PRESETS.map((net) => {
                    const selected = net.id === activeNetPreset.id;
                    return (
                      <button
                        key={net.id}
                        type="button"
                        onClick={() => onSelectNetPreset(net.id)}
                        className={`flex flex-col items-start rounded-xl border-2 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? net.isValid
                              ? 'border-sky-600 bg-sky-50 text-slate-950'
                              : 'border-rose-500 bg-rose-50 text-rose-950'
                            : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        <span className="text-sm font-extrabold whitespace-nowrap">
                          {net.label}
                        </span>
                        <span
                          className={`mt-0.5 text-xs font-semibold ${
                            net.isValid ? 'text-slate-700' : 'text-rose-700'
                          }`}
                        >
                          {net.patternTag}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Preset mode overlap warning or textbook takeaway */}
            {!isCustomNet && (
              formattedPresetWarning ? (
                <div className="rounded-xl border-2 border-rose-300 bg-rose-50 p-4 text-sm leading-relaxed font-medium text-rose-950 shadow-xs">
                  <div className="flex items-center gap-2 font-extrabold text-rose-900 mb-1.5">
                    <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
                    <span>{shapeName}가 되지 않는 전개도</span>
                  </div>
                  {formattedPresetWarning}
                </div>
              ) : (
                <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-4 shadow-xs space-y-2.5 text-sm text-slate-900">
                  <p className="leading-relaxed font-medium">
                    {activeNetPreset.summary}
                  </p>
                  <div className="rounded-lg border border-sky-200 bg-white p-3 space-y-1.5">
                    <div className="text-xs font-extrabold text-slate-950">
                      실선과 점선의 뜻 비교
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                      <span className="text-sky-900 font-extrabold shrink-0">
                        전개도
                      </span>
                      <span className="text-slate-800 text-right">
                        잘린 모서리(실선) · 접는 선(점선)
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                      <span className="text-indigo-900 font-extrabold shrink-0">
                        겨냥도
                      </span>
                      <span className="text-slate-800 text-right">
                        보이는 모서리(실선) · 안 보이는 모서리(점선)
                      </span>
                    </div>
                  </div>
                </div>
              )
            )}
          </>
          );
        })()}

        {/* ==================== MODE 2: 단계별 미션 ==================== */}
        {mode === 'mission' && (
          <>
            {/* Mission step selector card */}
            <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-extrabold text-slate-900">
                  단계별 정육면체 쌓기 연습
                </span>
                <span className="font-mono-num font-extrabold text-sky-800">
                  완료 {completedMissionIds.size} / {MISSIONS.length}
                </span>
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                {MISSIONS.map((m, idx) => {
                  const isActive = idx === activeMissionIndex;
                  const isDone = completedMissionIds.has(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleMissionChange(idx)}
                      title={m.title}
                      className={`flex h-10 items-center justify-center rounded-lg border-2 text-sm font-extrabold font-mono-num transition-colors cursor-pointer ${
                        isActive
                          ? 'border-sky-700 bg-sky-700 text-white'
                          : isDone
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                            : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {isDone && !isActive ? '✓' : m.stepNumber}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Current mission prompt card */}
            <div className="rounded-xl border border-sky-300 bg-sky-50/90 p-4 shadow-xs space-y-2">
              <p className="text-xs font-extrabold text-sky-900">
                {currentMission.stepNumber}단계 · {currentMission.textbookTag}
              </p>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-950">
                {currentMission.title}
              </h1>
              <p className="text-[15px] leading-relaxed font-medium text-slate-900">
                {currentMission.prompt}
              </p>
              <p className="rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-sm font-extrabold text-sky-950 font-mono-num">
                목표: {currentMission.targetDescription}
              </p>
            </div>

            {/* Live feedback status box */}
            {missionSucceeded ? (
              <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 p-4 shadow-xs space-y-2.5">
                <div className="flex items-center gap-2 text-emerald-900">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span className="text-base font-extrabold">미션 성공!</span>
                </div>
                <p className="text-[15px] font-semibold text-emerald-950">
                  {currentMission.successMessage}
                </p>
                <p className="rounded-lg border border-emerald-200 bg-white p-3 text-sm leading-relaxed font-medium text-emerald-950">
                  <strong className="font-extrabold">수학 핵심:</strong>{' '}
                  {currentMission.mathTakeaway}
                </p>
                {activeMissionIndex < MISSIONS.length - 1 && (
                  <button
                    type="button"
                    onClick={() => handleMissionChange(activeMissionIndex + 1)}
                    className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-extrabold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                  >
                    <span>다음 단계 도전하기 ({activeMissionIndex + 2}단계)</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-slate-900">
                    현재 쌓은 상태
                  </span>
                  <span className="font-mono-num text-base font-extrabold text-sky-900">
                    {analysis.count}개
                  </span>
                </div>

                {/* Live 3D dimensions */}
                <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
                  <div>
                    <div className="text-xs font-bold text-blue-800">가로</div>
                    <div className="font-mono-num text-base font-extrabold text-slate-950">
                      {analysis.width} cm
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-emerald-800">세로</div>
                    <div className="font-mono-num text-base font-extrabold text-slate-950">
                      {analysis.depth} cm
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-rose-800">높이</div>
                    <div className="font-mono-num text-base font-extrabold text-slate-950">
                      {analysis.height} cm
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-sm font-semibold text-slate-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                  <span>{analysis.explanation}</span>
                </div>
              </div>
            )}

            {/* Layer counts breakdown & action helpers */}
            <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-extrabold text-slate-900 shrink-0">
                  층별 쌓기나무
                </span>
                <span className="font-mono-num font-bold text-slate-800 truncate">
                  {analysis.layerCounts
                    .slice(0, Math.max(3, analysis.height))
                    .map((cnt, idx) => `${idx + 1}층 ${cnt}`)
                    .join(' · ')}
                </span>
              </div>

              {/* Action helpers */}
              <div className="flex flex-wrap items-center gap-2">
                {currentMission.defaultGuideSize === 3 && !missionSucceeded && (
                  <button
                    type="button"
                    onClick={onFillNextMissionLayer}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-sky-300 bg-sky-50 px-3 py-2.5 text-sm font-extrabold text-sky-900 hover:bg-sky-100 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Layers className="h-4 w-4" />
                    <span>한 층씩 채우기</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowHint((prev) => !prev)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm font-extrabold text-amber-950 hover:bg-amber-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <HelpCircle className="h-4 w-4 text-amber-700" />
                  <span>{showHint ? '힌트 닫기' : '힌트 보기'}</span>
                </button>

                <button
                  type="button"
                  onClick={onResetMission}
                  className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-extrabold text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>다시 시작</span>
                </button>
              </div>

              {showHint && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm leading-relaxed font-semibold text-amber-950">
                  {currentMission.hint}
                </div>
              )}
            </div>
          </>
        )}

        {/* ==================== MODE 3: 자유 쌓기 ==================== */}
        {mode === 'sandbox' && (
          <>
            <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-1.5">
              <p className="text-xs font-extrabold text-sky-800">
                실시간 정육면체 판별 실험실
              </p>
              <h1 className="text-[22px] font-extrabold tracking-tight text-slate-950">
                자유 정육면체 쌓기
              </h1>
              <p className="text-[15px] leading-relaxed font-medium text-slate-800">
                쌓기나무를 마음대로 쌓아 보며 어떤 모양이 정육면체가 되는지
                확인해 보세요.
              </p>
            </div>

            {/* Live structure verdict */}
            <div
              className={`rounded-xl border-2 p-4 shadow-xs space-y-3 ${
                analysis.status === 'cube'
                  ? 'border-emerald-400 bg-emerald-50'
                  : analysis.status === 'prism'
                    ? 'border-amber-400 bg-amber-50'
                    : 'border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {analysis.status === 'cube' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
                  ) : (
                    <AlertCircle
                      className={`h-5 w-5 shrink-0 ${
                        analysis.status === 'prism'
                          ? 'text-amber-700'
                          : 'text-slate-700'
                      }`}
                    />
                  )}
                  <span
                    className={`text-base font-extrabold ${
                      analysis.status === 'cube'
                        ? 'text-emerald-950'
                        : analysis.status === 'prism'
                          ? 'text-amber-950'
                          : 'text-slate-950'
                    }`}
                  >
                    {analysis.statusLabel}
                  </span>
                </div>
                <span className="font-mono-num text-base font-extrabold text-slate-950">
                  {analysis.count}개
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg border border-black/10 bg-white/90 p-2.5 text-center">
                <div>
                  <div className="text-xs font-bold text-blue-800">가로</div>
                  <div className="font-mono-num text-base font-extrabold text-slate-950">
                    {analysis.width} cm
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-800">세로</div>
                  <div className="font-mono-num text-base font-extrabold text-slate-950">
                    {analysis.depth} cm
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-rose-800">높이</div>
                  <div className="font-mono-num text-base font-extrabold text-slate-950">
                    {analysis.height} cm
                  </div>
                </div>
              </div>

              <p className="text-sm leading-relaxed font-semibold text-slate-900">
                {analysis.explanation}
              </p>
            </div>

            {/* Interactive 10x10 Top-down floor map (위에서 본 모양에 수 쓰기) */}
            <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-slate-950">
                  위에서 본 모양 (10×10)
                </h2>
                <span className="text-xs font-bold text-sky-800">
                  칸 클릭 시 +1층
                </span>
              </div>
              <div className="grid grid-cols-10 gap-1 rounded-lg border border-slate-300 bg-slate-100 p-1.5">
                {analysis.topDownMap.map((row, z) =>
                  row.map((cellCount, x) => (
                    <button
                      key={`${x}-${z}`}
                      type="button"
                      onClick={() => onTopDownCellClick(x, z)}
                      title={`(${x + 1}열, ${z + 1}행) 클릭하여 1개 더 쌓기`}
                      className={`font-mono-num flex h-7 items-center justify-center rounded border text-xs font-extrabold transition-colors cursor-pointer ${
                        cellCount > 0
                          ? 'border-sky-400 bg-sky-100 text-sky-950 hover:bg-sky-200'
                          : 'border-slate-300/80 bg-white text-slate-400 hover:bg-slate-200 hover:text-slate-800'
                      }`}
                    >
                      {cellCount}
                    </button>
                  )),
                )}
              </div>
              <p className="text-center text-xs font-extrabold text-slate-700">
                ▼ 앞 (정면 방향)
              </p>
            </div>

            {/* Target wireframe guide selector & quick presets */}
            <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3">
              <div className="space-y-2">
                <span className="text-sm font-extrabold text-slate-950">
                  목표 정육면체 점선 틀 보기
                </span>
                <div className="grid grid-cols-5 gap-1 rounded-xl border border-slate-300 bg-slate-200/80 p-1">
                  {(
                    [
                      [0, '없음'],
                      [2, '2×2×2'],
                      [3, '3×3×3'],
                      [4, '4×4×4'],
                      [5, '5×5×5'],
                    ] as [GuideCubeSize, string][]
                  ).map(([sz, label]) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onGuideCubeSizeChange(sz)}
                      className={`rounded-lg py-2 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                        guideCubeSize === sz
                          ? 'bg-sky-700 text-white shadow-xs'
                          : 'text-slate-800 hover:bg-white/80'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onApplySandboxPreset(EXPLORE_PRESETS[0].blocks, 2)
                  }
                  className="rounded-lg border-2 border-slate-300 bg-slate-50 px-3 py-2 text-xs font-extrabold text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  2×2×2 불러오기
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onApplySandboxPreset(EXPLORE_PRESETS[2].blocks, 3)
                  }
                  className="rounded-lg border-2 border-slate-300 bg-slate-50 px-3 py-2 text-xs font-extrabold text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  3×3×3 불러오기
                </button>
                <button
                  type="button"
                  onClick={onClearBoard}
                  className="ml-auto flex items-center gap-1 rounded-lg border-2 border-rose-300 bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-800 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>비우기</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* ==================== MODE 4: 확인 퀴즈 ==================== */}
        {mode === 'quiz' && (() => {
          const answeredCount = Object.keys(quizAnswers).length;
          const correctCount = quizQuestions.reduce((acc, q) => {
            return quizAnswers[q.id] === q.correctIndex ? acc + 1 : acc;
          }, 0);
          const allAnswered =
            quizQuestions.length > 0 && answeredCount === quizQuestions.length;

          const categoryBadgeClass =
            currentQuestion.category === 'net'
              ? 'border-indigo-300 bg-indigo-100 text-indigo-950'
              : currentQuestion.category === 'gyeonyangdo'
                ? 'border-amber-300 bg-amber-100 text-amber-950'
                : 'border-sky-300 bg-sky-100 text-sky-950';

          return (
          <>
            {/* Interactive "문제 새로만들기" Banner */}
            <button
              type="button"
              onClick={onGenerateNewQuizSet}
              className="group flex w-full items-center justify-between gap-3 rounded-xl border-2 border-indigo-400 bg-gradient-to-r from-indigo-600 to-sky-600 p-4 text-left text-white shadow-sm hover:from-indigo-700 hover:to-sky-700 active:scale-[0.99] transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white group-hover:bg-white/30 transition-colors">
                  <Shuffle className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-base font-extrabold tracking-tight text-white">
                    문제 새로만들기
                  </div>
                  <div className="text-xs font-semibold text-indigo-100 truncate">
                    전개도 · 겨냥도 · 입체도형 랜덤 10문제 변경
                  </div>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-indigo-900 shadow-2xs group-hover:bg-indigo-50 whitespace-nowrap">
                랜덤 10문제
              </span>
            </button>

            {/* Quiz progress & 10-question grid */}
            <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-extrabold text-slate-950">
                  확인 퀴즈 · 세트 #{quizSetNumber}
                </span>
                <span className="font-mono-num font-extrabold text-sky-900 whitespace-nowrap">
                  문제 {quizIndex + 1} / {quizQuestions.length}
                  {answeredCount > 0 && ` · 정답 ${correctCount}개`}
                </span>
              </div>

              {/* 10 Question progress buttons (2 rows of 5) */}
              <div className="grid grid-cols-5 gap-1.5">
                {quizQuestions.map((q, idx) => {
                  const chosen = quizAnswers[q.id];
                  const isAnswered = chosen !== undefined;
                  const isCorrect = isAnswered && chosen === q.correctIndex;
                  const isCurrent = idx === quizIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onSelectQuizIndex(idx)}
                      title={`Q${idx + 1}. ${q.categoryLabel}`}
                      className={`font-mono-num h-9 rounded-lg border-2 text-sm font-extrabold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'border-sky-700 bg-sky-700 text-white'
                          : isAnswered
                            ? isCorrect
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                              : 'border-rose-400 bg-rose-50 text-rose-900'
                            : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active question & answer options */}
            <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3.5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-block rounded-md border px-2.5 py-0.5 text-xs font-extrabold ${categoryBadgeClass}`}
                  >
                    {currentQuestion.categoryLabel}
                  </span>
                  {currentQuestion.sceneType === 'net' && (
                    <span className="text-xs font-bold text-indigo-800">
                      왼쪽 3D 화면 참고
                    </span>
                  )}
                </div>
                <h1 className="text-lg font-extrabold leading-snug text-slate-950">
                  Q{currentQuestion.number}. {currentQuestion.question}
                </h1>
                <p className="text-sm font-semibold text-slate-700">
                  {currentQuestion.subText}
                </p>
              </div>

              {/* Answer options */}
              <div className="space-y-2">
                {currentQuestion.options.map((opt, idx) => {
                  const chosen = quizAnswers[currentQuestion.id];
                  const isAnswered = chosen !== undefined;
                  const isThisChosen = chosen === idx;
                  const isThisCorrect = idx === currentQuestion.correctIndex;

                  let styleClass =
                    'border-slate-300 bg-slate-50 text-slate-950 hover:bg-sky-50 hover:border-sky-400';
                  if (isAnswered) {
                    if (isThisCorrect) {
                      styleClass =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 font-extrabold';
                    } else if (isThisChosen) {
                      styleClass =
                        'border-rose-400 bg-rose-50 text-rose-950 font-extrabold';
                    } else {
                      styleClass =
                        'border-slate-200 bg-slate-50 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => onSubmitQuizAnswer(currentQuestion.id, idx)}
                      className={`flex w-full items-start gap-2.5 rounded-xl border-2 px-3.5 py-3 text-left text-[15px] font-semibold transition-colors ${
                        isAnswered ? 'cursor-default' : 'cursor-pointer'
                      } ${styleClass}`}
                    >
                      <span className="font-mono-num mt-0.5 text-sm font-extrabold shrink-0">
                        {idx + 1}.
                      </span>
                      <span className="leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Immediate explanation after answering */}
            {quizAnswers[currentQuestion.id] !== undefined && (
              <div
                className={`rounded-xl border-2 p-4 shadow-xs space-y-2 ${
                  quizAnswers[currentQuestion.id] ===
                  currentQuestion.correctIndex
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                    : 'border-amber-400 bg-amber-50 text-amber-950'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-extrabold">
                  {quizAnswers[currentQuestion.id] ===
                  currentQuestion.correctIndex ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                      <span>정답이에요!</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-5 w-5 text-amber-700" />
                      <span>
                        아쉬워요. 정답은 {currentQuestion.correctIndex + 1}번이에요.
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm leading-relaxed font-medium">
                  {currentQuestion.explanation}
                </p>
              </div>
            )}

            {/* All 10 completed score card */}
            {allAnswered && (
              <div className="rounded-xl border-2 border-sky-400 bg-sky-50 p-4 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-extrabold text-sky-950">
                    10문제 풀이 완료!
                  </span>
                  <span className="font-mono-num text-lg font-extrabold text-sky-800">
                    {correctCount} / {quizQuestions.length} 정답
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onResetQuiz}
                    className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-slate-900 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>같은 세트 다시 풀기</span>
                  </button>
                  <button
                    type="button"
                    onClick={onGenerateNewQuizSet}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-indigo-700 whitespace-nowrap cursor-pointer"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>새 10문제 만들기</span>
                  </button>
                </div>
              </div>
            )}

            {/* Quiz footer navigation */}
            <div className="mt-auto flex items-center justify-between rounded-xl border border-slate-300 bg-white p-3 shadow-xs">
              <button
                type="button"
                disabled={quizIndex === 0}
                onClick={() => onSelectQuizIndex(quizIndex - 1)}
                className="flex items-center gap-1 rounded-lg border-2 border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-extrabold text-slate-900 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>이전 문제</span>
              </button>

              {allAnswered ? (
                <button
                  type="button"
                  onClick={onGenerateNewQuizSet}
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-extrabold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Shuffle className="h-4 w-4" />
                  <span>새 문제 뽑기</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={quizIndex >= quizQuestions.length - 1}
                  onClick={() => onSelectQuizIndex(quizIndex + 1)}
                  className="flex items-center gap-1 rounded-lg bg-sky-700 px-4 py-2 text-sm font-extrabold text-white hover:bg-sky-800 disabled:opacity-40 cursor-pointer"
                >
                  <span>다음 문제</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </>
          );
        })()}
      </div>
    </aside>
  );
};
