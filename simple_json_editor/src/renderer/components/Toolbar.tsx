import React from 'react';
import type { ViewMode } from '../../shared/types';
import ViewToggle from './ViewToggle';

// ── Props ──

interface ToolbarProps {
  viewMode: ViewMode;
  onChangeMode: (mode: ViewMode) => void;
  onFormat: () => void;
  onMinify: () => void;
  onValidate: () => void;
  onSortKeys: () => void;
  onCopyPath: () => void;
  parseError: string | null;
  selectedPath: string | null;
}

// ── Icons ──

const FormatIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 3a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2H3v2h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h2v-2H8v-5a2 2 0 0 0-1-1.73A2 2 0 0 0 8 10V5h2V3H8zm8 0a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1v2h-1a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-2v-2h2v-5a2 2 0 0 1 1-1.73A2 2 0 0 1 16 10V5h-2V3h2z" />
  </svg>
);

const MinifyIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M5 9l4-4 1.41 1.41L7.83 9H21v2H7.83l2.58 2.59L9 15l-4-4v-2zm14 6l-4 4-1.41-1.41L16.17 15H3v-2h13.17l-2.58-2.59L15 9l4 4v2z" />
  </svg>
);

const ValidIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15l-5-5 1.41-1.41L11 14.17l7.59-7.59L20 8l-9 9z" />
  </svg>
);

const InvalidIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z" />
  </svg>
);

const SortIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M10 13v-2h8v2h-8zm0-4V7h12v2H10zm0 8v-2h4v2h-4zM6 7h-2v1H2V6h6v2H6v9h2v2H2v-2h2v-1h2V7z" />
  </svg>
);

const CopyIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z" />
  </svg>
);

// ── Component ──

const Toolbar: React.FC<ToolbarProps> = ({
  viewMode,
  onChangeMode,
  onFormat,
  onMinify,
  onValidate,
  onSortKeys,
  onCopyPath,
  parseError,
  selectedPath,
}) => {
  return (
    <div className="toolbar">
      <ViewToggle viewMode={viewMode} onChangeMode={onChangeMode} />
      <div className="toolbar-separator" />
      <button className="icon-btn" onClick={onFormat} title="Format JSON">
        <FormatIcon />
      </button>
      <button className="icon-btn" onClick={onMinify} title="Minify JSON">
        <MinifyIcon />
      </button>
      <button
        className={`icon-btn ${parseError ? '' : 'active'}`}
        onClick={onValidate}
        title={parseError ? `Invalid: ${parseError}` : 'Valid JSON'}
      >
        {parseError ? <InvalidIcon /> : <ValidIcon />}
      </button>
      <button className="icon-btn" onClick={onSortKeys} title="Sort Keys">
        <SortIcon />
      </button>
      <div className="toolbar-spacer" />
      <button
        className="icon-btn"
        onClick={onCopyPath}
        title={selectedPath ? `Copy: ${selectedPath}` : 'Copy Path'}
        disabled={!selectedPath}
      >
        <CopyIcon />
      </button>
    </div>
  );
};

export default Toolbar;
