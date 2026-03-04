import React from 'react';
import type { ViewMode } from '../../shared/types';

// ── Props ──

interface ViewToggleProps {
  viewMode: ViewMode;
  onChangeMode: (mode: ViewMode) => void;
}

// ── Component ──

const ViewToggle: React.FC<ViewToggleProps> = ({ viewMode, onChangeMode }) => {
  return (
    <div className="view-toggle">
      <button
        className={`view-toggle-btn ${viewMode === 'raw' ? 'active' : ''}`}
        onClick={() => onChangeMode('raw')}
      >
        Raw
      </button>
      <button
        className={`view-toggle-btn ${viewMode === 'form' ? 'active' : ''}`}
        onClick={() => onChangeMode('form')}
      >
        Form
      </button>
    </div>
  );
};

export default ViewToggle;
