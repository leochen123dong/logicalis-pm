/**
 * AntD ConfigProvider theme object.
 *
 * Built from `theme/tokens.ts` so web can do:
 *   <ConfigProvider theme={antdTheme}>...</ConfigProvider>
 */

import type { ThemeConfig } from 'antd';
import { colors, spacing, typography, radius, motion } from './tokens.js';

export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: colors.brand.primary,
    colorSuccess: colors.brand.success,
    colorWarning: colors.brand.warning,
    colorError: colors.brand.error,
    colorInfo: colors.brand.info,
    colorLink: colors.brand.primary,
    colorLinkHover: colors.brand.primaryHover,

    fontFamily: typography.fontFamily,
    fontSize: typography.fontSize.base,
    fontSizeSM: typography.fontSize.sm,
    fontSizeLG: typography.fontSize.lg,
    fontSizeXL: typography.fontSize.xl,

    borderRadius: radius.md,
    borderRadiusSM: radius.sm,
    borderRadiusLG: radius.lg,

    paddingXS: spacing.xs,
    paddingSM: spacing.sm,
    padding: spacing.md,
    paddingLG: spacing.lg,
    paddingXL: spacing.xl,

    marginXS: spacing.xs,
    marginSM: spacing.sm,
    margin: spacing.md,
    marginLG: spacing.lg,
    marginXL: spacing.xl,

    motionDurationFast: `${motion.duration.fast}ms`,
    motionDurationMid: `${motion.duration.base}ms`,
    motionDurationSlow: `${motion.duration.slow}ms`,
  },
  components: {
    Layout: {
      headerBg: colors.neutral[0],
      bodyBg: colors.neutral[50],
      siderBg: colors.neutral[0],
    },
    Menu: {
      itemBg: 'transparent',
      itemSelectedBg: colors.brand.primary,
      itemSelectedColor: colors.neutral[0],
      itemHoverBg: colors.neutral[100],
    },
    Table: {
      headerBg: colors.neutral[50],
      headerColor: colors.neutral[700],
      rowHoverBg: colors.neutral[50],
    },
    Button: {
      primaryShadow: 'none',
      defaultShadow: 'none',
    },
    Tag: {
      defaultBg: colors.neutral[100],
    },
  },
};

export type AntdTheme = typeof antdTheme;