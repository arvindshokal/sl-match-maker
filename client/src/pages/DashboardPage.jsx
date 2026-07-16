import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppShell, {
  ErrorBanner,
  PrimaryButton,
  SecondaryButton,
  ShellLink,
  SurfaceCard,
} from '../components/AppShell';
import { Spinner } from '../components/Loader';
import { useAuthStore } from '../store/authStore';
import { listMatches } from '../api/matches';

function isSameLocalDay(a, b = new Date()) {
  const da = new Date(a);
  return (
    da.getFullYear() === b.getFullYear() &&
    da.getMonth() === b.getMonth() &&
    da.getDate() === b.getDate()
  );
}

function statusLabel(status) {
  if (status === 'generated') return 'Teams ready';
  if (status === 'finalized') return 'Finalized';
  if (status === 'selecting') return 'Selecting squad';
  return status;
}

function formatWhen(date) {
  return new Date(date).toLocaleString('en-IN', {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await listMatches();
        if (!cancelled) setMatches(data.matches || []);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load dashboard');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const todaysMatches = useMemo(
    () =>
      matches
        .filter((m) => isSameLocalDay(m.matchDate))
        .sort((a, b) => new Date(a.matchDate) - new Date(b.matchDate)),
    [matches]
  );

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <AppShell
      title="Dashboard"
      subtitle={`Welcome, ${user?.name}`}
      nav={
        <>
          <ShellLink to="/members">Members</ShellLink>
          <ShellLink to="/matches">All matches</ShellLink>
          <ShellLink to="/schedule">Auto schedule</ShellLink>
        </>
      }
      actions={
        <>
          <PrimaryButton onClick={() => navigate('/matches?new=1')}>
            Add match
          </PrimaryButton>
          <SecondaryButton onClick={() => navigate('/schedule')}>
            Auto schedule
          </SecondaryButton>
          <SecondaryButton onClick={handleLogout}>Log out</SecondaryButton>
        </>
      }
    >
      {error ? <ErrorBanner>{error}</ErrorBanner> : null}

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-2xl tracking-wide">Today’s match</h2>
          <p className="text-sm text-text-muted">
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-10 text-primary">
            <Spinner className="h-7 w-7" />
          </div>
        ) : null}

        {!loading && todaysMatches.length === 0 ? (
          <SurfaceCard className="text-center">
            <p className="font-display text-xl tracking-wide">No match today</p>
            <p className="mt-2 text-sm text-text-muted">
              Use Add match, or set up Auto schedule.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <PrimaryButton onClick={() => navigate('/matches?new=1')}>
                Add match
              </PrimaryButton>
              <SecondaryButton onClick={() => navigate('/schedule')}>
                Auto schedule
              </SecondaryButton>
            </div>
          </SurfaceCard>
        ) : null}

        {!loading && todaysMatches.length > 0 ? (
          <ul className="space-y-3">
            {todaysMatches.map((match) => (
              <li key={match.id}>
                <SurfaceCard className="flex flex-wrap items-center justify-between gap-3 !py-4">
                  <div>
                    <button
                      type="button"
                      onClick={() => navigate(`/matches/${match.id}`)}
                      className="cursor-pointer text-left font-display text-xl tracking-wide text-text hover:text-primary"
                    >
                      {match.title}
                    </button>
                    <div className="mt-1 font-data text-xs text-text-muted tabular-nums">
                      {formatWhen(match.matchDate)} · {statusLabel(match.status)}
                    </div>
                  </div>
                  <PrimaryButton onClick={() => navigate(`/matches/${match.id}`)}>
                    {match.status === 'finalized' ? 'View roster' : 'Open match'}
                  </PrimaryButton>
                </SurfaceCard>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <SurfaceCard>
          <h2 className="font-display text-xl tracking-wide">Members</h2>
          <p className="mt-2 text-sm text-text-muted">
            Add players and set batting / bowling skills.
          </p>
          <PrimaryButton className="mt-4" onClick={() => navigate('/members')}>
            Manage members
          </PrimaryButton>
        </SurfaceCard>
        <SurfaceCard>
          <h2 className="font-display text-xl tracking-wide">All matches</h2>
          <p className="mt-2 text-sm text-text-muted">
            Browse past and upcoming matches.
          </p>
          <PrimaryButton className="mt-4" onClick={() => navigate('/matches')}>
            View matches
          </PrimaryButton>
        </SurfaceCard>
      </div>
    </AppShell>
  );
}
