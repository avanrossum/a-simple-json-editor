import React, { useCallback, useRef } from 'react';
import type { JsonTreeNode } from '../../shared/types';

// ── Props ──

interface TreePanelProps {
  nodes: JsonTreeNode[];
  expandedPaths: Set<string>;
  selectedPath: string | null;
  onToggleExpand: (path: string) => void;
  onSelectNode: (path: string) => void;
}

// ── Helpers ──

function getValuePreview(node: JsonTreeNode): string {
  if (node.value === null) return 'null';
  if (node.type === 'string') {
    const str = node.value as string;
    if (str.length > 30) return `"${str.slice(0, 27)}..."`;
    return `"${str}"`;
  }
  if (node.type === 'boolean') return String(node.value);
  if (node.type === 'number') return String(node.value);
  return '';
}

function collectVisibleNodes(
  nodes: JsonTreeNode[],
  expandedPaths: Set<string>,
  depth: number = 0
): Array<{ node: JsonTreeNode; depth: number }> {
  const result: Array<{ node: JsonTreeNode; depth: number }> = [];

  for (const node of nodes) {
    result.push({ node, depth });
    if (
      (node.type === 'object' || node.type === 'array') &&
      node.children &&
      expandedPaths.has(node.path)
    ) {
      result.push(...collectVisibleNodes(node.children, expandedPaths, depth + 1));
    }
  }

  return result;
}

function findParentPath(path: string): string | null {
  // "root.users[0].name" → "root.users[0]"
  // "root.users[0]" → "root.users"
  // "root.users" → "root"
  // "root" → null
  const dotIdx = path.lastIndexOf('.');
  const bracketIdx = path.lastIndexOf('[');

  if (dotIdx === -1 && bracketIdx === -1) return null;

  const cutIdx = Math.max(dotIdx, bracketIdx);
  return path.slice(0, cutIdx);
}

// ── Chevron Icon ──

const ChevronIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor">
    <path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z" />
  </svg>
);

// ── Tree Node Component ──

interface TreeNodeComponentProps {
  node: JsonTreeNode;
  depth: number;
  expandedPaths: Set<string>;
  selectedPath: string | null;
  onToggleExpand: (path: string) => void;
  onSelectNode: (path: string) => void;
}

const TreeNodeComponent: React.FC<TreeNodeComponentProps> = ({
  node,
  depth,
  expandedPaths,
  selectedPath,
  onToggleExpand,
  onSelectNode,
}) => {
  const isContainer = node.type === 'object' || node.type === 'array';
  const isExpanded = expandedPaths.has(node.path);
  const isSelected = selectedPath === node.path;

  const handleClick = () => {
    onSelectNode(node.path);
  };

  const handleToggleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isContainer) {
      onToggleExpand(node.path);
    }
  };

  const toggleClassName = isContainer
    ? `tree-node-toggle ${isExpanded ? 'expanded' : ''}`
    : 'tree-node-toggle leaf';

  return (
    <>
      <div
        className={`tree-node ${isSelected ? 'selected' : ''}`}
        onClick={handleClick}
      >
        <span className="tree-node-indent" style={{ paddingLeft: `${depth * 16}px` }} />
        <span className={toggleClassName} onClick={handleToggleClick}>
          <ChevronIcon />
        </span>
        <span className="tree-node-key">{node.key}</span>
        {isContainer ? (
          <span className="tree-node-badge">
            {node.type === 'object' ? `{} ${node.childCount}` : `[] ${node.childCount}`}
          </span>
        ) : (
          <>
            <span className="tree-node-separator">:</span>
            <span className={`tree-node-value type-${node.type}`}>
              {getValuePreview(node)}
            </span>
          </>
        )}
      </div>
      {isContainer && isExpanded && node.children && (
        node.children.map((child) => (
          <TreeNodeComponent
            key={child.path}
            node={child}
            depth={depth + 1}
            expandedPaths={expandedPaths}
            selectedPath={selectedPath}
            onToggleExpand={onToggleExpand}
            onSelectNode={onSelectNode}
          />
        ))
      )}
    </>
  );
};

// ── Tree Panel ──

const TreePanel: React.FC<TreePanelProps> = ({
  nodes,
  expandedPaths,
  selectedPath,
  onToggleExpand,
  onSelectNode,
}) => {
  const contentRef = useRef<HTMLDivElement>(null);

  // ── Keyboard Navigation ──

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const visible = collectVisibleNodes(nodes, expandedPaths);
      const currentIdx = visible.findIndex((v) => v.node.path === selectedPath);

      switch (e.key) {
        case 'ArrowDown': {
          e.preventDefault();
          const nextIdx = currentIdx < visible.length - 1 ? currentIdx + 1 : currentIdx;
          if (nextIdx >= 0 && nextIdx < visible.length) {
            onSelectNode(visible[nextIdx].node.path);
          }
          break;
        }
        case 'ArrowUp': {
          e.preventDefault();
          const prevIdx = currentIdx > 0 ? currentIdx - 1 : 0;
          if (prevIdx >= 0 && prevIdx < visible.length) {
            onSelectNode(visible[prevIdx].node.path);
          }
          break;
        }
        case 'ArrowRight': {
          e.preventDefault();
          if (currentIdx < 0) break;
          const current = visible[currentIdx].node;
          if (
            (current.type === 'object' || current.type === 'array') &&
            !expandedPaths.has(current.path)
          ) {
            onToggleExpand(current.path);
          } else if (current.children && current.children.length > 0) {
            onSelectNode(current.children[0].path);
          }
          break;
        }
        case 'ArrowLeft': {
          e.preventDefault();
          if (currentIdx < 0) break;
          const current = visible[currentIdx].node;
          if (
            (current.type === 'object' || current.type === 'array') &&
            expandedPaths.has(current.path)
          ) {
            onToggleExpand(current.path);
          } else {
            const parentPath = findParentPath(current.path);
            if (parentPath) {
              onSelectNode(parentPath);
            }
          }
          break;
        }
        case 'Enter': {
          e.preventDefault();
          if (currentIdx < 0) break;
          const current = visible[currentIdx].node;
          if (current.type === 'object' || current.type === 'array') {
            onToggleExpand(current.path);
          }
          break;
        }
      }
    },
    [nodes, expandedPaths, selectedPath, onToggleExpand, onSelectNode]
  );

  return (
    <div className="tree-panel">
      <div className="tree-panel-header">Structure</div>
      <div
        ref={contentRef}
        className="tree-panel-content"
        tabIndex={0}
        onKeyDown={handleKeyDown}
      >
        {nodes.map((node) => (
          <TreeNodeComponent
            key={node.path}
            node={node}
            depth={0}
            expandedPaths={expandedPaths}
            selectedPath={selectedPath}
            onToggleExpand={onToggleExpand}
            onSelectNode={onSelectNode}
          />
        ))}
      </div>
    </div>
  );
};

export default TreePanel;
