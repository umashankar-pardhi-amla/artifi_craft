import React, { useRef } from 'react';
import { useEditorSaveLoad } from '../hooks/useEditorSaveLoad';

/**
 * Editor Controls Component
 * Provides save, load, and preview functionality
 */
export const EditorControls = ({ onPreviewMode, isPreviewMode = false, onStateSaved }) => {
  const { saveEditorState, downloadEditorState, loadEditorStateFromFile } = useEditorSaveLoad();
  const fileInputRef = useRef(null);

  const handleSave = () => {
    const state = saveEditorState();
    downloadEditorState('page-state.json');
    if (onStateSaved) {
      onStateSaved(state);
    }
  };

  const handleLoad = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const text = await file.text();
        await loadEditorStateFromFile(file);
        if (onStateSaved) {
          onStateSaved(text);
        }
        alert('Page loaded successfully!');
      } catch (error) {
        alert('Error loading page: ' + error.message);
      }
      // Reset file input
      e.target.value = '';
    }
  };

  return (
    <div style={{
      padding: '10px 20px',
      backgroundColor: 'white',
      borderBottom: '1px solid #e0e0e0',
      display: 'flex',
      gap: '10px',
      alignItems: 'center',
    }}>
      <button
        onClick={handleSave}
        style={{
          padding: '8px 16px',
          backgroundColor: '#4CAF50',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '14px',
          fontWeight: 'bold',
        }}
      >
        💾 Save Page
      </button>
      
      <button
        onClick={handleLoad}
        style={{
          padding: '8px 16px',
          backgroundColor: '#2196F3',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '14px',
          fontWeight: 'bold',
        }}
      >
        📂 Load Page
      </button>

      <button
        onClick={onPreviewMode}
        style={{
          padding: '8px 16px',
          backgroundColor: isPreviewMode ? '#FF9800' : '#9C27B0',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '14px',
          fontWeight: 'bold',
        }}
      >
        {isPreviewMode ? '✏️ Edit Mode' : '👁️ Preview Mode'}
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />
    </div>
  );
};

