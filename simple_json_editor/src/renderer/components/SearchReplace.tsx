import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';

// ── Props ──

interface SearchReplaceProps {
  isOpen: boolean;
  onClose: () => void;
  content: string;
  onReplaceContent: (newContent: string) => void;
}

// ── Icons ──

const ChevronUpIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
    <path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6 1.41 1.41z" />
  </svg>
);

const ChevronDownIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
    <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
  </svg>
);

const CloseIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z" />
  </svg>
);

const CaseSensitiveIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
    <path d="M2.5 4v3h5v12h3V7h5V4h-13zm19 5h-9v3h3v7h3v-7h3V9z" />
  </svg>
);

// ── Helpers ──

function findAllMatches(content: string, searchTerm: string, caseSensitive: boolean): number[] {
  if (!searchTerm) return [];
  const indices: number[] = [];
  const haystack = caseSensitive ? content : content.toLowerCase();
  const needle = caseSensitive ? searchTerm : searchTerm.toLowerCase();

  let pos = 0;
  while (pos < haystack.length) {
    const idx = haystack.indexOf(needle, pos);
    if (idx === -1) break;
    indices.push(idx);
    pos = idx + 1;
  }

  return indices;
}

// ── Component ──

const SearchReplace: React.FC<SearchReplaceProps> = ({
  isOpen,
  onClose,
  content,
  onReplaceContent,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // ── Auto-Focus ──

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
      searchInputRef.current.select();
    }
  }, [isOpen]);

  // ── Find Matches ──

  const matches = useMemo(
    () => findAllMatches(content, searchTerm, caseSensitive),
    [content, searchTerm, caseSensitive]
  );

  // Reset match index when matches change
  useEffect(() => {
    if (matches.length > 0) {
      setCurrentMatchIndex((prev) => (prev >= matches.length ? 0 : prev));
    } else {
      setCurrentMatchIndex(0);
    }
  }, [matches]);

  // ── Find Next ──

  const findNext = useCallback(() => {
    if (matches.length === 0) return;
    setCurrentMatchIndex((prev) => (prev + 1) % matches.length);
  }, [matches]);

  // ── Find Previous ──

  const findPrevious = useCallback(() => {
    if (matches.length === 0) return;
    setCurrentMatchIndex((prev) => (prev - 1 + matches.length) % matches.length);
  }, [matches]);

  // ── Replace Current ──

  const replaceCurrent = useCallback(() => {
    if (matches.length === 0 || !searchTerm) return;

    const matchPos = matches[currentMatchIndex];
    const before = content.slice(0, matchPos);
    const after = content.slice(matchPos + searchTerm.length);
    const newContent = before + replaceTerm + after;
    onReplaceContent(newContent);
  }, [matches, currentMatchIndex, content, searchTerm, replaceTerm, onReplaceContent]);

  // ── Replace All ──

  const replaceAll = useCallback(() => {
    if (!searchTerm) return;

    if (caseSensitive) {
      const newContent = content.split(searchTerm).join(replaceTerm);
      onReplaceContent(newContent);
    } else {
      const regex = new RegExp(
        searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'gi'
      );
      const newContent = content.replace(regex, replaceTerm);
      onReplaceContent(newContent);
    }
  }, [content, searchTerm, replaceTerm, caseSensitive, onReplaceContent]);

  // ── Keyboard Shortcuts ──

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter') {
        if (e.shiftKey) {
          findPrevious();
        } else {
          findNext();
        }
      }
    },
    [onClose, findNext, findPrevious]
  );

  const handleReplaceKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter') {
        replaceCurrent();
      }
    },
    [onClose, replaceCurrent]
  );

  if (!isOpen) return null;

  return (
    <div className="search-bar">
      <input
        ref={searchInputRef}
        type="text"
        placeholder="Search..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        onKeyDown={handleSearchKeyDown}
      />
      <input
        type="text"
        placeholder="Replace..."
        value={replaceTerm}
        onChange={(e) => setReplaceTerm(e.target.value)}
        onKeyDown={handleReplaceKeyDown}
      />
      <span className="search-count">
        {searchTerm
          ? `${matches.length > 0 ? currentMatchIndex + 1 : 0} of ${matches.length}`
          : ''}
      </span>
      <button
        className={`icon-btn ${caseSensitive ? 'active' : ''}`}
        onClick={() => setCaseSensitive((prev) => !prev)}
        title="Case Sensitive"
      >
        <CaseSensitiveIcon />
      </button>
      <button className="icon-btn" onClick={findPrevious} title="Previous Match">
        <ChevronUpIcon />
      </button>
      <button className="icon-btn" onClick={findNext} title="Next Match">
        <ChevronDownIcon />
      </button>
      <button
        className="btn btn-sm btn-secondary"
        onClick={replaceCurrent}
        disabled={matches.length === 0}
      >
        Replace
      </button>
      <button
        className="btn btn-sm btn-secondary"
        onClick={replaceAll}
        disabled={!searchTerm}
      >
        All
      </button>
      <button className="icon-btn" onClick={onClose} title="Close">
        <CloseIcon />
      </button>
    </div>
  );
};

export default SearchReplace;
