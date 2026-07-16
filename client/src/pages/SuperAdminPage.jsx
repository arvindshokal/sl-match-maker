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
import { api } from '../api/client';
import { useAuthStore } from '../store/authStore';

const emptyForm = {
  name: '',
  adminName: '',
  adminEmail: '',
  adminPassword: '',
};

export default function SuperAdminPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadCompanies() {
    setListError('');
    setLoading(true);
    try {
      const data = await api('/api/companies');
      setCompanies(data.companies || []);
    } catch (err) {
      setListError(err.message || 'Failed to load companies');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCompanies();
  }, []);

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  function openModal() {
    setForm(emptyForm);
    setFormError('');
    setModalOpen(true);
  }

  function closeModal() {
    if (submitting) return;
    setModalOpen(false);
    setFormError('');
  }

  function updateField(field) {
    return (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const { company } = await api('/api/companies', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setCompanies((prev) => [company, ...prev]);
      setModalOpen(false);
      setForm(emptyForm);
    } catch (err) {
      const details = err.details
        ? Object.values(err.details).flat().filter(Boolean).join(' ')
        : '';
      setFormError(details || err.message || 'Failed to create company');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title="SuperAdmin"
      subtitle={`Signed in as ${user?.email}`}
      actions={
        <>
          <PrimaryButton onClick={openModal}>Create company</PrimaryButton>
          <SecondaryButton onClick={handleLogout}>Log out</SecondaryButton>
        </>
      }
    >
      <section className="space-y-3">
        <h2 className="font-display text-xl tracking-wide">Companies</h2>

        {loading ? (
          <div className="flex justify-center py-8 text-primary">
            <Spinner className="h-6 w-6" />
          </div>
        ) : null}

        {listError ? <ErrorBanner>{listError}</ErrorBanner> : null}

        {!loading && !listError && companies.length === 0 ? (
          <p className="text-sm text-text-muted">
            No companies yet. Create one to provision an Admin user.
          </p>
        ) : null}

        {!loading && companies.length > 0 ? (
          <ul className="space-y-3">
            {companies.map((company) => (
              <li key={company.id}>
                <SurfaceCard className="!py-4">
                  <div className="font-display text-lg tracking-wide">
                    {company.name}
                  </div>
                  <div className="mt-1 text-sm text-text-muted">
                    Admin:{' '}
                    {company.admin
                      ? `${company.admin.name} (${company.admin.email})`
                      : '—'}
                  </div>
                  <div className="mt-1 font-data text-xs text-text-muted tabular-nums">
                    Created {new Date(company.createdAt).toLocaleString()}
                  </div>
                </SurfaceCard>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg/70 px-4 backdrop-blur-sm">
          <SurfaceCard className="w-full max-w-md space-y-4 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl tracking-wide">
                  Create company & admin
                </h3>
                <p className="mt-1 text-sm text-text-muted">
                  Creates the company and its first Admin user.
                </p>
              </div>
              <SecondaryButton onClick={closeModal}>Close</SecondaryButton>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              {formError ? <ErrorBanner>{formError}</ErrorBanner> : null}

              <Field label="Company name">
                <TextInput
                  required
                  value={form.name}
                  onChange={updateField('name')}
                />
              </Field>

              <Field label="Admin name">
                <TextInput
                  required
                  value={form.adminName}
                  onChange={updateField('adminName')}
                />
              </Field>

              <Field label="Admin email">
                <TextInput
                  type="email"
                  required
                  value={form.adminEmail}
                  onChange={updateField('adminEmail')}
                />
              </Field>

              <Field label="Admin password">
                <TextInput
                  type="password"
                  required
                  minLength={8}
                  value={form.adminPassword}
                  onChange={updateField('adminPassword')}
                />
              </Field>

              <div className="flex justify-end gap-2 pt-2">
                <SecondaryButton
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                >
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit" disabled={submitting}>
                  {submitting ? (
                    <Spinner className="text-primary-contrast" />
                  ) : null}
                  {submitting ? 'Creating…' : 'Create'}
                </PrimaryButton>
              </div>
            </form>
          </SurfaceCard>
        </div>
      ) : null}
    </AppShell>
  );
}
