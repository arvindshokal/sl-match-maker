import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { Spinner } from '../components/Loader';
import {
  ErrorBanner,
  Field,
  PrimaryButton,
  SurfaceCard,
  TextInput,
} from '../components/AppShell';
import { useAuthStore } from '../store/authStore';

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, login } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return (
      <Navigate
        to={user.role === 'superadmin' ? '/superadmin' : '/dashboard'}
        replace
      />
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await login(email, password);
      navigate(
        loggedIn.role === 'superadmin' ? '/superadmin' : '/dashboard',
        { replace: true }
      );
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4">
      <div className="absolute right-4 top-4 sm:right-8 sm:top-8">
        <ThemeSwitcher />
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-sm">
        <SurfaceCard className="space-y-4">
          <div>
            <p className="font-display text-xs uppercase tracking-[0.2em] text-text-muted">
              Cricket Match Maker
            </p>
            <h1 className="mt-2 font-display text-3xl tracking-wide text-text">
              SL Match Maker
            </h1>
            <p className="mt-1 text-sm text-text-muted">Sign in to continue</p>
          </div>

          {error ? <ErrorBanner>{error}</ErrorBanner> : null}

          <Field label="Email">
            <TextInput
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>

          <Field label="Password">
            <TextInput
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>

          <PrimaryButton
            type="submit"
            disabled={submitting}
            className="w-full"
          >
            {submitting ? <Spinner className="text-primary-contrast" /> : null}
            {submitting ? 'Signing in…' : 'Sign in'}
          </PrimaryButton>
        </SurfaceCard>
      </form>
    </div>
  );
}
