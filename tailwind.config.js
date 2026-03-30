/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './screens/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Core backgrounds
        background: '#0F0F13',
        surface: '#18181F',
        elevated: '#22222C',

        // Borders & dividers
        border: '#2C2C38',

        // Primary accent
        primary: {
          DEFAULT: '#6C63FF',
          light: '#8B84FF',
          dark: '#5449E6',
        },

        // Text hierarchy
        text: {
          primary: '#F2F2F5',
          secondary: '#9090A8',
          tertiary: '#55556A',
        },

        // Module accent colors
        passwords: '#FF6B6B',
        github: '#4ECDC4',
        expenses: '#FFB347',
        tabs: '#6C63FF',

        // Semantic colors
        success: '#4ECDC4',
        warning: '#FFB347',
        danger: '#FF6B6B',
        info: '#6C63FF',

        // Transaction colors
        income: '#4ECDC4',
        expense: '#FF6B6B',

        // Expense categories
        category: {
          food: '#FF6B6B',
          transport: '#4ECDC4',
          entertainment: '#FFB347',
          housing: '#9B59B6',
          health: '#2ECC71',
          shopping: '#E91E63',
          education: '#8B84FF',
          other: '#55556A',
        },
      },

      spacing: {
        '2xs': '2px',
        xs: '4px',
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '20px',
        '2xl': '24px',
        '3xl': '32px',
        '4xl': '40px',
        '5xl': '48px',
        '6xl': '64px',
        '7xl': '80px',
        '8xl': '96px',
      },

      fontSize: {
        '2xs': ['10px', { lineHeight: '1.5' }],
        xs: ['12px', { lineHeight: '1.5' }],
        sm: ['14px', { lineHeight: '1.5' }],
        base: ['15px', { lineHeight: '1.5' }],
        md: ['16px', { lineHeight: '1.5' }],
        lg: ['18px', { lineHeight: '1.375' }],
        xl: ['20px', { lineHeight: '1.375' }],
        '2xl': ['22px', { lineHeight: '1.375' }],
        '3xl': ['24px', { lineHeight: '1.25' }],
        '4xl': ['28px', { lineHeight: '1.25' }],
        '5xl': ['32px', { lineHeight: '1.25' }],
        '6xl': ['36px', { lineHeight: '1.25' }],
        '7xl': ['48px', { lineHeight: '1' }],
      },

      fontWeight: {
        regular: '400',
        medium: '500',
        semibold: '600',
        bold: '700',
      },

      borderRadius: {
        none: '0px',
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        '2xl': '20px',
        '3xl': '24px',
        full: '9999px',
      },

      borderWidth: {
        DEFAULT: '0.5px',
        0: '0px',
        1: '1px',
        2: '2px',
      },

      animation: {
        'fade-in': 'fadeIn 150ms ease-out',
        'slide-up': 'slideUp 150ms ease-out',
      },

      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },

      transitionDuration: {
        instant: '0ms',
        fast: '100ms',
        normal: '150ms',
        slow: '300ms',
        slower: '500ms',
      },
    },
  },
  plugins: [],
};
