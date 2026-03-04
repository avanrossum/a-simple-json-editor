import { useState, useCallback, useRef, useMemo } from 'react';
import type { JsonTreeNode, JsonNodeType } from '../../shared/types';

// ── Type Helpers ──

function getType(value: unknown): JsonNodeType {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  const t = typeof value;
  if (t === 'string') return 'string';
  if (t === 'number') return 'number';
  if (t === 'boolean') return 'boolean';
  if (t === 'object') return 'object';
  return 'string';
}

// ── Tree Builder ──

function buildTreeNodes(value: unknown, key: string, parentPath: string): JsonTreeNode {
  const path = parentPath ? parentPath : 'root';
  const type = getType(value);

  if (type === 'object' && value !== null) {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj);
    const children = keys.map((k) => {
      const childPath = path === 'root' ? `root.${k}` : `${path}.${k}`;
      return buildTreeNodes(obj[k], k, childPath);
    });
    return { key, path, type, value, children, childCount: keys.length };
  }

  if (type === 'array') {
    const arr = value as unknown[];
    const children = arr.map((item, i) => {
      const childPath = `${path}[${i}]`;
      return buildTreeNodes(item, String(i), childPath);
    });
    return { key, path, type, value, children, childCount: arr.length };
  }

  return { key, path, type, value };
}

// ── Path Navigation ──

function parsePath(path: string): (string | number)[] {
  if (path === 'root') return [];
  // Remove "root" prefix, then parse segments
  const rest = path.startsWith('root.') ? path.slice(5) : path.startsWith('root') ? path.slice(4) : path;
  if (!rest) return [];

  const segments: (string | number)[] = [];
  let current = '';

  for (let i = 0; i < rest.length; i++) {
    const ch = rest[i];
    if (ch === '.') {
      if (current) {
        segments.push(current);
        current = '';
      }
    } else if (ch === '[') {
      if (current) {
        segments.push(current);
        current = '';
      }
      const end = rest.indexOf(']', i);
      if (end !== -1) {
        segments.push(parseInt(rest.slice(i + 1, end), 10));
        i = end;
      }
    } else {
      current += ch;
    }
  }
  if (current) segments.push(current);

  return segments;
}

function navigateToPath(obj: unknown, segments: (string | number)[]): unknown {
  let current = obj;
  for (const seg of segments) {
    if (current === null || current === undefined) return undefined;
    if (typeof seg === 'number') {
      current = (current as unknown[])[seg];
    } else {
      current = (current as Record<string, unknown>)[seg];
    }
  }
  return current;
}

function setAtPath(obj: unknown, segments: (string | number)[], value: unknown): unknown {
  if (segments.length === 0) return value;
  const clone = Array.isArray(obj) ? [...obj] : { ...(obj as Record<string, unknown>) };
  const [head, ...rest] = segments;
  if (typeof head === 'number') {
    (clone as unknown[])[head] = setAtPath((clone as unknown[])[head], rest, value);
  } else {
    (clone as Record<string, unknown>)[head] = setAtPath(
      (clone as Record<string, unknown>)[head],
      rest,
      value
    );
  }
  return clone;
}

function deleteAtPathHelper(obj: unknown, segments: (string | number)[]): unknown {
  if (segments.length === 0) return undefined;
  if (segments.length === 1) {
    const key = segments[0];
    if (Array.isArray(obj)) {
      const arr = [...obj];
      arr.splice(key as number, 1);
      return arr;
    }
    const clone = { ...(obj as Record<string, unknown>) };
    delete clone[key as string];
    return clone;
  }

  const [head, ...rest] = segments;
  const clone = Array.isArray(obj) ? [...obj] : { ...(obj as Record<string, unknown>) };
  if (typeof head === 'number') {
    (clone as unknown[])[head] = deleteAtPathHelper((clone as unknown[])[head], rest);
  } else {
    (clone as Record<string, unknown>)[head] = deleteAtPathHelper(
      (clone as Record<string, unknown>)[head],
      rest
    );
  }
  return clone;
}

// ── Indentation Detection ──

function detectIndentation(content: string): number {
  const lines = content.split('\n');
  for (const line of lines) {
    const match = line.match(/^(\s+)\S/);
    if (match) {
      return match[1].length;
    }
  }
  return 2;
}

// ── Recursive Key Sort ──

function sortKeysRecursive(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value;

  if (Array.isArray(value)) {
    return value.map(sortKeysRecursive);
  }

  const obj = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  const keys = Object.keys(obj).sort((a, b) => a.localeCompare(b));
  for (const key of keys) {
    sorted[key] = sortKeysRecursive(obj[key]);
  }
  return sorted;
}

// ── Hook ──

