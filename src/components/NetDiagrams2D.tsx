import React, { useMemo } from 'react';
import type {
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
import { analyzeNetLayout } from '../utils/netGeometry';

interface NetDiagrams2DProps {
  preset: CubeNetPreset;
  dimensions: NetDimensions;
  faceLabels: FaceLabelMap;
  faceShowLabels?: FaceShowLabelMap;
  faceColors?: FaceColorMap;
  faceTransparent?: FaceTransparentMap;
  selectedFace: FaceId | null;
  showOpposite: boolean;
  onSelectFace: (face: FaceId | null) => void;
  isCustomNet: boolean;
  isEditingNet: boolean;
  foldProgress: number;
  candidates: NetPlacementCandidate[];
  onAddNetFace: (candidate: NetPlacementCandidate) => void;
}

export const NetDiagrams2D: React.FC<NetDiagrams2DProps> = ({
  preset,
  dimensions,
  faceLabels,
  faceShowLabels = DEFAULT_FACE_SHOW_LABELS,
  faceColors = DEFAULT_FACE_COLORS,
  faceTransparent = DEFAULT_FACE_TRANSPARENT,
  selectedFace,
  showOpposite,
  onSelectFace,
  isCustomNet,
  isEditingNet,
  foldProgress,
  candidates,
  onAddNetFace,
}) => {
  const lbl = (id: FaceId) => getFaceDisplayLabel(faceLabels, id);
  const showLbl = (id: FaceId) => faceShowLabels[id] !== false;
  const colorOf = (id: FaceId, fallback?: string) =>
    faceColors[id] ?? FACE_COLORS[id] ?? fallback ?? '#2563EB';
  const isTransp = (id: FaceId) => Boolean(faceTransparent[id]);
  const selectedNode = selectedFace
    ? preset.faces.find((f) => f.id === selectedFace) ?? null
    : null;

  const {
    computedFaces,
    overlappingIds,
    mismatchedIds,
    slotToFace,
    resolvedDimensions,
  } = useMemo(() => analyzeNetLayout(preset, dimensions), [preset, dimensions]);

  const overlappingSet = useMemo(() => new Set(overlappingIds), [overlappingIds]);
  const mismatchedSet = useMemo(() => new Set(mismatchedIds), [mismatchedIds]);

  const effectiveDims = resolvedDimensions ?? dimensions;
  const revealErrors = !isCustomNet || foldProgress >= 0.5;
  const revealGyeonyangdo = !isCustomNet || foldProgress >= 0.92;

  const netBounds = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (const f of computedFaces) {
      minX = Math.min(minX, f.flatCx - f.lx / 2);
      maxX = Math.max(maxX, f.flatCx + f.lx / 2);
      minZ = Math.min(minZ, f.flatCz - f.lz / 2);
      maxZ = Math.max(maxZ, f.flatCz + f.lz / 2);
    }
    if (isEditingNet) {
      for (const c of candidates) {
        minX = Math.min(minX, c.flatCx - c.lx / 2);
        maxX = Math.max(maxX, c.flatCx + c.lx / 2);
        minZ = Math.min(minZ, c.flatCz - c.lz / 2);
        maxZ = Math.max(maxZ, c.flatCz + c.lz / 2);
      }
    }
    if (!Number.isFinite(minX)) {
      minX = -1;
      maxX = 1;
      minZ = -1;
      maxZ = 1;
    }

    const unit = 22;
    const pad = 10;
    const w = Math.max(48, (maxX - minX) * unit + pad * 2);
    const h = Math.max(48, (maxZ - minZ) * unit + pad * 2);
    return { minX, minZ, unit, pad, w, h };
  }, [computedFaces, isEditingNet, candidates]);

  const prismProj = useMemo(() => {
    const { width: W, depth: D, height: H } = effectiveDims;
    const dx = 0.52 * D;
    const dy = 0.4 * D;
    const totalW = W + dx;
    const totalH = H + dy;

    const maxDrawW = 96;
    const maxDrawH = 82;
    const scale = Math.min(maxDrawW / totalW, maxDrawH / totalH);

    const wPx = W * scale;
    const hPx = H * scale;
    const dxPx = dx * scale;
    const dyPx = dy * scale;

    const offsetX = (156 - (wPx + dxPx)) / 2 + 4;
    const offsetY = (134 - (hPx + dyPx)) / 2 - 4;

    const fTL = { x: offsetX, y: offsetY + dyPx };
    const fTR = { x: offsetX + wPx, y: offsetY + dyPx };
    const fBR = { x: offsetX + wPx, y: offsetY + dyPx + hPx };
    const fBL = { x: offsetX, y: offsetY + dyPx + hPx };

    const bTL = { x: fTL.x + dxPx, y: fTL.y - dyPx };
    const bTR = { x: fTR.x + dxPx, y: fTR.y - dyPx };
    const bBR = { x: fBR.x + dxPx, y: fBR.y - dyPx };
    const bBL = { x: fBL.x + dxPx, y: fBL.y - dyPx };

    const pts = (list: Array<{ x: number; y: number }>) =>
      list.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    return { fTL, fTR, fBR, fBL, bTL, bTR, bBR, bBL, pts };
  }, [effectiveDims]);

  const isHighlightedFace = (faceId: FaceId): boolean => {
    if (!selectedFace) return true;
    if (selectedFace === faceId) return true;
    if (!isEditingNet && showOpposite && selectedNode?.oppositeId === faceId)
      return true;
    return false;
  };

  const getFill = (faceId: FaceId, fallback: string): string => {
    if (revealErrors && overlappingSet.has(faceId)) {
      return '#EF4444';
    }
    return colorOf(faceId, fallback);
  };

  const getOpacity = (faceId: FaceId): number => {
    if (isTransp(faceId)) return 0.18;
    if (isEditingNet || !selectedFace) return 0.96;
    return isHighlightedFace(faceId) ? 1 : 0.28;
  };

  const getTextColor = (faceId: FaceId): string => {
    if (revealErrors && overlappingSet.has(faceId)) {
      return isTransp(faceId) ? '#991B1B' : '#FFFFFF';
    }
    if (isTransp(faceId)) {
      return '#0F172A';
    }
    if (!isEditingNet && selectedFace && !isHighlightedFace(faceId)) {
      return '#334155';
    }
    return getContrastTextColor(colorOf(faceId));
  };

  const getCreaseStroke = (faceId: FaceId, fallback: string): string => {
    if (isTransp(faceId)) return '#475569';
    const fill = getFill(faceId, fallback);
    return getContrastTextColor(fill) === '#0F172A' ? '#475569' : '#FFFFFF';
  };

  const toggleFace = (id: FaceId) => {
    onSelectFace(selectedFace === id ? null : id);
  };

  const bottomId = slotToFace.bottom;
  const backId = slotToFace.back;
  const leftId = slotToFace.left;
  const topId = slotToFace.top;
  const frontId = slotToFace.front;
  const rightId = slotToFace.right;

  const isFaceFocused = (id: FaceId | undefined): boolean => {
    if (!id || !selectedFace) return false;
    return (
      selectedFace === id || (showOpposite && selectedNode?.oppositeId === id)
    );
  };

  const isHiddenFaceFocused =
    isFaceFocused(bottomId) || isFaceFocused(backId) || isFaceFocused(leftId);

  const { fTL, fTR, fBR, fBL, bTL, bTR, bBR, bBL, pts } = prismProj;

  return (
    <div className="grid grid-cols-2 gap-3">
      {/* Left Card: Proportional 2D 전개도 */}
      <div className="flex flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xs">
        <div className="flex items-center justify-between gap-1 border-b border-sky-200 bg-sky-50 px-3 py-2">
          <span className="text-sm font-extrabold text-slate-950 whitespace-nowrap">
            전개도
          </span>
          <span className="text-xs font-bold text-sky-800 whitespace-nowrap">
            {isEditingNet ? '+ 붙여보기' : '점선=접는 선'}
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center min-h-[132px] p-2.5">
          <svg
            viewBox={`0 0 ${netBounds.w} ${netBounds.h}`}
            className="w-full max-h-[150px] h-auto overflow-visible"
            role="img"
            aria-label={`${preset.label} 2D 전개도`}
          >
            {isEditingNet &&
              candidates.map((cand) => {
                const x =
                  netBounds.pad +
                  (cand.flatCx - cand.lx / 2 - netBounds.minX) * netBounds.unit;
                const y =
                  netBounds.pad +
                  (cand.flatCz - cand.lz / 2 - netBounds.minZ) * netBounds.unit;
                const w = cand.lx * netBounds.unit;
                const h = cand.lz * netBounds.unit;
                const plusFont = Math.max(11, Math.min(16, Math.min(w, h) * 0.52));
                const nextLabel = lbl(cand.nextFaceId);

                return (
                  <g
                    key={cand.key}
                    onClick={() => onAddNetFace(cand)}
                    className="cursor-pointer"
                  >
                    <title>{`클릭하여 면 ${nextLabel} (${cand.lx}×${cand.lz} cm) 붙이기`}</title>
                    <rect
                      x={x + 1}
                      y={y + 1}
                      width={Math.max(4, w - 2)}
                      height={Math.max(4, h - 2)}
                      rx={2}
                      fill="#E0F2FE"
                      fillOpacity={0.78}
                      stroke="#0284C7"
                      strokeWidth={1.5}
                      strokeDasharray="3 2"
                    />
                    <text
                      x={x + w / 2}
                      y={y + h / 2 + plusFont * 0.34}
                      textAnchor="middle"
                      fontSize={plusFont}
                      fontWeight="700"
                      fill="#0369A1"
                    >
                      +
                    </text>
                  </g>
                );
              })}

            {computedFaces.map((f) => {
              const x =
                netBounds.pad +
                (f.flatCx - f.lx / 2 - netBounds.minX) * netBounds.unit;
              const y =
                netBounds.pad +
                (f.flatCz - f.lz / 2 - netBounds.minZ) * netBounds.unit;
              const w = f.lx * netBounds.unit;
              const h = f.lz * netBounds.unit;
              const isSel = selectedFace === f.node.id;
              const isOpp =
                !isEditingNet &&
                showOpposite &&
                selectedNode?.oppositeId === f.node.id;
              const isMis = revealErrors && mismatchedSet.has(f.node.id);
              const faceText = lbl(f.node.id);
              const baseFont = Math.max(10, Math.min(13.5, Math.min(w, h) * 0.46));
              const fontSize =
                faceText.length >= 3
                  ? baseFont * 0.68
                  : faceText.length === 2
                    ? baseFont * 0.82
                    : baseFont;

              return (
                <g
                  key={f.node.id}
                  onClick={() => toggleFace(f.node.id)}
                  className="cursor-pointer"
                >
                  <title>{`면 ${faceText} (${f.lx}cm × ${f.lz}cm)`}</title>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    fill={getFill(f.node.id, f.node.colorHex)}
                    fillOpacity={getOpacity(f.node.id)}
                  />
                  {(isSel || isOpp || isMis) && (
                    <rect
                      x={x + 2}
                      y={y + 2}
                      width={Math.max(2, w - 4)}
                      height={Math.max(2, h - 4)}
                      fill="none"
                      stroke={
                        isSel ? '#FFFFFF' : isMis ? '#F43F5E' : '#FEF08A'
                      }
                      strokeWidth={isSel ? 2.4 : 2}
                      strokeDasharray={isOpp || isMis ? '3 2' : undefined}
                    />
                  )}
                  <line
                    x1={x}
                    y1={y}
                    x2={x + w}
                    y2={y}
                    stroke={
                      f.connected.north
                        ? getCreaseStroke(f.node.id, f.node.colorHex)
                        : '#0F172A'
                    }
                    strokeWidth={f.connected.north ? 1.5 : 2}
                    strokeDasharray={f.connected.north ? '3 2.5' : undefined}
                  />
                  <line
                    x1={x}
                    y1={y + h}
                    x2={x + w}
                    y2={y + h}
                    stroke={
                      f.connected.south
                        ? getCreaseStroke(f.node.id, f.node.colorHex)
                        : '#0F172A'
                    }
                    strokeWidth={f.connected.south ? 1.5 : 2}
                    strokeDasharray={f.connected.south ? '3 2.5' : undefined}
                  />
                  <line
                    x1={x}
                    y1={y}
                    x2={x}
                    y2={y + h}
                    stroke={
                      f.connected.west
                        ? getCreaseStroke(f.node.id, f.node.colorHex)
                        : '#0F172A'
                    }
                    strokeWidth={f.connected.west ? 1.5 : 2}
                    strokeDasharray={f.connected.west ? '3 2.5' : undefined}
                  />
                  <line
                    x1={x + w}
                    y1={y}
                    x2={x + w}
                    y2={y + h}
                    stroke={
                      f.connected.east
                        ? getCreaseStroke(f.node.id, f.node.colorHex)
                        : '#0F172A'
                    }
                    strokeWidth={f.connected.east ? 1.5 : 2}
                    strokeDasharray={f.connected.east ? '3 2.5' : undefined}
                  />
                  {showLbl(f.node.id) && (
                    <text
                      x={x + w / 2}
                      y={y + h / 2 + fontSize * 0.35}
                      textAnchor="middle"
                      fontSize={fontSize}
                      fontWeight="700"
                      fill={getTextColor(f.node.id)}
                    >
                      {faceText}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
        <p className="border-t border-slate-200 bg-slate-50 px-2 py-1.5 text-center text-xs font-semibold text-slate-700">
          {isEditingNet ? '면 클릭: 크기 수정' : '잘린 모서리: 실선'}
        </p>
      </div>

      {/* Right Card: Proportional 2D 겨냥도 (revealed in custom mode ONLY after student folds to test!) */}
      <div className="flex flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xs">
        <div className="flex items-center justify-between gap-1 border-b border-indigo-200 bg-indigo-50 px-3 py-2">
          <span className="text-sm font-extrabold text-slate-950 whitespace-nowrap">
            겨냥도
          </span>
          <span className="text-xs font-bold text-indigo-800 whitespace-nowrap">
            점선=안 보임
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center min-h-[132px] p-2.5">
          {!revealGyeonyangdo ? (
            <div className="px-2 text-center text-sm leading-snug text-slate-800 font-semibold">
              <span className="font-mono-num font-extrabold text-sky-800">
                {preset.faces.length} / 6면
              </span>
              <br />
              <span className="mt-1 inline-block text-xs font-medium text-slate-700 leading-relaxed">
                직접 접어서
                <br />
                직육면체가 되는지
                <br />
                확인해 보세요
              </span>
            </div>
          ) : preset.isValid && topId && frontId && rightId ? (
            <svg
              viewBox="0 0 156 134"
              className="w-full max-h-[150px] h-auto"
              role="img"
              aria-label="2D 겨냥도"
            >
              {bottomId && (
                <polygon
                  points={pts([fBL, fBR, bBR, bBL])}
                  fill={colorOf(bottomId)}
                  fillOpacity={
                    isFaceFocused(bottomId)
                      ? isTransp(bottomId)
                        ? 0.25
                        : 0.85
                      : 0
                  }
                />
              )}
              {backId && (
                <polygon
                  points={pts([bTL, bTR, bBR, bBL])}
                  fill={colorOf(backId)}
                  fillOpacity={
                    isFaceFocused(backId)
                      ? isTransp(backId)
                        ? 0.25
                        : 0.85
                      : 0
                  }
                />
              )}
              {leftId && (
                <polygon
                  points={pts([fTL, bTL, bBL, fBL])}
                  fill={colorOf(leftId)}
                  fillOpacity={
                    isFaceFocused(leftId)
                      ? isTransp(leftId)
                        ? 0.25
                        : 0.85
                      : 0
                  }
                />
              )}

              <polygon
                points={pts([fTL, bTL, bTR, fTR])}
                fill={colorOf(topId)}
                fillOpacity={
                  isTransp(topId)
                    ? 0.16
                    : isHighlightedFace(topId)
                      ? isHiddenFaceFocused && !isFaceFocused(topId)
                        ? 0.35
                        : 0.92
                      : 0.22
                }
                onClick={() => toggleFace(topId)}
                className="cursor-pointer"
              />
              <polygon
                points={pts([fTL, fTR, fBR, fBL])}
                fill={colorOf(frontId)}
                fillOpacity={
                  isTransp(frontId)
                    ? 0.16
                    : isHighlightedFace(frontId)
                      ? isHiddenFaceFocused && !isFaceFocused(frontId)
                        ? 0.35
                        : 0.92
                      : 0.22
                }
                onClick={() => toggleFace(frontId)}
                className="cursor-pointer"
              />
              <polygon
                points={pts([fTR, bTR, bBR, fBR])}
                fill={colorOf(rightId)}
                fillOpacity={
                  isTransp(rightId)
                    ? 0.16
                    : isHighlightedFace(rightId)
                      ? isHiddenFaceFocused && !isFaceFocused(rightId)
                        ? 0.35
                        : 0.92
                      : 0.22
                }
                onClick={() => toggleFace(rightId)}
                className="cursor-pointer"
              />

              {/* 3 Hidden edges = dashed lines (점선) */}
              <g
                stroke="#0F172A"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                opacity="0.72"
              >
                <line x1={bTL.x} y1={bTL.y} x2={bBL.x} y2={bBL.y} />
                <line x1={bBL.x} y1={bBL.y} x2={bBR.x} y2={bBR.y} />
                <line x1={bBL.x} y1={bBL.y} x2={fBL.x} y2={fBL.y} />
              </g>

              {/* 9 Visible edges = solid dark lines (실선) */}
              <g stroke="#0F172A" strokeWidth="2.1" strokeLinejoin="round">
                <polygon points={pts([fTL, fTR, fBR, fBL])} fill="none" />
                <polyline
                  points={pts([fTL, bTL, bTR, bBR, fBR])}
                  fill="none"
                />
                <line x1={fTR.x} y1={fTR.y} x2={bTR.x} y2={bTR.y} />
              </g>

              {showLbl(topId) && (
                <text
                  x={(fTL.x + bTR.x) / 2}
                  y={(fTL.y + bTR.y) / 2 + 3.5}
                  textAnchor="middle"
                  fontSize={
                    lbl(topId).length >= 3
                      ? '8.5'
                      : lbl(topId).length === 2
                        ? '9.5'
                        : '11'
                  }
                  fontWeight="700"
                  fill={getTextColor(topId)}
                  className="pointer-events-none"
                >
                  {lbl(topId)}
                </text>
              )}
              {showLbl(frontId) && (
                <text
                  x={(fTL.x + fBR.x) / 2}
                  y={(fTL.y + fBR.y) / 2 + 4}
                  textAnchor="middle"
                  fontSize={
                    lbl(frontId).length >= 3
                      ? '9'
                      : lbl(frontId).length === 2
                        ? '10.5'
                        : '12'
                  }
                  fontWeight="700"
                  fill={getTextColor(frontId)}
                  className="pointer-events-none"
                >
                  {lbl(frontId)}
                </text>
              )}
              {showLbl(rightId) && (
                <text
                  x={(fTR.x + bBR.x) / 2}
                  y={(fTR.y + bBR.y) / 2 + 3.5}
                  textAnchor="middle"
                  fontSize={
                    lbl(rightId).length >= 3
                      ? '8.5'
                      : lbl(rightId).length === 2
                        ? '9.5'
                        : '11'
                  }
                  fontWeight="700"
                  fill={getTextColor(rightId)}
                  className="pointer-events-none"
                >
                  {lbl(rightId)}
                </text>
              )}

              <text
                x={(fBL.x + fBR.x) / 2}
                y={fBL.y + 13}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="#1D4ED8"
              >
                {effectiveDims.width}cm
              </text>
              <text
                x={(fBR.x + bBR.x) / 2 + 12}
                y={(fBR.y + bBR.y) / 2 + 9}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="#047857"
              >
                {effectiveDims.depth}cm
              </text>
              <text
                x={fTL.x - 13}
                y={(fTL.y + fBL.y) / 2 + 3}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="#BE123C"
              >
                {effectiveDims.height}cm
              </text>
            </svg>
          ) : (
            <div className="px-2 text-center text-xs leading-relaxed text-rose-800 font-bold">
              크기나 위치가 맞지 않아
              <br />
              입체 겨냥도를
              <br />
              완성할 수 없어요
            </div>
          )}
        </div>
        <p className="border-t border-slate-200 bg-slate-50 px-2 py-1.5 text-center text-xs font-semibold text-slate-700">
          보이는 모서리: 실선
        </p>
      </div>
    </div>
  );
};
