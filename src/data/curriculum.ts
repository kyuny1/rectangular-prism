import type {
  ExplorePreset,
  MissionDefinition,
  QuizQuestion,
  VoxelCoord,
} from '../types/cube';
import { GRID_SIZE, makeBoxBlocks, toVoxelKey } from '../utils/cubeMath';

// Helper to compute centered offset on the 10x10 board for any box size
export function centerOffset(size: number): number {
  return Math.floor((GRID_SIZE - size) / 2);
}

const OFF_1 = centerOffset(1); // 4
const OFF_2 = centerOffset(2); // 4 (indices 4..5)
const OFF_3 = centerOffset(3); // 3 (indices 3..5)
const OFF_4 = centerOffset(4); // 3 (indices 3..6)

// Helper to verify that all locked blocks remain present
function containsAll(blocks: VoxelCoord[], required: VoxelCoord[]): boolean {
  const set = new Set(blocks.map((b) => toVoxelKey(b.x, b.y, b.z)));
  return required.every((r) => set.has(toVoxelKey(r.x, r.y, r.z)));
}

export const EXPLORE_PRESETS: ExplorePreset[] = [
  // ==================== 직육면체 탐구 모형 ====================
  {
    id: 'prism-322',
    category: 'prism',
    label: '3×2×2 직육면체',
    subtitle: '쌓기나무 12개 · 직사각형 4개 + 정사각형 2개',
    blocks: makeBoxBlocks(3, 2, 2, OFF_3, OFF_2),
    description:
      '직사각형 6개로 둘러싸인 직육면체예요. 양쪽 옆면 2개는 2×2 정사각형이고, 나머지 4개 면은 3×2 직사각형이에요.',
    isCube: false,
    dimensions: { width: 3, depth: 2, height: 2 },
    dimensionsText: '가로 3 cm · 세로 2 cm · 높이 2 cm',
  },
  {
    id: 'prism-423',
    category: 'prism',
    label: '4×2×3 직육면체',
    subtitle: '쌓기나무 24개 · 서로 다른 직사각형 3쌍',
    blocks: makeBoxBlocks(4, 3, 2, OFF_4, OFF_2),
    description:
      '가로(4 cm), 세로(2 cm), 높이(3 cm)가 모두 다른 직육면체예요. 마주 보는 두 면끼리 크기와 모양이 같은 합동 3쌍(4×2, 4×3, 2×3)을 이루어요.',
    isCube: false,
    dimensions: { width: 4, depth: 2, height: 3 },
    dimensionsText: '가로 4 cm · 세로 2 cm · 높이 3 cm',
  },
  {
    id: 'prism-431',
    category: 'prism',
    label: '4×3×1 납작한 직육면체',
    subtitle: '쌓기나무 12개 · 높이 1 cm 상자 모양',
    blocks: makeBoxBlocks(4, 1, 3, OFF_4, OFF_3),
    description:
      '높이가 1 cm로 납작한 상자 모양의 직육면체예요. 납작해도 면 6개, 모서리 12개, 꼭짓점 8개의 성질은 똑같아요.',
    isCube: false,
    dimensions: { width: 4, depth: 3, height: 1 },
    dimensionsText: '가로 4 cm · 세로 3 cm · 높이 1 cm',
  },
  {
    id: 'prism-224',
    category: 'prism',
    label: '2×2×4 길쭉한 직육면체',
    subtitle: '쌓기나무 16개 · 높이 4 cm 기둥 모양',
    blocks: makeBoxBlocks(2, 4, 2, OFF_2, OFF_2),
    description:
      '밑면과 윗면은 2×2 정사각형이고, 둘러싼 4개의 옆면은 모두 2×4 직사각형으로 합동인 기둥 모양 직육면체예요.',
    isCube: false,
    dimensions: { width: 2, depth: 2, height: 4 },
    dimensionsText: '가로 2 cm · 세로 2 cm · 높이 4 cm',
  },

  // ==================== 정육면체 탐구 모형 ====================
  {
    id: 'cube-1',
    category: 'cube',
    label: '1×1×1 단위 정육면체',
    subtitle: '쌓기나무 1개 · 한 모서리 1 cm',
    blocks: [{ x: OFF_1, y: 0, z: OFF_1 }],
    description:
      '가장 기본이 되는 한 모서리 1 cm의 정육면체 쌓기나무예요. 합동인 정사각형 6개와 길이 같은 모서리 12개, 꼭짓점 8개를 관찰해 보세요.',
    isCube: true,
    dimensions: { width: 1, depth: 1, height: 1 },
    dimensionsText: '가로 1 cm · 세로 1 cm · 높이 1 cm',
  },
  {
    id: 'cube-2',
    category: 'cube',
    label: '2×2×2 정육면체',
    subtitle: '쌓기나무 8개 · 한 모서리 2 cm',
    blocks: makeBoxBlocks(2, 2, 2, OFF_2, OFF_2),
    description:
      '한 모서리가 2 cm인 정사각형 6개로 둘러싸인 정육면체예요. 1층에 4개, 2층에 4개씩 모두 8개의 쌓기나무로 이루어져 있어요.',
    isCube: true,
    dimensions: { width: 2, depth: 2, height: 2 },
    dimensionsText: '가로 2 cm · 세로 2 cm · 높이 2 cm',
  },
  {
    id: 'cube-3',
    category: 'cube',
    label: '3×3×3 정육면체',
    subtitle: '쌓기나무 27개 · 한 모서리 3 cm',
    blocks: makeBoxBlocks(3, 3, 3, OFF_3, OFF_3),
    description:
      '1층에 9개씩 3층을 쌓아 모두 27개의 쌓기나무로 만든 정육면체예요. 층별 분해 슬라이더로 안쪽까지 확인해 보세요.',
    isCube: true,
    dimensions: { width: 3, depth: 3, height: 3 },
    dimensionsText: '가로 3 cm · 세로 3 cm · 높이 3 cm',
  },
  {
    id: 'cube-4',
    category: 'cube',
    label: '4×4×4 큰 정육면체',
    subtitle: '쌓기나무 64개 · 한 모서리 4 cm',
    blocks: makeBoxBlocks(4, 4, 4, OFF_4, OFF_4),
    description:
      '1층에 16개씩 4층을 쌓아 모두 64개의 쌓기나무로 만든 큰 정육면체예요. 12개 모서리의 길이가 모두 4 cm로 같아요.',
    isCube: true,
    dimensions: { width: 4, depth: 4, height: 4 },
    dimensionsText: '가로 4 cm · 세로 4 cm · 높이 4 cm',
  },
];

