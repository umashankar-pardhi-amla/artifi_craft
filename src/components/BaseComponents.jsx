import React from 'react';
import { useNode } from '@craftjs/core';

// Static Text Component
export const Text = ({ text = 'Text Component', fontSize = 16, color = '#000' }) => {
  const {
    connectors: { connect, drag },
    isSelected,
  } = useNode((state) => ({
    isSelected: state.events.selected,
  }));

  return (
    <div
      ref={(ref) => connect(drag(ref))}
      style={{
        padding: '10px',
        border: isSelected ? '2px solid #4CAF50' : '2px solid transparent',
        cursor: 'move',
        fontSize: `${fontSize}px`,
        color: color,
      }}
    >
      {text}
    </div>
  );
};

Text.craft = {
  displayName: 'Text',
  props: {
    text: 'Text Component',
    fontSize: 16,
    color: '#000',
  },
};

// Static Container Component
export const Container = ({ children, padding = 20, backgroundColor = '#f0f0f0' }) => {
  const {
    connectors: { connect, drag },
    isSelected,
  } = useNode((state) => ({
    isSelected: state.events.selected,
  }));

  return (
    <div
      ref={(ref) => connect(drag(ref))}
      style={{
        padding: `${padding}px`,
        backgroundColor,
        border: isSelected ? '2px solid #2196F3' : '2px solid transparent',
        minHeight: '100px',
        cursor: 'move',
      }}
    >
      {children}
    </div>
  );
};

Container.craft = {
  displayName: 'Container',
  props: {
    padding: 20,
    backgroundColor: '#f0f0f0',
  },
};

// Static Button Component
export const Button = ({ text = 'Click Me', onClick, variant = 'primary' }) => {
  const {
    connectors: { connect, drag },
    isSelected,
  } = useNode((state) => ({
    isSelected: state.events.selected,
  }));

  const buttonStyles = {
    primary: { backgroundColor: '#2196F3', color: 'white' },
    secondary: { backgroundColor: '#757575', color: 'white' },
    success: { backgroundColor: '#4CAF50', color: 'white' },
  };

  return (
    <button
      ref={(ref) => connect(drag(ref))}
      onClick={onClick}
      style={{
        padding: '10px 20px',
        border: isSelected ? '2px solid #FF9800' : '2px solid transparent',
        cursor: 'move',
        ...buttonStyles[variant],
        borderRadius: '4px',
        border: 'none',
      }}
    >
      {text}
    </button>
  );
};

Button.craft = {
  displayName: 'Button',
  props: {
    text: 'Click Me',
    variant: 'primary',
  },
};

