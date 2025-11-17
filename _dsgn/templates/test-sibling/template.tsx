import React from 'react';

interface SiblingProps {
  message: string;
  tw: (classes: string) => any;
}

export default function Sibling({ message, tw }: SiblingProps) {
  return (
    <div
      style={{
        ...tw('bg-green-500 text-white p-3 rounded'),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div style={tw('text-sm font-semibold')}>Sibling: {message}</div>
    </div>
  );
}
