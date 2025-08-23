import { Inter, DM_Sans, JetBrains_Mono, Poppins, Lora, Merriweather, Source_Code_Pro, Oxanium, Playfair_Display, Quicksand, Open_Sans, Montserrat, IBM_Plex_Mono, Libre_Baskerville, IBM_Plex_Sans, Space_Grotesk, Fira_Code, Architects_Daughter, Outfit, Plus_Jakarta_Sans, Source_Serif_4, Poiret_One } from 'next/font/google';

// The Font Palette. The single source of truth for available fonts.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter-fallback', weight: ['400'] });
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans-fallback', weight: ['400', '500', '700'] });
const jetBrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono-fallback', weight: ['400'] });
const poppins = Poppins({ subsets: ['latin'], variable: '--font-poppins-fallback', weight: ['400', '700'] });
const lora = Lora({ subsets: ['latin'], variable: '--font-lora-fallback', weight: ['400'] });
const merriweather = Merriweather({ subsets: ['latin'], variable: '--font-merriweather-fallback', weight: ['400'] });
const sourceCodePro = Source_Code_Pro({ subsets: ['latin'], variable: '--font-source-code-pro-fallback', weight: ['400'] });
const oxanium = Oxanium({ subsets: ['latin'], variable: '--font-oxanium-fallback' });
const playfairDisplay = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair-display-fallback' });
const quicksand = Quicksand({ subsets: ['latin'], variable: '--font-quicksand-fallback' });
const openSans = Open_Sans({ subsets: ['latin'], variable: '--font-open-sans-fallback' });
const montserrat = Montserrat({ subsets: ['latin'], variable: '--font-montserrat-fallback' });
const ibmPlexMono = IBM_Plex_Mono({ subsets: ['latin'], variable: '--font-ibm-plex-mono-fallback', weight: ['100', '200', '300', '400', '500', '600', '700'] });
const libreBaskerville = Libre_Baskerville({ subsets: ['latin'], variable: '--font-libre-baskerville-fallback', weight: ['400', '700'] });
const ibmPlexSans = IBM_Plex_Sans({ subsets: ['latin'], variable: '--font-ibm-plex-sans-fallback', weight: ['400'] });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk-fallback', weight: ['400'] });
const firaCode = Fira_Code({ subsets: ['latin'], variable: '--font-fira-code-fallback', weight: ['400'] });
const architectsDaughter = Architects_Daughter({ subsets: ['latin'], variable: '--font-architects-daughter-fallback', weight: ['400'] });
const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit-fallback', weight: ['400'] });
const plusJakartaSans = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-plus-jakarta-sans-fallback', weight: ['400'] });
const sourceSerif4 = Source_Serif_4({ subsets: ['latin'], variable: '--font-source-serif-4-fallback', weight: ['400'] });
const poiretOne = Poiret_One({ subsets: ['latin'], variable: '--font-poiret-one-fallback', weight: ['400'] });

export const fonts = {
  inter,
  'dm-sans': dmSans,
  'jetbrains-mono': jetBrainsMono,
  poppins,
  lora,
  merriweather,
  'source-code-pro': sourceCodePro,
  oxanium,
  'playfair-display': playfairDisplay,
  quicksand,
  'open-sans': openSans,
  montserrat,
  'ibm-plex-mono': ibmPlexMono,
  'libre-baskerville': libreBaskerville,
  'ibm-plex-sans': ibmPlexSans,
  'space-grotesk': spaceGrotesk,
  'fira-code': firaCode,
  'architects-daughter': architectsDaughter,
  outfit,
  'plus-jakarta-sans': plusJakartaSans,
  'source-serif-4': sourceSerif4,
  'poiret-one': poiretOne,
};

export const modeMeta = [
    { name: 'light', label: 'Light' },
    { name: 'dark', label: 'Dark' },
    { name: 'system', label: 'System' },
];

export const customThemesMeta = [
    { name: 'modern-minimal', label: 'Modern Minimal' },
    { name: 't3-chat', label: 'T3 Chat' },
    { name: 'twitter', label: 'Twitter' },
    { name: 'mocha-mousse', label: 'Mocha Mousse' },
    { name: 'bubblegum', label: 'Bubblegum' },
    { name: 'doom-64', label: 'Doom 64' },
    { name: 'catppuccin', label: 'Catppuccin' },
    { name: 'graphite', label: 'Graphite' },
    { name: 'perpetuity', label: 'Perpetuity' },
    { name: 'kodama-grove', label: 'Kodama Grove' },
    { name: 'cosmic-night', label: 'Cosmic Night' },
    { name: 'tangerine', label: 'Tangerine' },
    { name: 'quantum-rose', label: 'Quantum Rose' },
    { name: 'nature', label: 'Nature' },
    { name: 'bold-tech', label: 'Bold Tech' },
    { name: 'elegant-luxury', label: 'Elegant Luxury' },
    { name: 'amber-minimal', label: 'Amber Minimal' },
    { name: 'supabase', label: 'Supabase' },
    { name: 'neo-brutalism', label: 'Neo Brutalism' },
    { name: 'solar-dusk', label: 'Solar Dusk' },
    { name: 'claymorphism', label: 'Claymorphism' },
    { name: 'cyberpunk', label: 'Cyberpunk' },
    { name: 'pastel-dreams', label: 'Pastel Dreams' },
    { name: 'clean-slate', label: 'Clean Slate' },
    { name: 'caffeine', label: 'Caffeine' },
    { name: 'ocean-breeze', label: 'Ocean Breeze' },
    { name: 'retro-arcade', label: 'Retro Arcade' },
    { name: 'midnight-bloom', label: 'Midnight Bloom' },
    { name: 'candyland', label: 'Candyland' },
    { name: 'northern-lights', label: 'Northern Lights' },
    { name: 'vintage-paper', label: 'Vintage Paper' },
    { name: 'sunset-horizon', label: 'Sunset Horizon' },
    { name: 'starry-night', label: 'Starry Night' },
    { name: 'claude', label: 'Claude' },
    { name: 'vercel', label: 'Vercel' },
    { name: 'mono', label: 'Mono' },
];
