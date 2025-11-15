import React from 'react';

export const meta = {
  name: "test-local",
  description: "Test local template",
  size: { width: 800, height: 600 },
  props: { message: "string" },
  capabilities: { image: true, video: false }
};

export default function TestLocal({ message = "Hello from local template!", tw = (c: string) => ({}) }) {
  return (
    <div style={tw('w-full h-full flex items-center justify-center bg-blue-500 text-white')}>
      <h1 style={tw('text-6xl font-bold')}>{message}</h1>
    </div>
  );
}
