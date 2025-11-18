/**
 * Component Registry Generator
 * 
 * Utility to help generate component registries for 1000+ components.
 * This is useful when you have many components that need to be dynamically loaded.
 */

/**
 * Generates a component registry from a component manifest
 * @param {Array} manifest - Array of component definitions
 * @param {string} manifest[].name - Component name
 * @param {string} manifest[].path - Import path (e.g., '../components/MyComponent')
 * @param {string} manifest[].export - Export name (defaults to component name)
 * @returns {Object} Component registry object
 * 
 * @example
 * const manifest = [
 *   { name: 'Card', path: '../components/Card', export: 'Card' },
 *   { name: 'Button', path: '../components/Button', export: 'Button' },
 * ];
 * const registry = generateComponentRegistry(manifest);
 */
export const generateComponentRegistry = (manifest) => {
  return manifest.reduce((registry, component) => {
    const exportName = component.export || component.name;
    registry[component.name] = () => 
      import(component.path).then(module => module[exportName]);
    return registry;
  }, {});
};

/**
 * Generates a component registry from a directory structure
 * Assumes components are in a specific directory with a naming convention
 * 
 * @param {Object} config - Configuration object
 * @param {string} config.basePath - Base import path (e.g., '../components')
 * @param {string[]} config.componentNames - Array of component names
 * @param {Function} config.pathGenerator - Optional function to generate paths
 * @returns {Object} Component registry object
 * 
 * @example
 * const registry = generateRegistryFromNames({
 *   basePath: '../components',
 *   componentNames: ['Card', 'Button', 'Input'],
 * });
 */
export const generateRegistryFromNames = ({ 
  basePath, 
  componentNames,
  pathGenerator = (name) => `${basePath}/${name}` 
}) => {
  return componentNames.reduce((registry, name) => {
    registry[name] = () => 
      import(pathGenerator(name)).then(module => module[name]);
    return registry;
  }, {});
};

/**
 * Creates a lazy component loader that can be used with React.lazy
 * Note: Import React in your component file to use this
 * @param {string} componentName - Name of the component
 * @param {string} importPath - Path to import the component from
 * @returns {Function} Lazy loader function
 */
export const createLazyComponentLoader = (componentName, importPath) => {
  return () => import(importPath).then(module => ({ default: module[componentName] }));
};

/**
 * Example: How to use with 1000+ components
 * 
 * // components-manifest.json
 * [
 *   { "name": "Component1", "path": "../components/Component1", "export": "Component1" },
 *   { "name": "Component2", "path": "../components/Component2", "export": "Component2" },
 *   // ... 1000+ more
 * ]
 * 
 * // In your code:
 * import manifest from './components-manifest.json';
 * import { generateComponentRegistry } from './utils/componentRegistryGenerator';
 * import { registerComponents } from './utils/componentLoader';
 * 
 * const registry = generateComponentRegistry(manifest);
 * registerComponents(registry);
 */