// Mission 2 initial blocks: 5 blocks centered inside 2x2x2 cube at (4..5, 0..1, 4..5)
const mission2Initial: VoxelCoord[] = [
  { x: OFF_2, y: 0, z: OFF_2 },
  { x: OFF_2 + 1, y: 0, z: OFF_2 },
  { x: OFF_2, y: 0, z: OFF_2 + 1 },
  { x: OFF_2 + 1, y: 0, z: OFF_2 + 1 },
  { x: OFF_2, y: 1, z: OFF_2 },
];

// Mission 4 initial blocks: classic textbook stepped shape (14 blocks) centered inside 3x3x3 at (3..5, 0..2, 3..5)
const mission4Initial: VoxelCoord[] = [
  // 1층: 9개 모두 채워짐
  ...makeBoxBlocks(3, 1, 3, OFF_3, OFF_3),
  // 2층: 4개
  { x: OFF_3, y: 1, z: OFF_3 },
  { x: OFF_3 + 1, y: 1, z: OFF_3 },
  { x: OFF_3, y: 1, z: OFF_3 + 1 },
  { x: OFF_3 + 1, y: 1, z: OFF_3 + 1 },
  // 3층: 1개
  { x: OFF_3, y: 2, z: OFF_3 },
];

// Mission 5 initial blocks: 3x2x2 rectangular prism (12 blocks) centered
const mission5Initial: VoxelCoord[] = makeBoxBlocks(3, 2, 2, OFF_3, OFF_2);

// Mission 6 initial blocks: partial 3x3x3 cube missing corners & edges (18 blocks -> needs 9 more)
const mission6Initial: VoxelCoord[] = makeBoxBlocks(3, 3, 3, OFF_3, OFF_3).filter(
  (b) => {
    const lx = b.x - OFF_3;
    const lz = b.z - OFF_3;
    return (
      !(b.y === 2 && lx >= 1 && lz >= 1) &&
      !(b.y === 1 && lx === 2 && lz === 2) &&
      !(b.y === 0 && lx === 2 && lz === 2) &&
      !(b.y === 2 && lx === 0 && lz === 2) &&
      !(b.y === 2 && lx === 2 && lz === 0) &&
      !(b.y === 1 && lx === 2 && lz === 1)
    );
  },
);

