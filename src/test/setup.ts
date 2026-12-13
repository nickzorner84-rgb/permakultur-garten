import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  localStorage.clear();
  cleanup();
  window.location.hash = '';
});
