import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Editor, Frame, Element } from '@craftjs/core';
import { useDynamicResolver } from './hooks/useDynamicResolver';
import { VirtualizedToolbox } from './components/VirtualizedToolbox';
import { EditorControlsWrapper } from './components/EditorControlsWrapper';
import { ToolboxWrapper } from './components/ToolboxWrapper';
import { StatePreserver } from './components/StatePreserver';
import { Text, Container, Button } from './components/BaseComponents';
import { extractComponentsFromState } from './utils/jsonComponentLoader';
import { validateAndCleanState } from './utils/jsonStateValidator';
import './App.css';

function App() {
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [savedStateJson, setSavedStateJson] = useState(null);
  const [preservedState, setPreservedState] = useState(null); // State preserved during component loading
  const statePreserverRef = useRef(null); // Ref to StatePreserver component
  const lastFrameKeyRef = useRef(0); // Track last frameKey to prevent unnecessary updates
  const restorationInProgressRef = useRef(false); // Track if restoration is in progress
  
  const {
    resolver,
    editorKey,
    isLoading,
    loadDynamicComponents,
    preloadAllComponents,
    loadedComponentNames,
    availableComponents,
  } = useDynamicResolver();

  const [showInfo, setShowInfo] = useState(true);

  // Memoize the initial frame content - use resolver components, not direct imports
  const initialFrameContent = useMemo(() => {
    // Only create if resolver is ready
    if (!resolver || !resolver.Container || !resolver.Text) {
      return null;
    }
    return (
      <Element canvas is={resolver.Container} padding={20} backgroundColor="#ffffff">
        <Element is={resolver.Text} text="Welcome to Craft.js Dynamic Components POC" fontSize={24} color="#333" />
        <Element is={resolver.Text} text="Try loading dynamic components from the toolbox!" fontSize={16} color="#666" />
      </Element>
    );
  }, [resolver]);

  // Memoize the onRender callback
  const handleRender = useCallback(({ render }) => {
    return (
      <div style={{ padding: '20px' }}>
        {render}
      </div>
    );
  }, []);

  // Handle preview mode toggle
  const handlePreviewMode = useCallback(() => {
    setIsPreviewMode(prev => !prev);
  }, []);

  // Track when components finish loading to trigger Frame refresh
  const [frameKey, setFrameKey] = useState(0);

  // Track if we've already processed savedStateJson to prevent re-processing
  const processedSavedStateRef = useRef(null);
  
  // Load components from saved JSON when it changes
  useEffect(() => {
    if (savedStateJson && savedStateJson !== processedSavedStateRef.current) {
      processedSavedStateRef.current = savedStateJson;
      const componentsUsed = extractComponentsFromState(savedStateJson);
      console.log('Components needed for saved state:', componentsUsed);
      const toLoad = componentsUsed.filter(name => 
        name &&
        !loadedComponentNames.includes(name) && 
        availableComponents.includes(name)
      );
      if (toLoad.length > 0) {
        console.log('Loading missing components:', toLoad);
        loadDynamicComponents(toLoad).then(() => {
          // Frame will refresh automatically when canDeserialize becomes true
          console.log('Components loaded for saved state');
        });
      } else {
        // All components already loaded - canDeserialize should be true
        // Frame refresh will be handled by the other useEffect
        console.log('All components already loaded for saved state');
      }
    }
  }, [savedStateJson, loadedComponentNames, availableComponents, loadDynamicComponents]);

  // Verify resolver is ready (has base components at minimum)
  const isResolverReady = useMemo(() => {
    return resolver && resolver.Text && resolver.Container && resolver.Button;
  }, [resolver]);

  // Verify resolver has all required components before allowing Frame to deserialize
  const canDeserialize = useMemo(() => {
    if (!savedStateJson || !isResolverReady) {
      if (process.env.NODE_ENV === 'development') {
        console.log('Cannot deserialize:', { savedStateJson: !!savedStateJson, isResolverReady });
      }
      return false;
    }
    
    // Check if all components in saved state are in resolver
    const componentsUsed = extractComponentsFromState(savedStateJson);
    const allAvailable = componentsUsed.every(name => resolver[name]);
    
    if (!allAvailable) {
      const missing = componentsUsed.filter(name => !resolver[name]);
      console.log('Waiting for components to load:', missing);
      return false;
    }
    
    console.log('✅ All components ready, can deserialize!', componentsUsed);
    return true;
  }, [savedStateJson, resolver, isResolverReady]);

  // Determine which state to use: preserved state (during component load) or saved state (from file)
  const activeStateJson = preservedState || savedStateJson;

  // Clean and prepare state for Frame - memoized with stable dependencies
  const cleanedStateJson = useMemo(() => {
    // If we have preserved state, use it (user is editing, components being loaded)
    // If we have saved state, use it (user loaded from file)
    const stateToUse = activeStateJson;
    
    if (!stateToUse || !resolver) {
      return null;
    }

    // For saved state (from file), wait until all required components are loaded
    // For preserved state (current editing state), we can use it immediately
    // because it's the current state and components are being loaded
    if (stateToUse === savedStateJson && !canDeserialize) {
      return null; // Wait for components to load
    }
    
    try {
      const isPreserved = stateToUse === preservedState;
      
      // Ensure we have a string to parse
      let stateToClean = stateToUse;
      if (typeof stateToClean !== 'string') {
        // If it's already an object, stringify it first
        stateToClean = JSON.stringify(stateToClean);
      }
      
      const cleaned = validateAndCleanState(stateToClean, resolver);
      const jsonString = JSON.stringify(cleaned);
      
      // Only log when state actually changes (not on every render)
      if (process.env.NODE_ENV === 'development') {
        console.log('State cleaned', isPreserved ? '(preserved)' : '(saved)', 'nodes:', Object.keys(cleaned).length);
      }
      
      return jsonString;
    } catch (error) {
      console.error('Error cleaning state:', error);
      // Don't use fallback - return null to prevent deserialization
      return null;
    }
  }, [activeStateJson, savedStateJson, preservedState, canDeserialize, resolver]);

  // Wrapper for loadDynamicComponents that preserves state
  const loadDynamicComponentsWithStatePreservation = useCallback(async (componentNames) => {
    // Capture current state before loading components (which will cause Editor to re-mount)
    if (statePreserverRef.current) {
      const capturedState = statePreserverRef.current.captureState();
      if (capturedState) {
        console.log('State captured, preserving during component load...');
        restorationInProgressRef.current = true;
        setPreservedState(capturedState);
      }
    }
    
    // Load components (this will increment editorKey and cause Editor to re-mount)
    await loadDynamicComponents(componentNames);
  }, [loadDynamicComponents]);

  const handleStateRestored = useCallback(() => {
    console.log('State restored, clearing preserved state...');
    // Clear preserved state after Frame has deserialized, but only if restoration was in progress
    if (restorationInProgressRef.current) {
      // Delay clearing to ensure Frame has fully deserialized
      setTimeout(() => {
        setPreservedState(null);
        restorationInProgressRef.current = false;
      }, 1000);
    }
  }, []);

  // Track previous editorKey and cleanedStateJson to detect actual changes
  const previousEditorKeyRef = useRef(editorKey);
  const previousCleanedStateRef = useRef(null);
  const frameRefreshedForSavedStateRef = useRef(false);
  
  // Reset frame refresh flag when savedStateJson changes
  useEffect(() => {
    frameRefreshedForSavedStateRef.current = false;
  }, [savedStateJson]);
  
  // Force Frame refresh only when necessary:
  // 1. Editor re-mounted with preserved state (component loading)
  // 2. Saved state is ready to deserialize (file loading)
  useEffect(() => {
    const editorJustRemounted = editorKey !== previousEditorKeyRef.current;
    const stateChanged = cleanedStateJson !== previousCleanedStateRef.current;
    
    previousEditorKeyRef.current = editorKey;
    previousCleanedStateRef.current = cleanedStateJson;
    
    // Case 1: Editor re-mounted with preserved state (user loading component while editing)
    if (editorJustRemounted && cleanedStateJson && preservedState && restorationInProgressRef.current) {
      console.log('Editor re-mounted, refreshing Frame with preserved state...');
      const timer = setTimeout(() => {
        setFrameKey(prev => prev + 1);
      }, 300);
      return () => clearTimeout(timer);
    }
    
    // Case 2: Saved state is ready (file loaded, all components available)
    // Only refresh once per saved state
    if (cleanedStateJson && savedStateJson && !preservedState && canDeserialize && !frameRefreshedForSavedStateRef.current) {
      try {
        const nodeCount = Object.keys(JSON.parse(cleanedStateJson)).length;
        console.log('✅ Saved state ready, refreshing Frame with', nodeCount, 'nodes');
      } catch (e) {
        console.log('✅ Saved state ready, refreshing Frame...');
      }
      frameRefreshedForSavedStateRef.current = true;
      const timer = setTimeout(() => {
        setFrameKey(prev => prev + 1);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [editorKey, cleanedStateJson, preservedState, savedStateJson, canDeserialize]);

  return (
    <div className="app">
      {showInfo && (
        <div className="info-banner">
          <div className="info-content">
            <h3>🎯 Dynamic Component Loading POC</h3>
            <p>
              <strong>Solution:</strong> We use a <code>key</code> prop on the Editor component 
              that increments when new components are loaded. This forces Craft.js to re-mount 
              the Editor with the updated resolver, allowing dynamically loaded components to be 
              recognized.
            </p>
            <p>
              <strong>How it works:</strong>
            </p>
            <ul>
              <li>Static components (Text, Container, Button) are always available</li>
              <li>Dynamic components (Card, Image, Video) can be loaded on-demand</li>
              <li>When a component is loaded, the Editor re-mounts with the new resolver</li>
              <li>This ensures Craft.js recognizes the newly loaded components</li>
            </ul>
            <button onClick={() => setShowInfo(false)} className="close-btn">
              Got it!
            </button>
          </div>
        </div>
      )}

      <div className="editor-container">
        <div className="editor-wrapper" style={{ marginRight: isPreviewMode ? 0 : '300px' }}>
          <div className="editor-header">
            <h1>{isPreviewMode ? 'Preview Mode' : 'Craft.js Editor'}</h1>
            <p>{isPreviewMode ? 'Previewing your page' : 'Drag components from the toolbox on the right'}</p>
          </div>
          
          {/* 
            KEY INSIGHT: Using editorKey forces re-mount when resolver changes
            This is the solution to the dynamic component loading problem
          */}
          {isResolverReady ? (
            <Editor
              key={editorKey}
              resolver={resolver}
              onRender={handleRender}
              enabled={!isPreviewMode}
            >
            <EditorControlsWrapper 
              onPreviewMode={handlePreviewMode} 
              isPreviewMode={isPreviewMode}
              onStateSaved={setSavedStateJson}
              onLoadComponents={loadDynamicComponents} // Use regular loader for file loading (no state preservation)
              onLoadComponentsWithPreservation={loadDynamicComponentsWithStatePreservation} // For toolbox component loading
              availableComponents={availableComponents}
              loadedComponentNames={loadedComponentNames}
            />
            
            <StatePreserver
              ref={statePreserverRef}
              preservedState={preservedState}
              onStateRestored={handleStateRestored}
            />
            
            <Frame 
              key={frameKey}
              json={cleanedStateJson || undefined}
            >
              {!activeStateJson && initialFrameContent}
            </Frame>
            {/* Debug info */}
            {process.env.NODE_ENV === 'development' && (
              <div style={{ 
                position: 'fixed', 
                bottom: 10, 
                left: 10, 
                background: 'rgba(0,0,0,0.7)', 
                color: 'white', 
                padding: '10px', 
                fontSize: '12px',
                zIndex: 9999,
                maxWidth: '300px'
              }}>
                <div>Frame Key: {frameKey}</div>
                <div>Has cleanedStateJson: {cleanedStateJson ? 'Yes' : 'No'}</div>
                <div>Has savedStateJson: {savedStateJson ? 'Yes' : 'No'}</div>
                <div>Has preservedState: {preservedState ? 'Yes' : 'No'}</div>
                <div>canDeserialize: {canDeserialize ? 'Yes' : 'No'}</div>
                <div>isResolverReady: {isResolverReady ? 'Yes' : 'No'}</div>
              </div>
            )}

            {!isPreviewMode && (
              <ToolboxWrapper
                availableComponents={availableComponents}
                loadedComponents={loadedComponentNames}
                onLoadComponent={loadDynamicComponentsWithStatePreservation}
                onPreloadAll={preloadAllComponents}
                isLoading={isLoading}
                resolver={resolver}
              />
            )}
          </Editor>
          ) : (
            <div style={{ padding: '20px', textAlign: 'center' }}>
              <p>Loading editor...</p>
            </div>
          )}
        </div>
      </div>

      <div className="status-bar">
        <div className="status-item">
          <strong>Editor Key:</strong> {editorKey} (increments when components are loaded)
        </div>
        <div className="status-item">
          <strong>Loaded Components:</strong> {Object.keys(resolver).length}
        </div>
        <div className="status-item">
          <strong>Dynamic Components:</strong> {loadedComponentNames.length}
        </div>
      </div>
    </div>
  );
}

export default App;

