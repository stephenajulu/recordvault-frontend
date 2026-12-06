import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../state/themeStore';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded border border-border bg-surface-elevated px-3 text-xs font-medium text-fg transition-colors hover:bg-surface"
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-fg" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-fg" aria-hidden="true" />
      )}
      <span className="mono-meta hidden sm:inline">
        {isDark ? 'Light' : 'Dark'}
      </span>
    </button>
  );
}
