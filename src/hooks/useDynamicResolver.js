import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { loadComponents, getAvailableComponents, loadRegistryFromManifest } from '../utils/componentLoader';
import { Text, Container, Button } from '../components/BaseComponents';

// Debounce utility for batching component loads
const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

/**
 * Custom hook to manage dynamic resolver for Craft.js
 * 
 * The key insight: Craft.js resolver is only evaluated once when Editor mounts.
 * To support dynamic components, we need to:
 * 1. Maintain resolver state
 * 2. Re-mount the Editor when resolver changes
 * 3. Or use a resolver function that references external state
 */
export const useDynamicResolver = (manifestPath = '/components-manifest.json') => {
  const [loadedComponents, setLoadedComponents] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [editorKey, setEditorKey] = useState(0); // Key to force re-mount
  const [manifestLoaded, setManifestLoaded] = useState(false);
  const pendingLoadsRef = useRef(new Set()); // Track pending component loads
  const loadQueueRef = useRef([]); // Queue for batched loads

  // Base resolver with static components - memoized to prevent recreation
  const baseResolver = useMemo(() => ({
    Text,
    Container,
    Button,
  }), []);

  // Load component manifest on mount
  useEffect(() => {
    const loadManifest = async () => {
      try {
        await loadRegistryFromManifest(manifestPath);
        setManifestLoaded(true);
      } catch (error) {
        console.warn('Could not load component manifest, using default components:', error);
        setManifestLoaded(true); // Continue even if manifest fails
      }
    };
    loadManifest();
  }, [manifestPath]);

  /**
   * Loads dynamic components and updates the resolver (optimized)
   * @param {string[]} componentNames - Array of component names to load
   * @param {Object} options - Loading options
   */
  const loadDynamicComponents = useCallback(async (componentNames, options = {}) => {
    // Filter out already loaded components
    const toLoad = componentNames.filter(name => !loadedComponents[name] && !pendingLoadsRef.current.has(name));
    
    if (toLoad.length === 0) {
      return Promise.resolve(); // Nothing to load, return resolved promise
    }

    // Mark as pending
    toLoad.forEach(name => pendingLoadsRef.current.add(name));
    setIsLoading(true);

    try {
      // Use batched loading for large component lists
      const components = await loadComponents(toLoad, { batch: toLoad.length > 10 });
      
      return new Promise((resolve) => {
        setLoadedComponents(prev => {
          const updated = { ...prev, ...components };
          // Force Editor to re-mount with new resolver
          // This is the key solution: re-mounting triggers resolver re-evaluation
          setEditorKey(prevKey => prevKey + 1);
          // Resolve after state update
          setTimeout(() => resolve(updated), 100);
          return updated;
        });
      });
    } catch (error) {
      console.error('Error loading components:', error);
      return Promise.reject(error);
    } finally {
      // Remove from pending
      toLoad.forEach(name => pendingLoadsRef.current.delete(name));
      setIsLoading(false);
    }
  }, [loadedComponents]);

  /**
   * Merges base and dynamically loaded components into resolver
   * Memoized to prevent unnecessary resolver recreation
   */
  const resolver = useMemo(() => {
    const merged = {
      ...baseResolver,
      ...loadedComponents,
    };
    // Debug: Log resolver state
    if (process.env.NODE_ENV === 'development') {
      console.log('Resolver updated:', {
        baseComponents: Object.keys(baseResolver),
        loadedComponents: Object.keys(loadedComponents),
        total: Object.keys(merged),
      });
    }
    return merged;
  }, [baseResolver, loadedComponents]);

  /**
   * Preloads all available components (with batching for performance)
   */
  const preloadAllComponents = useCallback(async () => {
    const available = getAvailableComponents();
    // Filter out already loaded
    const toLoad = available.filter(name => !loadedComponents[name]);
    if (toLoad.length > 0) {
      await loadDynamicComponents(toLoad, { batch: true });
    }
  }, [loadDynamicComponents, loadedComponents]);

  return {
    resolver,
    editorKey, // Use this as key prop on Editor to force re-mount
    isLoading,
    loadDynamicComponents,
    preloadAllComponents,
    loadedComponentNames: Object.keys(loadedComponents),
    availableComponents: getAvailableComponents(),
  };
};

