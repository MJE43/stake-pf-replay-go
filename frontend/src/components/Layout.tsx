import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { ThemeToggle } from '@/components/ThemeToggle';
import { cn } from '@/lib/utils';

const destinations = [
  { label: 'Replay', path: '/' },
  { label: 'Saved Runs', path: '/runs' },
  { label: 'Live Streams', path: '/live' },
];

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <a href="#workspace" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-3">
        Skip to workspace
      </a>
      <header className="workspace-header">
        <div className="workspace-width flex min-h-16 flex-wrap items-center gap-x-6 gap-y-2 py-2">
          <NavLink to="/" className="workspace-wordmark" aria-label="WEN? home">WEN?</NavLink>
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1">
            {destinations.map(({ label, path }) => (
              <NavLink
                key={path}
                to={path}
                end={path === '/'}
                className={({ isActive }) => cn('workspace-tab', isActive && 'workspace-tab-active')}
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto"><ThemeToggle /></div>
        </div>
      </header>
      <main id="workspace" tabIndex={-1} className="workspace-width py-7 md:py-9">
        {children}
      </main>
    </div>
  );
}
