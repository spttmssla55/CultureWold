'use client';

import React from 'react';
import Slider from './content/Slider';
import Today from './content/Today';

export default function HomePage() {
  return (
    <main style={{ padding: '24px', maxWidth: 1200, margin: '0 auto' }}>
      <Slider />
      <Today />
    </main>
  );
}
