import type {
  CubeNetPreset,
  FaceColorMap,
  FaceId,
  FaceLabelMap,
  FaceShowLabelMap,
  FaceTransparentMap,
} from '../types/cube';

// 6 unmistakably distinct, high-contrast classroom colors for faces 가~바
export const FACE_COLORS: FaceColorMap = {
  가: '#2563EB', // 밑면 — 선명한 파랑
  바: '#0891B2', // 윗면 — 선명한 청록 (가와 마주 보는 면)
  나: '#F97316', // 뒷면 — 선명한 주황
  마: '#FACC15', // 앞면 — 선명한 노랑 (나와 마주 보는 면)
  다: '#10B981', // 왼쪽 면 — 선명한 초록
  라: '#8B5CF6', // 오른쪽 면 — 선명한 보라 (다와 마주 보는 면)
};

export const FACE_TEXT_COLORS: Record<FaceId, string> = {
  가: '#FFFFFF',
  바: '#FFFFFF',
  나: '#FFFFFF',
  마: '#0F172A',
  다: '#FFFFFF',
  라: '#FFFFFF',
};

export const FACE_ROLES: Record<FaceId, string> = {
  가: '밑면',
  바: '윗면',
  나: '뒷면',
  마: '앞면',
  다: '왼쪽 면',
  라: '오른쪽 면',
};

export const DEFAULT_FACE_LABELS: FaceLabelMap = {
  가: '가',
  나: '나',
  다: '다',
  라: '라',
  마: '마',
  바: '바',
};

export const DEFAULT_FACE_SHOW_LABELS: FaceShowLabelMap = {
  가: true,
  나: true,
  다: true,
  라: true,
  마: true,
  바: true,
};

export const DEFAULT_FACE_COLORS: FaceColorMap = { ...FACE_COLORS };

export const DEFAULT_FACE_TRANSPARENT: FaceTransparentMap = {
  가: false,
  나: false,
  다: false,
  라: false,
  마: false,
  바: false,
};

export const FACE_COLOR_PALETTE: { hex: string; name: string }[] = [
  { hex: '#2563EB', name: '파랑' },
  { hex: '#0891B2', name: '청록' },
  { hex: '#F97316', name: '주황' },
  { hex: '#FACC15', name: '노랑' },
  { hex: '#10B981', name: '초록' },
  { hex: '#8B5CF6', name: '보라' },
  { hex: '#EF4444', name: '빨강' },
  { hex: '#EC4899', name: '분홍' },
  { hex: '#FFFFFF', name: '흰색' },
];

export function getContrastTextColor(hex: string): '#0F172A' | '#FFFFFF' {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return '#FFFFFF';
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#FFFFFF';
  // Relative luminance (sRGB approximation) for high WCAG AA contrast
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0F172A' : '#FFFFFF';
}

export const FACE_LABEL_PRESETS: { id: string; label: string; map: FaceLabelMap }[] = [
  {
    id: 'hangul-ga',
    label: '가~바',
    map: { 가: '가', 나: '나', 다: '다', 라: '라', 마: '마', 바: '바' },
  },
  {
    id: 'hangul-giyeok',
    label: 'ㄱ~ㅂ',
    map: { 가: 'ㄱ', 나: 'ㄴ', 다: 'ㄷ', 라: 'ㄹ', 마: 'ㅁ', 바: 'ㅂ' },
  },
  {
    id: 'alpha',
    label: 'A~F',
    map: { 가: 'A', 나: 'B', 다: 'C', 라: 'D', 마: 'E', 바: 'F' },
  },
  {
    id: 'number',
    label: '1~6',
    map: { 가: '1', 나: '2', 다: '3', 라: '4', 마: '5', 바: '6' },
  },
];

export function getFaceDisplayLabel(
  faceLabels: FaceLabelMap | undefined,
  id: FaceId,
): string {
  const custom = faceLabels?.[id]?.trim();
  return custom && custom.length > 0 ? custom : id;
}

