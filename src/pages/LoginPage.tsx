import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock } from 'lucide-react';
import { ApiError } from '../api/client';
import { runtimeConfig } from '../config/runtime';
import { useAuth } from '../state/authStore';
import { ThemeToggle } from '../components/ui/ThemeToggle';

export function LoginPage() {
  const { isAuthenticated, login, sessionNotice, clearSessionNotice } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberDevice, setRememberDevice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);

  const fromState = location.state as { from?: string } | null;
  const redirectTo = fromState?.from || '/';

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setErrorMessage('Enter both your username and password.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    clearSessionNotice();

    try {
      await login(trimmedUser, password, rememberDevice);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 400 || err.status === 401) {
          setErrorMessage('Invalid username or password.');
        } else {
          setErrorMessage(err.detail);
        }
      } else {
        setErrorMessage(
          'Unable to reach the archive service. Verify your connection and try again.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface text-fg">
      <header className="flex items-center justify-between border-b border-border bg-bg px-4 py-3 sm:px-8">
        <div className="flex items-center gap-3">
          {!logoError ? (
            <img
              src={runtimeConfig.LOGO_URL}
              alt={runtimeConfig.APP_NAME}
              className="h-6 w-auto object-contain dark:brightness-0 dark:invert"
              onError={() => setLogoError(true)}
            />
          ) : (
            <span className="font-display text-lg font-semibold">
              {runtimeConfig.APP_NAME}
            </span>
          )}
        </div>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-md border border-border bg-surface-elevated p-6 sm:p-8">
          <div className="mb-6 border-b border-border pb-5">
            <p className="mono-meta text-[11px] text-muted">
              Managed Records Workspace
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-fg">
              Sign in to {runtimeConfig.APP_NAME}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {runtimeConfig.APP_TAGLINE}
            </p>
          </div>

          {sessionNotice ? (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded border border-warning/40 bg-warning/10 px-3.5 py-3 text-sm text-fg"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                aria-hidden="true"
              />
              <span>{sessionNotice}</span>
            </div>
          ) : null}

          {errorMessage ? (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded border border-danger/40 bg-danger/10 px-3.5 py-3 text-sm text-fg"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-danger"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="rv-username"
                className="mono-meta mb-1.5 block text-[11px] font-medium text-muted"
              >
                Username
              </label>
              <input
                id="rv-username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={submitting}
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3.5 text-sm text-fg placeholder:text-muted focus:border-primary focus:outline-none"
                placeholder="e.g. a.wanjiku"
              />
            </div>

            <div>
              <label
                htmlFor="rv-password"
                className="mono-meta mb-1.5 block text-[11px] font-medium text-muted"
              >
                Password
              </label>
              <input
                id="rv-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3.5 text-sm text-fg placeholder:text-muted focus:border-primary focus:outline-none"
                placeholder="Enter your password"
              />
            </div>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-muted">
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
                disabled={submitting}
                className="h-4 w-4 rounded-sm border border-input-border accent-primary"
              />
              <span>Keep me signed in on this device</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Signing in…' : 'Sign in to archive'}</span>
              {!submitting ? (
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              ) : null}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
