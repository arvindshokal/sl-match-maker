import { Link } from 'react-router-dom';
import ThemeSwitcher from './ThemeSwitcher';

export default function AppShell({
  title,
  subtitle,
  children,
  actions = null,
  nav = null,
  wide = false,
}) {
  return (
    <div className="min-h-screen bg-bg text-text">
      <div
        className={`mx-auto space-y-6 px-4 py-8 sm:px-8 ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}
      >
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-xs uppercase tracking-[0.2em] text-text-muted">
              SL Match Maker
            </p>
            <h1 className="mt-1 font-display text-3xl tracking-wide text-text">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1 text-sm text-text-muted">{subtitle}</p>
            ) : null}
            {nav ? <div className="mt-3 flex flex-wrap gap-3 text-sm">{nav}</div> : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ThemeSwitcher />
            {actions}
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}

export function ShellLink({ to, children }) {
  return (
    <Link
      to={to}
      className="text-text-muted underline decoration-border underline-offset-4 transition-colors hover:text-primary"
    >
      {children}
    </Link>
  );
}

export function PrimaryButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-card bg-primary px-3 py-2 text-sm font-medium text-primary-contrast transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-card border border-border bg-surface px-3 py-2 text-sm text-text transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function DangerButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-card border border-accent-a/40 bg-surface px-3 py-2 text-sm text-accent-a transition-colors hover:border-accent-a disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({ label, children }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="text-text-muted">{label}</span>
      {children}
    </label>
  );
}

export function TextInput(props) {
  return (
    <input
      {...props}
      className={`w-full rounded-card border border-border bg-bg px-3 py-2 text-text outline-none transition-colors focus:border-primary ${props.className || ''}`}
    />
  );
}

export function SurfaceCard({ children, className = '' }) {
  return (
    <div
      className={`rounded-card border border-border bg-surface p-5 shadow-card ${className}`}
    >
      {children}
    </div>
  );
}

export function ErrorBanner({ children }) {
  return (
    <p className="rounded-card border border-accent-a/30 bg-accent-a/10 px-3 py-2 text-sm text-accent-a">
      {children}
    </p>
  );
}
