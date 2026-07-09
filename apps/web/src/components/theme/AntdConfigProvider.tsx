'use client';

import type { ThemeConfig } from 'antd';

/**
 * Logicalis brand-aligned AntD theme.
 *
 * Primary palette is inspired by the Logicalis deep-blue corporate identity.
 * Token names follow the AntD v5 token contract; avoid using deprecated
 * `lessVariables` here — AntD v5 reads from `theme.token` directly.
 */
export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: '#0050B3',
    colorInfo: '#0050B3',
    colorSuccess: '#52C41A',
    colorWarning: '#FAAD14',
    colorError: '#F5222D',
    colorTextBase: '#1F2937',
    colorBgBase: '#FFFFFF',
    colorBgLayout: '#F0F2F5',
    borderRadius: 6,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",
    fontSize: 14,
  },
  components: {
    Layout: {
      headerBg: '#FFFFFF',
      siderBg: '#FFFFFF',
      bodyBg: '#F0F2F5',
    },
    Menu: {
      itemSelectedBg: '#E6F4FF',
      itemSelectedColor: '#0050B3',
      itemHoverBg: '#F0F7FF',
    },
    Card: {
      borderRadiusLG: 8,
    },
    Button: {
      primaryShadow: 'none',
    },
  },
};

export function AntdConfigProvider({ children }: { children: React.ReactNode }) {
  // The actual ConfigProvider lives in app/layout.tsx — this module
  // exists so other components can re-render an isolated ConfigProvider
  // if needed (e.g. inside an embed).
  return <>{children}</>;
}