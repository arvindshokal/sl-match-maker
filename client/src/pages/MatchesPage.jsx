import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AppShell, {
  DangerButton,
  ErrorBanner,
  Field,
  PrimaryButton,
  SecondaryButton,
  SurfaceCard,
  TextInput,
} from '../components/AppShell';
import { Spinner } from '../components/Loader';
import { listMatches, createMatch, deleteMatch } from '../api/matches';

function toLocalInputValue(date = new Date()) {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function statusLabel(status) {
  if (status === 'generated') return 'Teams ready';
  if (status === 'finalized') return 'Finalized';
  if (status === 'selecting') return 'Selecting';
  return status;
}

export default function MatchesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const formRef = useRef(null);

  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [matchDate, setMatchDate] = useState(toLocalInputValue());
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setError('');
    setLoading(true);
    try {
      const data = await listMatches();
      setMatches(data.matches || []);
    } catch (err) {
      setError(err.message || 'Failed to load matches');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (searchParams.get('new') === '1' && formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const { match } = await createMatch({
        title: title.trim(),
        matchDate: new Date(matchDate).toISOString(),
      });
      setTitle('');
      setMatchDate(toLocalInputValue());
      navigate(`/matches/${match.id}`);
    } catch (err) {
      setError(err.message || 'Failed to create match');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this match and its teams?')) return;
    try {
      await deleteMatch(id);
      setMatches((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete match');
    }
  }

  return (
    <AppShell
      title="Matches"
      subtitle="Create a match, then select players and generate teams."
      actions={
        <SecondaryButton onClick={() => navigate('/dashboard')}>
          Dashboard
        </SecondaryButton>
      }
    >
      <form ref={formRef} onSubmit={handleCreate}>
        <SurfaceCard className="space-y-4">
          <h2 className="font-display text-xl tracking-wide">New match</h2>
          {error ? <ErrorBanner>{error}</ErrorBanner> : null}
          <Field label="Title">
            <TextInput
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Friday office match"
            />
          </Field>
          <Field label="Match date">
            <TextInput
              type="datetime-local"
              required
              value={matchDate}
              onChange={(e) => setMatchDate(e.target.value)}
            />
          </Field>
          <PrimaryButton type="submit" disabled={submitting}>
            {submitting ? <Spinner className="text-primary-contrast" /> : null}
            {submitting ? 'Creating…' : 'Create match'}
          </PrimaryButton>
        </SurfaceCard>
      </form>

      <section className="space-y-3">
        <h2 className="font-display text-xl tracking-wide">Your matches</h2>
        {loading ? (
          <div className="flex justify-center py-8 text-primary">
            <Spinner className="h-6 w-6" />
          </div>
        ) : null}
        {!loading && matches.length === 0 ? (
          <p className="text-sm text-text-muted">No matches yet.</p>
        ) : null}
        <ul className="space-y-3">
          {matches.map((match) => (
            <li key={match.id}>
              <SurfaceCard className="flex flex-wrap items-center justify-between gap-3 !py-4">
                <div>
                  <Link
                    to={`/matches/${match.id}`}
                    className="font-display text-lg tracking-wide text-text hover:text-primary"
                  >
                    {match.title}
                  </Link>
                  <div className="mt-1 font-data text-xs text-text-muted tabular-nums">
                    {new Date(match.matchDate).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    })}{' '}
                    · {statusLabel(match.status)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <SecondaryButton
                    onClick={() => navigate(`/matches/${match.id}`)}
                  >
                    Open
                  </SecondaryButton>
                  <DangerButton onClick={() => handleDelete(match.id)}>
                    Delete
                  </DangerButton>
                </div>
              </SurfaceCard>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
