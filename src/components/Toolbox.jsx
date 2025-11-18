import React from 'react';

export const Toolbox = ({ 
  availableComponents, 
  loadedComponents, 
  onLoadComponent, 
  onPreloadAll,
  isLoading 
}) => {
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      right: 0,
      width: '250px',
      height: '100vh',
      backgroundColor: '#f5f5f5',
      borderLeft: '1px solid #ddd',
      padding: '20px',
      overflowY: 'auto',
      boxShadow: '-2px 0 8px rgba(0,0,0,0.1)',
      zIndex: 1000,
    }}>
      <h2 style={{ marginTop: 0, fontSize: '18px', color: '#333' }}>Component Toolbox</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
          Static Components (Always Available)
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <ComponentItem name="Text" isLoaded={true} />
          <ComponentItem name="Container" isLoaded={true} />
          <ComponentItem name="Button" isLoaded={true} />
        </div>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
          Dynamic Components
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {availableComponents.map(name => (
            <ComponentItem
              key={name}
              name={name}
              isLoaded={loadedComponents.includes(name)}
              onLoad={() => onLoadComponent([name])}
              isLoading={isLoading}
            />
          ))}
        </div>
      </div>

      <button
        onClick={onPreloadAll}
        disabled={isLoading || availableComponents.every(name => loadedComponents.includes(name))}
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
        }}
      >
        {isLoading ? 'Loading...' : 'Load All Dynamic Components'}
      </button>

      <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#e3f2fd', borderRadius: '4px' }}>
        <p style={{ margin: 0, fontSize: '12px', color: '#1976d2' }}>
          <strong>Tip:</strong> Drag components from the toolbox to the canvas on the left.
        </p>
      </div>
    </div>
  );
};

const ComponentItem = ({ name, isLoaded, onLoad, isLoading }) => {
  return (
    <div
      style={{
        padding: '10px',
        backgroundColor: isLoaded ? '#e8f5e9' : 'white',
        border: `1px solid ${isLoaded ? '#4CAF50' : '#ddd'}`,
        borderRadius: '4px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <span style={{ fontSize: '14px', fontWeight: isLoaded ? 'bold' : 'normal' }}>
        {name}
      </span>
      {!isLoaded && (
        <button
          onClick={onLoad}
          disabled={isLoading}
          style={{
            padding: '4px 8px',
            fontSize: '12px',
            backgroundColor: '#2196F3',
            color: 'white',
            border: 'none',
            borderRadius: '3px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
          }}
        >
          Load
        </button>
      )}
      {isLoaded && (
        <span style={{ fontSize: '12px', color: '#4CAF50' }}>✓ Loaded</span>
      )}
    </div>
  );
};

