/**
 * Chart color utilities for converting CSS variables to chart-compatible colors
 * Recharts and other chart libraries don't understand oklch() or CSS custom properties
 */

// Static color mappings for chart libraries
// These are fallback colors that work universally
export const CHART_COLORS = {
  primary: '#3b82f6',      // Blue
  secondary: '#64748b',    // Slate
  destructive: '#ef4444',  // Red
  success: '#10b981',      // Emerald
  warning: '#f59e0b',      // Amber
  info: '#06b6d4',         // Cyan
  muted: '#9ca3af',        // Gray
  accent: '#8b5cf6',       // Purple
}

// Theme-aware color mappings
export const getChartColors = (theme = 'light') => {
  if (theme === 'dark') {
    return {
      primary: '#60a5fa',      // Lighter blue for dark mode
      secondary: '#94a3b8',    // Lighter slate
      destructive: '#f87171',  // Lighter red
      success: '#34d399',      // Lighter emerald
      warning: '#fbbf24',      // Lighter amber
      info: '#22d3ee',         // Lighter cyan
      muted: '#d1d5db',        // Lighter gray
      accent: '#a78bfa',       // Lighter purple
      background: '#0f172a',   // Dark background
      foreground: '#f8fafc',   // Light foreground
      border: '#334155',       // Dark border
    }
  }
  
  // Light mode colors
  return {
    primary: '#3b82f6',
    secondary: '#64748b',
    destructive: '#ef4444',
    success: '#10b981',
    warning: '#f59e0b',
    info: '#06b6d4',
    muted: '#9ca3af',
    accent: '#8b5cf6',
    background: '#ffffff',
    foreground: '#0f172a',
    border: '#e2e8f0',
  }
}

// Priority colors for task charts
export const PRIORITY_COLORS = {
  urgent: '#dc2626',    // Red-600
  high: '#ea580c',      // Orange-600
  medium: '#2563eb',    // Blue-600
  low: '#059669',       // Emerald-600
}

// Status colors for task charts
export const STATUS_COLORS = {
  pending: '#6b7280',      // Gray-500
  in_progress: '#2563eb',  // Blue-600
  completed: '#059669',    // Emerald-600
  cancelled: '#dc2626',    // Red-600
  blocked: '#dc2626',      // Red-600
}

// Chart theme configurations
export const CHART_THEME = {
  light: {
    backgroundColor: '#ffffff',
    textColor: '#374151',
    gridColor: '#f3f4f6',
    tooltipBackground: '#ffffff',
    tooltipBorder: '#e5e7eb',
    tooltipShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
  },
  dark: {
    backgroundColor: '#0f172a',
    textColor: '#f8fafc',
    gridColor: '#1e293b',
    tooltipBackground: '#1e293b',
    tooltipBorder: '#334155',
    tooltipShadow: '0 4px 6px -1px rgb(0 0 0 / 0.3)',
  }
}

// Utility function to get color value
export const getChartColor = (colorKey, theme = 'light') => {
  const colors = getChartColors(theme)
  return colors[colorKey] || CHART_COLORS[colorKey] || '#6b7280'
}

// Generate color palette for multi-series charts
export const generateColorPalette = (count, theme = 'light') => {
  const baseColors = Object.values(getChartColors(theme))
  const palette = []
  
  for (let i = 0; i < count; i++) {
    palette.push(baseColors[i % baseColors.length])
  }
  
  return palette
}