export function useJsonDocument(initialContent: string) {
  const [content, setContentState] = useState<string>(initialContent);
  const [parsedJson, setParsedJson] = useState<unknown>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const isExternalUpdateRef = useRef<boolean>(false);

  // ── Parse Content ──

  const parseContent = useCallback((raw: string) => {
    try {
      const parsed = JSON.parse(raw);
      setParsedJson(parsed);
      setParseError(null);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Invalid JSON');
      // Keep old parsedJson and treeNodes
    }
  }, []);

  // ── Set Content ──

  const setContent = useCallback(
    (newContent: string, isExternal?: boolean) => {
      if (isExternal) {
        isExternalUpdateRef.current = true;
      }
      setContentState(newContent);
      parseContent(newContent);
    },
    [parseContent]
  );

  // Initial parse
  useMemo(() => {
    try {
      const parsed = JSON.parse(initialContent);
      setParsedJson(parsed);
      setParseError(null);
    } catch {
      // Initial content may be empty or invalid
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Tree Nodes ──

  const treeNodes = useMemo<JsonTreeNode[]>(() => {
    if (parsedJson === null && parseError !== null) return [];
    if (parsedJson === undefined) return [];

    const root = buildTreeNodes(parsedJson, 'root', '');
    // Return the root's children if root is a container, otherwise return [root]
    return [root];
  }, [parsedJson, parseError]);

  // ── Serialize Helper ──

  const serialize = useCallback(
    (value: unknown): string => {
      const indent = detectIndentation(content);
      return JSON.stringify(value, null, indent);
    },
    [content]
  );

  // ── Update At Path ──

  const updateAtPath = useCallback(
    (path: string, value: unknown) => {
      if (parsedJson === null && parseError !== null) return;
      const segments = parsePath(path);
      const updated = setAtPath(parsedJson, segments, value);
      const newContent = serialize(updated);
      setContent(newContent);
    },
    [parsedJson, parseError, serialize, setContent]
  );

  // ── Delete At Path ──

  const deleteAtPath = useCallback(
    (path: string) => {
      if (parsedJson === null && parseError !== null) return;
      const segments = parsePath(path);
      const updated = deleteAtPathHelper(parsedJson, segments);
      const newContent = serialize(updated);
      setContent(newContent);
    },
    [parsedJson, parseError, serialize, setContent]
  );

  // ── Add To Object ──

  const addToObject = useCallback(
    (parentPath: string, key: string, value: unknown) => {
      if (parsedJson === null && parseError !== null) return;
      const segments = parsePath(parentPath);
      const parent = navigateToPath(parsedJson, segments);
      if (parent === null || typeof parent !== 'object' || Array.isArray(parent)) return;

      const updatedParent = { ...(parent as Record<string, unknown>), [key]: value };
      const updated = segments.length === 0 ? updatedParent : setAtPath(parsedJson, segments, updatedParent);
      const newContent = serialize(updated);
      setContent(newContent);
    },
    [parsedJson, parseError, serialize, setContent]
  );

  // ── Add To Array ──

  const addToArray = useCallback(
    (parentPath: string, value: unknown) => {
      if (parsedJson === null && parseError !== null) return;
      const segments = parsePath(parentPath);
      const parent = navigateToPath(parsedJson, segments);
      if (!Array.isArray(parent)) return;

      const updatedParent = [...parent, value];
      const updated = segments.length === 0 ? updatedParent : setAtPath(parsedJson, segments, updatedParent);
      const newContent = serialize(updated);
      setContent(newContent);
    },
    [parsedJson, parseError, serialize, setContent]
  );

  // ── Format JSON ──

  const formatJson = useCallback(
    (indentSize: number = 2) => {
      try {
        const parsed = JSON.parse(content);
        const formatted = JSON.stringify(parsed, null, indentSize);
        setContent(formatted);
      } catch {
        // Cannot format invalid JSON
      }
    },
    [content, setContent]
  );

  // ── Minify JSON ──

  const minifyJson = useCallback(() => {
    try {
      const parsed = JSON.parse(content);
      const minified = JSON.stringify(parsed);
      setContent(minified);
    } catch {
      // Cannot minify invalid JSON
    }
  }, [content, setContent]);

  // ── Sort Keys ──

  const sortKeys = useCallback(() => {
    try {
      const parsed = JSON.parse(content);
      const sorted = sortKeysRecursive(parsed);
      const indent = detectIndentation(content);
      const newContent = JSON.stringify(sorted, null, indent);
      setContent(newContent);
    } catch {
      // Cannot sort invalid JSON
    }
  }, [content, setContent]);

  return {
    content,
    setContent,
    parsedJson,
    parseError,
    treeNodes,
    updateAtPath,
    deleteAtPath,
    addToObject,
    addToArray,
    formatJson,
    minifyJson,
    sortKeys,
    isExternalUpdateRef,
  };
}