export const MISSIONS: MissionDefinition[] = [
  {
    id: 'step-1',
    stepNumber: 1,
    title: '한 모서리가 2 cm인 정육면체 쌓기',
    shortTitle: '2×2×2 쌓기',
    textbookTag: '교과서 기본 활동 · 8개 쌓기',
    prompt:
      '한 모서리가 1 cm인 쌓기나무 1개가 놓여 있어요. 쌓기나무를 더 쌓아 한 모서리의 길이가 2 cm인 정육면체를 만들어 보세요.',
    hint: '바닥(1층)에 가로 2개, 세로 2개로 먼저 4개를 놓은 뒤, 그 위에 똑같이 2층을 쌓으면 모두 8개가 돼요.',
    initialBlocks: [{ x: OFF_2, y: 0, z: OFF_2 }],
    lockedBlocks: [],
    defaultGuideSize: 2,
    targetDescription: '가로 2 cm · 세로 2 cm · 높이 2 cm (총 8개)',
    checkSuccess: (_blocks, analysis) =>
      analysis.isCube && analysis.cubeSize === 2,
    successMessage: '한 모서리가 2 cm인 정육면체를 정확하게 완성했어요!',
    mathTakeaway: '2 × 2 × 2 = 8개의 쌓기나무로 작은 정육면체를 만들 수 있어요.',
  },
  {
    id: 'step-2',
    stepNumber: 2,
    title: '빈 곳을 채워 정육면체 완성하기',
    shortTitle: '빈칸 채우기 (2×2×2)',
    textbookTag: '교과서 익힘 활동 · 빠진 개수 찾기',
    prompt:
      '이미 5개의 쌓기나무가 놓여 있어요. 놓인 쌓기나무는 그대로 두고, 빈 곳에 쌓기나무를 채워 한 모서리가 2 cm인 정육면체를 완성해 보세요.',
    hint: '1층은 4개가 다 채워져 있고, 2층에는 1개만 있어요. 2층 빈 자리 3곳에 쌓기나무를 올려 보세요.',
    initialBlocks: mission2Initial,
    lockedBlocks: mission2Initial,
    defaultGuideSize: 2,
    targetDescription: '기존 5개 + 3개 추가 = 총 8개',
    checkSuccess: (blocks, analysis) =>
      analysis.isCube &&
      analysis.cubeSize === 2 &&
      containsAll(blocks, mission2Initial),
    successMessage: '빠진 3개를 정확히 찾아 정육면체를 완성했어요!',
    mathTakeaway:
      '필요한 전체 개수(8개)에서 이미 놓인 개수(5개)를 빼면 더 필요한 개수(3개)를 알 수 있어요.',
  },
  {
    id: 'step-3',
    stepNumber: 3,
    title: '한 모서리가 3 cm인 정육면체 쌓기',
    shortTitle: '3×3×3 쌓기',
    textbookTag: '교과서 탐구 활동 · 27개 쌓기',
    prompt:
      '쌓기나무로 가로 3 cm, 세로 3 cm, 높이 3 cm인 정육면체를 쌓아 보세요. 아래의 ‘한 층씩 채우기’ 도우미를 활용해도 좋아요.',
    hint: '1층에 가로 3개 × 세로 3개 = 9개를 놓고, 2층(9개), 3층(9개)을 쌓으면 모두 27개가 돼요.',
    initialBlocks: [],
    lockedBlocks: [],
    defaultGuideSize: 3,
    targetDescription: '가로 3 cm · 세로 3 cm · 높이 3 cm (총 27개)',
    checkSuccess: (_blocks, analysis) =>
      analysis.isCube && analysis.cubeSize === 3,
    successMessage: '쌓기나무 27개로 3×3×3 정육면체를 멋지게 완성했어요!',
    mathTakeaway:
      '1층에 9개씩 3층을 쌓으면 9 × 3 = 27개! 한 모서리가 3배가 되면 쌓기나무는 27배가 돼요.',
  },
  {
    id: 'step-4',
    stepNumber: 4,
    title: '계단 모양을 정육면체로 완성하기',
    shortTitle: '계단 모양 채우기',
    textbookTag: '교과서 단골 문제 · 3×3×3 완성',
    prompt:
      '계단 모양으로 쌓기나무 14개가 놓여 있어요. 가장 작은 정육면체(한 모서리 3 cm)가 되도록 빈 곳을 모두 채워 보세요.',
    hint: '1층은 9개로 꽉 찼어요. 2층에 5개, 3층에 8개를 더 쌓아 모두 13개를 추가하면 27개가 완성돼요.',
    initialBlocks: mission4Initial,
    lockedBlocks: mission4Initial,
    defaultGuideSize: 3,
    targetDescription: '기존 14개 + 13개 추가 = 총 27개',
    checkSuccess: (blocks, analysis) =>
      analysis.isCube &&
      analysis.cubeSize === 3 &&
      containsAll(blocks, mission4Initial),
    successMessage: '13개의 빈 자리를 모두 채워 3×3×3 정육면체를 만들었어요!',
    mathTakeaway:
      '층별로 모자란 개수를 세면 쉬워요: 1층(0개) + 2층(5개) + 3층(8개) = 13개!',
  },
  {
    id: 'step-5',
    stepNumber: 5,
    title: '직육면체를 정육면체로 바꾸기',
    shortTitle: '직육면체 → 정육면체',
    textbookTag: '직육면체와 정육면체의 관계',
    prompt:
      '가로 3 cm, 세로 2 cm, 높이 2 cm인 직육면체(12개)가 있어요. 쌓기나무를 덜어내거나 더 쌓아서 정육면체로 만들어 보세요!',
    hint: '방법이 두 가지예요! ① 오른쪽 줄 4개를 지워서 2×2×2(8개)로 줄이거나, ② 15개를 더 쌓아 3×3×3(27개)으로 키울 수 있어요.',
    initialBlocks: mission5Initial,
    lockedBlocks: [],
    defaultGuideSize: 0,
    targetDescription: '2×2×2 (8개) 또는 3×3×3 (27개) 정육면체 만들기',
    checkSuccess: (_blocks, analysis) =>
      analysis.isCube && (analysis.cubeSize === 2 || analysis.cubeSize === 3),
    successMessage: '직육면체의 모서리 길이를 모두 같게 맞춰 정육면체를 만들었어요!',
    mathTakeaway:
      '직육면체 중에서 가로, 세로, 높이가 모두 같아지면 특별한 직육면체인 ‘정육면체’가 돼요.',
  },
  {
    id: 'step-6',
    stepNumber: 6,
    title: '도전! 빠진 모퉁이 찾아 완성하기',
    shortTitle: '도전 과제 (3×3×3)',
    textbookTag: '심화 활동 · 공간 감각 기르기',
    prompt:
      '3×3×3 정육면체에서 여러 곳의 쌓기나무가 빠져 있어요. 화면을 돌려 뒤쪽과 옆쪽까지 살펴보고 빈 곳을 모두 채워 보세요.',
    hint: '마우스로 화면을 360° 돌려 보거나 ‘층별 분해’ 슬라이더를 올리면 1층, 2층, 3층 어디가 비어 있는지 한눈에 보여요!',
    initialBlocks: mission6Initial,
    lockedBlocks: mission6Initial,
    defaultGuideSize: 3,
    targetDescription: `기존 ${mission6Initial.length}개 + ${27 - mission6Initial.length}개 추가 = 총 27개`,
    checkSuccess: (blocks, analysis) =>
      analysis.isCube &&
      analysis.cubeSize === 3 &&
      containsAll(blocks, mission6Initial),
    successMessage: '숨어 있는 빈 곳까지 모두 찾아 완벽한 정육면체를 완성했어요!',
    mathTakeaway:
      '보이지 않는 뒤쪽과 안쪽의 쌓기나무는 위·앞·옆 시점과 층별 분해로 정확히 확인할 수 있어요.',
  },
];

