# Craft.js Dynamic Components POC

This is a Proof of Concept demonstrating how to dynamically load and register components with Craft.js.

## Problem Statement

Craft.js only evaluates the `resolver` prop once when the Editor component mounts. If you update the resolver after the Editor has mounted (e.g., after dynamically importing a component), Craft.js does not detect or re-render the changes.

## Solution

The key solution is to **force the Editor to re-mount** when the resolver changes by using a `key` prop that increments whenever new components are loaded. This ensures Craft.js re-evaluates the resolver with the newly loaded components.

### Implementation Details

1. **Component Loader Utility** (`src/utils/componentLoader.js`)
   - Manages dynamic imports of components
   - Caches loaded components to avoid re-importing
   - Provides registry of available dynamic components

2. **Dynamic Resolver Hook** (`src/hooks/useDynamicResolver.js`)
   - Manages the resolver state (base + dynamic components)
   - Provides `editorKey` that increments when components are loaded
   - Handles loading of dynamic components

3. **Editor Re-mounting** (`src/App.jsx`)
   ```jsx
   <Editor
     key={editorKey}  // This forces re-mount when key changes
     resolver={resolver}
   >
   ```

## How to Run

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser to `http://localhost:3000`

## Usage

1. **Static Components** (always available):
   - Text
   - Container
   - Button

2. **Dynamic Components** (load on demand):
   - Card
   - Image
   - Video

3. **Loading Components**:
   - Click "Load" next to any dynamic component in the toolbox
   - Or click "Load All Dynamic Components" to load everything at once
   - The Editor will re-mount automatically, and the component will be available for use

## Key Files

- `src/App.jsx` - Main application component
- `src/hooks/useDynamicResolver.js` - Hook managing dynamic resolver
- `src/utils/componentLoader.js` - Component loading utility
- `src/components/BaseComponents.jsx` - Static components
- `src/components/DynamicComponents.jsx` - Dynamically loaded components

## Alternative Approaches

While re-mounting the Editor works, here are other potential approaches:

1. **State-based Resolver Function**: Use a resolver function that references external state, though this may not work if Craft.js caches the resolver.

2. **Editor Actions API**: Use Craft.js's internal actions to register components, though this may not be officially supported.

3. **Multiple Editors**: Use separate Editor instances for different component sets, though this is more complex.

The re-mounting approach is the most reliable and straightforward solution.

## Performance Optimizations for 1000+ Components

This POC is optimized to handle large numbers of components efficiently:

### 1. **Virtual Scrolling**
- The Toolbox uses virtual scrolling to only render visible components
- Only ~15-20 components are rendered at a time, regardless of total count
- Smooth scrolling performance even with 1000+ components

### 2. **Lazy Loading & Code Splitting**
- Components are loaded on-demand using dynamic imports
- Each component is in its own code-split chunk
- Only loads components when needed, not all at once

### 3. **Intelligent Caching**
- Component cache prevents re-importing already loaded components
- Loading promises cache prevents duplicate concurrent loads
- Instant return for cached components

### 4. **Batch Loading**
- Components are loaded in batches of 10 with 50ms delays
- Prevents browser blocking with large component lists
- Configurable batch size for different scenarios

### 5. **Search & Filter**
- Real-time search filters components before rendering
- Reduces virtual scroll list size
- Fast filtering with memoized results

### 6. **Memoization**
- React.memo on Toolbox and ComponentItem prevents unnecessary re-renders
- useMemo for resolver, filtered lists, and virtual scroll calculations
- useCallback for event handlers

### 7. **Optimized Resolver**
- Resolver only includes loaded components
- Memoized to prevent recreation on every render
- Efficient merging of base and dynamic components

## Notes

- **State Preservation**: Re-mounting the Editor will reset the editor state by default. To preserve state:
  1. Serialize the editor state before re-mounting: `const state = query.serialize()`
  2. Pass the serialized state to Frame's `json` prop after re-mounting: `<Frame json={state}>`
  3. See `src/hooks/useEditorStatePreservation.js` for a helper hook (conceptual example)

- The component cache prevents re-importing already loaded components
- The `editorKey` increment is what triggers the re-mount - this is the core solution

## Scaling to 1000+ Components

To scale this to 1000+ components:

1. **Use Component Registry Generator**: See `src/utils/componentRegistryGenerator.js`
   ```javascript
   import { generateRegistryFromNames } from './utils/componentRegistryGenerator';
   import { registerComponents } from './utils/componentLoader';
   
   const componentNames = Array.from({ length: 1000 }, (_, i) => `Component${i + 1}`);
   const registry = generateRegistryFromNames({
     basePath: '../components',
     componentNames,
   });
   registerComponents(registry);
   ```

2. **Organize Components**: Keep components in separate files for better code splitting

3. **Use Performance Monitor**: Monitor loading times with `src/utils/performanceMonitor.js`

4. **Adjust Batch Size**: Tune `BATCH_SIZE` in `componentLoader.js` based on your needs

## License

MIT

