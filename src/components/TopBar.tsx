import React from 'react';
import { BookOpen } from 'lucide-react';
import type { AppMode } from '../types/cube';

interface TopBarProps {
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  onOpenTextbook: () => void;
}

const NAV_ITEMS: { id: AppMode; label: string }[] = [
  { id: 'explore', label: '개념 탐구' },
  { id: 'net', label: '전개도·겨냥도' },
  { id: 'mission', label: '단계별 미션' },
  { id: 'sandbox', label: '자유 쌓기' },
  { id: 'quiz', label: '확인 퀴즈' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeMode,
  onModeChange,
  onOpenTextbook,
}) => {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-8 border-b border-slate-200 bg-white px-5 md:px-6">
      {/* Zone 1: Single-element brand wordmark */}
      <span className="text-base md:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
        직육면체 연구실
      </span>

      {/* Zone 2: Clean single-line text navigation tabs */}
      <nav
        aria-label="학습 메뉴"
        className="flex items-center gap-5 md:gap-7 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onModeChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-4 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 ${
                isActive
                  ? 'text-sky-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 left-0 h-0.5 bg-sky-600"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onOpenTextbook}
          className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>교과서 정리</span>
        </button>
      </div>
    </header>
  );
};
