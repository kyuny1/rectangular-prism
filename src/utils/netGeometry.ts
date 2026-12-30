import type {
  BoxFaceSlot,
  CubeNetPreset,
  CustomNetNode,
  FaceId,
  FaceLabelMap,
  NetDimensions,
  NetDirection,
  NetFaceNode,
  NetPlacementCandidate,
} from '../types/cube';
import { FACE_COLORS, getFaceDisplayLabel } from '../data/cubeNets';

export const ALL_FACE_IDS: FaceId[] = ['가', '나', '다', '라', '마', '바'];

export const SLOT_ROLE_LABELS: Record<BoxFaceSlot, string> = {
  bottom: '밑면',
  top: '윗면',
  front: '앞면',
  back: '뒷면',
  left: '왼쪽 면',
  right: '오른쪽 면',
};

export const OPPOSITE_SLOT: Record<BoxFaceSlot, BoxFaceSlot> = {
  bottom: 'top',
  top: 'bottom',
  front: 'back',
  back: 'front',
  left: 'right',
  right: 'left',
};

const ALL_SLOTS: BoxFaceSlot[] = [
  'bottom',
  'top',
  'front',
  'back',
  'left',
  'right',
];

const ALL_DIRS: NetDirection[] = ['north', 'south', 'east', 'west'];

const OPPOSITE_DIR: Record<NetDirection, NetDirection> = {
  north: 'south',
  south: 'north',
  east: 'west',
  west: 'east',
};

type Vec3 = [number, number, number];
interface Frame3 {
  colX: Vec3;
  colY: Vec3;
  colZ: Vec3;
}

function neg(v: Vec3): Vec3 {
  return [-v[0], -v[1], -v[2]];
}

function addScaled(base: Vec3, dir: Vec3, s: number): Vec3 {
  return [base[0] + dir[0] * s, base[1] + dir[1] * s, base[2] + dir[2] * s];
}

function rotateFrame(parent: Frame3, dir: NetDirection): Frame3 {
  if (dir === 'north') {
    return { colX: parent.colX, colY: parent.colZ, colZ: neg(parent.colY) };
  }
  if (dir === 'south') {
    return { colX: parent.colX, colY: neg(parent.colZ), colZ: parent.colY };
  }
  if (dir === 'east') {
    return { colX: parent.colY, colY: neg(parent.colX), colZ: parent.colZ };
  }
  return { colX: neg(parent.colY), colY: parent.colX, colZ: parent.colZ };
}

function outwardNormalToSlot(n: Vec3): BoxFaceSlot {
  if (n[1] === -1) return 'bottom';
  if (n[1] === 1) return 'top';
  if (n[2] === 1) return 'front';
  if (n[2] === -1) return 'back';
  if (n[0] === -1) return 'left';
  return 'right';
}

export interface ComputedNetFace {
  node: NetFaceNode;
  lx: number; // Width along face's local X axis (in cm)
  lz: number; // Height/depth along face's local Z axis (in cm)
  ln: number; // Remaining box dimension perpendicular to this face (used in preset mode)
  flatCx: number; // Center X in flat 2D net coordinates (root centered at 0,0)
  flatCz: number; // Center Z in flat 2D net coordinates (root centered at 0,0)
  center3D: Vec3; // Exact folded 3D center at fold = 1 (root bottom at y = 0)
  frame: Frame3; // Exact folded 3D basis frame at fold = 1
  connected: Record<NetDirection, boolean>;
  boxSlot: BoxFaceSlot;
  stackIndex: number; // 0 for first face in slot, 1+ if overlapping another face
}

export interface EdgeMismatchDetail {
  parentId: FaceId;
  childId: FaceId;
  parentEdge: number;
  childEdge: number;
}

export interface NetAnalysisSummary {
  computedFaces: ComputedNetFace[];
  overlappingIds: FaceId[];
  mismatchedIds: FaceId[];
  edgeMismatches: EdgeMismatchDetail[];
  slotToFace: Partial<Record<BoxFaceSlot, FaceId>>;
  missingSlots: BoxFaceSlot[];
  isClosedPrism: boolean;
  resolvedDimensions: NetDimensions | null;
}

