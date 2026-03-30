/**
 * Your Manager Design System
 * Dark-first theme with vibrant accent colors
 */

export const colors = {
  // Core backgrounds
  background: '#0F0F13',
  surface: '#18181F',
  elevated: '#22222C',

  // Borders & dividers
  border: '#2C2C38',

  // Primary accent
  primary: '#6C63FF',
  primaryLight: '#8B84FF',
  primaryDark: '#5449E6',

  // Text hierarchy
  text: {
    primary: '#F2F2F5',
    secondary: '#9090A8',
    tertiary: '#55556A',
  },

  // Module accent colors
  modules: {
    passwords: '#FF6B6B',
    github: '#4ECDC4',
    expenses: '#FFB347',
    tabs: '#6C63FF',
    dashboard: '#6C63FF',
  },

  // Semantic colors
  success: '#4ECDC4',
  warning: '#FFB347',
  danger: '#FF6B6B',
  info: '#6C63FF',

  // Transaction colors
  income: '#4ECDC4',
  expense: '#FF6B6B',

  // Expense category colors
  categories: {
    food: '#FF6B6B',
    transport: '#4ECDC4',
    entertainment: '#FFB347',
    housing: '#9B59B6',
    health: '#2ECC71',
    shopping: '#E91E63',
    education: '#8B84FF',
    other: '#55556A',
  },

  // Common
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0, 0, 0, 0.6)',
  transparent: 'transparent',
} as const;

export const spacing = {
  /** 0px */
  none: 0,
  /** 2px */
  '2xs': 2,
  /** 4px */
  xs: 4,
  /** 8px */
  sm: 8,
  /** 12px */
  md: 12,
  /** 16px */
  lg: 16,
  /** 20px */
  xl: 20,
  /** 24px */
  '2xl': 24,
  /** 32px */
  '3xl': 32,
  /** 40px */
  '4xl': 40,
  /** 48px */
  '5xl': 48,
  /** 64px */
  '6xl': 64,
  /** 80px */
  '7xl': 80,
  /** 96px */
  '8xl': 96,
} as const;

export const typography = {
  fontSize: {
    /** 10px */
    '2xs': 10,
    /** 12px - Labels */
    xs: 12,
    /** 14px - Body medium */
    sm: 14,
    /** 15px - Body large */
    base: 15,
    /** 16px */
    md: 16,
    /** 18px - Headline medium */
    lg: 18,
    /** 20px */
    xl: 20,
    /** 22px - Headline large */
    '2xl': 22,
    /** 24px */
    '3xl': 24,
    /** 28px */
    '4xl': 28,
    /** 32px - Display */
    '5xl': 32,
    /** 36px */
    '6xl': 36,
    /** 48px */
    '7xl': 48,
  },

  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },

  lineHeight: {
    none: 1,
    tight: 1.25,
    snug: 1.375,
    normal: 1.5,
    relaxed: 1.625,
    loose: 2,
  },

  // Predefined text styles
  variants: {
    display: {
      fontSize: 32,
      fontWeight: '700' as const,
      lineHeight: 1.25,
    },
    headlineLarge: {
      fontSize: 22,
      fontWeight: '600' as const,
      lineHeight: 1.375,
    },
    headlineMedium: {
      fontSize: 18,
      fontWeight: '600' as const,
      lineHeight: 1.375,
    },
    bodyLarge: {
      fontSize: 15,
      fontWeight: '400' as const,
      lineHeight: 1.5,
    },
    bodyMedium: {
      fontSize: 14,
      fontWeight: '400' as const,
      lineHeight: 1.5,
    },
    label: {
      fontSize: 12,
      fontWeight: '500' as const,
      lineHeight: 1.5,
    },
    caption: {
      fontSize: 10,
      fontWeight: '400' as const,
      lineHeight: 1.5,
    },
  },
} as const;

export const borderRadius = {
  /** 0px */
  none: 0,
  /** 4px */
  sm: 4,
  /** 8px */
  md: 8,
  /** 12px - Cards, buttons */
  lg: 12,
  /** 16px - Bottom sheets */
  xl: 16,
  /** 20px */
  '2xl': 20,
  /** 24px */
  '3xl': 24,
  /** 9999px - Full rounded (pills, avatars) */
  full: 9999,
} as const;

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
} as const;

export const animation = {
  duration: {
    instant: 0,
    fast: 100,
    normal: 150,
    slow: 300,
    slower: 500,
  },
} as const;

// Module theme configurations
export const moduleThemes = {
  dashboard: {
    accent: colors.modules.dashboard,
    icon: 'home',
    label: 'Home',
  },
  passwords: {
    accent: colors.modules.passwords,
    icon: 'lock',
    label: 'Vault',
  },
  github: {
    accent: colors.modules.github,
    icon: 'github',
    label: 'GitHub',
  },
  expenses: {
    accent: colors.modules.expenses,
    icon: 'dollar-sign',
    label: 'Spend',
  },
  tabs: {
    accent: colors.modules.tabs,
    icon: 'layers',
    label: 'Tabs',
  },
} as const;

// Layout constants
export const layout = {
  sidebarWidth: 220,
  bottomNavHeight: 64,
  headerHeight: 56,
  cardBorderWidth: 0.5,
  inputBorderWidth: 1,
  maxContentWidth: 600,
} as const;

// Export combined theme object
export const theme = {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
  animation,
  moduleThemes,
  layout,
} as const;

export type Theme = typeof theme;
export type Colors = typeof colors;
export type Spacing = typeof spacing;
export type Typography = typeof typography;
export type BorderRadius = typeof borderRadius;
