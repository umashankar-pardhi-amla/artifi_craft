import React, { useState, useMemo, useCallback, memo } from 'react';
import { DraggableToolboxItem } from './DraggableToolboxItem';

// Virtual scrolling configuration
const ITEM_HEIGHT = 50; // Height of each component item
const VISIBLE_ITEMS = 15; // Number of visible items at once
const BUFFER = 5; // Extra items to render above/below viewport

/**
 * Virtualized Toolbox Component - Optimized for 1000+ components
 * Uses virtual scrolling to only render visible items
 */
export const VirtualizedToolbox = memo(({ 
  availableComponents, 
  loadedComponents, 
  onLoadComponent, 
  onPreloadAll,
  isLoading,
  resolver,
  connectors
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [scrollTop, setScrollTop] = useState(0);
  const scrollContainerRef = React.useRef(null);

  // Filter components based on search query
  const filteredComponents = useMemo(() => {
    if (!searchQuery.trim()) {
      return availableComponents;
    }
    const query = searchQuery.toLowerCase();
    return availableComponents.filter(name => 
      name.toLowerCase().includes(query)
    );
  }, [availableComponents, searchQuery]);

  // Calculate virtual scrolling
  const virtualScrollData = useMemo(() => {
    const totalHeight = filteredComponents.length * ITEM_HEIGHT;
    const startIndex = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - BUFFER);
    const endIndex = Math.min(
      filteredComponents.length,
      startIndex + VISIBLE_ITEMS + BUFFER * 2
    );
    const visibleItems = filteredComponents.slice(startIndex, endIndex);
    const offsetY = startIndex * ITEM_HEIGHT;

    return {
      totalHeight,
      startIndex,
      endIndex,
      visibleItems,
      offsetY,
    };
  }, [filteredComponents, scrollTop]);

  const handleScroll = useCallback((e) => {
    setScrollTop(e.target.scrollTop);
  }, []);

  const handleLoadComponent = useCallback((componentName) => {
    onLoadComponent([componentName]);
  }, [onLoadComponent]);

  return (
    <div style={{
      width: '300px',
      height: '100vh',
      backgroundColor: '#f5f5f5',
      borderLeft: '1px solid #ddd',
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '-2px 0 8px rgba(0,0,0,0.1)',
    }}>
      <div style={{ padding: '20px', borderBottom: '1px solid #ddd' }}>
        <h2 style={{ marginTop: 0, fontSize: '18px', color: '#333', marginBottom: '15px' }}>
          Component Toolbox
        </h2>
        
        {/* Search Input */}
        <input
          type="text"
          placeholder="Search components..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '8px 12px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '14px',
            marginBottom: '15px',
          }}
        />

        {/* Static Components Section */}
        <div style={{ marginBottom: '15px' }}>
          <h3 style={{ fontSize: '12px', color: '#666', marginBottom: '8px', textTransform: 'uppercase' }}>
            Static (Always Available)
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {['Text', 'Container', 'Button'].map(name => (
              <DraggableToolboxItem
                key={name}
                componentName={name}
                component={resolver[name]}
                isLoaded={true}
                isStatic={true}
                connectors={connectors}
              />
            ))}
          </div>
        </div>

        {/* Results Count */}
        <div style={{ fontSize: '12px', color: '#666', marginBottom: '10px' }}>
          {filteredComponents.length} of {availableComponents.length} components
          {searchQuery && ` (filtered)`}
        </div>
      </div>

      {/* Virtual Scrolled List */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          position: 'relative',
        }}
      >
        <div style={{ height: virtualScrollData.totalHeight, position: 'relative' }}>
          <div style={{ transform: `translateY(${virtualScrollData.offsetY}px)` }}>
            {virtualScrollData.visibleItems.map((name, index) => (
              <DraggableToolboxItem
                key={name}
                componentName={name}
                component={resolver[name]}
                isLoaded={loadedComponents.includes(name)}
                onLoad={() => handleLoadComponent(name)}
                isLoading={isLoading}
                style={{ height: ITEM_HEIGHT }}
                connectors={connectors}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div style={{ padding: '15px', borderTop: '1px solid #ddd', backgroundColor: 'white' }}>
        <button
          onClick={onPreloadAll}
          disabled={isLoading || filteredComponents.every(name => loadedComponents.includes(name))}
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: '#2196F3',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            fontSize: '14px',
            fontWeight: 'bold',
            opacity: isLoading ? 0.6 : 1,
            marginBottom: '10px',
          }}
        >
          {isLoading ? 'Loading...' : `Load All (${filteredComponents.filter(n => !loadedComponents.includes(n)).length})`}
        </button>
        <p style={{ margin: 0, fontSize: '11px', color: '#999', textAlign: 'center' }}>
          {loadedComponents.length} loaded
        </p>
      </div>
    </div>
  );
});

VirtualizedToolbox.displayName = 'VirtualizedToolbox';


