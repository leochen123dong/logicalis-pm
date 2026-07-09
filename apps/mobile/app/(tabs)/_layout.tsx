/**
 * Tab bar layout for the authenticated app. Five primary destinations
 * for a field engineer: tickets (home), projects, assets (scanner),
 * work logs, and profile.
 */
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { View } from 'react-native';

export default function TabLayout() {
  return (
    <View style={{ flex: 1 }}>
      <OfflineIndicator />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: '#0050B3',
          tabBarInactiveTintColor: '#8C8C8C',
          tabBarStyle: {
            borderTopColor: '#F0F0F0',
            backgroundColor: '#FFFFFF',
            height: 60,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarLabelStyle: { fontSize: 11 },
          headerStyle: { backgroundColor: '#0050B3' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '600' },
        }}
      >
        <Tabs.Screen
          name="tickets"
          options={{
            title: '工单',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="clipboard-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="projects"
          options={{
            title: '项目',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="folder-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="assets"
          options={{
            title: '资产',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="qr-code-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: '我',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="person-circle-outline" color={color} size={size} />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}
