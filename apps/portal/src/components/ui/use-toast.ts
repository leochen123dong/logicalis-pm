'use client';

/**
 * Tiny toast store — a stand-in for shadcn's full-featured `useToast`
 * since the portal only needs success/error notifications on form
 * submissions.
 */

import * as React from 'react';
import type { ToastProps } from '@/components/ui/toast';

const TOAST_LIMIT = 5;
const TOAST_REMOVE_DELAY = 5000;

type ToasterToast = ToastProps & {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
};

const listeners: Array<(state: ToasterToast[]) => void> = [];
let memory: ToasterToast[] = [];
let count = 0;

function dispatch(toast: ToasterToast) {
  memory = [toast, ...memory].slice(0, TOAST_LIMIT);
  listeners.forEach((cb) => cb(memory));
  scheduleRemoval(toast.id);
}

function scheduleRemoval(id: string) {
  setTimeout(() => {
    memory = memory.filter((t) => t.id !== id);
    listeners.forEach((cb) => cb(memory));
  }, TOAST_REMOVE_DELAY);
}

export function toast(props: Omit<ToasterToast, 'id'>) {
  const id = `toast-${++count}`;
  dispatch({ id, ...props });
  return { id, dismiss: () => removeToast(id) };
}

export function removeToast(id: string) {
  memory = memory.filter((t) => t.id !== id);
  listeners.forEach((cb) => cb(memory));
}

export function useToast() {
  const [toasts, setToasts] = React.useState<ToasterToast[]>(memory);

  React.useEffect(() => {
    listeners.push(setToasts);
    return () => {
      const idx = listeners.indexOf(setToasts);
      if (idx > -1) listeners.splice(idx, 1);
    };
  }, []);

  return { toasts, toast, dismiss: removeToast };
}