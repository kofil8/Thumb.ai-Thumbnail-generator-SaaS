import Link from 'next/link';
import { AuthForm } from '@/components/auth-form';

export default function RegisterPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="studio-grid absolute inset-0" />
      <Link href="/" className="absolute left-6 top-6 text-sm font-bold text-foreground">
        ThumbnailAI
      </Link>
      <AuthForm mode="register" />
    </main>
  );
}
