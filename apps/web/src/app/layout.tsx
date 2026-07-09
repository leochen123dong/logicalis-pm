import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { antdTheme } from '@/components/theme/AntdConfigProvider';
import { QueryProvider } from '@/components/common/QueryProvider';
import 'antd/dist/reset.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Logicalis 项目管理平台',
  description: '售前-售中-售后全生命周期协同',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="zh-CN">
        <body>
          <AntdRegistry>
            <ConfigProvider locale={zhCN} theme={antdTheme}>
              <QueryProvider>{children}</QueryProvider>
            </ConfigProvider>
          </AntdRegistry>
        </body>
      </html>
    </ClerkProvider>
  );
}