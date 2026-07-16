import { useEffect, useRef, useState } from 'react';
import { useThemeStore } from '../store/themeStore';

const THEME_META = {
  'fresh-pitch': { label: 'Fresh Pitch', swatch: '#2F6B3A' },
  'stadium-night': { label: 'Stadium Night', swatch: '#F2C230' },
  scoreboard: { label: 'Scoreboard', swatch: '#F2A900' },
  'test-whites': { label: 'Test Whites', swatch: '#7A1E2B' },
};

export default function ThemeSwitcher() {
  const { theme, themes, setTheme } = useThemeStore();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') setOpen(false);
    }

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const current = THEME_META[theme];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Theme"
        className="inline-flex cursor-pointer items-center gap-2 rounded-card border border-border bg-surface px-2.5 py-1.5 text-sm text-text transition-colors hover:border-primary"
      >
        <span
          className="h-4 w-4 rounded-full border border-border"
          style={{ backgroundColor: current.swatch }}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">{current.label}</span>
        <span className="text-xs text-text-muted" aria-hidden="true">
          ▾
        </span>
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-label="Themes"
          className="absolute right-0 z-50 mt-2 min-w-[11rem] overflow-hidden rounded-card border border-border bg-surface py-1 shadow-card"
        >
          {themes.map((t) => {
            const meta = THEME_META[t];
            const selected = theme === t;
            return (
              <li key={t} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    setTheme(t);
                    setOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-bg ${
                    selected ? 'bg-bg text-primary' : 'text-text'
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full border ${
                      selected ? 'border-primary' : 'border-border'
                    }`}
                    style={{ backgroundColor: meta.swatch }}
                    aria-hidden="true"
                  />
                  <span className="flex-1">{meta.label}</span>
                  {selected ? (
                    <span className="text-xs text-primary">✓</span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
