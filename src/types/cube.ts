export type AppMode = 'explore' | 'net' | 'mission' | 'sandbox' | 'quiz';

export type ExploreTab = 'prism' | 'cube';

export type FaceId = '가' | '나' | '다' | '라' | '마' | '바';

export type FaceLabelMap = Record<FaceId, string>;

export type FaceShowLabelMap = Record<FaceId, boolean>;

export type FaceColorMap = Record<FaceId, string>;

export type FaceTransparentMap = Record<FaceId, boolean>;

export type NetDirection = 'north' | 'south' | 'east' | 'west';

export type BoxFaceSlot =
  | 'bottom'
  | 'top'
  | 'front'
  | 'back'
  | 'left'
  | 'right';

export interface CustomNetNode {
  id: FaceId;
  parentId: FaceId | null;
  attachDir: NetDirection | null;
  lx: number; // 이 면의 가로 (1..5 cm)
  lz: number; // 이 면의 세로 (1..5 cm)
}

export interface NetPlacementCandidate {
  key: string;
  parentId: FaceId | null;
  attachDir: NetDirection | null;
  lx: number;
  lz: number;
  flatCx: number;
  flatCz: number;
  nextFaceId: FaceId;
}

export interface NetFaceNode {
  id: FaceId;
  roleLabel: string; // 예: 밑면, 윗면, 앞면, 뒷면, 왼쪽 면, 오른쪽 면
  col: number; // 2D net column (0..4)
  row: number; // 2D net row (0..3)
  parentId: FaceId | null;
  attachDir: NetDirection | null; // direction from parent to this child
  oppositeId: FaceId | null; // 마주 보는 면
  colorHex: string;
  customLx?: number; // 개별 설정한 면의 가로 (cm)
  customLz?: number; // 개별 설정한 면의 세로 (cm)
}

export interface CubeNetPreset {
  id: string;
  label: string;
  patternTag: string;
  isValid: boolean;
  summary: string;
  overlapWarning?: string;
  faces: NetFaceNode[];
}

export interface NetDimensions {
  width: number; // 가로 (X, cm)
  depth: number; // 세로 (Z, cm)
  height: number; // 높이 (Y, cm)
}

export type BlockTheme = 'wood' | 'layer' | 'sky';

export type CameraPreset = 'iso' | 'front' | 'top' | 'side';

export type ToolMode = 'add' | 'remove';

export type HighlightFeature = 'none' | 'faces' | 'edges' | 'vertices';

export type GuideCubeSize = 0 | 2 | 3 | 4 | 5;

export interface VoxelCoord {
  x: number;
  y: number;
  z: number;
}

export type VoxelKey = string; // `${x},${y},${z}`

export interface StructureAnalysis {
  count: number;
  width: number; // X span (가로)
  depth: number; // Z span (세로)
  height: number; // Y span (높이)
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  isSolidBox: boolean;
  isCube: boolean;
  isRectangularPrism: boolean;
  cubeSize: number | null;
  smallestEnclosingCubeSize: number;
  missingForSmallestCube: number;
  layerCounts: number[]; // index 0 = 1층 (y=0), up to 4층 (y=3)
  topDownMap: number[][]; // 4x4 grid of counts per (z, x)
  hasFloatingBlocks: boolean;
  status: 'empty' | 'cube' | 'prism' | 'incomplete';
  statusLabel: string;
  explanation: string;
}

export interface MissionDefinition {
  id: string;
  stepNumber: number;
  title: string;
  shortTitle: string;
  textbookTag: string;
  prompt: string;
  hint: string;
  initialBlocks: VoxelCoord[];
  lockedBlocks: VoxelCoord[];
  defaultGuideSize: GuideCubeSize;
  targetDescription: string;
  checkSuccess: (blocks: VoxelCoord[], analysis: StructureAnalysis) => boolean;
  successMessage: string;
  mathTakeaway: string;
}

export interface ExplorePreset {
  id: string;
  category: ExploreTab;
  label: string;
  subtitle: string;
  blocks: VoxelCoord[];
  description: string;
  isCube: boolean;
  dimensions: NetDimensions;
  dimensionsText: string;
}

export type QuizCategory = 'concept' | 'net' | 'gyeonyangdo';

export interface QuizNetSceneConfig {
  presetId: string;
  dimensions: NetDimensions;
  initialFold: number; // 0 = 전개도, 1 = 겨냥도
  gyeonyangdoMode: boolean;
  selectedFace?: FaceId | null;
  showOpposite?: boolean;
}

export interface QuizQuestion {
  id: string;
  number: number;
  category: QuizCategory;
  categoryLabel: string;
  question: string;
  subText: string;
  sceneType?: 'blocks' | 'net';
  sceneBlocks: VoxelCoord[];
  guideSize: GuideCubeSize;
  highlightFeature?: HighlightFeature;
  netScene?: QuizNetSceneConfig;
  options: string[];
  correctIndex: number;
  explanation: string;
}
