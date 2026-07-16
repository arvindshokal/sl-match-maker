import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppShell, {
  ErrorBanner,
  Field,
  PrimaryButton,
  SecondaryButton,
  SurfaceCard,
  TextInput,
} from '../components/AppShell';
import { Spinner } from '../components/Loader';
import {
  listMembers,
  createMember,
  updateMember,
  deleteMember,
} from '../api/members';

const emptyForm = {
  name: '',
  skills: { batting: 50, bowling: 50 },
};

export default function MembersPage() {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadMembers() {
    setListError('');
    setLoading(true);
    try {
      const data = await listMembers();
      setMembers(data.members || []);
    } catch (err) {
      setListError(err.message || 'Failed to load members');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMembers();
  }, []);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setFormError('');
  }

  function startEdit(member) {
    setEditingId(member.id);
    setForm({
      name: member.name,
      skills: {
        batting: member.skills.batting,
        bowling: member.skills.bowling,
      },
    });
    setFormError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      skills: {
        batting: Number(form.skills.batting),
        bowling: Number(form.skills.bowling),
      },
    };

    try {
      if (editingId) {
        const { member } = await updateMember(editingId, payload);
        setMembers((prev) =>
          prev.map((m) => (m.id === member.id ? member : m))
        );
      } else {
        const { member } = await createMember(payload);
        setMembers((prev) => [member, ...prev]);
      }
      resetForm();
    } catch (err) {
      const details = err.details
        ? Object.values(err.details).flat().filter(Boolean).join(' ')
        : '';
      setFormError(details || err.message || 'Save failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeactivate(id) {
    if (!window.confirm('Deactivate this member?')) return;
    try {
      await deleteMember(id);
      setMembers((prev) => prev.filter((m) => m.id !== id));
      if (editingId === id) resetForm();
    } catch (err) {
      setListError(err.message || 'Failed to deactivate member');
    }
  }

  return (
    <AppShell
      wide
      title="Members"
      subtitle="Manage players and batting / bowling skills (0–100)."
      actions={
        <SecondaryButton onClick={() => navigate('/dashboard')}>
          Dashboard
        </SecondaryButton>
      }
    >
      <form onSubmit={handleSubmit}>
        <SurfaceCard className="space-y-3 !p-4">
          <h2 className="font-display text-lg tracking-wide">
            {editingId ? 'Edit member' : 'Add member'}
          </h2>

          {formError ? <ErrorBanner>{formError}</ErrorBanner> : null}

          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
            <Field label="Name">
              <TextInput
                required
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
              />
            </Field>

            <label className="block space-y-1 text-sm">
              <div className="flex justify-between text-text-muted">
                <span>Bat</span>
                <span className="font-data tabular-nums text-text">
                  {form.skills.batting}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={form.skills.batting}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    skills: { ...prev.skills, batting: Number(e.target.value) },
                  }))
                }
                className="w-full accent-[var(--theme-accent-a)]"
              />
            </label>

            <label className="block space-y-1 text-sm">
              <div className="flex justify-between text-text-muted">
                <span>Bowl</span>
                <span className="font-data tabular-nums text-text">
                  {form.skills.bowling}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={form.skills.bowling}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    skills: { ...prev.skills, bowling: Number(e.target.value) },
                  }))
                }
                className="w-full accent-[var(--theme-accent-b)]"
              />
            </label>

            <div className="flex gap-2">
              <PrimaryButton type="submit" disabled={submitting}>
                {submitting ? <Spinner className="text-primary-contrast" /> : null}
                {submitting ? '…' : editingId ? 'Update' : 'Add'}
              </PrimaryButton>
              {editingId ? (
                <SecondaryButton type="button" onClick={resetForm}>
                  Cancel
                </SecondaryButton>
              ) : null}
            </div>
          </div>
        </SurfaceCard>
      </form>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-lg tracking-wide">Active members</h2>
          <span className="font-data text-xs text-text-muted tabular-nums">
            {members.length}
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center py-8 text-primary">
            <Spinner className="h-6 w-6" />
          </div>
        ) : null}

        {listError ? <ErrorBanner>{listError}</ErrorBanner> : null}

        {!loading && members.length === 0 ? (
          <p className="text-sm text-text-muted">No members yet.</p>
        ) : null}

        {members.length > 0 ? (
          <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {members.map((member) => (
              <li
                key={member.id}
                className="rounded-card border border-border bg-surface px-2 py-1.5 shadow-card"
              >
                <div className="truncate font-display text-sm tracking-wide text-text">
                  {member.name}
                </div>
                <div className="mt-0.5 font-data text-[10px] text-text-muted tabular-nums">
                  B{member.skills.batting} · W{member.skills.bowling}
                </div>
                <div className="mt-1 flex gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(member)}
                    className="cursor-pointer rounded border border-border px-1.5 py-0.5 text-[10px] text-text-muted hover:border-primary hover:text-primary"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeactivate(member.id)}
                    className="cursor-pointer rounded border border-accent-a/30 px-1.5 py-0.5 text-[10px] text-accent-a"
                  >
                    Off
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </AppShell>
  );
}
