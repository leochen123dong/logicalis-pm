import { redirect } from 'next/navigation';

export default function RootIndexPage(): never {
  // The portal's first impression should always be the project list.
  // Clerk middleware handles the unauthenticated redirect to /sign-in.
  redirect('/projects');
}