export function computeNetLayout(
  preset: CubeNetPreset,
  dims: NetDimensions,
): ComputedNetFace[] {
  return analyzeNetLayout(preset, dims).computedFaces;
}

// Computes exact flat 2D positions, folded 3D positions & orientations, edge-length checks,
// slot overlaps, and closed rectangular-prism validity for both preset and individually-sized nets.
export function analyzeNetLayout(
  preset: CubeNetPreset,
  dims: NetDimensions,
): NetAnalysisSummary {
  const result = new Map<FaceId, ComputedNetFace>();

  const connectedMap = new Map<FaceId, Record<NetDirection, boolean>>();
  for (const f of preset.faces) {
    connectedMap.set(f.id, {
      north: false,
      south: false,
      east: false,
      west: false,
    });
  }
  for (const f of preset.faces) {
    if (f.parentId && f.attachDir) {
      const parentEdges = connectedMap.get(f.parentId);
      const childEdges = connectedMap.get(f.id);
      if (parentEdges) parentEdges[f.attachDir] = true;
      if (childEdges) childEdges[OPPOSITE_DIR[f.attachDir]] = true;
    }
  }

  const root = preset.faces.find((f) => f.parentId === null);
  if (!root) {
    return {
      computedFaces: [],
      overlappingIds: [],
      mismatchedIds: [],
      edgeMismatches: [],
      slotToFace: {},
      missingSlots: [...ALL_SLOTS],
      isClosedPrism: false,
      resolvedDimensions: null,
    };
  }

  const rootFrame: Frame3 = {
    colX: [1, 0, 0],
    colY: [0, 1, 0],
    colZ: [0, 0, 1],
  };

  const slotCounts = new Map<BoxFaceSlot, FaceId[]>();
  const recordSlot = (slot: BoxFaceSlot, id: FaceId): number => {
    const list = slotCounts.get(slot) ?? [];
    const idx = list.length;
    list.push(id);
    slotCounts.set(slot, list);
    return idx;
  };

  const rootLx = root.customLx ?? dims.width;
  const rootLz = root.customLz ?? dims.depth;
  const rootSlot = outwardNormalToSlot(neg(rootFrame.colY));

  result.set(root.id, {
    node: root,
    lx: rootLx,
    lz: rootLz,
    ln: dims.height,
    flatCx: 0,
    flatCz: 0,
    center3D: [0, 0, 0],
    frame: rootFrame,
    connected: connectedMap.get(root.id)!,
    boxSlot: rootSlot,
    stackIndex: recordSlot(rootSlot, root.id),
  });

  const edgeMismatches: EdgeMismatchDetail[] = [];
  const mismatchedSet = new Set<FaceId>();

  const queue: FaceId[] = [root.id];
  while (queue.length > 0) {
    const parentId = queue.shift()!;
    const parent = result.get(parentId)!;

    for (const childNode of preset.faces) {
      if (childNode.parentId !== parentId || !childNode.attachDir) continue;
      const dir = childNode.attachDir;

      const hasCustomSize =
        childNode.customLx !== undefined && childNode.customLz !== undefined;

      let lx: number;
      let lz: number;
      let ln: number;

      if (hasCustomSize) {
        lx = childNode.customLx!;
        lz = childNode.customLz!;
        ln = parent.ln;
      } else if (dir === 'north' || dir === 'south') {
        lx = parent.lx;
        lz = parent.ln;
        ln = parent.lz;
      } else {
        lx = parent.ln;
        lz = parent.lz;
        ln = parent.lx;
      }

      // Check shared crease length between parent and child
      if (dir === 'north' || dir === 'south') {
        if (Math.abs(lx - parent.lx) > 0.01) {
          edgeMismatches.push({
            parentId,
            childId: childNode.id,
            parentEdge: parent.lx,
            childEdge: lx,
          });
          mismatchedSet.add(childNode.id);
        }
      } else if (Math.abs(lz - parent.lz) > 0.01) {
        edgeMismatches.push({
          parentId,
          childId: childNode.id,
          parentEdge: parent.lz,
          childEdge: lz,
        });
        mismatchedSet.add(childNode.id);
      }

      let flatCx = parent.flatCx;
      let flatCz = parent.flatCz;
      let hingePt: Vec3;
      const childFrame = rotateFrame(parent.frame, dir);
      let center3D: Vec3;

      if (dir === 'north') {
        flatCz = parent.flatCz - (parent.lz / 2 + lz / 2);
        hingePt = addScaled(parent.center3D, parent.frame.colZ, -parent.lz / 2);
        center3D = addScaled(hingePt, childFrame.colZ, -lz / 2);
      } else if (dir === 'south') {
        flatCz = parent.flatCz + (parent.lz / 2 + lz / 2);
        hingePt = addScaled(parent.center3D, parent.frame.colZ, parent.lz / 2);
        center3D = addScaled(hingePt, childFrame.colZ, lz / 2);
      } else if (dir === 'east') {
        flatCx = parent.flatCx + (parent.lx / 2 + lx / 2);
        hingePt = addScaled(parent.center3D, parent.frame.colX, parent.lx / 2);
        center3D = addScaled(hingePt, childFrame.colX, lx / 2);
      } else {
        flatCx = parent.flatCx - (parent.lx / 2 + lx / 2);
        hingePt = addScaled(parent.center3D, parent.frame.colX, -parent.lx / 2);
        center3D = addScaled(hingePt, childFrame.colX, -lx / 2);
      }

      const slot = outwardNormalToSlot(neg(childFrame.colY));

      result.set(childNode.id, {
        node: childNode,
        lx,
        lz,
        ln,
        flatCx,
        flatCz,
        center3D,
        frame: childFrame,
        connected: connectedMap.get(childNode.id)!,
        boxSlot: slot,
        stackIndex: recordSlot(slot, childNode.id),
      });
      queue.push(childNode.id);
    }
  }

  const overlappingIds: FaceId[] = [];
  const slotToFace: Partial<Record<BoxFaceSlot, FaceId>> = {};
  for (const [slot, ids] of slotCounts.entries()) {
    slotToFace[slot] = ids[0];
    if (ids.length > 1) {
      overlappingIds.push(...ids);
    }
  }
  const missingSlots = ALL_SLOTS.filter((s) => !slotCounts.has(s));

  const computedFaces = preset.faces
    .map((f) => result.get(f.id))
    .filter((item): item is ComputedNetFace => Boolean(item));

  // Verify exact 3D box closure (all 6 faces meet tightly with zero gaps or overhangs)
  let isClosedPrism = false;
  let resolvedDimensions: NetDimensions | null = null;

  if (
    computedFaces.length === 6 &&
    overlappingIds.length === 0 &&
    missingSlots.length === 0
  ) {
    const bottomFace = computedFaces.find((f) => f.boxSlot === 'bottom')!;
    const sideCandidates = computedFaces.filter(
      (f) =>
        f.boxSlot === 'front' ||
        f.boxSlot === 'back' ||
        f.boxSlot === 'left' ||
        f.boxSlot === 'right',
    );
    const W = bottomFace.lx;
    const D = bottomFace.lz;
    const firstSide = sideCandidates[0];
    const H = firstSide
      ? Math.abs(firstSide.frame.colX[1]) * firstSide.lx +
        Math.abs(firstSide.frame.colZ[1]) * firstSide.lz
      : 0;

    const expectedBySlot: Record<
      BoxFaceSlot,
      { span: Vec3; center: Vec3 }
    > = {
      bottom: { span: [W, 0, D], center: [0, 0, 0] },
      top: { span: [W, 0, D], center: [0, H, 0] },
      front: { span: [W, H, 0], center: [0, H / 2, D / 2] },
      back: { span: [W, H, 0], center: [0, H / 2, -D / 2] },
      left: { span: [0, H, D], center: [-W / 2, H / 2, 0] },
      right: { span: [0, H, D], center: [W / 2, H / 2, 0] },
    };

    const eps = 0.02;
    let allFit = H > 0.1;

    for (const f of computedFaces) {
      const actX =
        Math.abs(f.frame.colX[0]) * f.lx + Math.abs(f.frame.colZ[0]) * f.lz;
      const actY =
        Math.abs(f.frame.colX[1]) * f.lx + Math.abs(f.frame.colZ[1]) * f.lz;
      const actZ =
        Math.abs(f.frame.colX[2]) * f.lx + Math.abs(f.frame.colZ[2]) * f.lz;

      const exp = expectedBySlot[f.boxSlot];
      const spanOk =
        Math.abs(actX - exp.span[0]) < eps &&
        Math.abs(actY - exp.span[1]) < eps &&
        Math.abs(actZ - exp.span[2]) < eps;
      const centerOk =
        Math.abs(f.center3D[0] - exp.center[0]) < eps &&
        Math.abs(f.center3D[1] - exp.center[1]) < eps &&
        Math.abs(f.center3D[2] - exp.center[2]) < eps;

      if (!spanOk || !centerOk) {
        allFit = false;
        mismatchedSet.add(f.node.id);
      }
    }

    if (allFit && edgeMismatches.length === 0) {
      isClosedPrism = true;
      resolvedDimensions = { width: W, depth: D, height: H };
    }
  }

  return {
    computedFaces,
    overlappingIds,
    mismatchedIds: Array.from(mismatchedSet),
    edgeMismatches,
    slotToFace,
    missingSlots,
    isClosedPrism,
    resolvedDimensions,
  };
}

