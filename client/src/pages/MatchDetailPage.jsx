import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import AppShell, {
  ErrorBanner,
  PrimaryButton,
  SecondaryButton,
  SurfaceCard,
} from '../components/AppShell';
import { GeneratingTeamsLoader, Spinner } from '../components/Loader';
import PlayerSkillMeter from '../components/PlayerSkillMeter';
import SplitFlapText from '../components/SplitFlapText';
import {
  getMatch,
  updateMatch,
  updateSelection,
  generateTeams,
  regenerateTeams,
  createManualTeams,
  swapPlayers,
  setCaptain,
  imageUrl,
} from '../api/matches';

function skillTotals(members = []) {
  return members.reduce(
    (acc, m) => ({
      batting: acc.batting + (m.skills?.batting || 0),
      bowling: acc.bowling + (m.skills?.bowling || 0),
    }),
    { batting: 0, bowling: 0 }
  );
}

function formatMatchWhen(date) {
  return new Date(date).toLocaleString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function statusLabel(status) {
  if (status === 'generated') return 'Teams ready';
  if (status === 'finalized') return 'Finalized';
  if (status === 'draft') return 'Draft';
  return 'Selecting squad';
}

function FinalizedView({
  match,
  teams,
  membersById,
  matchWhen,
  busy,
  onUnlock,
  onImage,
  onBack,
}) {
  return (
    <AppShell
      wide
      title={match.title}
      subtitle={`${matchWhen} · Finalized`}
      actions={
        <>
          <SecondaryButton onClick={onImage}>Export image</SecondaryButton>
          <PrimaryButton onClick={onUnlock} disabled={busy === 'status'}>
            {busy === 'status' ? (
              <Spinner className="text-primary-contrast" />
            ) : null}
            Unlock to edit
          </PrimaryButton>
          <SecondaryButton onClick={onBack}>All matches</SecondaryButton>
        </>
      }
    >
      <SurfaceCard className="overflow-hidden !p-0">
        <div className="border-b border-border bg-primary/10 px-6 py-5 text-center">
          <p className="font-display text-xs uppercase tracking-[0.25em] text-text-muted">
            Match day roster
          </p>
          <h2 className="mt-2 font-display text-3xl tracking-wide text-text">
            {match.title}
          </h2>
          <p className="mt-2 font-data text-sm text-text-muted tabular-nums">
            {matchWhen}
          </p>
        </div>

        <div className="grid md:grid-cols-2">
          {teams.map((team, idx) => {
            const teamMembers = (
              team.members ||
              team.memberIds.map((mid) => membersById.get(mid))
            ).filter(Boolean);
            return (
              <div
                key={team.id}
                className={`px-6 py-5 ${
                  idx === 0 ? 'md:border-r md:border-border' : ''
                }`}
              >
                <h3 className="mb-3 border-b border-border pb-2 text-center font-display text-2xl tracking-wide text-primary">
                  {team.name}
                </h3>
                <ol className="space-y-1.5">
                  {teamMembers.map((member, i) => {
                    const isCaptain = team.captainId === member.id;
                    return (
                      <li
                        key={member.id}
                        className={`flex items-center gap-2 rounded-card px-2 py-1.5 ${
                          isCaptain ? 'bg-accent-b/10' : ''
                        }`}
                      >
                        <span className="w-5 font-data text-xs text-text-muted tabular-nums">
                          {i + 1}.
                        </span>
                        <span
                          className={`flex-1 font-display tracking-wide ${
                            isCaptain ? 'text-accent-b' : 'text-text'
                          }`}
                        >
                          {member.name}
                          {isCaptain ? ' (C)' : ''}
                        </span>
                        {isCaptain ? (
                          <span className="text-accent-b" title="Captain">
                            ★
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </div>
      </SurfaceCard>

      <p className="text-center text-sm text-text-muted">
        This roster is locked. Unlock to edit squad, teams, or captains.
      </p>
    </AppShell>
  );
}

export default function MatchDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [members, setMembers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const [manualA, setManualA] = useState([]);
  const [manualB, setManualB] = useState([]);
  const [swapFrom, setSwapFrom] = useState(null);
  const [revealKey, setRevealKey] = useState(0);
  const [saveMessage, setSaveMessage] = useState('');

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const data = await getMatch(id);
      setMatch(data.match);
      setMembers(data.members || []);
      setTeams(data.teams || []);
      setSelectedIds(data.match.selectedMemberIds || []);
      setManualMode(false);
      setSwapFrom(null);
    } catch (err) {
      setError(err.message || 'Failed to load match');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const membersById = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  );

  const selectedMembers = useMemo(
    () => selectedIds.map((mid) => membersById.get(mid)).filter(Boolean),
    [selectedIds, membersById]
  );

  const unassignedManual = useMemo(() => {
    const assigned = new Set([...manualA, ...manualB]);
    return selectedIds.filter((mid) => !assigned.has(mid));
  }, [selectedIds, manualA, manualB]);

  function toggleSelected(memberId) {
    setSelectedIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((sid) => sid !== memberId)
        : [...prev, memberId]
    );
  }

  async function saveSelection() {
    setBusy('selection');
    setError('');
    setSaveMessage('');
    try {
      const data = await updateSelection(id, selectedIds);
      setMatch(data.match);
      if (data.changed) {
        setTeams([]);
        setSaveMessage('Squad saved. Generate teams when ready.');
      } else {
        setSaveMessage('Squad already up to date.');
      }
    } catch (err) {
      setError(err.message || 'Failed to save selection');
    } finally {
      setBusy('');
    }
  }

  async function runGenerate(kind) {
    setBusy(kind);
    setError('');
    setSaveMessage('');
    try {
      const data =
        kind === 'regenerate'
          ? await regenerateTeams(id, selectedIds)
          : await generateTeams(id, selectedIds);

      setMatch(data.match);
      setTeams(data.teams || []);
      setRevealKey((k) => k + 1);
      setManualMode(false);
      setSwapFrom(null);
      setSaveMessage('Teams generated.');
    } catch (err) {
      setError(err.message || 'Failed to generate teams');
    } finally {
      setBusy('');
    }
  }

  function enterManualMode() {
    setManualMode(true);
    setSwapFrom(null);
    if (teams.length === 2) {
      setManualA(teams[0].memberIds || []);
      setManualB(teams[1].memberIds || []);
    } else {
      setManualA([]);
      setManualB([]);
    }
  }

  function assignManual(memberId, side) {
    setManualA((prev) => prev.filter((mid) => mid !== memberId));
    setManualB((prev) => prev.filter((mid) => mid !== memberId));
    if (side === 'A') setManualA((prev) => [...prev, memberId]);
    if (side === 'B') setManualB((prev) => [...prev, memberId]);
  }

  async function saveManual() {
    setBusy('manual');
    setError('');
    setSaveMessage('');
    try {
      const data = await createManualTeams(id, {
        teamA: manualA,
        teamB: manualB,
        selectedMemberIds: selectedIds,
      });
      setMatch(data.match);
      setTeams(data.teams || []);
      setManualMode(false);
      setRevealKey((k) => k + 1);
      setSaveMessage('Manual teams saved.');
    } catch (err) {
      setError(err.message || 'Failed to save manual teams');
    } finally {
      setBusy('');
    }
  }

  async function handlePlayerClick(team, memberId) {
    if (manualMode) return;

    if (!swapFrom) {
      setSwapFrom({ teamId: team.id, memberId });
      return;
    }

    if (swapFrom.teamId === team.id) {
      setSwapFrom({ teamId: team.id, memberId });
      return;
    }

    setBusy('swap');
    setError('');
    try {
      const data = await swapPlayers(id, swapFrom.teamId, {
        memberOutId: swapFrom.memberId,
        memberInId: memberId,
        otherTeamId: team.id,
      });
      setTeams((prev) => {
        const next = [...prev];
        for (const updated of data.teams || []) {
          const idx = next.findIndex((t) => t.id === updated.id);
          if (idx >= 0) next[idx] = updated;
        }
        return next;
      });
      setSwapFrom(null);
    } catch (err) {
      setError(err.message || 'Swap failed');
    } finally {
      setBusy('');
    }
  }

  async function handleCaptain(teamId, memberId) {
    setBusy(`captain-${teamId}`);
    setError('');
    try {
      const data = await setCaptain(id, teamId, memberId);
      setTeams((prev) =>
        prev.map((t) => (t.id === data.team.id ? data.team : t))
      );
    } catch (err) {
      setError(err.message || 'Failed to set captain');
    } finally {
      setBusy('');
    }
  }

  async function finalizeMatch() {
    setBusy('status');
    setError('');
    setSaveMessage('');
    try {
      const data = await updateMatch(id, { status: 'finalized' });
      setMatch(data.match);
      setManualMode(false);
      setSwapFrom(null);
      setSaveMessage('Match finalized.');
    } catch (err) {
      setError(err.message || 'Failed to finalize');
    } finally {
      setBusy('');
    }
  }

  async function unlockMatch() {
    setBusy('status');
    setError('');
    setSaveMessage('');
    try {
      const data = await updateMatch(id, { status: 'generated' });
      setMatch(data.match);
      setSaveMessage('Match unlocked for editing.');
    } catch (err) {
      setError(err.message || 'Failed to unlock');
    } finally {
      setBusy('');
    }
  }

  function openImage() {
    const link = document.createElement('a');
    link.href = imageUrl(id);
    link.download = '';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-primary">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!match) {
    return (
      <AppShell title="Match" subtitle="Not found">
        <ErrorBanner>{error || 'Match not found'}</ErrorBanner>
        <SecondaryButton onClick={() => navigate('/matches')}>
          Back
        </SecondaryButton>
      </AppShell>
    );
  }

  const matchWhen = formatMatchWhen(match.matchDate);
  const isFinalized = match.status === 'finalized';

  if (isFinalized) {
    return (
      <>
        {error ? (
          <div className="bg-bg px-4 pt-4">
            <ErrorBanner>{error}</ErrorBanner>
          </div>
        ) : null}
        <FinalizedView
          match={match}
          teams={teams}
          membersById={membersById}
          matchWhen={matchWhen}
          busy={busy}
          onUnlock={unlockMatch}
          onImage={openImage}
          onBack={() => navigate('/matches')}
        />
      </>
    );
  }

  const generating = busy === 'generate' || busy === 'regenerate';

  return (
    <AppShell
      wide
      title={match.title}
      subtitle={`${matchWhen} · ${statusLabel(match.status)} · Edit mode`}
      actions={
        <SecondaryButton onClick={() => navigate('/matches')}>
          All matches
        </SecondaryButton>
      }
    >
      {error ? <ErrorBanner>{error}</ErrorBanner> : null}
      {saveMessage ? (
        <p className="rounded-card border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
          {saveMessage}
        </p>
      ) : null}

      <SurfaceCard className="space-y-2 !p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg tracking-wide">Playing squad</h2>
            <p className="text-xs text-text-muted">
              Uncheck anyone not playing · {selectedIds.length}/{members.length}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <SecondaryButton
              onClick={() => setSelectedIds(members.map((m) => m.id))}
            >
              All
            </SecondaryButton>
            <SecondaryButton onClick={() => setSelectedIds([])}>
              None
            </SecondaryButton>
            <PrimaryButton
              onClick={saveSelection}
              disabled={busy === 'selection'}
            >
              {busy === 'selection' ? (
                <Spinner className="text-primary-contrast" />
              ) : null}
              Save
            </PrimaryButton>
          </div>
        </div>

        {members.length === 0 ? (
          <p className="text-sm text-text-muted">
            No active members. Add players first.
          </p>
        ) : (
          <ul className="grid max-h-[42vh] grid-cols-2 gap-1 overflow-y-auto sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {members.map((member) => {
              const checked = selectedIds.includes(member.id);
              return (
                <li key={member.id}>
                  <label
                    className={`flex cursor-pointer items-center gap-1.5 rounded border px-2 py-1 text-sm transition-colors ${
                      checked
                        ? 'border-primary bg-bg'
                        : 'border-border bg-surface opacity-55'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="shrink-0"
                      checked={checked}
                      onChange={() => toggleSelected(member.id)}
                    />
                    <span className="min-w-0 truncate font-display text-sm tracking-wide">
                      {member.name}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </SurfaceCard>

      <SurfaceCard className="space-y-3">
        <h2 className="font-display text-xl tracking-wide">Teams</h2>
        <div className="flex flex-wrap gap-2">
          <PrimaryButton
            onClick={() => runGenerate(teams.length ? 'regenerate' : 'generate')}
            disabled={generating || selectedIds.length < 2}
          >
            {generating ? <Spinner className="text-primary-contrast" /> : null}
            {teams.length ? 'Regenerate' : 'Generate teams'}
          </PrimaryButton>
          <SecondaryButton onClick={enterManualMode} disabled={generating}>
            {manualMode ? 'Manual mode on' : 'Switch to manual mode'}
          </SecondaryButton>
          <SecondaryButton
            onClick={openImage}
            disabled={teams.length < 2 || generating}
          >
            Export image
          </SecondaryButton>
          {teams.length >= 2 ? (
            <PrimaryButton
              onClick={finalizeMatch}
              disabled={busy === 'status' || generating}
            >
              {busy === 'status' ? (
                <Spinner className="text-primary-contrast" />
              ) : null}
              Finalize match
            </PrimaryButton>
          ) : null}
          {swapFrom ? (
            <SecondaryButton onClick={() => setSwapFrom(null)}>
              Cancel swap
            </SecondaryButton>
          ) : null}
        </div>
        <p className="text-sm text-text-muted">
          {manualMode
            ? 'Assign each selected player to Team A or Team B, then save.'
            : 'Click a player on one team, then a player on the other to swap. Use the star to set captain. Finalize when the roster is set.'}
        </p>
      </SurfaceCard>

      {generating ? (
        <SurfaceCard>
          <GeneratingTeamsLoader />
        </SurfaceCard>
      ) : null}

      {manualMode && !generating ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <SurfaceCard className="space-y-3">
            <h3 className="font-display text-lg">Unassigned</h3>
            <ul className="space-y-2">
              {unassignedManual.map((mid) => {
                const m = membersById.get(mid);
                if (!m) return null;
                return (
                  <li
                    key={mid}
                    className="rounded-card border border-border bg-bg p-3"
                  >
                    <div className="mb-2 font-display">{m.name}</div>
                    <div className="flex gap-2">
                      <SecondaryButton onClick={() => assignManual(mid, 'A')}>
                        → A
                      </SecondaryButton>
                      <SecondaryButton onClick={() => assignManual(mid, 'B')}>
                        → B
                      </SecondaryButton>
                    </div>
                  </li>
                );
              })}
            </ul>
            <PrimaryButton
              onClick={saveManual}
              disabled={
                busy === 'manual' ||
                unassignedManual.length > 0 ||
                manualA.length < 1 ||
                manualB.length < 1
              }
            >
              {busy === 'manual' ? (
                <Spinner className="text-primary-contrast" />
              ) : null}
              Save manual teams
            </PrimaryButton>
          </SurfaceCard>

          {['A', 'B'].map((side) => {
            const ids = side === 'A' ? manualA : manualB;
            return (
              <SurfaceCard key={side} className="space-y-3">
                <h3 className="font-display text-lg">Team {side}</h3>
                <ul className="space-y-2">
                  {ids.map((mid) => {
                    const m = membersById.get(mid);
                    if (!m) return null;
                    return (
                      <li
                        key={mid}
                        className="rounded-card border border-border bg-bg p-3"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="font-display">{m.name}</span>
                          <SecondaryButton
                            onClick={() =>
                              assignManual(mid, side === 'A' ? 'B' : 'A')
                            }
                          >
                            Move
                          </SecondaryButton>
                        </div>
                        <PlayerSkillMeter
                          batting={m.skills.batting}
                          bowling={m.skills.bowling}
                        />
                      </li>
                    );
                  })}
                </ul>
              </SurfaceCard>
            );
          })}
        </div>
      ) : null}

      {!manualMode && !generating && teams.length >= 2 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {teams.map((team) => {
            const teamMembers = (
              team.members ||
              team.memberIds.map((mid) => membersById.get(mid))
            ).filter(Boolean);
            const totals = skillTotals(teamMembers);
            return (
              <SurfaceCard
                key={`${team.id}-${revealKey}`}
                className="space-y-2 !p-3"
              >
                <div className="flex items-baseline justify-between gap-2 border-b border-border pb-2">
                  <h3 className="font-display text-xl tracking-wide">
                    {team.name}
                  </h3>
                  <span className="font-data text-[10px] text-text-muted tabular-nums">
                    B{totals.batting} · W{totals.bowling}
                  </span>
                </div>
                <AnimatePresence mode="popLayout">
                  <ul className="space-y-1">
                    {teamMembers.map((member, i) => {
                      const isCaptain = team.captainId === member.id;
                      const isSwapSource =
                        swapFrom?.teamId === team.id &&
                        swapFrom?.memberId === member.id;
                      return (
                        <motion.li
                          key={member.id}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.04 }}
                          className={`flex items-center gap-2 rounded border px-2 py-1 ${
                            isSwapSource
                              ? 'border-primary bg-bg'
                              : 'border-border bg-bg'
                          }`}
                        >
                          <button
                            type="button"
                            title="Set captain"
                            onClick={() => handleCaptain(team.id, member.id)}
                            className={`shrink-0 cursor-pointer text-sm leading-none ${
                              isCaptain ? 'text-accent-b' : 'text-text-muted'
                            }`}
                          >
                            ★
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePlayerClick(team, member.id)}
                            className="min-w-0 flex-1 cursor-pointer text-left"
                          >
                            <SplitFlapText
                              text={member.name.toUpperCase()}
                              className="text-xs text-text"
                            />
                          </button>
                          <span className="shrink-0 font-data text-[10px] text-text-muted tabular-nums">
                            {member.skills.batting}/{member.skills.bowling}
                          </span>
                        </motion.li>
                      );
                    })}
                  </ul>
                </AnimatePresence>
              </SurfaceCard>
            );
          })}
        </div>
      ) : null}

      {!manualMode && !generating && teams.length === 0 ? (
        <SurfaceCard>
          <p className="text-sm text-text-muted">
            Save a squad of at least 2 players, then generate teams — or switch
            to manual mode.
          </p>
          {selectedMembers.length > 0 ? (
            <p className="mt-2 font-data text-xs text-text-muted tabular-nums">
              Current squad size: {selectedMembers.length}
            </p>
          ) : null}
        </SurfaceCard>
      ) : null}
    </AppShell>
  );
}
