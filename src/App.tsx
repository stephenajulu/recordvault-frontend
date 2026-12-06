import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { ApiError } from './api/client';
import { AppShell } from './components/layout/AppShell';
import { DetailSkeleton } from './components/ui/StateBlocks';
import { ArchivePage } from './pages/ArchivePage';
import { LoginPage } from './pages/LoginPage';
import { RecentPage } from './pages/RecentPage';
import { UploadPage } from './pages/UploadPage';
import { AuthProvider, useAuth } from './state/authStore';
import { ThemeProvider } from './state/themeStore';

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
        <Route path="/upload" element={<UploadPage />} />
        <Route
          path="/manage"
          element={
            <Suspense
              fallback={
                <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                  <DetailSkeleton />
                </div>
              }
            >
              <ManagePage />
            </Suspense>
          }
        />
        <Route
          path="/administration"
          element={
            <Suspense
              fallback={
                <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                  <DetailSkeleton />
                </div>
              }
            >
              <AdminPage />
            </Suspense>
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