export const CUBE_NET_PRESETS: CubeNetPreset[] = [
  {
    id: 'net-141-cross',
    label: '1-4-1 기본형',
    patternTag: '가장 익숙한 십자 모양',
    isValid: true,
    summary:
      '가운데 4개 면을 일렬로 놓고 위아래에 1개씩 붙인 가장 대표적인 정육면체 전개도예요. 접으면 가↔바, 나↔마, 다↔라가 서로 마주 봐요.',
    faces: [
      { id: '가', roleLabel: '밑면', col: 1, row: 1, parentId: null, attachDir: null, oppositeId: '바', colorHex: FACE_COLORS['가'] },
      { id: '나', roleLabel: '뒷면', col: 1, row: 0, parentId: '가', attachDir: 'north', oppositeId: '마', colorHex: FACE_COLORS['나'] },
      { id: '다', roleLabel: '왼쪽 면', col: 0, row: 1, parentId: '가', attachDir: 'west', oppositeId: '라', colorHex: FACE_COLORS['다'] },
      { id: '라', roleLabel: '오른쪽 면', col: 2, row: 1, parentId: '가', attachDir: 'east', oppositeId: '다', colorHex: FACE_COLORS['라'] },
      { id: '마', roleLabel: '앞면', col: 1, row: 2, parentId: '가', attachDir: 'south', oppositeId: '나', colorHex: FACE_COLORS['마'] },
      { id: '바', roleLabel: '윗면', col: 3, row: 1, parentId: '라', attachDir: 'east', oppositeId: '가', colorHex: FACE_COLORS['바'] },
    ],
  },
  {
    id: 'net-141-shift',
    label: '1-4-1 변형',
    patternTag: '위·아래 날개 이동형',
    isValid: true,
    summary:
      '가운데 4개 면은 그대로 두고, 위쪽 면(나)과 아래쪽 면(마)을 다른 위치로 옮겨도 똑같이 정육면체가 완성돼요.',
    faces: [
      { id: '가', roleLabel: '밑면', col: 1, row: 1, parentId: null, attachDir: null, oppositeId: '바', colorHex: FACE_COLORS['가'] },
      { id: '다', roleLabel: '왼쪽 면', col: 0, row: 1, parentId: '가', attachDir: 'west', oppositeId: '라', colorHex: FACE_COLORS['다'] },
      { id: '나', roleLabel: '뒷면', col: 0, row: 0, parentId: '다', attachDir: 'north', oppositeId: '마', colorHex: FACE_COLORS['나'] },
      { id: '라', roleLabel: '오른쪽 면', col: 2, row: 1, parentId: '가', attachDir: 'east', oppositeId: '다', colorHex: FACE_COLORS['라'] },
      { id: '마', roleLabel: '앞면', col: 2, row: 2, parentId: '라', attachDir: 'south', oppositeId: '나', colorHex: FACE_COLORS['마'] },
      { id: '바', roleLabel: '윗면', col: 3, row: 1, parentId: '라', attachDir: 'east', oppositeId: '가', colorHex: FACE_COLORS['바'] },
    ],
  },
  {
    id: 'net-231',
    label: '2-3-1 형',
    patternTag: '교과서 대표 전개도',
    isValid: true,
    summary:
      '위줄에 2개, 가운데 줄에 3개, 아래줄에 1개를 이어 붙인 모양이에요. 접어 보면 겹치는 면 없이 정육면체가 돼요.',
    faces: [
      { id: '가', roleLabel: '밑면', col: 1, row: 1, parentId: null, attachDir: null, oppositeId: '바', colorHex: FACE_COLORS['가'] },
      { id: '나', roleLabel: '뒷면', col: 1, row: 0, parentId: '가', attachDir: 'north', oppositeId: '마', colorHex: FACE_COLORS['나'] },
      { id: '다', roleLabel: '왼쪽 면', col: 0, row: 0, parentId: '나', attachDir: 'west', oppositeId: '라', colorHex: FACE_COLORS['다'] },
      { id: '라', roleLabel: '오른쪽 면', col: 2, row: 1, parentId: '가', attachDir: 'east', oppositeId: '다', colorHex: FACE_COLORS['라'] },
      { id: '마', roleLabel: '앞면', col: 2, row: 2, parentId: '라', attachDir: 'south', oppositeId: '나', colorHex: FACE_COLORS['마'] },
      { id: '바', roleLabel: '윗면', col: 3, row: 1, parentId: '라', attachDir: 'east', oppositeId: '가', colorHex: FACE_COLORS['바'] },
    ],
  },
  {
    id: 'net-222',
    label: '2-2-2 계단형',
    patternTag: '지그재그 계단 모양',
    isValid: true,
    summary:
      '정사각형 2개씩 계단처럼 3줄로 이어진 독특한 전개도예요. 직접 접기 슬라이더를 움직여 정육면체가 되는 과정을 확인해 보세요.',
    faces: [
      { id: '가', roleLabel: '밑면', col: 1, row: 1, parentId: null, attachDir: null, oppositeId: '바', colorHex: FACE_COLORS['가'] },
      { id: '나', roleLabel: '뒷면', col: 1, row: 0, parentId: '가', attachDir: 'north', oppositeId: '마', colorHex: FACE_COLORS['나'] },
      { id: '다', roleLabel: '왼쪽 면', col: 0, row: 0, parentId: '나', attachDir: 'west', oppositeId: '라', colorHex: FACE_COLORS['다'] },
      { id: '라', roleLabel: '오른쪽 면', col: 2, row: 1, parentId: '가', attachDir: 'east', oppositeId: '다', colorHex: FACE_COLORS['라'] },
      { id: '마', roleLabel: '앞면', col: 2, row: 2, parentId: '라', attachDir: 'south', oppositeId: '나', colorHex: FACE_COLORS['마'] },
      { id: '바', roleLabel: '윗면', col: 3, row: 2, parentId: '마', attachDir: 'east', oppositeId: '가', colorHex: FACE_COLORS['바'] },
    ],
  },
  {
    id: 'net-33',
    label: '3-3 형',
    patternTag: '3개씩 두 줄 연결',
    isValid: true,
    summary:
      '3개씩 두 줄을 어긋나게 이어 붙인 전개도예요. 11가지 정육면체 전개도 중 가장 긴 모양 중 하나랍니다.',
    faces: [
      { id: '가', roleLabel: '밑면', col: 2, row: 1, parentId: null, attachDir: null, oppositeId: '바', colorHex: FACE_COLORS['가'] },
      { id: '나', roleLabel: '뒷면', col: 2, row: 0, parentId: '가', attachDir: 'north', oppositeId: '마', colorHex: FACE_COLORS['나'] },
      { id: '다', roleLabel: '왼쪽 면', col: 1, row: 0, parentId: '나', attachDir: 'west', oppositeId: '라', colorHex: FACE_COLORS['다'] },
      { id: '마', roleLabel: '앞면', col: 0, row: 0, parentId: '다', attachDir: 'west', oppositeId: '나', colorHex: FACE_COLORS['마'] },
      { id: '라', roleLabel: '오른쪽 면', col: 3, row: 1, parentId: '가', attachDir: 'east', oppositeId: '다', colorHex: FACE_COLORS['라'] },
      { id: '바', roleLabel: '윗면', col: 4, row: 1, parentId: '라', attachDir: 'east', oppositeId: '가', colorHex: FACE_COLORS['바'] },
    ],
  },
  {
    id: 'net-invalid-overlap',
    label: '접을 수 없는 예',
    patternTag: '면이 겹치는 잘못된 전개도',
    isValid: false,
    summary:
      '정사각형이 6개라도 아무렇게나 붙이면 정육면체가 되지 않아요. 접기 슬라이더를 끝까지 올려 어느 면이 겹치는지 확인해 보세요.',
    overlapWarning:
      '접으면 ‘나’ 면과 ‘마’ 면이 뒷면에서 서로 겹치고, 앞면이 뻥 뚫려서 정육면체가 되지 않아요!',
    faces: [
      { id: '가', roleLabel: '밑면', col: 1, row: 1, parentId: null, attachDir: null, oppositeId: '바', colorHex: FACE_COLORS['가'] },
      { id: '나', roleLabel: '겹치는 면', col: 1, row: 0, parentId: '가', attachDir: 'north', oppositeId: null, colorHex: '#FECACA' },
      { id: '다', roleLabel: '왼쪽 면', col: 0, row: 1, parentId: '가', attachDir: 'west', oppositeId: '라', colorHex: FACE_COLORS['다'] },
      { id: '라', roleLabel: '오른쪽 면', col: 2, row: 1, parentId: '가', attachDir: 'east', oppositeId: '다', colorHex: FACE_COLORS['라'] },
      { id: '마', roleLabel: '겹치는 면', col: 2, row: 0, parentId: '라', attachDir: 'north', oppositeId: null, colorHex: '#FCA5A5' },
      { id: '바', roleLabel: '윗면', col: 3, row: 1, parentId: '라', attachDir: 'east', oppositeId: '가', colorHex: FACE_COLORS['바'] },
    ],
  },
];
