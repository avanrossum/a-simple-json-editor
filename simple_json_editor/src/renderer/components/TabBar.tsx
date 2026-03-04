import React from 'react';
import type { Tab } from '../../shared/types';

// ── Props ──

interface TabBarProps {
  tabs: Tab[];
  activeTabId: string | null;
  onSwitchTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewTab: () => void;
}

// ── Icons ──

const CloseIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="6" y1="6" x2="18" y2="18" />
    <line x1="18" y1="6" x2="6" y2="18" />
  </svg>
);

const PlusIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

// ── Component ──

const TabBar: React.FC<TabBarProps> = ({
  tabs,
  activeTabId,
  onSwitchTab,
  onCloseTab,
  onNewTab,
}) => {
  const handleTabClick = (tabId: string) => {
    onSwitchTab(tabId);
  };

  const handleCloseClick = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    onCloseTab(tabId);
  };

  const handleAuxClick = (e: React.MouseEvent, tabId: string) => {
    if (e.button === 1) {
      e.preventDefault();
      onCloseTab(tabId);
    }
  };

  return (
    <div className="tab-bar">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={`tab ${tab.id === activeTabId ? 'active' : ''}`}
          onClick={() => handleTabClick(tab.id)}
          onAuxClick={(e) => handleAuxClick(e, tab.id)}
        >
          <span className="tab-name">{tab.fileName}</span>
          {tab.isDirty && <span className="tab-dirty" />}
          <span
            className="tab-close"
            onClick={(e) => handleCloseClick(e, tab.id)}
          >
            <CloseIcon />
          </span>
        </div>
      ))}
      <button className="new-tab-btn" onClick={onNewTab} title="New Tab">
        <PlusIcon />
      </button>
    </div>
  );
};

export default TabBar;
