import React from 'react';
import { useEditor } from '@craftjs/core';
import { VirtualizedToolbox } from './VirtualizedToolbox';

/**
 * Toolbox Wrapper - Must be inside Editor context
 * Provides editor connectors to toolbox items
 * Uses React Portal to render outside Editor DOM tree while maintaining context
 */
export const ToolboxWrapper = ({ 
  availableComponents, 
  loadedComponents, 
  onLoadComponent, 
  onPreloadAll,
  isLoading,
  resolver
}) => {
  const { connectors } = useEditor();

  // Render toolbox with fixed positioning
  // It's inside Editor context for connectors but visually positioned outside
  return (
    <div style={{ position: 'fixed', top: 0, right: 0, zIndex: 1000 }}>
      <VirtualizedToolbox
        availableComponents={availableComponents}
        loadedComponents={loadedComponents}
        onLoadComponent={onLoadComponent}
        onPreloadAll={onPreloadAll}
        isLoading={isLoading}
        resolver={resolver}
        connectors={connectors}
      />
    </div>
  );
};

