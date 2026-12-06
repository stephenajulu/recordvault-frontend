import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Clock,
  FolderCog,
  LogOut,
  Menu,
  Search,
  Settings2,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import { runtimeConfig } from '../../config/runtime';
import { useAuth, type AuthUser } from '../../state/authStore';
import {
  canAccessAdmin,
  canAccessManage,
  canUpload,
} from '../../utils/permissions';
import { ThemeToggle } from '../ui/ThemeToggle';

const NAV_ITEMS: ReadonlyArray<{
  to: string;
  label: string;
  icon: typeof Search;
  end: boolean;
  canAccess?: (user: AuthUser | null) => boolean;
}> = [
  { to: '/', label: 'Search / Archive', icon: Search, end: true },
  { to: '/recent', label: 'Recent', icon: Clock, end: false },
  { to: '/upload', label: 'Upload', icon: Upload, end: false, canAccess: canUpload },
  { to: '/manage', label: 'Manage', icon: FolderCog, end: false, canAccess: canAccessManage },
  {
    to: '/administration',
    label: 'Administration',
    icon: Settings2,
    end: false,
    canAccess: canAccessAdmin,
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.canAccess || item.canAccess(user),
  );

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex min-h-[44px] items-center gap-3 rounded-sm pr-2"
              aria-label={`${runtimeConfig.APP_NAME} home`}
            >
              {!logoError ? (
                <img
                  src={runtimeConfig.LOGO_URL}
                  alt={runtimeConfig.APP_NAME}
                  className="h-6 w-auto max-w-[180px] object-contain dark:brightness-0 dark:invert"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <span className="font-display text-lg font-semibold tracking-tight text-fg">
                  {runtimeConfig.APP_NAME}
                </span>
              )}
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 md:flex"
            >
              {visibleNavItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    [
                      'inline-flex min-h-[44px] items-center gap-2 rounded px-3.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary-tint text-[var(--brand-accent-text)]'
                        : 'text-muted hover:bg-surface hover:text-fg',
                    ].join(' ')
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="hidden items-center gap-2 rounded border border-border bg-surface px-3 py-1.5 text-xs text-muted sm:flex">
                <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="mono-meta text-[11px] text-fg">
                  {user.displayName}
                </span>
              </div>
            ) : null}

            <ThemeToggle />

            <button
              type="button"
              onClick={() => logout()}
              className="hidden min-h-[44px] items-center gap-2 rounded border border-border bg-surface-elevated px-3.5 text-xs font-medium text-fg transition-colors hover:bg-surface md:inline-flex"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-border bg-surface-elevated text-fg md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div
            id="mobile-nav-drawer"
            className="border-t border-border bg-bg px-4 py-3 md:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {visibleNavItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    [
                      'flex min-h-[44px] items-center gap-2.5 rounded px-3 text-sm font-medium',
                      isActive
                        ? 'bg-primary-tint text-[var(--brand-accent-text)]'
                        : 'text-fg hover:bg-surface',
                    ].join(' ')
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="mt-2 flex min-h-[44px] items-center gap-2.5 rounded border border-border px-3 text-left text-sm font-medium text-fg hover:bg-surface"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out{user ? ` (${user.username})` : ''}</span>
              </button>
            </nav>
          </div>
        ) : null}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>
    </div>
  );
}
