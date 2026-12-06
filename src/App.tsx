import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { ApiError } from './api/client';
import { AppShell } from './components/layout/AppShell';
import { DetailSkeleton } from './components/ui/StateBlocks';
import { ArchivePage } from './pages/ArchivePage';
import { LoginPage } from './pages/LoginPage';
import { RecentPage } from './pages/RecentPage';
import { UploadPage } from './pages/UploadPage';
import { AuthProvider, useAuth, type AuthUser } from './state/authStore';
import { ThemeProvider } from './state/themeStore';
import {
  canAccessAdmin,
  canAccessManage,
  canUpload,
} from './utils/permissions';

const DocumentDetailPage = lazy(() =>
  import('./pages/DocumentDetailPage').then((mod) => ({
    default: mod.DocumentDetailPage,
  })),
);

const ManagePage = lazy(() =>
  import('./pages/ManagePage').then((mod) => ({
    default: mod.ManagePage,
  })),
);

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((mod) => ({
    default: mod.AdminPage,
  })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403 || error.status === 404)
        ) {
          return false;
        }
        return failureCount < 1;
      },
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

function PermissionGate({
  allow,
  areaName,
  children,
}: {
  allow: (user: AuthUser | null) => boolean;
  areaName: string;
  children: React.ReactNode;
}) {
  const { user, isBootstrapping } = useAuth();

  if (isBootstrapping && !user) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <DetailSkeleton />
      </div>
    );
  }

  if (!allow(user)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
        <div
          role="alert"
          className="rounded border border-border bg-surface-elevated p-6"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--warning)]"
              aria-hidden="true"
            />
            <div className="space-y-3">
              <div>
                <p className="mono-meta text-[11px] text-muted">
                  Access Restricted
                </p>
                <h1 className="mt-1 font-display text-lg font-semibold text-fg">
                  You do not have permission to open {areaName}
                </h1>
                <p className="mt-1 text-sm text-muted">
                  Your account role permits archive access only for assigned views. Contact your workspace administrator if you need elevated permissions.
                </p>
              </div>
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center rounded bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover"
              >
                Return to Search / Archive
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function ProtectedRoutes() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<ArchivePage />} />
        <Route path="/recent" element={<RecentPage />} />
        <Route
          path="/upload"
          element={
            <PermissionGate allow={canUpload} areaName="Document Upload">
              <UploadPage />
            </PermissionGate>
          }
        />
        <Route
          path="/manage"
          element={
            <PermissionGate allow={canAccessManage} areaName="Manage Classification">
              <Suspense
                fallback={
                  <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                    <DetailSkeleton />
                  </div>
                }
              >
                <ManagePage />
              </Suspense>
            </PermissionGate>
          }
        />
        <Route
          path="/administration"
          element={
            <PermissionGate allow={canAccessAdmin} areaName="Administration">
              <Suspense
                fallback={
                  <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                    <DetailSkeleton />
                  </div>
                }
              >
                <AdminPage />
              </Suspense>
            </PermissionGate>
          }
        />
        <Route
          path="/documents/:id"
          element={
            <Suspense
              fallback={
                <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                  <DetailSkeleton />
                </div>
              }
            >
              <DocumentDetailPage />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/*" element={<ProtectedRoutes />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
