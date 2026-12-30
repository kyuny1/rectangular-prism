import type { StructureAnalysis, VoxelCoord, VoxelKey } from '../types/cube';

export const GRID_SIZE = 10; // 10x10x10 workspace (up to 10cm x 10cm x 10cm)

export function toVoxelKey(x: number, y: number, z: number): VoxelKey {
  return `${x},${y},${z}`;
}

export function parseVoxelKey(key: VoxelKey): VoxelCoord {
  const [x, y, z] = key.split(',').map(Number);
  return { x, y, z };
}

export function isWithinBounds(x: number, y: number, z: number): boolean {
  return (
    x >= 0 &&
    x < GRID_SIZE &&
    y >= 0 &&
    y < GRID_SIZE &&
    z >= 0 &&
    z < GRID_SIZE
  );
}

export function makeBoxBlocks(
  width: number,
  height: number,
  depth: number,
  offsetX = 0,
  offsetZ = 0,
): VoxelCoord[] {
  const blocks: VoxelCoord[] = [];
  for (let y = 0; y < height; y++) {
    for (let z = 0; z < depth; z++) {
      for (let x = 0; x < width; x++) {
        if (isWithinBounds(x + offsetX, y, z + offsetZ)) {
          blocks.push({ x: x + offsetX, y, z: z + offsetZ });
        }
      }
    }
  }
  return blocks;
}

export function dedupeBlocks(blocks: VoxelCoord[]): VoxelCoord[] {
  const map = new Map<VoxelKey, VoxelCoord>();
  for (const b of blocks) {
    if (isWithinBounds(b.x, b.y, b.z)) {
      map.set(toVoxelKey(b.x, b.y, b.z), b);
    }
  }
  return Array.from(map.values());
}

export function analyzeStructure(blocks: VoxelCoord[]): StructureAnalysis {
  const topDownMap: number[][] = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => 0),
  );
  const layerCounts: number[] = Array.from({ length: GRID_SIZE }, () => 0);

  if (blocks.length === 0) {
    return {
      count: 0,
      width: 0,
      depth: 0,
      height: 0,
      minX: 0,
      maxX: 0,
      minY: 0,
      maxY: 0,
      minZ: 0,
      maxZ: 0,
      isSolidBox: false,
      isCube: false,
      isRectangularPrism: false,
      cubeSize: null,
      smallestEnclosingCubeSize: 1,
      missingForSmallestCube: 1,
      layerCounts,
      topDownMap,
      hasFloatingBlocks: false,
      status: 'empty',
      statusLabel: '쌓기나무를 놓아 보세요',
      explanation: '바닥판을 클릭하면 한 모서리가 1 cm인 쌓기나무를 쌓을 수 있어요.',
    };
  }

  const keySet = new Set<VoxelKey>();
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const b of blocks) {
    keySet.add(toVoxelKey(b.x, b.y, b.z));
    if (b.x < minX) minX = b.x;
    if (b.x > maxX) maxX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.y > maxY) maxY = b.y;
    if (b.z < minZ) minZ = b.z;
    if (b.z > maxZ) maxZ = b.z;
    if (b.y >= 0 && b.y < GRID_SIZE) layerCounts[b.y]++;
    if (b.z >= 0 && b.z < GRID_SIZE && b.x >= 0 && b.x < GRID_SIZE) {
      topDownMap[b.z][b.x]++;
    }
  }

  // Check if any block is floating (y > 0 without support below)
  let hasFloatingBlocks = false;
  for (const b of blocks) {
    if (b.y > 0 && !keySet.has(toVoxelKey(b.x, b.y - 1, b.z))) {
      hasFloatingBlocks = true;
      break;
    }
  }

  const width = maxX - minX + 1;
  const height = maxY - minY + 1;
  const depth = maxZ - minZ + 1;
  const expectedBoxCount = width * height * depth;
  const isSolidBox = blocks.length === expectedBoxCount && minY === 0;
  const isCube = isSolidBox && width === depth && depth === height;
  const isRectangularPrism = isSolidBox && !isCube;

  const maxDim = Math.max(width, depth, height);
  const smallestEnclosingCubeSize = Math.min(GRID_SIZE, Math.max(1, maxDim));
  const totalForEnclosingCube =
    smallestEnclosingCubeSize *
    smallestEnclosingCubeSize *
    smallestEnclosingCubeSize;
  const missingForSmallestCube = Math.max(0, totalForEnclosingCube - blocks.length);

  if (isCube) {
    return {
      count: blocks.length,
      width,
      depth,
      height,
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      isSolidBox,
      isCube,
      isRectangularPrism,
      cubeSize: width,
      smallestEnclosingCubeSize: width,
      missingForSmallestCube: 0,
      layerCounts,
      topDownMap,
      hasFloatingBlocks,
      status: 'cube',
      statusLabel: `한 모서리가 ${width} cm인 정육면체 완성`,
      explanation: `가로 ${width}개 × 세로 ${depth}개 × 높이 ${height}층 = ${blocks.length}개! 모든 면이 합동인 정사각형이고, 12개 모서리의 길이가 모두 ${width} cm로 같아요.`,
    };
  }

  if (isRectangularPrism) {
    return {
      count: blocks.length,
      width,
      depth,
      height,
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      isSolidBox,
      isCube,
      isRectangularPrism,
      cubeSize: null,
      smallestEnclosingCubeSize,
      missingForSmallestCube,
      layerCounts,
      topDownMap,
      hasFloatingBlocks,
      status: 'prism',
      statusLabel: '직육면체 모양이에요',
      explanation: `가로 ${width} cm, 세로 ${depth} cm, 높이 ${height} cm로 모서리의 길이가 달라요. 정육면체가 되려면 가로, 세로, 높이가 모두 같아야 해요.`,
    };
  }

  const floatingNote = hasFloatingBlocks
    ? ' 공중에 떠 있는 쌓기나무가 있어요.'
    : '';
  return {
    count: blocks.length,
    width,
    depth,
    height,
    minX,
    maxX,
    minY,
    maxY,
    minZ,
    maxZ,
    isSolidBox,
    isCube,
    isRectangularPrism,
    cubeSize: null,
    smallestEnclosingCubeSize,
    missingForSmallestCube,
    layerCounts,
    topDownMap,
    hasFloatingBlocks,
    status: 'incomplete',
    statusLabel: '빈 곳이 있어요',
    explanation: `한 모서리가 ${smallestEnclosingCubeSize} cm인 정육면체(${totalForEnclosingCube}개)가 되려면 쌓기나무 ${missingForSmallestCube}개가 더 필요해요.${floatingNote}`,
  };
}
