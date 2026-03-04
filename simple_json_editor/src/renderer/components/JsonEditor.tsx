import React, { useEffect, useRef, useMemo } from 'react';
import { EditorView, lineNumbers, highlightActiveLine, keymap } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { json } from '@codemirror/lang-json';
import {
  foldGutter,
  indentUnit,
  bracketMatching,
  syntaxHighlighting,
  HighlightStyle,
} from '@codemirror/language';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { search, searchKeymap } from '@codemirror/search';
import { tags } from '@lezer/highlight';

// ── Props ──

interface JsonEditorProps {
  content: string;
  onChange: (content: string) => void;
  isExternalUpdateRef: React.MutableRefObject<boolean>;
  editorViewRef: React.MutableRefObject<EditorView | null>;
  showLineNumbers: boolean;
  fontSize: number;
  fontFamily: string;
  indentSize: number;
}

// ── JSON Syntax Theme ──

const jsonHighlightStyle = HighlightStyle.define([
  { tag: tags.string, color: 'var(--json-string)' },
  { tag: tags.number, color: 'var(--json-number)' },
  { tag: tags.bool, color: 'var(--json-boolean)' },
  { tag: tags.null, color: 'var(--json-null)' },
  { tag: tags.propertyName, color: 'var(--json-key)' },
  { tag: [tags.paren, tags.brace, tags.bracket], color: 'var(--json-bracket)' },
]);

// ── Editor Base Theme ──

const editorBaseTheme = EditorView.theme({
  '&': {
    height: '100%',
    backgroundColor: 'var(--bg-primary)',
  },
  '.cm-scroller': {
    overflow: 'auto',
  },
  '.cm-content': {
    caretColor: 'var(--text-primary)',
  },
  '.cm-cursor': {
    borderLeftColor: 'var(--text-primary)',
  },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': {
    backgroundColor: 'var(--accent-selection)',
  },
  '.cm-activeLine': {
    backgroundColor: 'var(--bg-hover)',
  },
  '.cm-gutters': {
    backgroundColor: 'var(--bg-surface)',
    borderRight: '1px solid var(--border-color)',
    color: 'var(--text-muted)',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'var(--bg-hover)',
  },
  '.cm-foldGutter span': {
    color: 'var(--text-muted)',
  },
  '.cm-matchingBracket': {
    backgroundColor: 'var(--accent-selection)',
    outline: '1px solid var(--accent)',
  },
});

// ── Component ──

const JsonEditor: React.FC<JsonEditorProps> = ({
  content,
  onChange,
  isExternalUpdateRef,
  editorViewRef,
  showLineNumbers,
  fontSize,
  fontFamily,
  indentSize,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // ── Build Extensions ──

  const extensions = useMemo(() => {
    const exts = [
      json(),
      history(),
      foldGutter(),
      bracketMatching(),
      highlightActiveLine(),
      search(),
      syntaxHighlighting(jsonHighlightStyle),
      editorBaseTheme,
      indentUnit.of(' '.repeat(indentSize)),
      keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged && !isExternalUpdateRef.current) {
          const newContent = update.state.doc.toString();
          onChangeRef.current(newContent);
        }
      }),
    ];

    if (showLineNumbers) {
      exts.push(lineNumbers());
    }

    return exts;
  }, [showLineNumbers, indentSize, isExternalUpdateRef]);

  // ── Create Editor ──

  useEffect(() => {
    if (!containerRef.current) return;

    const state = EditorState.create({
      doc: content,
      extensions,
    });

    const view = new EditorView({
      state,
      parent: containerRef.current,
    });

    editorViewRef.current = view;

    return () => {
      view.destroy();
      editorViewRef.current = null;
    };
    // Only create once on mount; extensions updates handled via reconfigure
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extensions]);

  // ── Handle External Content Updates ──

  useEffect(() => {
    const view = editorViewRef.current;
    if (!view) return;

    if (isExternalUpdateRef.current) {
      const currentContent = view.state.doc.toString();
      if (currentContent !== content) {
        view.dispatch({
          changes: {
            from: 0,
            to: view.state.doc.length,
            insert: content,
          },
        });
      }
      isExternalUpdateRef.current = false;
    }
  }, [content, isExternalUpdateRef, editorViewRef]);

  // ── Apply Font Styles ──

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resolvedFamily =
      fontFamily === 'default'
        ? 'var(--font-mono)'
        : `"${fontFamily}", var(--font-mono)`;

    container.style.setProperty('--editor-font-size', `${fontSize}px`);
    container.style.setProperty('--editor-font-family', resolvedFamily);
  }, [fontSize, fontFamily]);

  return <div ref={containerRef} className="editor-wrapper" />;
};

export default JsonEditor;
