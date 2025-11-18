import React from 'react';
import { useNode } from '@craftjs/core';

// Dynamic Card Component (loaded on demand)
export const Card = ({ title = 'Card Title', content = 'Card content goes here', imageUrl }) => {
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
        border: isSelected ? '2px solid #9C27B0' : '2px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        backgroundColor: 'white',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        cursor: 'move',
        maxWidth: '300px',
      }}
    >
      {imageUrl && (
        <img
          src={imageUrl}
          alt={title}
          style={{ width: '100%', height: '150px', objectFit: 'cover', borderRadius: '4px', marginBottom: '12px' }}
        />
      )}
      <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 'bold' }}>{title}</h3>
      <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>{content}</p>
    </div>
  );
};

Card.craft = {
  displayName: 'Card',
  props: {
    title: 'Card Title',
    content: 'Card content goes here',
    imageUrl: '',
  },
};

// Dynamic Image Component (loaded on demand)
export const Image = ({ src = 'https://via.placeholder.com/300x200', alt = 'Image', width = 300, height = 200 }) => {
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
        border: isSelected ? '2px solid #FF5722' : '2px solid transparent',
        cursor: 'move',
        display: 'inline-block',
      }}
    >
      <img
        src={src}
        alt={alt}
        style={{
          width: `${width}px`,
          height: `${height}px`,
          objectFit: 'cover',
          display: 'block',
        }}
      />
    </div>
  );
};

Image.craft = {
  displayName: 'Image',
  props: {
    src: 'https://via.placeholder.com/300x200',
    alt: 'Image',
    width: 300,
    height: 200,
  },
};

// Dynamic Video Component (loaded on demand)
export const Video = ({ src, width = 560, height = 315 }) => {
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
        border: isSelected ? '2px solid #E91E63' : '2px solid transparent',
        cursor: 'move',
        display: 'inline-block',
      }}
    >
      <iframe
        width={width}
        height={height}
        src={src}
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        title="Video"
      />
    </div>
  );
};

Video.craft = {
  displayName: 'Video',
  props: {
    src: '',
    width: 560,
    height: 315,
  },
};

