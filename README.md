# 직육면체 연구실

미래엔 초등 수학 5학년 2학기 5단원 〈직육면체〉 학습을 위한 인터랙티브 3D 웹 애플리케이션입니다.

## 주요 기능

- **개념 탐구**: 직육면체 탐구와 정육면체 탐구를 나누어 가로·세로·높이 조절 및 면·모서리·꼭짓점 강조 관찰 지원
- **전개도·겨냥도 비교**:
  - 교과서 모양 보기 및 6개 면을 직접 붙여 확인하는 **전개도 직접 만들기**
  - 실시간 3D/2D 동기화 및 접기(0% ~ 100%) 애니메이션, 완성 효과음·애니메이션
  - **면별 기호 직접 수정** 및 빠른 프리셋(`가~바`, `ㄱ~ㅂ`, `A~F`, `1~6`)
  - **면별 기호 보이기 / 숨기기** (개별 및 전체 일괄)
  - **면별 색깔 지정** (추천 팔레트, 사용자 지정 색, 기본 색 / 전체 흰색)
  - **면별 투명 / 불투명 전환** (개별 및 전체 일괄)
  - **실행 취소 / 다시 실행** (`Ctrl+Z`, `Ctrl+Y` / `Ctrl+Shift+Z`)
- **미션 · 자유 쌓기**: 쌓기나무를 직접 쌓고 빼며 정육면체 만들기 연습
- **확인 퀴즈**: 개념·쌓기나무, 전개도, 겨냥도 문제를 포함한 **문제 새로만들기** 랜덤 10문항 출제

## 기술 스택

- React 19 + TypeScript
- Vite
- Tailwind CSS v4
- Three.js
- Lucide React

## 로컬 실행 방법

```bash
npm install
npm run dev
```

개발 서버가 실행되면 브라우저에서 `http://localhost:3000`으로 접속합니다.

## 빌드 및 타입 검사

```bash
npm run lint
npm run build
```

## 프로젝트 구조

```text
src/
├── App.tsx                       # 전체 앱 상태, 모드 전환, 실행 취소/다시 실행
├── components/
│   ├── CubeCanvas3D.tsx          # 개념 탐구·쌓기나무 3D 뷰어
│   ├── NetCompareCanvas3D.tsx    # 전개도·겨냥도 3D 뷰어
│   ├── NetDiagrams2D.tsx         # 2D 전개도·겨냥도 SVG 도면
│   ├── SidePanel.tsx             # 오른쪽 학습·설정 패널
│   ├── TextbookModal.tsx         # 교과서 안내 모달
│   └── TopBar.tsx                # 상단 메뉴바
├── data/
│   ├── cubeNets.ts               # 전개도 프리셋, 색상 팔레트, 대비 계산 헬퍼
│   └── curriculum.ts             # 탐구 프리셋, 미션, 퀴즈 문제은행
├── three/
│   └── proceduralAssets.ts       # 3D 텍스처·머티리얼 유틸리티
├── types/
│   └── cube.ts                   # 공통 타입 정의
└── utils/
    ├── cubeMath.ts               # 쌓기나무 구조 분석
    ├── netGeometry.ts            # 전개도 배치 및 유효성 계산
    └── sound.ts                  # 효과음 엔진
```
