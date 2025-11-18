import { useEffect, useImperativeHandle, forwardRef, useRef } from 'react';
import { useEditor } from '@craftjs/core';

/**
 * State Preserver Component
 * Preserves editor state when Editor re-mounts (e.g., when loading dynamic components)
 * Must be inside Editor context
 * 
 * Exposes a captureState() method via ref that can be called before components load
 */
export const StatePreserver = forwardRef(({ 
  preservedState,
  onStateRestored 
}, ref) => {
  const { query } = useEditor();

  // Expose captureState method via ref
  useImperativeHandle(ref, () => ({
    captureState: () => {
      try {
        const currentState = query.serialize();
        const jsonString = JSON.stringify(currentState);
        console.log('Capturing editor state before component load...');
        return jsonString;
      } catch (error) {
        console.error('Error capturing state:', error);
        return null;
      }
    }
  }), [query]);

  // Notify when state is restored - only once per preserved state
  const previousPreservedStateRef = useRef(null);
  useEffect(() => {
    // Only trigger restoration callback if preservedState changed from null to a value
    // This prevents multiple triggers for the same state
    if (preservedState && preservedState !== previousPreservedStateRef.current) {
      previousPreservedStateRef.current = preservedState;
      console.log('State preserved and will be restored');
      if (onStateRestored) {
        // Delay to allow Frame to deserialize
        const timer = setTimeout(() => {
          onStateRestored();
        }, 1000);
        return () => clearTimeout(timer);
      }
    } else if (!preservedState) {
      // Reset ref when preservedState is cleared
      previousPreservedStateRef.current = null;
    }
  }, [preservedState, onStateRestored]);

  return null; // This component doesn't render anything
});

