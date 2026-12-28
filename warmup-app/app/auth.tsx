import { useAuth } from '@clerk/nextjs';
import { redirect } from 'next/navigation';

export default function AuthGuard({ children }: { children: React.ReactNode })
{
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) return null;
  if (!isSignedIn) {
    redirect('/login');
  }
  return <>{children}</>;
}