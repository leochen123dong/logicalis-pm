'use client';

import { Row, Col, Card, Space, Typography, Statistic } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { Column, Pie } from '@ant-design/charts';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { LoadingState } from '@/components/common/LoadingState';
import { ErrorState } from '@/components/common/ErrorState';
import { apiGet } from '@/lib/api-client';
import { formatCurrency } from '@/lib/format';

interface AnalyticsSummary {
  pipelineAmountCents: number;
  wonAmountCents: number;
  activeProjects: number;
  openTickets: number;
  slaBreachesThisMonth: number;
  opportunitiesByStage: Array<{ stage: string; count: number; amountCents: number }>;
  projectsByHealth: Array<{ health: string; count: number }>;
  ticketsBySeverity: Array<{ severity: string; count: number }>;
}

export default function AnalyticsPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: async () => {
      const res = await apiGet<{ data: AnalyticsSummary }>('/api/analytics/summary');
      return res.data;
    },
  });

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb items={[{ label: '数据分析' }]} />
      <Typography.Title level={3} style={{ margin: 0 }}>
        数据分析
      </Typography.Title>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="管道总金额" value={formatCurrency(data.pipelineAmountCents)} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="本年中标" value={formatCurrency(data.wonAmountCents)} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="在执行项目" value={data.activeProjects} suffix="个" />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic title="待处理工单" value={data.openTickets} suffix="单" />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card title="商机漏斗">
            <Column
              data={data.opportunitiesByStage.map((d) => ({ ...d, amount: d.amountCents / 100 }))}
              xField="stage"
              yField="amount"
              colorField="stage"
              legend={false}
              height={300}
            />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="项目健康度分布">
            <Pie
              data={data.projectsByHealth}
              angleField="count"
              colorField="health"
              radius={0.9}
              innerRadius={0.6}
              height={300}
            />
          </Card>
        </Col>
      </Row>

      <Card title="工单严重度分布">
        <Column
          data={data.ticketsBySeverity}
          xField="severity"
          yField="count"
          colorField="severity"
          legend={false}
          height={280}
        />
      </Card>
    </Space>
  );
}