// Quiz 3D visual shapes (centered on 10x10 board)
const quizMissing2x2: VoxelCoord[] = [
  { x: OFF_2, y: 0, z: OFF_2 },
  { x: OFF_2 + 1, y: 0, z: OFF_2 },
  { x: OFF_2, y: 0, z: OFF_2 + 1 },
  { x: OFF_2 + 1, y: 0, z: OFF_2 + 1 },
  { x: OFF_2, y: 1, z: OFF_2 },
  { x: OFF_2 + 1, y: 1, z: OFF_2 },
];

const quizMissing3x3: VoxelCoord[] = [
  ...makeBoxBlocks(3, 2, 3, OFF_3, OFF_3),
  { x: OFF_3, y: 2, z: OFF_3 },
  { x: OFF_3 + 1, y: 2, z: OFF_3 },
  { x: OFF_3 + 2, y: 2, z: OFF_3 },
];

export const QUIZ_BANK: QuizQuestion[] = [
  // ==================== 1. 직육면체·정육면체 개념 & 쌓기나무 (8문제) ====================
  {
    id: 'q-concept-1',
    number: 1,
    category: 'concept',
    categoryLabel: '정육면체 성질',
    question: '정육면체에 대한 설명으로 바른 것은 무엇인가요?',
    subText: '왼쪽 3D 정육면체를 이리저리 돌려 보며 생각해 보세요.',
    sceneType: 'blocks',
    sceneBlocks: makeBoxBlocks(2, 2, 2, OFF_2, OFF_2),
    guideSize: 0,
    highlightFeature: 'faces',
    options: [
      '직사각형 4개와 정사각형 2개로 둘러싸인 도형입니다.',
      '합동인 정사각형 6개로 둘러싸인 입체도형입니다.',
      '삼각형 6개로 둘러싸인 입체도형입니다.',
      '모든 모서리의 길이가 서로 다릅니다.',
    ],
    correctIndex: 1,
    explanation:
      '정육면체는 크기가 같은(합동인) 정사각형 6개로 둘러싸인 입체도형이며, 12개 모서리의 길이가 모두 같습니다.',
  },
  {
    id: 'q-concept-2',
    number: 2,
    category: 'concept',
    categoryLabel: '구성 요소',
    question: '정육면체의 면, 모서리, 꼭짓점의 개수를 바르게 짝지은 것은?',
    subText: '도구 모음에서 겨냥도 투시를 켜면 보이지 않는 모서리까지 셀 수 있어요.',
    sceneType: 'blocks',
    sceneBlocks: makeBoxBlocks(2, 2, 2, OFF_2, OFF_2),
    guideSize: 0,
    highlightFeature: 'edges',
    options: [
      '면 6개, 모서리 8개, 꼭짓점 12개',
      '면 4개, 모서리 12개, 꼭짓점 8개',
      '면 6개, 모서리 12개, 꼭짓점 8개',
      '면 8개, 모서리 12개, 꼭짓점 6개',
    ],
    correctIndex: 2,
    explanation:
      '정육면체는 직육면체와 마찬가지로 면이 6개, 모서리가 12개, 꼭짓점이 8개입니다.',
  },
  {
    id: 'q-concept-3',
    number: 3,
    category: 'concept',
    categoryLabel: '직육면체와 정육면체',
    question: '직육면체와 정육면체의 관계에 대한 설명 중 옳은 것은?',
    subText: '3×2×2 직육면체와 정육면체의 성질을 비교해 보세요.',
    sceneType: 'blocks',
    sceneBlocks: makeBoxBlocks(3, 2, 2, OFF_3, OFF_2),
    guideSize: 0,
    options: [
      '직육면체는 모두 정육면체라고 할 수 있습니다.',
      '정육면체는 직육면체라고 할 수 없습니다.',
      '정육면체는 직육면체라고 할 수 있습니다.',
      '정육면체와 직육면체는 면의 개수가 다릅니다.',
    ],
    correctIndex: 2,
    explanation:
      '정사각형은 네 각이 모두 직각인 직사각형이므로, 정육면체는 직육면체의 조건을 모두 만족합니다. 따라서 정육면체는 직육면체라고 할 수 있습니다.',
  },
  {
    id: 'q-concept-4',
    number: 4,
    category: 'concept',
    categoryLabel: '쌓기나무',
    question:
      '한 모서리가 1 cm인 쌓기나무로 한 모서리가 2 cm인 정육면체를 만들려면 쌓기나무가 모두 몇 개 필요할까요?',
    subText: '층별 분해 슬라이더를 움직여 1층과 2층의 개수를 세어 보세요.',
    sceneType: 'blocks',
    sceneBlocks: makeBoxBlocks(2, 2, 2, OFF_2, OFF_2),
    guideSize: 0,
    options: ['4개', '6개', '8개', '12개'],
    correctIndex: 2,
    explanation:
      '1층에 가로 2개 × 세로 2개 = 4개가 놓이고, 2층까지 쌓아야 하므로 4 × 2 = 8개가 필요합니다.',
  },
  {
    id: 'q-concept-5',
    number: 5,
    category: 'concept',
    categoryLabel: '쌓기나무',
    question:
      '화면에 쌓인 모양(6개)에 쌓기나무를 몇 개 더 쌓으면 한 모서리가 2 cm인 정육면체가 될까요?',
    subText: '파란 점선 틀(2×2×2) 안의 빈 자리를 확인해 보세요.',
    sceneType: 'blocks',
    sceneBlocks: quizMissing2x2,
    guideSize: 2,
    options: ['1개', '2개', '3개', '4개'],
    correctIndex: 1,
    explanation:
      '한 모서리가 2 cm인 정육면체는 모두 8개가 필요합니다. 현재 6개가 쌓여 있으므로 8 - 6 = 2개를 더 쌓아야 합니다.',
  },
  {
    id: 'q-concept-6',
    number: 6,
    category: 'concept',
    categoryLabel: '쌓기나무',
    question:
      '화면에 쌓인 모양(21개)에 쌓기나무를 몇 개 더 쌓으면 한 모서리가 3 cm인 정육면체가 될까요?',
    subText: '1층(9개), 2층(9개)은 가득 차 있고 3층에는 3개만 놓여 있어요.',
    sceneType: 'blocks',
    sceneBlocks: quizMissing3x3,
    guideSize: 3,
    options: ['3개', '6개', '9개', '12개'],
    correctIndex: 1,
    explanation:
      '한 모서리가 3 cm인 정육면체는 3 × 3 × 3 = 27개가 필요합니다. 현재 21개가 쌓여 있으므로 3층의 빈 자리 27 - 21 = 6개를 더 채우면 됩니다.',
  },
  {
    id: 'q-concept-7',
    number: 7,
    category: 'concept',
    categoryLabel: '직육면체 성질',
    question:
      '가로 4 cm, 세로 2 cm, 높이 3 cm인 직육면체에서 서로 평행하고 합동인 면은 모두 몇 쌍인가요?',
    subText: '왼쪽 3D 직육면체의 마주 보는 면의 색깔을 살펴보세요.',
    sceneType: 'blocks',
    sceneBlocks: makeBoxBlocks(4, 3, 2, OFF_4, OFF_2),
    guideSize: 0,
    highlightFeature: 'faces',
    options: ['1쌍', '2쌍', '3쌍', '6쌍'],
    correctIndex: 2,
    explanation:
      '직육면체는 윗면·밑면, 앞면·뒷면, 왼쪽 면·오른쪽 면처럼 마주 보는 두 면끼리 평행하고 합동인 면이 모두 3쌍입니다.',
  },
  {
    id: 'q-concept-8',
    number: 8,
    category: 'concept',
    categoryLabel: '쌓기나무',
    question:
      '한 모서리가 1 cm인 쌓기나무로 한 모서리가 3 cm인 정육면체를 만들 때 필요한 쌓기나무는 모두 몇 개인가요?',
    subText: '1층에 9개씩 3층으로 쌓인 3D 정육면체를 관찰해 보세요.',
    sceneType: 'blocks',
    sceneBlocks: makeBoxBlocks(3, 3, 3, OFF_3, OFF_3),
    guideSize: 0,
    options: ['9개', '18개', '24개', '27개'],
    correctIndex: 3,
    explanation:
      '가로 3개 × 세로 3개 = 1층에 9개가 필요하고, 높이가 3층이므로 9 × 3 = 27개의 쌓기나무가 필요합니다.',
  },

  // ==================== 2. 전개도 문제 (8문제) ====================
  {
    id: 'q-net-1',
    number: 9,
    category: 'net',
    categoryLabel: '전개도',
    question: '정육면체나 직육면체의 전개도에서 점선(---)은 무엇을 나타내나요?',
    subText: '왼쪽 전개도에서 흰색 점선과 검은색 실선의 위치를 비교해 보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-141-cross',
      dimensions: { width: 2, depth: 2, height: 2 },
      initialFold: 0,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: [
      '가위로 자른 모서리',
      '접는 선(잘리지 않고 이어진 모서리)',
      '뒤쪽에 숨어 보이지 않는 모서리',
      '면의 가운데를 지나는 대각선',
    ],
    correctIndex: 1,
    explanation:
      '전개도에서 실선은 잘린 모서리를 나타내고, 점선은 잘리지 않고 접히는 부분인 ‘접는 선’을 나타냅니다.',
  },
  {
    id: 'q-net-2',
    number: 10,
    category: 'net',
    categoryLabel: '전개도',
    question:
      '왼쪽 1-4-1 전개도를 접어 정육면체를 만들었을 때, 면 ‘가’와 마주 보는(평행한) 면은 어느 면인가요?',
    subText: '면 ‘가’를 밑면으로 두고 머릿속으로 접어 보세요. 정답을 고른 뒤 접기 슬라이더로 확인할 수 있어요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-141-cross',
      dimensions: { width: 2, depth: 2, height: 2 },
      initialFold: 0,
      gyeonyangdoMode: true,
      selectedFace: '가',
      showOpposite: false,
    },
    options: ['면 나', '면 다', '면 마', '면 바'],
    correctIndex: 3,
    explanation:
      '면 ‘가’를 밑면으로 두면 나·다·라·마가 4개의 옆면이 되고, 한 칸 건너편에 있는 면 ‘바’가 윗면으로 올라와 면 ‘가’와 마주 보게 됩니다.',
  },
  {
    id: 'q-net-3',
    number: 11,
    category: 'net',
    categoryLabel: '전개도',
    question:
      '왼쪽 2-3-1 전개도를 접어 정육면체를 만들었을 때, 면 ‘나’와 서로 평행한 면은 어느 면인가요?',
    subText: '면 ‘가’가 밑면일 때 면 ‘나’가 어느 방향에 서는지 생각해 보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-231',
      dimensions: { width: 2, depth: 2, height: 2 },
      initialFold: 0,
      gyeonyangdoMode: true,
      selectedFace: '나',
      showOpposite: false,
    },
    options: ['면 가', '면 다', '면 라', '면 마'],
    correctIndex: 3,
    explanation:
      '전개도를 접으면 면 ‘나’는 뒷면, 면 ‘마’는 앞면이 되어 서로 평행하게 마주 보게 됩니다.',
  },
  {
    id: 'q-net-4',
    number: 12,
    category: 'net',
    categoryLabel: '전개도',
    question:
      '왼쪽 계단 모양(2-2-2) 전개도를 접었을 때, 면 ‘다’와 마주 보는 면은 어느 면인가요?',
    subText: '계단처럼 이어진 면들이 90°씩 접히는 모습을 떠올려 보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-222',
      dimensions: { width: 2, depth: 2, height: 2 },
      initialFold: 0,
      gyeonyangdoMode: true,
      selectedFace: '다',
      showOpposite: false,
    },
    options: ['면 가', '면 나', '면 라', '면 바'],
    correctIndex: 2,
    explanation:
      '계단형 전개도를 접으면 면 ‘다’는 왼쪽 면, 면 ‘라’는 오른쪽 면이 되어 서로 마주 보게 됩니다.',
  },
  {
    id: 'q-net-5',
    number: 13,
    category: 'net',
    categoryLabel: '전개도',
    question:
      '왼쪽 전개도는 정사각형이 6개이지만 정육면체가 되지 않아요. 그 이유는 무엇인가요?',
    subText: '위쪽에 붙은 두 면이 접힐 때 어디로 가는지 살펴보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-invalid-overlap',
      dimensions: { width: 2, depth: 2, height: 2 },
      initialFold: 0,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: [
      '면의 개수가 6개보다 부족해서',
      '접었을 때 면 ‘나’와 면 ‘마’가 서로 겹치고 한 면이 비어서',
      '모든 면이 직사각형 모양이라서',
      '접는 선이 하나도 없어서',
    ],
    correctIndex: 1,
    explanation:
      '면 ‘나’와 면 ‘마’가 모두 위쪽(뒷면 자리)으로 접혀 서로 겹치고, 반대쪽 앞면이 뻥 뚫려서 정육면체가 완성되지 않습니다.',
  },
  {
    id: 'q-net-6',
    number: 14,
    category: 'net',
    categoryLabel: '전개도',
    question:
      '가로 4 cm, 세로 2 cm, 높이 3 cm인 직육면체의 전개도예요. 밑면 ‘가’(4×2 cm)와 크기와 모양이 같은 합동인 면은?',
    subText: '전개도에서 각 면에 적힌 가로×세로 길이를 비교해 보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-141-cross',
      dimensions: { width: 4, depth: 2, height: 3 },
      initialFold: 0,
      gyeonyangdoMode: true,
      selectedFace: '가',
      showOpposite: false,
    },
    options: [
      '면 나 (4×3 cm)',
      '면 다 (3×2 cm)',
      '면 마 (4×3 cm)',
      '면 바 (4×2 cm)',
    ],
    correctIndex: 3,
    explanation:
      '직육면체에서 마주 보는 두 면은 합동입니다. 밑면 ‘가’(4×2 cm)와 마주 보는 윗면 ‘바’가 똑같이 4×2 cm로 합동입니다.',
  },
  {
    id: 'q-net-7',
    number: 15,
    category: 'net',
    categoryLabel: '전개도',
    question:
      '직육면체의 전개도를 접었을 때 서로 맞닿는 두 모서리(선분)의 길이는 어떤가요?',
    subText: '왼쪽 전개도를 접어 보며 만나는 선분끼리 길이를 비교해 보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-141-shift',
      dimensions: { width: 3, depth: 2, height: 2 },
      initialFold: 0,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: [
      '항상 길이가 서로 다릅니다.',
      '항상 길이가 서로 같습니다.',
      '한쪽이 다른 쪽의 2배입니다.',
      '면의 색깔에 따라 달라집니다.',
    ],
    correctIndex: 1,
    explanation:
      '전개도를 접어 빈틈없는 직육면체를 만들려면 서로 맞닿아 하나의 모서리가 되는 두 선분의 길이가 반드시 같아야 합니다.',
  },
  {
    id: 'q-net-8',
    number: 16,
    category: 'net',
    categoryLabel: '전개도',
    question:
      '돌리거나 뒤집었을 때 겹치는 것을 하나로 보면, 정육면체의 전개도는 모두 몇 가지인가요?',
    subText: '왼쪽의 3-3형처럼 1-4-1형(6가지), 2-3-1형(3가지), 2-2-2형(1가지), 3-3형(1가지)이 있어요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-33',
      dimensions: { width: 2, depth: 2, height: 2 },
      initialFold: 0,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: ['6가지', '9가지', '11가지', '12가지'],
    correctIndex: 2,
    explanation:
      '정육면체의 전개도는 1-4-1형 6가지, 2-3-1형 3가지, 2-2-2형 1가지, 3-3형 1가지를 모두 더해 총 11가지입니다.',
  },

  // ==================== 3. 겨냥도 문제 (8문제) ====================
  {
    id: 'q-gyeo-1',
    number: 17,
    category: 'gyeonyangdo',
    categoryLabel: '겨냥도',
    question: '직육면체의 겨냥도를 그릴 때, 보이지 않는 모서리는 어떤 선으로 나타내나요?',
    subText: '왼쪽 3D 겨냥도의 앞쪽 모서리와 안쪽 모서리를 살펴보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-141-cross',
      dimensions: { width: 3, depth: 2, height: 2 },
      initialFold: 1,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: ['굵은 실선', '점선', '물결선', '그리지 않고 비워 둠'],
    correctIndex: 1,
    explanation:
      '겨냥도는 직육면체의 모양을 잘 알 수 있도록 보이는 모서리는 실선으로, 보이지 않는 모서리는 점선으로 그려 나타냅니다.',
  },
  {
    id: 'q-gyeo-2',
    number: 18,
    category: 'gyeonyangdo',
    categoryLabel: '겨냥도',
    question:
      '왼쪽과 같이 일반적인 방향에서 본 직육면체의 겨냥도에서 점선(보이지 않는 모서리)은 모두 몇 개인가요?',
    subText: '왼쪽 3D 겨냥도 안쪽에 점선으로 그려진 모서리 개수를 세어 보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-141-cross',
      dimensions: { width: 2, depth: 2, height: 2 },
      initialFold: 1,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: ['2개', '3개', '4개', '6개'],
    correctIndex: 1,
    explanation:
      '직육면체의 모서리 12개 중 보이는 모서리(실선)는 9개이고, 뒤쪽에 숨어 보이지 않는 모서리(점선)는 3개입니다.',
  },
  {
    id: 'q-gyeo-3',
    number: 19,
    category: 'gyeonyangdo',
    categoryLabel: '겨냥도',
    question:
      '일반적인 방향에서 본 직육면체의 겨냥도에서 실선(보이는 모서리)은 모두 몇 개인가요?',
    subText: '전체 모서리 12개에서 점선(3개)을 빼거나 직접 실선을 세어 보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-141-cross',
      dimensions: { width: 3, depth: 2, height: 2 },
      initialFold: 1,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: ['6개', '8개', '9개', '12개'],
    correctIndex: 2,
    explanation:
      '직육면체 겨냥도에서는 전체 모서리 12개 중 9개가 보이는 모서리(실선)로, 3개가 보이지 않는 모서리(점선)로 나타납니다.',
  },
  {
    id: 'q-gyeo-4',
    number: 20,
    category: 'gyeonyangdo',
    categoryLabel: '겨냥도',
    question:
      '직육면체의 겨냥도에서 한눈에 보이는 면과 뒤쪽에 가려 보이지 않는 면은 각각 몇 개인가요?',
    subText: '앞·위·오른쪽에서 보이는 면과 뒤·아래·왼쪽에 숨은 면을 세어 보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-141-cross',
      dimensions: { width: 3, depth: 2, height: 3 },
      initialFold: 1,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: [
      '보이는 면 2개, 보이지 않는 면 4개',
      '보이는 면 3개, 보이지 않는 면 3개',
      '보이는 면 4개, 보이지 않는 면 2개',
      '보이는 면 5개, 보이지 않는 면 1개',
    ],
    correctIndex: 1,
    explanation:
      '직육면체는 총 6개의 면으로 이루어져 있으며, 일반적인 겨냥도에서는 앞면·윗면·옆면 3개가 보이고 반대쪽 3개는 보이지 않습니다.',
  },
  {
    id: 'q-gyeo-5',
    number: 21,
    category: 'gyeonyangdo',
    categoryLabel: '겨냥도',
    question:
      '직육면체의 겨냥도에서 보이지 않는 모서리(점선) 3개가 한곳에서 만나 이루는 ‘보이지 않는 꼭짓점’은 몇 개인가요?',
    subText: '왼쪽 3D 겨냥도 안에서 점선 3개가 모이는 꼭짓점을 찾아보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-141-cross',
      dimensions: { width: 2, depth: 2, height: 2 },
      initialFold: 1,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: ['1개', '2개', '3개', '4개'],
    correctIndex: 0,
    explanation:
      '직육면체의 꼭짓점 8개 중 7개는 겉에서 보이고, 뒤쪽 아래 모퉁이에서 점선 3개가 만나는 1개의 꼭짓점만 보이지 않습니다.',
  },
  {
    id: 'q-gyeo-6',
    number: 22,
    category: 'gyeonyangdo',
    categoryLabel: '겨냥도',
    question:
      '가로 4 cm, 세로 3 cm, 높이 2 cm인 직육면체 겨냥도에서 길이가 4 cm인 모서리는 보이지 않는 모서리까지 포함해 모두 몇 개인가요?',
    subText: '가로 방향으로 서로 평행하게 놓인 모서리를 실선과 점선 모두 세어 보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-141-cross',
      dimensions: { width: 4, depth: 3, height: 2 },
      initialFold: 1,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: ['2개', '3개', '4개', '6개'],
    correctIndex: 2,
    explanation:
      '직육면체는 가로, 세로, 높이 방향으로 길이가 같은 평행한 모서리가 각각 4개씩 있습니다. 따라서 길이가 4 cm인 모서리는 4개입니다.',
  },
  {
    id: 'q-gyeo-7',
    number: 23,
    category: 'gyeonyangdo',
    categoryLabel: '겨냥도 · 전개도',
    question:
      '전개도의 점선과 겨냥도의 점선이 나타내는 뜻으로 바르게 짝지은 것은 무엇인가요?',
    subText: '전개도와 겨냥도에서 점선이 각각 어떤 선을 뜻하는지 구별해 보세요.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-231',
      dimensions: { width: 3, depth: 2, height: 2 },
      initialFold: 1,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: [
      '전개도: 잘린 모서리 / 겨냥도: 보이는 모서리',
      '전개도: 접는 선 / 겨냥도: 보이지 않는 모서리',
      '전개도: 보이지 않는 모서리 / 겨냥도: 접는 선',
      '전개도와 겨냥도 모두 잘린 모서리를 나타냄',
    ],
    correctIndex: 1,
    explanation:
      '전개도에서 점선은 ‘접는 선’을 뜻하고, 겨냥도에서 점선은 입체도형 뒤쪽에 가려 ‘보이지 않는 모서리’를 뜻합니다.',
  },
  {
    id: 'q-gyeo-8',
    number: 24,
    category: 'gyeonyangdo',
    categoryLabel: '겨냥도',
    question:
      '한 모서리의 길이가 3 cm인 정육면체의 겨냥도에서 모든 모서리(12개) 길이의 합은 몇 cm인가요?',
    subText: '정육면체는 12개 모서리의 길이가 모두 같습니다.',
    sceneType: 'net',
    sceneBlocks: [],
    guideSize: 0,
    netScene: {
      presetId: 'net-141-cross',
      dimensions: { width: 3, depth: 3, height: 3 },
      initialFold: 1,
      gyeonyangdoMode: true,
      selectedFace: null,
      showOpposite: false,
    },
    options: ['18 cm', '27 cm', '36 cm', '54 cm'],
    correctIndex: 2,
    explanation:
      '정육면체의 모서리는 모두 12개이고 한 모서리가 3 cm이므로, 모든 모서리 길이의 합은 3 × 12 = 36 cm입니다.',
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Samples a balanced random set of 10 questions (covering 개념, 전개도, 겨냥도),
// prioritizing questions that were not in the previous set when refreshing.
export function generateRandomQuizSet(
  count = 10,
  previousIds: string[] = [],
): QuizQuestion[] {
  const prevSet = new Set(previousIds);
  const pickFromPool = (pool: QuizQuestion[], n: number): QuizQuestion[] => {
    const fresh = shuffleArray(pool.filter((q) => !prevSet.has(q.id)));
    const seen = shuffleArray(pool.filter((q) => prevSet.has(q.id)));
    return [...fresh, ...seen].slice(0, n);
  };

  const conceptPool = QUIZ_BANK.filter((q) => q.category === 'concept');
  const netPool = QUIZ_BANK.filter((q) => q.category === 'net');
  const gyeoPool = QUIZ_BANK.filter((q) => q.category === 'gyeonyangdo');

  const picked: QuizQuestion[] = [
    ...pickFromPool(conceptPool, 3),
    ...pickFromPool(netPool, 3),
    ...pickFromPool(gyeoPool, 3),
  ];

  const pickedIds = new Set(picked.map((q) => q.id));
  const remainingPool = QUIZ_BANK.filter((q) => !pickedIds.has(q.id));
  const extraNeeded = Math.max(0, count - picked.length);
  if (extraNeeded > 0) {
    picked.push(...pickFromPool(remainingPool, extraNeeded));
  }

  return shuffleArray(picked)
    .slice(0, count)
    .map((q, idx) => ({
      ...q,
      number: idx + 1,
    }));
}

export const QUIZ_QUESTIONS: QuizQuestion[] = generateRandomQuizSet(10);
