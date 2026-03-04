import React, { useState, useCallback } from 'react';
import type { JsonTreeNode } from '../../shared/types';

// ── Props ──

interface FormViewProps {
  parsedJson: unknown;
  treeNodes: JsonTreeNode[];
  onUpdateAtPath: (path: string, value: unknown) => void;
  onDeleteAtPath: (path: string) => void;
  onAddToObject: (parentPath: string, key: string, value: unknown) => void;
  onAddToArray: (parentPath: string, value: unknown) => void;
}

// ── Icons ──

const ChevronIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor">
    <path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z" />
  </svg>
);

const TrashIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM8 9h8v10H8V9zm7.5-5l-1-1h-5l-1 1H5v2h14V4h-3.5z" />
  </svg>
);

const PlusIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
  </svg>
);

// ── Form Node Component ──

interface FormNodeProps {
  node: JsonTreeNode;
  onUpdateAtPath: (path: string, value: unknown) => void;
  onDeleteAtPath: (path: string) => void;
  onAddToObject: (parentPath: string, key: string, value: unknown) => void;
  onAddToArray: (parentPath: string, value: unknown) => void;
}

const FormNode: React.FC<FormNodeProps> = ({
  node,
  onUpdateAtPath,
  onDeleteAtPath,
  onAddToObject,
  onAddToArray,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isAddingKey, setIsAddingKey] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');

  const handleToggle = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const handleAddObjectField = useCallback(() => {
    if (!newKeyName.trim()) return;
    onAddToObject(node.path, newKeyName.trim(), '');
    setNewKeyName('');
    setIsAddingKey(false);
  }, [newKeyName, node.path, onAddToObject]);

  const handleAddArrayItem = useCallback(() => {
    onAddToArray(node.path, null);
  }, [node.path, onAddToArray]);

  const handleAddKeySubmit = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleAddObjectField();
      } else if (e.key === 'Escape') {
        setIsAddingKey(false);
        setNewKeyName('');
      }
    },
    [handleAddObjectField]
  );

  // ── Object Section ──

  if (node.type === 'object') {
    return (
      <div className="form-section">
        <div className="form-section-header" onClick={handleToggle}>
          <span className={`form-section-toggle ${isExpanded ? 'expanded' : ''}`}>
            <ChevronIcon />
          </span>
          <span className="form-section-label">{node.key}</span>
          <span className="form-section-type">{`{} ${node.childCount} keys`}</span>
          <div className="form-section-actions">
            <button
              className="icon-btn"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteAtPath(node.path);
              }}
              title="Delete"
            >
              <TrashIcon />
            </button>
          </div>
        </div>
        {isExpanded && (
          <div className="form-section-content">
            {node.children?.map((child) => (
              <FormNode
                key={child.path}
                node={child}
                onUpdateAtPath={onUpdateAtPath}
                onDeleteAtPath={onDeleteAtPath}
                onAddToObject={onAddToObject}
                onAddToArray={onAddToArray}
              />
            ))}
            {isAddingKey ? (
              <div className="form-field">
                <div className="form-field-input">
                  <input
                    type="text"
                    placeholder="Property name"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    onKeyDown={handleAddKeySubmit}
                    onBlur={() => {
                      if (!newKeyName.trim()) {
                        setIsAddingKey(false);
                      }
                    }}
                    autoFocus
                  />
                </div>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={handleAddObjectField}
                >
                  Add
                </button>
              </div>
            ) : (
              <button
                className="form-add-btn"
                onClick={() => setIsAddingKey(true)}
              >
                <PlusIcon />
                Add property
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // ── Array Section ──

  if (node.type === 'array') {
    return (
      <div className="form-section">
        <div className="form-section-header" onClick={handleToggle}>
          <span className={`form-section-toggle ${isExpanded ? 'expanded' : ''}`}>
            <ChevronIcon />
          </span>
          <span className="form-section-label">{node.key}</span>
          <span className="form-section-type">{`[] ${node.childCount} items`}</span>
          <div className="form-section-actions">
            <button
              className="icon-btn"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteAtPath(node.path);
              }}
              title="Delete"
            >
              <TrashIcon />
            </button>
          </div>
        </div>
        {isExpanded && (
          <div className="form-section-content">
            {node.children?.map((child) => (
              <FormNode
                key={child.path}
                node={child}
                onUpdateAtPath={onUpdateAtPath}
                onDeleteAtPath={onDeleteAtPath}
                onAddToObject={onAddToObject}
                onAddToArray={onAddToArray}
              />
            ))}
            <button className="form-add-btn" onClick={handleAddArrayItem}>
              <PlusIcon />
              Add item
            </button>
          </div>
        )}
      </div>
    );
  }

  // ── String Field ──

  if (node.type === 'string') {
    return (
      <div className="form-field">
        <span className="form-field-label" title={node.key}>
          {node.key}
        </span>
        <div className="form-field-input">
          <input
            type="text"
            value={node.value as string}
            onChange={(e) => onUpdateAtPath(node.path, e.target.value)}
          />
        </div>
        <span className="form-field-type">str</span>
        <div className="form-field-actions">
          <button
            className="icon-btn"
            onClick={() => onDeleteAtPath(node.path)}
            title="Delete"
          >
            <TrashIcon />
          </button>
        </div>
      </div>
    );
  }

  // ── Number Field ──

  if (node.type === 'number') {
    return (
      <div className="form-field">
        <span className="form-field-label" title={node.key}>
          {node.key}
        </span>
        <div className="form-field-input">
          <input
            type="number"
            value={node.value as number}
            onChange={(e) => {
              const num = Number(e.target.value);
              if (!isNaN(num)) {
                onUpdateAtPath(node.path, num);
              }
            }}
          />
        </div>
        <span className="form-field-type">num</span>
        <div className="form-field-actions">
          <button
            className="icon-btn"
            onClick={() => onDeleteAtPath(node.path)}
            title="Delete"
          >
            <TrashIcon />
          </button>
        </div>
      </div>
    );
  }

  // ── Boolean Field ──

  if (node.type === 'boolean') {
    return (
      <div className="form-field">
        <span className="form-field-label" title={node.key}>
          {node.key}
        </span>
        <div className="form-field-input">
          <input
            type="checkbox"
            checked={node.value as boolean}
            onChange={(e) => onUpdateAtPath(node.path, e.target.checked)}
          />
        </div>
        <span className="form-field-type">bool</span>
        <div className="form-field-actions">
          <button
            className="icon-btn"
            onClick={() => onDeleteAtPath(node.path)}
            title="Delete"
          >
            <TrashIcon />
          </button>
        </div>
      </div>
    );
  }

  // ── Null Field ──

  if (node.type === 'null') {
    return (
      <div className="form-field">
        <span className="form-field-label" title={node.key}>
          {node.key}
        </span>
        <div className="form-field-input">
          <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '12px' }}>
            null
          </span>
        </div>
        <span className="form-field-type">null</span>
        <div className="form-field-actions">
          <button
            className="icon-btn"
            onClick={() => onDeleteAtPath(node.path)}
            title="Delete"
          >
            <TrashIcon />
          </button>
        </div>
      </div>
    );
  }

  return null;
};

// ── Form View ──

const FormView: React.FC<FormViewProps> = ({
  parsedJson,
  treeNodes,
  onUpdateAtPath,
  onDeleteAtPath,
  onAddToObject,
  onAddToArray,
}) => {
  if (parsedJson === null || parsedJson === undefined || treeNodes.length === 0) {
    return (
      <div className="form-view">
        <div className="form-view-empty">
          No valid JSON to display. Fix parse errors to use Form view.
        </div>
      </div>
    );
  }

  return (
    <div className="form-view">
      {treeNodes.map((node) => (
        <FormNode
          key={node.path}
          node={node}
          onUpdateAtPath={onUpdateAtPath}
          onDeleteAtPath={onDeleteAtPath}
          onAddToObject={onAddToObject}
          onAddToArray={onAddToArray}
        />
      ))}
    </div>
  );
};

export default FormView;
