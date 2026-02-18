'use client';

import { useEffect } from 'react';

/**
 * DevTools component - development-only utilities
 * Renders nothing in the DOM
 * 
 * Integrates errplay for persistent error logging across HMR reloads
 */
export function DevTools() {
  useEffect(() => {
    // Only run in development - dead-code eliminated in production
    if (process.env.NODE_ENV === 'development') {
      import('errplay/client').then(module => {
        module.initErrplay({ endpoint: '/api/dev/errors' });
      }).catch(err => {
        console.warn('[DevTools] Failed to initialize errplay:', err);
      });
    }
  }, []);

  // This component renders nothing
  return null;
}
