/**
 * Design tokens — the single source of truth for colors, spacing,
 * typography, radius, shadow and motion across all apps.
 *
 * These tokens are consumed by:
 *   - AntD ConfigProvider theme (web app)           → antd-theme.ts
 *   - Tailwind config (portal app)                  → tailwind-preset.ts
 *   - Inline styles / CSS variables (mobile, web)   → directly
 */

export const colors = {
  // Brand
  brand: {
    primary: '#0050B3',      // Logicalis 蓝
    primaryHover: '#1864FF',
    primaryActive: '#003A8C',
    success: '#52C41A',
    warning: '#FAAD14',
    error: '#FF4D4F',
    info: '#1677FF',
  },
  // Semantic health (project / task)
  health: {
    on_track: '#52C41A',
    at_risk: '#FAAD14',
    off_track: '#FF4D4F',
  },
  // Opportunity stages (also reused for tickets, milestones)
  stage: {
    lead: '#8C8C8C',
    qualified: '#1677FF',
    proposal: '#722ED1',
    negotiation: '#FA8C16',
    won: '#52C41A',
    lost: '#FF4D4F',
  },
  // Ticket severity
  severity: {
    P1: '#FF4D4F',
    P2: '#FA8C16',
    P3: '#FAAD14',
    P4: '#52C41A',
  },
  // Document status
  documentStatus: {
    draft: '#8C8C8C',
    pending_review: '#FAAD14',
    approved: '#52C41A',
    rejected: '#FF4D4F',
    archived: '#BFBFBF',
  },
  // Neutral
  neutral: {
    0: '#FFFFFF',
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#E8E8E8',
    300: '#D9D9D9',
    400: '#BFBFBF',
    500: '#8C8C8C',
    600: '#595959',
    700: '#434343',
    800: '#262626',
    900: '#1F1F1F',
    1000: '#000000',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const typography = {
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  fontFamilyMono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
    display: 40,
  },
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  lineHeight: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

export const radius = {
  none: 0,
  sm: 2,
  base: 4,
  md: 6,
  lg: 8,
  xl: 12,
  full: 9999,
} as const;

export const shadow = {
  xs: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  sm: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
  base: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  md: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  lg: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  xl: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
} as const;

export const motion = {
  duration: {
    fast: 150,
    base: 200,
    slow: 300,
    slower: 500,
  },
  easing: {
    easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
    easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
  },
} as const;

export const breakpoint = {
  xs: 480,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  xxl: 1536,
} as const;

export type Colors = typeof colors;
export type Spacing = typeof spacing;
export type Typography = typeof typography;