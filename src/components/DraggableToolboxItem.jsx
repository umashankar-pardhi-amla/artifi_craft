import React from 'react';

/**
 * Draggable Toolbox Item Component
 * Makes components in the toolbox draggable to the canvas using Craft.js connectors
 * Note: connectors must be passed as prop from a component inside Editor context
 */
export const DraggableToolboxItem = ({ 
  componentName, 
  component, 
  isLoaded, 
  onLoad,
  isLoading,
  isStatic = false,
  style = {},
  connectors
}) => {

  const handleClick = () => {
    if (!isLoaded && !isStatic) {
      onLoad();
    }
  };

  // Only make draggable if component is loaded
  const canDrag = (isLoaded || isStatic) && component;

  return (
    <div
      ref={(ref) => {
        if (ref && canDrag && component && connectors) {
          // Use Craft.js connector to make it draggable
          connectors.create(ref, () => {
            return React.createElement(component, {});
          });
        }
      }}
      onClick={handleClick}
      style={{
        padding: '10px 15px',
        backgroundColor: canDrag ? '#e8f5e9' : 'white',
        border: `1px solid ${canDrag ? '#4CAF50' : '#e0e0e0'}`,
        borderLeft: isStatic ? '3px solid #2196F3' : undefined,
        borderRadius: '4px',
        margin: '2px 10px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        cursor: canDrag ? 'grab' : 'pointer',
        transition: 'all 0.2s',
        userSelect: 'none',
        ...style,
      }}
      onMouseDown={(e) => {
        if (canDrag) {
          e.currentTarget.style.cursor = 'grabbing';
        }
      }}
      onMouseUp={(e) => {
        if (canDrag) {
          e.currentTarget.style.cursor = 'grab';
        }
      }}
    >
      <span style={{ 
        fontSize: '13px', 
        fontWeight: canDrag ? '600' : '400',
        color: isStatic ? '#2196F3' : '#333',
      }}>
        {componentName}
      </span>
      {!isStatic && !isLoaded && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onLoad();
          }}
          disabled={isLoading}
          style={{
            padding: '4px 10px',
            fontSize: '11px',
            backgroundColor: '#2196F3',
            color: 'white',
            border: 'none',
            borderRadius: '3px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            opacity: isLoading ? 0.6 : 1,
          }}
        >
          Load
        </button>
      )}
      {canDrag && (
        <span style={{ fontSize: '11px', color: '#4CAF50', fontWeight: 'bold' }}>
          ✓
        </span>
      )}
    </div>
  );
};

