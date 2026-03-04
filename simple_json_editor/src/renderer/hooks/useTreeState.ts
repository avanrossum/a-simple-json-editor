import { useState, useCallback, useEffect } from 'react';
import type { JsonTreeNode } from '../../shared/types';

// ── Helpers ──

function collectContainerPaths(nodes: JsonTreeNode[]): string[] {
  const paths: string[] = [];

  function walk(node: JsonTreeNode) {
    if (node.type === 'object' || node.type === 'array') {
      paths.push(node.path);
      if (node.children) {
        for (const child of node.children) {
          walk(child);
        }
      }
    }
  }

  for (const node of nodes) {
    walk(node);
  }
  return paths;
}

function getParentSegments(path: string): string[] {
  // Given "root.users[0].name", return ["root", "root.users", "root.users[0]"]
  const parents: string[] = [];
  let current = '';

  for (let i = 0; i < path.length; i++) {
    const ch = path[i];

    if (ch === '.') {
      if (current) parents.push(current);
      current += ch;
    } else if (ch === '[') {
      if (current) parents.push(current);
      const end = path.indexOf(']', i);
      if (end !== -1) {
        current += path.slice(i, end + 1);
        i = end;
      }
    } else {
      current += ch;
    }
  }
  // Don't push the full path itself — only parents
  return parents;
}

// ── Hook ──

export function useTreeState(nodes: JsonTreeNode[]) {
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(() => {
    // Initialize with root expanded
    const initial = new Set<string>();
    for (const node of nodes) {
      if (node.type === 'object' || node.type === 'array') {
        initial.add(node.path);
      }
    }
    return initial;
  });

  const [selectedPath, setSelectedPath] = useState<string | null>(null);

  // Re-expand root when nodes change (e.g., new file loaded)
  useEffect(() => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      for (const node of nodes) {
        if (node.type === 'object' || node.type === 'array') {
          next.add(node.path);
        }
      }
      return next;
    });
  }, [nodes]);

  // ── Toggle Expand ──

  const toggleExpand = useCallback((path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  }, []);

  // ── Expand All ──

  const expandAll = useCallback(() => {
    const allPaths = collectContainerPaths(nodes);
    setExpandedPaths(new Set(allPaths));
  }, [nodes]);

  // ── Collapse All ──

  const collapseAll = useCallback(() => {
    setExpandedPaths(new Set<string>());
  }, []);

  // ── Expand To Path ──

  const expandToPath = useCallback((path: string) => {
    const parents = getParentSegments(path);
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      for (const p of parents) {
        next.add(p);
      }
      return next;
    });
  }, []);

  return {
    expandedPaths,
    selectedPath,
    setSelectedPath,
    toggleExpand,
    expandAll,
    collapseAll,
    expandToPath,
  };
}
