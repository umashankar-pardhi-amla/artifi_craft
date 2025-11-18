/**
 * JSON State Validator and Cleaner
 * 
 * Validates and cleans Craft.js JSON state before deserialization
 * Removes nodes with invalid or undefined component types
 */

/**
 * Validates and cleans a Craft.js state object
 * Removes nodes with undefined or invalid component types
 * @param {Object|string} editorState - Serialized editor state
 * @param {Object} resolver - Component resolver object
 * @returns {Object} Cleaned state object
 */
export const validateAndCleanState = (editorState, resolver) => {
  try {
    let state = editorState;
    
    // Parse if it's a string
    if (typeof state === 'string') {
      try {
        state = JSON.parse(state);
        // Handle double-stringified JSON
        if (typeof state === 'string') {
          state = JSON.parse(state);
        }
      } catch (parseError) {
        console.error('Failed to parse JSON:', parseError);
        throw new Error('Invalid JSON format: ' + parseError.message);
      }
    }
    
    // Validate state structure
    if (!state) {
      throw new Error('Invalid state format: state is null or undefined');
    }
    
    if (typeof state !== 'object') {
      throw new Error('Invalid state format: expected object, got ' + typeof state);
    }
    
    if (Array.isArray(state)) {
      throw new Error('Invalid state format: expected object, got array');
    }
    
    // Check if it's a valid Craft.js state structure
    const keys = Object.keys(state);
    if (keys.length === 0) {
      throw new Error('Invalid state format: empty state object');
    }
    
    console.log('Validating state with', keys.length, 'nodes:', keys.slice(0, 5));

    const cleanedState = {};
    const removedNodes = [];
    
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
      
      return null;
    };

    const cleanNode = (node, nodeId, stateMap, visited = new Set()) => {
      if (!node || typeof node !== 'object') {
        return null;
      }

      // Avoid infinite loops
      if (visited.has(nodeId)) {
        return null;
      }
      visited.add(nodeId);

      const componentName = getComponentName(node);
      
      // Check if component exists in resolver
      if (!componentName || !resolver[componentName]) {
        console.warn(`Removing node ${nodeId}: component "${componentName || 'undefined'}" not found in resolver`);
        removedNodes.push({ nodeId, componentName: componentName || 'undefined' });
        return null;
      }

      // Create cleaned node
      const cleanedNode = { ...node };
      
      // Clean nodes array - remove references to invalid nodes
      if (cleanedNode.nodes && Array.isArray(cleanedNode.nodes)) {
        cleanedNode.nodes = cleanedNode.nodes.filter(childId => {
          if (!childId || typeof childId !== 'string') return false;
          const childNode = stateMap[childId];
          if (!childNode) {
            console.warn(`Removing reference to missing child node: ${childId}`);
            return false;
          }
          const childComponentName = getComponentName(childNode);
          if (!childComponentName || !resolver[childComponentName]) {
            console.warn(`Removing reference to invalid child node ${childId}: component "${childComponentName || 'undefined'}" not in resolver`);
            return false;
          }
          return true;
        });
      }
      
      return cleanedNode;
    };

    // Create state map first
    const stateMap = {};
    Object.keys(state).forEach(id => {
      const node = state[id];
      if (node && typeof node === 'object') {
        stateMap[id] = node;
      }
    });

    // Clean all nodes, starting with ROOT to maintain hierarchy
    const visited = new Set();
    const processNode = (nodeId) => {
      if (visited.has(nodeId) || !stateMap[nodeId]) return;
      
      const cleanedNode = cleanNode(stateMap[nodeId], nodeId, stateMap, visited);
      if (cleanedNode) {
        cleanedState[nodeId] = cleanedNode;
        
        // Process child nodes
        if (cleanedNode.nodes && Array.isArray(cleanedNode.nodes)) {
          cleanedNode.nodes.forEach(childId => {
            if (childId && !visited.has(childId)) {
              processNode(childId);
            }
          });
        }
      }
    };

    // Start from ROOT if it exists
    if (stateMap.ROOT) {
      processNode('ROOT');
    } else {
      // Process all nodes if no ROOT
      Object.keys(stateMap).forEach(nodeId => {
        processNode(nodeId);
      });
    }

    if (removedNodes.length > 0) {
      console.warn(`Removed ${removedNodes.length} invalid node(s):`, removedNodes);
    }

    // Ensure ROOT exists in cleaned state
    if (!cleanedState.ROOT && stateMap.ROOT) {
      // Try to clean ROOT again if it was removed
      const rootCleaned = cleanNode(stateMap.ROOT, 'ROOT', stateMap, new Set());
      if (rootCleaned) {
        cleanedState.ROOT = rootCleaned;
      } else {
        console.error('ROOT node is invalid and cannot be cleaned');
        throw new Error('ROOT node is invalid - cannot deserialize state');
      }
    }

    if (Object.keys(cleanedState).length === 0) {
      throw new Error('All nodes were invalid - cannot deserialize empty state');
    }

    console.log('State cleaned successfully:', {
      originalNodes: Object.keys(stateMap).length,
      cleanedNodes: Object.keys(cleanedState).length,
      removed: removedNodes.length
    });

    return cleanedState;
  } catch (error) {
    console.error('Error validating state:', error);
    throw error;
  }
};

/**
 * Checks if a state is valid for the given resolver
 * @param {Object|string} editorState - Serialized editor state
 * @param {Object} resolver - Component resolver object
 * @returns {Object} Validation result with isValid and missingComponents
 */
export const validateState = (editorState, resolver) => {
  try {
    const state = typeof editorState === 'string' 
      ? JSON.parse(editorState) 
      : editorState;
    
    if (!state || typeof state !== 'object') {
      return { isValid: false, missingComponents: [], error: 'Invalid state format' };
    }

    const missingComponents = new Set();
    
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
      
      return null;
    };

    const checkNode = (node) => {
      if (!node || typeof node !== 'object') return;
      
      const componentName = getComponentName(node);
      
      if (!componentName) {
        missingComponents.add('undefined');
      } else if (!resolver[componentName]) {
        missingComponents.add(componentName);
      }
      
      // Check child nodes
      if (node.nodes && Array.isArray(node.nodes)) {
        node.nodes.forEach(nodeId => {
          const childNode = state[nodeId];
          if (childNode) {
            checkNode(childNode);
          }
        });
      }
    };

    // Check all nodes
    Object.values(state).forEach(node => {
      checkNode(node);
    });

    return {
      isValid: missingComponents.size === 0,
      missingComponents: Array.from(missingComponents),
    };
  } catch (error) {
    return {
      isValid: false,
      missingComponents: [],
      error: error.message,
    };
  }
};

