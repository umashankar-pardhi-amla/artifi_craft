import React, { useRef } from 'react';

import { extractComponentsFromState } from '../utils/jsonComponentLoader';
import { useEditor } from '@craftjs/core';

/**
 * Editor Controls Wrapper - Must be inside Editor context
 * Provides editor instance to controls
 */
export const EditorControlsWrapper = ({ 
  onPreviewMode, 
  isPreviewMode = false, 
  onStateSaved,
  onLoadComponents, // Regular loader (for file loading, no state preservation)
  availableComponents = [],
  loadedComponentNames = []
}) => {
  const { query, actions } = useEditor();
  const fileInputRef = useRef(null);

  const handleSave = () => {
    try {
      const state = query.serialize();
      const jsonString = JSON.stringify(state, null, 2);
      
      // Download file
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'page-state.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      if (onStateSaved) {
        onStateSaved(jsonString);
      }
    } catch (error) {
      console.error('Error saving editor state:', error);
      alert('Error saving page: ' + error.message);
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
        const state = JSON.parse(text);
        
        // Extract component names from the state
        const componentsUsed = extractComponentsFromState(state);
        console.log('Components found in JSON:', componentsUsed);
        
        // Find components that need to be loaded
        const toLoad = componentsUsed.filter(name => 
          name && 
          !loadedComponentNames.includes(name) && 
          availableComponents.includes(name)
        );
        
        console.log('Components to load:', toLoad);
        
        // Load required components first if any
        if (toLoad.length > 0 && onLoadComponents) {
          console.log('Loading components before loading state...', toLoad);
          await onLoadComponents(toLoad);
          // Wait for Editor to re-mount with new resolver
          // The editorKey will increment, causing Editor to re-mount
          console.log('Waiting for Editor to re-mount...');
          await new Promise(resolve => setTimeout(resolve, 600));
        }
        
        // Instead of using actions.deserialize(), we'll use Frame's json prop
        // Set the saved state which will be picked up by Frame
        // This ensures components are loaded before Frame tries to deserialize
        if (onStateSaved) {
          console.log('Setting saved state for Frame...');
          onStateSaved(text);
          // Wait a bit for Frame to process the json prop
          await new Promise(resolve => setTimeout(resolve, 200));
          alert('Page loaded successfully!');
        } else {
          // Fallback to deserialize if onStateSaved not available
          console.log('Deserializing state directly...');
          actions.deserialize(state);
          alert('Page loaded successfully!');
        }
      } catch (error) {
        console.error('Error loading page:', error);
        console.error('Error stack:', error.stack);
        alert('Error loading page: ' + error.message + '\n\nCheck console for details.');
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

