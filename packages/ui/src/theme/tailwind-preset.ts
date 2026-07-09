/**
 * Tailwind preset for the customer portal (shadcn/ui).
 *
 * Usage in `apps/portal/tailwind.config.ts`:
 *
 *   import preset from '@logicalis/ui/theme/tailwind-preset';
 *   export default { presets: [preset], content: [appGlob] };
 *
 *   const appGlob = './src/**\/' + '*' + '.{ts,tsx}';
 */

import type { Config } from 'tailwindcss';
import { colors, spacing, radius, typography } from './tokens.js';

export const tailwindPreset: Partial<Config> = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: colors.brand.primary,
          hover: colors.brand.primaryHover,
          active: colors.brand.primaryActive,
        },
        success: colors.brand.success,
        warning: colors.brand.warning,
        danger: colors.brand.error,
        info: colors.brand.info,
        health: colors.health,
        stage: colors.stage,
        severity: colors.severity,
        neutral: colors.neutral,
      },
      spacing: {
        xs: `${spacing.xs}px`,
        sm: `${spacing.sm}px`,
        md: `${spacing.md}px`,
        lg: `${spacing.lg}px`,
        xl: `${spacing.xl}px`,
        xxl: `${spacing.xxl}px`,
        xxxl: `${spacing.xxxl}px`,
      },
      borderRadius: {
        none: '0',
        sm: `${radius.sm}px`,
        base: `${radius.base}px`,
        md: `${radius.md}px`,
        lg: `${radius.lg}px`,
        xl: `${radius.xl}px`,
        full: '9999px',
      },
      fontFamily: {
        sans: typography.fontFamily.split(', '),
        mono: typography.fontFamilyMono.split(', '),
      },
      fontSize: {
        xs: [`${typography.fontSize.xs}px`, { lineHeight: String(typography.lineHeight.tight) }],
        sm: [`${typography.fontSize.sm}px`, { lineHeight: String(typography.lineHeight.normal) }],
        base: [`${typography.fontSize.base}px`, { lineHeight: String(typography.lineHeight.normal) }],
        lg: [`${typography.fontSize.lg}px`, { lineHeight: String(typography.lineHeight.normal) }],
        xl: [`${typography.fontSize.xl}px`, { lineHeight: String(typography.lineHeight.normal) }],
        '2xl': [`${typography.fontSize.xxl}px`, { lineHeight: String(typography.lineHeight.tight) }],
        '3xl': [`${typography.fontSize.xxxl}px`, { lineHeight: String(typography.lineHeight.tight) }],
        display: [`${typography.fontSize.display}px`, { lineHeight: String(typography.lineHeight.tight) }],
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        sm: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        DEFAULT: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        md: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        lg: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
      },
    },
  },
};

export default tailwindPreset;