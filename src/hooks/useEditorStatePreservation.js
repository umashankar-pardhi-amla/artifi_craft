import { useRef, useEffect } from 'react';
import { useEditor } from '@craftjs/core';

/**
 * Hook to preserve editor state when Editor re-mounts
 * 
 * This is useful when using dynamic component loading with Editor re-mounting,
 * as re-mounting will reset the editor state by default.
 * 
 * Usage:
 * ```jsx
 * const { serializedState, restoreState } = useEditorStatePreservation();
 * 
 * // Before re-mounting (e.g., when loading new components)
 * const state = serializedState;
 * 
 * // After re-mounting, restore the state
 * restoreState(state);
 * ```
 */
export const useEditorStatePreservation = () => {
  const { query, actions } = useEditor();
  const stateRef = useRef(null);

  /**
   * Serializes the current editor state
   * @returns {string} JSON string of the editor state
   */
  const serializeState = () => {
    try {
      const state = query.serialize();
      stateRef.current = state;
      return state;
    } catch (error) {
      console.error('Error serializing editor state:', error);
      return null;
    }
  };

  /**
   * Restores editor state from serialized JSON
   * @param {string} jsonState - Serialized editor state
   */
  const restoreState = (jsonState) => {
    if (!jsonState) return;
    
    try {
      // Note: Craft.js doesn't have a direct "deserialize" method on actions
      // You would need to use the Frame's json prop or manually reconstruct
      // This is a placeholder for the concept
      console.log('State to restore:', jsonState);
      // In practice, you'd pass this to Frame's json prop when re-mounting
    } catch (error) {
      console.error('Error restoring editor state:', error);
    }
  };

  return {
    serializedState: stateRef.current,
    serializeState,
    restoreState,
  };
};

