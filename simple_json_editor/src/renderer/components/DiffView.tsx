import React, { useMemo } from 'react';
import { diffLines } from 'diff';

// ── Props ──

interface DiffViewProps {
  isOpen: boolean;
  filePath: string;
  currentContent: string;
  externalContent: string;
  onKeepCurrent: () => void;
  onAcceptExternal: () => void;
  onClose: () => void;
}

// ── Helpers ──

function extractFileName(filePath: string): string {
  const parts = filePath.split('/');
  return parts[parts.length - 1] || filePath;
}

// ── Component ──

const DiffView: React.FC<DiffViewProps> = ({
  isOpen,
  filePath,
  currentContent,
  externalContent,
  onKeepCurrent,
  onAcceptExternal,
  onClose,
}) => {
  // ── Compute Diff ──

  const diffParts = useMemo(() => {
    return diffLines(currentContent, externalContent);
  }, [currentContent, externalContent]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal diff-view-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <h2>External Change: {extractFileName(filePath)}</h2>
        <div className="diff-view-content">
          {diffParts.map((part, index) => {
            const lines = part.value.split('\n');
            // Remove trailing empty string from split
            if (lines[lines.length - 1] === '') {
              lines.pop();
            }

            return lines.map((line, lineIndex) => {
              let className = 'diff-line';
              if (part.added) className += ' added';
              else if (part.removed) className += ' removed';

              const prefix = part.added ? '+ ' : part.removed ? '- ' : '  ';

              return (
                <div
                  key={`${index}-${lineIndex}`}
                  className={className}
                >
                  {prefix}{line}
                </div>
              );
            });
          })}
        </div>
        <div className="diff-actions">
          <button className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
          <button className="btn btn-secondary" onClick={onKeepCurrent}>
            Keep Mine
          </button>
          <button className="btn btn-primary" onClick={onAcceptExternal}>
            Accept External
          </button>
        </div>
      </div>
    </div>
  );
};

export default DiffView;