// Evaluates a student's individually-sized custom net (0..6 faces) without forcing a prism.
export function buildEvaluatedCustomNet(
  rawNodes: CustomNetNode[],
  faceLabels?: FaceLabelMap,
): {
  preset: CubeNetPreset;
  resolvedDimensions: NetDimensions | null;
  mismatchedIds: FaceId[];
  overlappingIds: FaceId[];
} {
  const lbl = (id: FaceId) => getFaceDisplayLabel(faceLabels, id);
  const provisionalFaces: NetFaceNode[] = rawNodes.map((n, idx) => ({
    id: n.id,
    roleLabel: idx === 0 ? '밑면' : '면',
    col: 0,
    row: 0,
    parentId: n.parentId,
    attachDir: n.attachDir,
    oppositeId: null,
    colorHex: FACE_COLORS[n.id],
    customLx: n.lx,
    customLz: n.lz,
  }));

  const fallbackDims: NetDimensions = {
    width: rawNodes[0]?.lx ?? 2,
    depth: rawNodes[0]?.lz ?? 2,
    height: 2,
  };

  const provisionalPreset: CubeNetPreset = {
    id: 'custom-user-net',
    label: '내가 만든 전개도',
    patternTag: `${rawNodes.length}/6면`,
    isValid: false,
    summary: '',
    faces: provisionalFaces,
  };

  const analysis = analyzeNetLayout(provisionalPreset, fallbackDims);
  const slotGroups = new Map<BoxFaceSlot, FaceId[]>();
  const faceToSlot = new Map<FaceId, BoxFaceSlot>();
  for (const cf of analysis.computedFaces) {
    faceToSlot.set(cf.node.id, cf.boxSlot);
    const arr = slotGroups.get(cf.boxSlot) ?? [];
    arr.push(cf.node.id);
    slotGroups.set(cf.boxSlot, arr);
  }

  const finalFaces: NetFaceNode[] = rawNodes.map((n) => {
    const slot = faceToSlot.get(n.id);
    const sameSlotIds = slot ? slotGroups.get(slot) ?? [] : [];
    const isOverlapping = sameSlotIds.length > 1;
    let oppositeId: FaceId | null = null;
    if (slot && !isOverlapping && analysis.isClosedPrism) {
      const oppSlot = OPPOSITE_SLOT[slot];
      const oppIds = slotGroups.get(oppSlot) ?? [];
      if (oppIds.length === 1) {
        oppositeId = oppIds[0];
      }
    }

    return {
      id: n.id,
      roleLabel: isOverlapping
        ? '겹치는 면'
        : slot
          ? SLOT_ROLE_LABELS[slot]
          : '면',
      col: 0,
      row: 0,
      parentId: n.parentId,
      attachDir: n.attachDir,
      oppositeId,
      colorHex: FACE_COLORS[n.id],
      customLx: n.lx,
      customLz: n.lz,
    };
  });

  const resolved = analysis.resolvedDimensions;
  const isCube =
    resolved !== null &&
    resolved.width === resolved.depth &&
    resolved.depth === resolved.height;
  const shapeName = isCube ? '정육면체' : '직육면체';

  let overlapWarning: string | undefined;
  if (analysis.overlappingIds.length > 0) {
    const overlapPairs: string[] = [];
    for (const [slot, ids] of slotGroups.entries()) {
      if (ids.length > 1) {
        overlapPairs.push(
          `${ids.map((id) => `'${lbl(id)}'`).join('·')} 면(${SLOT_ROLE_LABELS[slot]})`,
        );
      }
    }
    const missingText =
      analysis.missingSlots.length > 0
        ? ` ${analysis.missingSlots.map((s) => SLOT_ROLE_LABELS[s]).join(', ')}이 비어서`
        : '';
    overlapWarning = `접으면 ${overlapPairs.join(', ')}이 서로 겹치고,${missingText} 직육면체가 되지 않아요! 겹치는 면을 지우고 다른 위치에 붙여 보세요.`;
  } else if (analysis.edgeMismatches.length > 0) {
    const first = analysis.edgeMismatches[0];
    overlapWarning = `‘${lbl(first.parentId)}’ 면과 ‘${lbl(first.childId)}’ 면이 맞닿는 모서리의 길이가 달라요! (${first.parentEdge} cm ≠ ${first.childEdge} cm) 각 면의 가로·세로를 다시 맞춰 보세요.`;
  } else if (rawNodes.length === 6 && !analysis.isClosedPrism) {
    const badList = analysis.mismatchedIds.map((id) => `'${lbl(id)}'`).join(', ');
    overlapWarning = `${badList ? `${badList} 면의 크기가 ` : '면들의 크기가 '}마주 보는 면과 맞지 않아 빈틈이나 어긋남이 생겨요! 마주 보는 두 면의 가로·세로가 같은지 확인해 보세요.`;
  }

  let summary: string;
  if (rawNodes.length === 0) {
    summary = `평면이 비어 있어요. 붙일 면의 가로·세로를 정한 뒤 + 칸을 눌러 첫 번째 면(${lbl('가')})부터 만들어 보세요.`;
  } else if (rawNodes.length < 6) {
    summary = `6개 중 ${rawNodes.length}개의 면을 붙였어요. 각 면의 가로·세로를 직접 정해 나머지 ${6 - rawNodes.length}개 면을 이어 붙여 보세요.`;
  } else if (analysis.isClosedPrism && resolved) {
    summary = `완벽해요! 6개 면의 크기와 위치가 모두 맞아떨어져 ${resolved.width}×${resolved.depth}×${resolved.height} cm ${shapeName}가 완성돼요!`;
  } else {
    summary =
      '6개의 면을 모두 붙였어요. 접어서 직육면체가 되는지 확인해 보세요!';
  }

  return {
    preset: {
      id: 'custom-user-net',
      label: '내가 만든 전개도',
      patternTag:
        rawNodes.length < 6
          ? `${rawNodes.length}/6면 제작 중`
          : analysis.isClosedPrism
            ? `${shapeName} 완성!`
            : '크기·위치 확인 필요',
      isValid: analysis.isClosedPrism,
      summary,
      overlapWarning,
      faces: finalFaces,
    },
    resolvedDimensions: resolved,
    mismatchedIds: analysis.mismatchedIds,
    overlappingIds: analysis.overlappingIds,
  };
}

