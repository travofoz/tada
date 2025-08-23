"use client";

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';

const CURSOR_COLORS = [
  'oklch(var(--primary))',
  'oklch(var(--accent))',
  'oklch(var(--destructive))',
  'oklch(var(--secondary))',
  '#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'
];

export function LiveCursors({ projectId, children }) {
  const { data: session } = useSession();
  const [cursors, setCursors] = useState({});
  const [ws, setWs] = useState(null);
  const containerRef = useRef(null);
  const userColor = useRef(CURSOR_COLORS[Math.floor(Math.random() * CURSOR_COLORS.length)]);

  useEffect(() => {
    if (!session?.user?.id || !projectId) return;

    // Initialize WebSocket connection for real-time cursors
    const websocket = new WebSocket(`ws://localhost:3701/collaboration/${projectId}`);
    
    websocket.onopen = () => {
      console.log('Cursor WebSocket connected');
      websocket.send(JSON.stringify({
        type: 'join',
        userId: session.user.id,
        userName: session.user.name,
        color: userColor.current
      }));
    };

    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case 'cursor_move':
          if (data.userId !== session.user.id) {
            setCursors(prev => ({
              ...prev,
              [data.userId]: {
                x: data.x,
                y: data.y,
                userName: data.userName,
                color: data.color,
                lastSeen: Date.now()
              }
            }));
          }
          break;
          
        case 'user_left':
          setCursors(prev => {
            const newCursors = { ...prev };
            delete newCursors[data.userId];
            return newCursors;
          });
          break;
      }
    };

    websocket.onclose = () => {
      console.log('Cursor WebSocket disconnected');
    };

    setWs(websocket);

    return () => {
      websocket.close();
    };
  }, [session?.user?.id, projectId]);

  useEffect(() => {
    if (!ws || !containerRef.current) return;

    const handleMouseMove = (e) => {
      const rect = containerRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      ws.send(JSON.stringify({
        type: 'cursor_move',
        x: Math.max(0, Math.min(100, x)),
        y: Math.max(0, Math.min(100, y)),
        userId: session?.user?.id,
        userName: session?.user?.name,
        color: userColor.current
      }));
    };

    const container = containerRef.current;
    container.addEventListener('mousemove', handleMouseMove);

    return () => {
      container.removeEventListener('mousemove', handleMouseMove);
    };
  }, [ws, session?.user]);

  // Clean up stale cursors
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setCursors(prev => {
        const filtered = Object.fromEntries(
          Object.entries(prev).filter(([_, cursor]) => now - cursor.lastSeen < 5000)
        );
        return filtered;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div ref={containerRef} className="relative w-full h-full">
      {children}
      
      {/* Render other users' cursors */}
      {Object.entries(cursors).map(([userId, cursor]) => (
        <div
          key={userId}
          className="pointer-events-none fixed z-50 transition-all duration-75 ease-out"
          style={{
            left: `${cursor.x}%`,
            top: `${cursor.y}%`,
            transform: 'translate(-50%, -50%)'
          }}
        >
          {/* Cursor pointer */}
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            className="drop-shadow-md"
          >
            <path
              d="M3 3L17 8L9 10L7 18L3 3Z"
              fill={cursor.color}
              stroke="white"
              strokeWidth="1"
            />
          </svg>
          
          {/* User name label */}
          <div
            className="absolute top-5 left-2 px-2 py-1 rounded text-xs font-medium text-white whitespace-nowrap"
            style={{
              backgroundColor: cursor.color,
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
          >
            {cursor.userName}
          </div>
        </div>
      ))}
    </div>
  );
}