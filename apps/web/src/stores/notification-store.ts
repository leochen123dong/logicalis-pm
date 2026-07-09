import { create } from 'zustand';
import type { Notification } from '@logicalis/shared-types';

interface NotificationState {
  items: Notification[];
  unreadCount: number;
  setItems: (items: Notification[]) => void;
  addOne: (n: Notification) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clear: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  items: [],
  unreadCount: 0,
  setItems: (items) =>
    set({
      items,
      unreadCount: items.filter((n) => n.status !== 'read').length,
    }),
  addOne: (n) =>
    set((state) => {
      const exists = state.items.some((x) => x.id === n.id);
      const items = exists ? state.items.map((x) => (x.id === n.id ? n : x)) : [n, ...state.items];
      return {
        items,
        unreadCount: items.filter((x) => x.status !== 'read').length,
      };
    }),
  markRead: (id) =>
    set((state) => {
      const items = state.items.map((n) => (n.id === id ? { ...n, status: 'read' as const } : n));
      return {
        items,
        unreadCount: items.filter((n) => n.status !== 'read').length,
      };
    }),
  markAllRead: () =>
    set((state) => ({
      items: state.items.map((n) => ({ ...n, status: 'read' as const })),
      unreadCount: 0,
    })),
  clear: () => set({ items: [], unreadCount: 0 }),
}));