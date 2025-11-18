/**
 * JSON-based Component Loader
 * 
 * Loads component registry from a JSON manifest file
 */

/**
 * Loads component manifest from JSON file
 * @param {string} manifestPath - Path to the JSON manifest file
 * @returns {Promise<Array>} Array of component definitions
 */
export const loadComponentManifest = async (manifestPath = '/components-manifest.json') => {
  try {
    const response = await fetch(manifestPath);
    if (!response.ok) {
      throw new Error(`Failed to load manifest: ${response.statusText}`);
    }
    const data = await response.json();
    return data.components || [];
  } catch (error) {
    console.error('Error loading component manifest:', error);
    throw error;
  }
};

/**
 * Generates component registry from manifest
 * @param {Array} manifest - Component manifest array
 * @returns {Object} Component registry object
 */
export const generateRegistryFromManifest = (manifest) => {
  return manifest.reduce((registry, component) => {
    const exportName = component.export || component.name;
    // Convert relative path to absolute import path
    // Assuming components are in src/components directory
    const importPath = component.path.startsWith('../') 
      ? component.path.replace('../src/', '../')
      : `../components/${component.name}`;
    
    registry[component.name] = () => 
      import(importPath).then(module => {
        if (!module[exportName]) {
          throw new Error(`Component "${exportName}" not found in ${importPath}`);
        }
        return module[exportName];
      });
    
    return registry;
  }, {});
};

/**
 * Loads components from JSON manifest and registers them
 * @param {string} manifestPath - Path to manifest file
 * @returns {Promise<Object>} Component registry
 */
export const loadComponentsFromManifest = async (manifestPath = '/components-manifest.json') => {
  const manifest = await loadComponentManifest(manifestPath);
  return generateRegistryFromManifest(manifest);
};

/**
 * Extracts component names used in editor state JSON
 * @param {string|Object} editorState - Serialized editor state (JSON string or object)
 * @returns {Array<string>} Array of component names used
 */
export const extractComponentsFromState = (editorState) => {
  try {
    const state = typeof editorState === 'string' 
      ? JSON.parse(editorState) 
      : editorState;
    
    const componentNames = new Set();
    const visited = new Set(); // Track visited nodes to avoid infinite loops
    
    const getComponentName = (node) => {
      if (!node || typeof node !== 'object') return null;
      
      if (node.type) {
        if (typeof node.type === 'string') {
          return node.type;
        } else if (node.type.resolvedName) {
          return node.type.resolvedName;
        } else if (typeof node.type === 'object' && node.type.name) {
          return node.type.name;
        }
      }
      
      if (node.data && node.data.type) {
        if (typeof node.data.type === 'string') {
          return node.data.type;
        } else if (node.data.type.resolvedName) {
          return node.data.type.resolvedName;
        }
      }
      
      return null;
    };

    const traverse = (node, stateMap, nodeId) => {
      if (!node || typeof node !== 'object') return;
      
      // Avoid infinite loops
      if (nodeId && visited.has(nodeId)) return;
      if (nodeId) visited.add(nodeId);
      
      // Get component name from this node
      const componentName = getComponentName(node);
      if (componentName) {
        componentNames.add(componentName);
      }
      
      // Traverse nodes array - these are node IDs that reference other nodes in state
      if (node.nodes && Array.isArray(node.nodes)) {
        node.nodes.forEach(childNodeId => {
          if (childNodeId && stateMap[childNodeId]) {
            traverse(stateMap[childNodeId], stateMap, childNodeId);
          }
        });
      }
      
      // Traverse props.children if it exists
      if (node.props && node.props.children) {
        const children = node.props.children;
        if (Array.isArray(children)) {
          children.forEach(child => {
            if (child && typeof child === 'object') {
              traverse(child, stateMap);
            }
          });
        } else if (typeof children === 'object') {
          traverse(children, stateMap);
        }
      }
    };
    
    // Craft.js stores the state as a flat object with node IDs as keys
    // The entire state object IS the nodes object
    // Example: { "ROOT": {...}, "nodeId1": {...}, "nodeId2": {...} }
    
    // Create a map for easy lookup
    const stateMap = {};
    Object.keys(state).forEach(id => {
      const node = state[id];
      if (node && typeof node === 'object') {
        stateMap[id] = node;
      }
    });
    
    // Traverse all nodes in the state, starting from ROOT
    if (stateMap.ROOT) {
      traverse(stateMap.ROOT, stateMap, 'ROOT');
    } else {
      // If no ROOT, traverse all nodes
      Object.keys(stateMap).forEach(nodeId => {
        traverse(stateMap[nodeId], stateMap, nodeId);
      });
    }
    
    // Also handle if state has a nested nodes property (alternative format)
    if (state.nodes && typeof state.nodes === 'object' && !state.ROOT) {
      Object.entries(state.nodes).forEach(([nodeId, node]) => {
        if (node && typeof node === 'object') {
          traverse(node, stateMap, nodeId);
        }
      });
    }
    
    return Array.from(componentNames).filter(Boolean);
  } catch (error) {
    console.error('Error extracting components from state:', error);
    return [];
  }
};

