'use client';

import React from 'react';
import { FiArrowLeft, FiFolder, FiHome } from 'react-icons/fi';

interface BreadcrumbNavProps {
  currentPath: string;
  storageName: string;
  itemCount: number;
  onNavigatePath: (path: string) => void;
  onNavigateUp: () => void;
}

export const BreadcrumbNav: React.FC<BreadcrumbNavProps> = ({
  currentPath,
  storageName,
  itemCount,
  onNavigatePath,
  onNavigateUp,
}) => {
  const isRoot = currentPath === '/' || currentPath === '';
  const segments = currentPath.split('/').filter(Boolean);

  return (
    <div className="bg-neutral-900/90 border-b border-neutral-800/80 px-3 sm:px-6 py-2 transition-all">
      <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto no-scrollbar py-0.5">
          {!isRoot && (
            <button
              type="button"
              onClick={onNavigateUp}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white shrink-0 transition-colors cursor-pointer touch-manipulation"
              title="Kembali ke folder sebelumnya"
            >
              <FiArrowLeft className="text-xs" />
              <span className="text-[11px] font-medium">Kembali</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 min-w-0 text-neutral-400">
            <button
              type="button"
              onClick={() => onNavigatePath('/')}
              className={`flex items-center gap-1.5 shrink-0 hover:text-white transition-colors cursor-pointer touch-manipulation ${
                isRoot ? 'text-blue-400 font-semibold' : 'text-neutral-400'
              }`}
            >
              <FiHome className="text-xs" />
              <span className="max-w-[120px] sm:max-w-[200px] truncate">{storageName}</span>
            </button>

            {segments.map((seg, index) => {
              const pathUpTo = '/' + segments.slice(0, index + 1).join('/');
              const isLast = index === segments.length - 1;

              return (
                <React.Fragment key={pathUpTo}>
                  <span className="text-neutral-600">/</span>
                  <button
                    type="button"
                    onClick={() => onNavigatePath(pathUpTo)}
                    className={`flex items-center gap-1 shrink-0 hover:text-white transition-colors max-w-[140px] sm:max-w-[240px] truncate cursor-pointer touch-manipulation ${
                      isLast ? 'text-white font-medium' : 'text-neutral-400'
                    }`}
                  >
                    <FiFolder className="text-xs text-amber-400/80 shrink-0" />
                    <span className="truncate">{seg}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <span className="text-[11px] text-neutral-400 shrink-0 font-medium ml-2 px-2 py-0.5 rounded-md bg-neutral-800/60">
          {itemCount} item
        </span>
      </div>
    </div>
  );
};
