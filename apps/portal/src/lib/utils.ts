import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Concatenate Tailwind class names with conflict resolution.
 *
 * This is the canonical `cn()` helper copied from shadcn/ui. Used by
 * every primitive in `components/ui/*` so we can override defaults via
 * `className` props without `tailwind-merge` flagging order bugs.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}