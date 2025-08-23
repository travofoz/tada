/**
 * @fileoverview Categorized Theme Organization
 * Organizes the 35 themes into logical categories for better UX
 */

export const themeCategories = {
  professional: {
    label: "Professional",
    description: "Clean, business-ready themes",
    themes: [
      'modern-minimal',
      'clean-slate', 
      'elegant-luxury',
      'graphite',
      'mono',
      'amber-minimal'
    ]
  },
  
  brand: {
    label: "Brand Inspired", 
    description: "Themes inspired by popular brands",
    themes: [
      'twitter',
      't3-chat',
      'claude',
      'supabase',
      'vercel'
    ]
  },

  nature: {
    label: "Nature & Space",
    description: "Themes inspired by the natural world",
    themes: [
      'ocean-breeze',
      'northern-lights', 
      'starry-night',
      'cosmic-night',
      'kodama-grove',
      'nature',
      'solar-dusk',
      'sunset-horizon',
      'midnight-bloom'
    ]
  },

  creative: {
    label: "Fun & Creative",
    description: "Vibrant, playful, and experimental themes", 
    themes: [
      'bubblegum',
      'candyland',
      'cyberpunk',
      'doom-64',
      'quantum-rose',
      'pastel-dreams',
      'tangerine',
      'caffeine',
      'bold-tech'
    ]
  },

  retro: {
    label: "Retro & Vintage",
    description: "Nostalgic and classic-inspired themes",
    themes: [
      'vintage-paper',
      'retro-arcade', 
      'neo-brutalism',
      'claymorphism'
    ]
  },

  premium: {
    label: "Premium & Unique",
    description: "Distinctive, high-end themes",
    themes: [
      'catppuccin',
      'perpetuity',
      'mocha-mousse'
    ]
  }
}

/**
 * Get all themes organized by category
 */
export function getCategorizedThemes() {
  return themeCategories
}

/**
 * Get category for a specific theme
 */
export function getThemeCategory(themeName) {
  for (const [categoryKey, category] of Object.entries(themeCategories)) {
    if (category.themes.includes(themeName)) {
      return {
        key: categoryKey,
        ...category
      }
    }
  }
  return null
}

/**
 * Get themes in a specific category
 */
export function getThemesByCategory(categoryKey) {
  return themeCategories[categoryKey]?.themes || []
}