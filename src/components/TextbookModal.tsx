import React from 'react';
import { X } from 'lucide-react';

interface TextbookModalProps {
  open: boolean;
  onClose: () => void;
}

export const TextbookModal: React.FC<TextbookModalProps> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="textbook-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-medium text-sky-700">
              미래엔 초등 수학 5학년 2학기 · 5단원 직육면체
            </p>
            <h2
              id="textbook-modal-title"
              className="mt-1 text-xl font-bold text-slate-900"
            >
              정육면체 알아보기 핵심 정리
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6 text-sm text-slate-700">
          {/* Core definition */}
          <section className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">
              01. 정육면체의 뜻과 구성 요소
            </h3>
            <p className="leading-relaxed">
              <strong className="text-slate-900">정사각형 6개로 둘러싸인 입체도형</strong>
              을 정육면체라고 합니다. 정사각형은 직사각형이므로{' '}
              <strong className="text-sky-700">
                정육면체는 직육면체라고 할 수 있습니다.
              </strong>{' '}
              하지만 직육면체 중에는 정사각형이 아닌 면이 있을 수 있으므로
              직육면체를 모두 정육면체라고 할 수는 없습니다.
            </p>
          </section>

          {/* Comparison Table */}
          <section className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">
              02. 직육면체와 정육면체 비교
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">구분</th>
                    <th className="px-4 py-2.5 font-semibold">직육면체</th>
                    <th className="px-4 py-2.5 font-semibold text-sky-800">
                      정육면체
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-slate-600">
                      면의 모양
                    </td>
                    <td className="px-4 py-2.5">직사각형 6개</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      합동인 정사각형 6개
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-slate-600">
                      면 / 모서리 / 꼭짓점
                    </td>
                    <td className="px-4 py-2.5 font-mono-num">
                      6개 / 12개 / 8개
                    </td>
                    <td className="px-4 py-2.5 font-mono-num font-semibold text-slate-900">
                      6개 / 12개 / 8개
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-slate-600">
                      모서리의 길이
                    </td>
                    <td className="px-4 py-2.5">
                      평행한 모서리끼리 길이가 같음
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      12개 모서리의 길이가 모두 같음
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Stacking cube counts */}
          <section className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">
              03. 쌓기나무로 큰 정육면체 쌓기
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">한 모서리의 길이</th>
                    <th className="px-4 py-2.5 font-semibold">1층 개수</th>
                    <th className="px-4 py-2.5 font-semibold">층 수</th>
                    <th className="px-4 py-2.5 font-semibold">전체 쌓기나무 수</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono-num">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold">1 cm</td>
                    <td className="px-4 py-2.5">1 × 1 = 1개</td>
                    <td className="px-4 py-2.5">1층</td>
                    <td className="px-4 py-2.5 font-bold text-sky-700">1개</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold">2 cm</td>
                    <td className="px-4 py-2.5">2 × 2 = 4개</td>
                    <td className="px-4 py-2.5">2층</td>
                    <td className="px-4 py-2.5 font-bold text-sky-700">8개</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold">3 cm</td>
                    <td className="px-4 py-2.5">3 × 3 = 9개</td>
                    <td className="px-4 py-2.5">3층</td>
                    <td className="px-4 py-2.5 font-bold text-sky-700">27개</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold">4 cm</td>
                    <td className="px-4 py-2.5">4 × 4 = 16개</td>
                    <td className="px-4 py-2.5">4층</td>
                    <td className="px-4 py-2.5 font-bold text-sky-700">64개</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Net vs Gyeonyangdo */}
          <section className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">
              04. 전개도와 겨냥도의 차이
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">구분</th>
                    <th className="px-4 py-2.5 font-semibold">전개도</th>
                    <th className="px-4 py-2.5 font-semibold">겨냥도</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-slate-600">
                      뜻
                    </td>
                    <td className="px-4 py-2.5">
                      모서리를 잘라 평면 위에 펼쳐 놓은 그림
                    </td>
                    <td className="px-4 py-2.5">
                      입체도형의 모양을 잘 알 수 있게 그린 그림
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-slate-600">
                      실선 (──)
                    </td>
                    <td className="px-4 py-2.5">잘린 모서리 (바깥쪽 선)</td>
                    <td className="px-4 py-2.5">눈에 보이는 모서리</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-slate-600">
                      점선 (- - -)
                    </td>
                    <td className="px-4 py-2.5">접히는 모서리 (안쪽 선)</td>
                    <td className="px-4 py-2.5">눈에 보이지 않는 모서리</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            확인했어요
          </button>
        </div>
      </div>
    </div>
  );
};
