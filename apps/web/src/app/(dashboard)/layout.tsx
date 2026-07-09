import { Layout } from 'antd';
import { SideNav } from '@/components/layout/SideNav';
import { TopBar } from '@/components/layout/TopBar';

const { Header, Sider, Content } = Layout;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider theme="light" width={240}>
        <SideNav />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px' }}>
          <TopBar />
        </Header>
        <Content style={{ margin: 24, padding: 24, background: '#fff' }}>{children}</Content>
      </Layout>
    </Layout>
  );
}