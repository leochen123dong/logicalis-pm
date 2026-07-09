/**
 * Projects tab — list of projects the engineer is currently a member of
 * (PM, implementer, etc.). Tapping a project opens its detail (not
 * implemented in MVP — a future iteration).
 */
import { useQuery } from '@tanstack/react-query';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native';
import { ProjectCard } from '@/components/ProjectCard';
import { LoadingView } from '@/components/LoadingView';
import { EmptyState } from '@/components/EmptyState';
import { apiGet } from '@/lib/api-client';
import type { Project } from '@logicalis/shared-types';

export default function ProjectsScreen() {
  const { data: projects = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['projects', 'my'],
    queryFn: () => apiGet<Project[]>('/api/projects?member=me'),
  });

  if (isLoading) return <LoadingView />;
  if (projects.length === 0) {
    return (
      <EmptyState
        title="暂无项目"
        hint="您参与的项目会出现在这里"
        iconName="folder-outline"
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={projects}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProjectCard project={item} />}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#0050B3" />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F5F5' },
  list: { padding: 16 },
});