// Computes non-overlapping '+' placement slots using the STUDENT'S chosen new face size (newLx x newLz).
export function computePlacementCandidates(
  computedFaces: ComputedNetFace[],
  newFaceSize: { lx: number; lz: number },
): NetPlacementCandidate[] {
  if (computedFaces.length >= 6) return [];

  const usedIds = new Set(computedFaces.map((f) => f.node.id));
  const nextFaceId = ALL_FACE_IDS.find((id) => !usedIds.has(id));
  if (!nextFaceId) return [];

  const { lx, lz } = newFaceSize;

  if (computedFaces.length === 0) {
    return [
      {
        key: 'root:0:0',
        parentId: null,
        attachDir: null,
        lx,
        lz,
        flatCx: 0,
        flatCz: 0,
        nextFaceId,
      },
    ];
  }

  const eps = 0.05;
  const overlapsAnyPlaced = (
    cx: number,
    cz: number,
    w: number,
    h: number,
  ): boolean => {
    const minX = cx - w / 2 + eps;
    const maxX = cx + w / 2 - eps;
    const minZ = cz - h / 2 + eps;
    const maxZ = cz + h / 2 - eps;
    for (const f of computedFaces) {
      const fMinX = f.flatCx - f.lx / 2;
      const fMaxX = f.flatCx + f.lx / 2;
      const fMinZ = f.flatCz - f.lz / 2;
      const fMaxZ = f.flatCz + f.lz / 2;
      if (minX < fMaxX && maxX > fMinX && minZ < fMaxZ && maxZ > fMinZ) {
        return true;
      }
    }
    return false;
  };

  const candidates: NetPlacementCandidate[] = [];
  const seenCenters = new Set<string>();

  for (const parent of computedFaces) {
    for (const dir of ALL_DIRS) {
      if (parent.connected[dir]) continue;

      let flatCx = parent.flatCx;
      let flatCz = parent.flatCz;

      if (dir === 'north' || dir === 'south') {
        const sign = dir === 'north' ? -1 : 1;
        flatCz = parent.flatCz + sign * (parent.lz / 2 + lz / 2);
      } else {
        const sign = dir === 'east' ? 1 : -1;
        flatCx = parent.flatCx + sign * (parent.lx / 2 + lx / 2);
      }

      if (overlapsAnyPlaced(flatCx, flatCz, lx, lz)) continue;

      const centerKey = `${Math.round(flatCx * 20)}:${Math.round(flatCz * 20)}`;
      if (seenCenters.has(centerKey)) continue;
      seenCenters.add(centerKey);

      candidates.push({
        key: `${parent.node.id}:${dir}`,
        parentId: parent.node.id,
        attachDir: dir,
        lx,
        lz,
        flatCx,
        flatCz,
        nextFaceId,
      });
    }
  }

  return candidates;
}

export function removeFaceFromCustomNet(
  nodes: CustomNetNode[],
  faceId: FaceId,
): CustomNetNode[] {
  if (nodes.length === 0) return [];
  if (nodes.length === 1 && nodes[0].id === faceId) return [];

  const toRemove = new Set<FaceId>([faceId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const n of nodes) {
      if (n.parentId && toRemove.has(n.parentId) && !toRemove.has(n.id)) {
        toRemove.add(n.id);
        changed = true;
      }
    }
  }
  return nodes.filter((n) => !toRemove.has(n.id));
}

export function presetToCustomNodes(
  preset: CubeNetPreset,
  dims: NetDimensions,
): CustomNetNode[] {
  const computed = computeNetLayout(preset, dims);
  return computed.map((c) => ({
    id: c.node.id,
    parentId: c.node.parentId,
    attachDir: c.node.attachDir,
    lx: c.lx,
    lz: c.lz,
  }));
}
