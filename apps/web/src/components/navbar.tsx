'use client';

import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { Button, buttonVariants } from './ui/button';
import { ThemeToggle } from './theme-toggle';

export function Navbar() {
  const { user, isWorker, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 glass border-b border-border">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" />
          </span>
          SkillPass
        </Link>

        <nav className="flex items-center gap-1">
          {user ? (
            <>
              <Link href="/bookings" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
                My bookings
              </Link>
              {isWorker && (
                <Link href="/dashboard" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
                  Worker
                </Link>
              )}
              <ThemeToggle />
              <Button variant="outline" size="sm" onClick={() => void logout()}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <ThemeToggle />
              <Link href="/login" className={cn(buttonVariants({ size: 'sm' }))}>
                Sign in
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
