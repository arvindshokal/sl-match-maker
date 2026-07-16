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
import { getSchedule, saveSchedule } from '../api/schedule';

function pad2(n) {
  return String(n).padStart(2, '0');
}

export default function SchedulePage() {
  const navigate = useNavigate();

  const [weekdays, setWeekdays] = useState([
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ]);
  const [schedule, setSchedule] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({
    enabled: false,
    dayOfWeek: 4,
    time: '18:30',
    title: 'Office Match',
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getSchedule();
        if (cancelled) return;
        if (data.weekdays) setWeekdays(data.weekdays);
        const s = data.schedule;
        setSchedule(s);
        setScheduleForm({
          enabled: Boolean(s.enabled),
          dayOfWeek: s.dayOfWeek ?? 4,
          time: `${pad2(s.hour ?? 18)}:${pad2(s.minute ?? 30)}`,
          title: s.title || 'Office Match',
        });
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load schedule');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const [hourStr, minuteStr] = scheduleForm.time.split(':');
      const data = await saveSchedule({
        enabled: scheduleForm.enabled,
        dayOfWeek: Number(scheduleForm.dayOfWeek),
        hour: Number(hourStr),
        minute: Number(minuteStr),
        title: scheduleForm.title.trim() || 'Office Match',
      });
      setSchedule(data.schedule);
      setMessage(
        data.schedule.enabled
          ? `Scheduled every ${weekdays[data.schedule.dayOfWeek]} at ${pad2(data.schedule.hour)}:${pad2(data.schedule.minute)}. Teams auto-generate 1 hour before.`
          : 'Weekly schedule disabled.'
      );
    } catch (err) {
      setError(err.message || 'Failed to save schedule');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      title="Auto schedule"
      subtitle="Weekly match day + auto team generation 1 hour before kickoff."
      actions={
        <SecondaryButton onClick={() => navigate('/dashboard')}>
          Dashboard
        </SecondaryButton>
      }
    >
      {error ? <ErrorBanner>{error}</ErrorBanner> : null}

      {loading ? (
        <div className="flex justify-center py-12 text-primary">
          <Spinner className="h-7 w-7" />
        </div>
      ) : (
        <form onSubmit={handleSave}>
          <SurfaceCard className="space-y-4">
            <div>
              <h2 className="font-display text-xl tracking-wide">
                Weekly auto schedule
              </h2>
              <p className="mt-1 text-sm text-text-muted">
                Creates the match on that weekday (all active members selected).
                Teams are auto-generated 1 hour before start.
              </p>
            </div>

            {message ? (
              <p className="rounded-card border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
                {message}
              </p>
            ) : null}

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={scheduleForm.enabled}
                onChange={(e) =>
                  setScheduleForm((prev) => ({
                    ...prev,
                    enabled: e.target.checked,
                  }))
                }
              />
              <span>Enable weekly schedule</span>
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Day of week">
                <select
                  value={scheduleForm.dayOfWeek}
                  onChange={(e) =>
                    setScheduleForm((prev) => ({
                      ...prev,
                      dayOfWeek: Number(e.target.value),
                    }))
                  }
                  className="w-full cursor-pointer rounded-card border border-border bg-bg px-3 py-2 text-text outline-none focus:border-primary"
                >
                  {weekdays.map((label, idx) => (
                    <option key={label} value={idx}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Match time">
                <TextInput
                  type="time"
                  required
                  value={scheduleForm.time}
                  onChange={(e) =>
                    setScheduleForm((prev) => ({
                      ...prev,
                      time: e.target.value,
                    }))
                  }
                />
              </Field>

              <Field label="Title">
                <TextInput
                  required
                  value={scheduleForm.title}
                  onChange={(e) =>
                    setScheduleForm((prev) => ({
                      ...prev,
                      title: e.target.value,
                    }))
                  }
                  placeholder="Office Match"
                />
              </Field>
            </div>

            {schedule?.enabled ? (
              <p className="font-data text-xs text-text-muted">
                Active: every {weekdays[schedule.dayOfWeek]} at{' '}
                {pad2(schedule.hour)}:{pad2(schedule.minute)} (
                {schedule.timezone || 'Asia/Kolkata'}) · teams auto-generate at{' '}
                {pad2((schedule.hour + 23) % 24)}:{pad2(schedule.minute)} (1h
                before)
              </p>
            ) : null}

            <PrimaryButton type="submit" disabled={busy}>
              {busy ? <Spinner className="text-primary-contrast" /> : null}
              {busy ? 'Saving…' : 'Save schedule'}
            </PrimaryButton>
          </SurfaceCard>
        </form>
      )}
    </AppShell>
  );
}
