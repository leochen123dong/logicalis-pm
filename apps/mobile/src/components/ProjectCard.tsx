/**
 * ProjectCard — used in the projects tab. Shows the project code,
 * name, customer, status, and health indicator (traffic light).
 */
import { StyleSheet, Text, View } from 'react-native';
import { formatDate } from '@/lib/format';
import type { Project, ProjectHealth, ProjectStatus } from '@logicalis/shared-types';

const STATUS_LABELS: Record<ProjectStatus, string> = {
  initiating: '启动',
  designing: '设计',
  procuring: '采购',
  implementing: '实施',
  testing: '测试',
  accepted: '已验收',
  on_hold: '暂停',
  cancelled: '取消',
};

const HEALTH_COLORS: Record<ProjectHealth, string> = {
  on_track: '#52C41A',
  at_risk: '#FAAD14',
  off_track: '#FF4D4F',
};

const HEALTH_LABELS: Record<ProjectHealth, string> = {
  on_track: '正常',
  at_risk: '风险',
  off_track: '偏离',
};

export function ProjectCard({ project }: { project: Project }) {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.code}>{project.code}</Text>
        <View style={styles.healthRow}>
          <View style={[styles.dot, { backgroundColor: HEALTH_COLORS[project.health] }]} />
          <Text style={[styles.healthText, { color: HEALTH_COLORS[project.health] }]}>
            {HEALTH_LABELS[project.health]}
          </Text>
        </View>
      </View>
      <Text style={styles.name} numberOfLines={2}>
        {project.name}
      </Text>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{STATUS_LABELS[project.status]}</Text>
        {project.plannedEndDate && (
          <Text style={styles.meta}>计划交付 {formatDate(project.plannedEndDate)}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E8E8E8',
    gap: 6,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  code: { fontSize: 12, color: '#0050B3', fontWeight: '600' },
  healthRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  healthText: { fontSize: 12, fontWeight: '500' },
  name: { fontSize: 15, fontWeight: '500', color: '#262626' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  meta: { fontSize: 12, color: '#8C8C8C' },
});
