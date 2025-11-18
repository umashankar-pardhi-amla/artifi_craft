/**
 * Component Loader Utility - Optimized for 1000+ components
 * 
 * This utility handles dynamic loading of components with:
 * - Lazy loading (only load when needed)
 * - Caching (avoid re-importing)
 * - Batching (load multiple efficiently)
 * - Code splitting (each component in its own chunk)
 */

// Component registry - maps component names to their loaders
// For 1000+ components, this would typically be generated or loaded from a config
const componentRegistry = {
  Card: () => import('../components/DynamicComponents').then(m => m.Card),
  Image: () => import('../components/DynamicComponents').then(m => m.Image),
  Video: () => import('../components/DynamicComponents').then(m => m.Video),
  // Example: For 1000+ components, you'd have entries like:
  // Component1: () => import('../components/Component1').then(m => m.Component1),
  // Component2: () => import('../components/Component2').then(m => m.Component2),
  // ... etc
};

// Cache for loaded components - prevents re-importing
const componentCache = new Map();

// Loading promises cache - prevents duplicate concurrent loads
const loadingPromises = new Map();

// Batch loading configuration
const BATCH_SIZE = 10; // Load components in batches of 10
const BATCH_DELAY = 50; // 50ms delay between batches

/**
 * Dynamically loads a component by name (optimized with caching)
 * @param {string} componentName - Name of the component to load
 * @returns {Promise<React.Component>} - The loaded component
 */
export const loadComponent = async (componentName) => {
  // Check cache first - instant return if already loaded
  if (componentCache.has(componentName)) {
    return componentCache.get(componentName);
  }

  // Check if already loading - return existing promise to avoid duplicate loads
  if (loadingPromises.has(componentName)) {
    return loadingPromises.get(componentName);
  }

  // Check if component exists in registry
  if (!componentRegistry[componentName]) {
    throw new Error(`Component "${componentName}" not found in registry`);
  }

  // Create loading promise
  const loadPromise = componentRegistry[componentName]()
    .then(component => {
      // Cache the loaded component
      componentCache.set(componentName, component);
      // Remove from loading promises
      loadingPromises.delete(componentName);
      return component;
    })
    .catch(error => {
      // Remove from loading promises on error
      loadingPromises.delete(componentName);
      throw error;
    });

  // Store loading promise to prevent duplicate loads
  loadingPromises.set(componentName, loadPromise);
  
  return loadPromise;
};

/**
 * Loads multiple components efficiently with batching
 * @param {string[]} componentNames - Array of component names to load
 * @param {Object} options - Loading options
 * @param {boolean} options.batch - Whether to batch load (default: true for large lists)
 * @returns {Promise<Object>} - Object mapping component names to components
 */
export const loadComponents = async (componentNames, options = {}) => {
  const { batch = componentNames.length > BATCH_SIZE } = options;
  
  // Filter out already cached components for faster processing
  const toLoad = componentNames.filter(name => !componentCache.has(name));
  
  if (toLoad.length === 0) {
    // All components already cached, return immediately
    return componentNames.reduce((acc, name) => {
      acc[name] = componentCache.get(name);
      return acc;
    }, {});
  }

  if (!batch || toLoad.length <= BATCH_SIZE) {
    // Load all at once for small batches
    const promises = toLoad.map(name => 
      loadComponent(name).then(component => ({ name, component }))
    );
    
    const results = await Promise.all(promises);
    
    return results.reduce((acc, { name, component }) => {
      acc[name] = component;
      return acc;
    }, {});
  }

  // Batch loading for large component lists
  const results = {};
  for (let i = 0; i < toLoad.length; i += BATCH_SIZE) {
    const batch = toLoad.slice(i, i + BATCH_SIZE);
    const batchPromises = batch.map(name => 
      loadComponent(name).then(component => ({ name, component }))
    );
    
    const batchResults = await Promise.all(batchPromises);
    batchResults.forEach(({ name, component }) => {
      results[name] = component;
    });
    
    // Small delay between batches to prevent blocking
    if (i + BATCH_SIZE < toLoad.length) {
      await new Promise(resolve => setTimeout(resolve, BATCH_DELAY));
    }
  }
  
  return results;
};

/**
 * Gets all available component names from the registry
 * @returns {string[]} - Array of component names
 */
export const getAvailableComponents = () => {
  return Object.keys(componentRegistry);
};

/**
 * Registers a new component loader
 * @param {string} name - Component name
 * @param {Function} loader - Async function that returns the component
 */
export const registerComponent = (name, loader) => {
  componentRegistry[name] = loader;
};

/**
 * Registers multiple component loaders at once
 * @param {Object} loaders - Object mapping component names to loaders
 */
export const registerComponents = (loaders) => {
  Object.assign(componentRegistry, loaders);
};

/**
 * Loads component registry from JSON manifest
 * @param {string} manifestPath - Path to manifest file
 * @returns {Promise<void>}
 */
export const loadRegistryFromManifest = async (manifestPath = '/components-manifest.json') => {
  try {
    const { loadComponentsFromManifest } = await import('./jsonComponentLoader');
    const registry = await loadComponentsFromManifest(manifestPath);
    registerComponents(registry);
  } catch (error) {
    console.error('Error loading registry from manifest:', error);
    throw error;
  }
};

/**
 * Gets component loading statistics
 * @returns {Object} Stats about loaded/cached components
 */
export const getLoaderStats = () => {
  return {
    total: Object.keys(componentRegistry).length,
    cached: componentCache.size,
    loading: loadingPromises.size,
    cacheHitRate: componentCache.size / Object.keys(componentRegistry).length,
  };
};

/**
 * Clears the component cache (useful for development/testing)
 */
export const clearCache = () => {
  componentCache.clear();
  loadingPromises.clear();
};

