'use client';

import { useEffect } from 'react';

/**
 * Test page to verify errplay is working
 * Triggers various errors that should be caught by errplay
 */
export default function ErrplayTestPage() {
  useEffect(() => {
    // Test 1: console.error (should be caught by errplay)
    console.error('[Test 1] This is a console.error from errplay test');

    // Test 2: Real uncaught exception (not wrapped in try/catch)
    setTimeout(() => {
      throw new Error('[Test 2] Uncaught exception from setTimeout');
    }, 1000);

    // Test 3: Unhandled promise rejection
    setTimeout(() => {
      Promise.reject('[Test 3] Unhandled promise rejection');
    }, 2000);

    // Test 4: console.error with object
    console.error('[Test 4] Error with object:', {
      message: 'Complex error',
      code: 500,
      details: { nested: { data: 'value' } }
    });
  }, []);

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h1>Errplay Integration Test</h1>
      <p>Check your server terminal - you should see errors logged from errplay:</p>
      <ul>
        <li>Test 1: console.error (immediate)</li>
        <li>Test 2: Uncaught exception from setTimeout (1s delay)</li>
        <li>Test 3: Unhandled promise rejection (2s delay)</li>
        <li>Test 4: console.error with complex object</li>
      </ul>
      <p style={{ marginTop: '20px', color: 'green' }}>
        ✅ Test page loaded - check terminal output
      </p>
      <button
        onClick={() => {
          throw new Error('[Test 5] Error thrown from button click');
        }}
        style={{
          marginTop: '20px',
          padding: '10px 20px',
          backgroundColor: '#dc2626',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer'
        }}
      >
        Click to Throw Error (Test 5)
      </button>
    </div>
  );
}
