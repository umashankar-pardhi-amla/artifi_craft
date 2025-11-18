import { useState, useCallback } from 'react';
import { useEditor } from '@craftjs/core';

/**
 * Hook for saving and loading editor state
 */
export const useEditorSaveLoad = () => {
  const { query, actions } = useEditor();
  const [savedState, setSavedState] = useState(null);

  /**
   * Saves the current editor state to JSON
   * @returns {string} Serialized editor state as JSON string
   */
  const saveEditorState = useCallback(() => {
    try {
      const state = query.serialize();
      const jsonString = JSON.stringify(state, null, 2);
      setSavedState(jsonString);
      return jsonString;
    } catch (error) {
      console.error('Error saving editor state:', error);
      throw error;
    }
  }, [query]);

  /**
   * Downloads editor state as JSON file
   * @param {string} filename - Name of the file to download
   */
  const downloadEditorState = useCallback((filename = 'page-state.json') => {
    const jsonString = saveEditorState();
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [saveEditorState]);

  /**
   * Loads editor state from JSON string
   * @param {string} jsonString - Serialized editor state
   */
  const loadEditorState = useCallback((jsonString) => {
    try {
      const state = typeof jsonString === 'string' 
        ? JSON.parse(jsonString) 
        : jsonString;
      
      // Clear current state and load new state
      actions.deserialize(state);
    } catch (error) {
      console.error('Error loading editor state:', error);
      throw error;
    }
  }, [actions]);

  /**
   * Loads editor state from a file
   * @param {File} file - File object to load
   * @returns {Promise<void>}
   */
  const loadEditorStateFromFile = useCallback(async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          loadEditorState(e.target.result);
          resolve();
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }, [loadEditorState]);

  return {
    saveEditorState,
    downloadEditorState,
    loadEditorState,
    loadEditorStateFromFile,
    savedState,
  };
};

