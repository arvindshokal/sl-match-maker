import { Member } from '../models/Member.js';
import { Match } from '../models/Match.js';
import { Team } from '../models/Team.js';
import { ensureAdminCompany } from '../utils/companyScope.js';
import { generateTeams } from '../utils/generateTeams.js';
import { replaceTeams } from '../services/matchTeams.js';

async function findCompanyMatch(matchId, companyId) {
  return Match.findOne({ _id: matchId, companyId });
}

function assertEditable(match) {
  if (match.status === 'finalized') {
    const err = new Error(
      'Match is finalized. Unlock it first to make changes.'
    );
    err.status = 403;
    throw err;
  }
}

function serializeTeam(team, membersById = null) {
  const json = team.toSafeJSON();
  if (!membersById) return json;
  return {
    ...json,
    members: json.memberIds
      .map((id) => membersById.get(id))
      .filter(Boolean),
  };
}

async function loadMembersMap(companyId, ids) {
  const members = await Member.find({
    _id: { $in: ids },
    companyId,
  });
  return new Map(members.map((m) => [m._id.toString(), m.toSafeJSON()]));
}

async function applySelection(match, companyId, selectedMemberIds) {
  const uniqueIds = [...new Set(selectedMemberIds.map((id) => id.toString()))];

  const valid = await Member.find({
    _id: { $in: uniqueIds },
    companyId,
    active: true,
  }).select('_id');

  if (valid.length !== uniqueIds.length) {
    const err = new Error(
      'One or more selected members are invalid for this company'
    );
    err.status = 400;
    throw err;
  }

  const nextIds = valid.map((m) => m._id.toString()).sort();
  const prevIds = (match.selectedMemberIds || [])
    .map((id) => id.toString())
    .sort();
  const changed =
    nextIds.length !== prevIds.length ||
    nextIds.some((id, i) => id !== prevIds[i]);

  match.selectedMemberIds = valid.map((m) => m._id);

  if (changed) {
    await Team.deleteMany({ matchId: match._id });
    if (match.status === 'generated' || match.status === 'finalized') {
      match.status = 'selecting';
    }
  }

  if (!match.status || match.status === 'draft') {
    match.status = 'selecting';
  }

  await match.save();
  return { changed };
}

export async function listMatches(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const matches = await Match.find({ companyId }).sort({ matchDate: -1 });
    return res.json({ matches: matches.map((m) => m.toSafeJSON()) });
  } catch (err) {
    next(err);
  }
}

export async function createMatch(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const activeMembers = await Member.find({ companyId, active: true }).select(
      '_id'
    );

    const match = await Match.create({
      companyId,
      title: req.body.title,
      matchDate: req.body.matchDate,
      status: 'selecting',
      selectedMemberIds: activeMembers.map((m) => m._id),
    });

    return res.status(201).json({ match: match.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function getMatch(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const match = await findCompanyMatch(req.params.id, companyId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const [members, teams] = await Promise.all([
      Member.find({ companyId, active: true }).sort({ name: 1 }),
      Team.find({ matchId: match._id }).sort({ name: 1 }),
    ]);

    const allIds = [
      ...new Set([
        ...match.selectedMemberIds.map((id) => id.toString()),
        ...teams.flatMap((t) => t.memberIds.map((id) => id.toString())),
        ...(teams.map((t) => t.captainId?.toString()).filter(Boolean) || []),
      ]),
    ];

    // Include inactive selected members still on the match for display
    const extra = await Member.find({
      _id: { $in: allIds },
      companyId,
    });
    const membersById = new Map(
      [...members, ...extra].map((m) => [m._id.toString(), m.toSafeJSON()])
    );

    return res.json({
      match: match.toSafeJSON(),
      members: members.map((m) => m.toSafeJSON()),
      teams: teams.map((t) => serializeTeam(t, membersById)),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMatch(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const match = await findCompanyMatch(req.params.id, companyId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    if (req.body.status !== undefined) {
      const next = req.body.status;
      if (next === 'finalized') {
        const teamCount = await Team.countDocuments({ matchId: match._id });
        if (teamCount < 2) {
          return res.status(400).json({
            error: 'Generate teams before finalizing the match',
          });
        }
      }
      if (
        next === 'generated' &&
        match.status === 'finalized'
      ) {
        // unlock for editing
        match.status = 'generated';
      } else {
        match.status = next;
      }
    }

    if (req.body.title !== undefined) {
      assertEditable(match);
      match.title = req.body.title;
    }
    if (req.body.matchDate !== undefined) {
      assertEditable(match);
      match.matchDate = req.body.matchDate;
    }

    await match.save();
    return res.json({ match: match.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function updateSelection(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const match = await findCompanyMatch(req.params.id, companyId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    assertEditable(match);

    const { changed } = await applySelection(
      match,
      companyId,
      req.body.selectedMemberIds
    );

    // Explicit save of squad — keep/advance to selecting until teams exist
    if (match.status !== 'generated' && match.status !== 'finalized') {
      match.status = 'selecting';
      await match.save();
    }

    const teams = changed
      ? []
      : await Team.find({ matchId: match._id }).sort({ createdAt: 1 });

    return res.json({
      match: match.toSafeJSON(),
      changed,
      teamsCleared: changed,
      teams: teams.map((t) => t.toSafeJSON()),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteMatch(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const match = await findCompanyMatch(req.params.id, companyId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    await Team.deleteMany({ matchId: match._id });
    await match.deleteOne();
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function listTeams(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const match = await findCompanyMatch(req.params.id, companyId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const teams = await Team.find({ matchId: match._id }).sort({ name: 1 });
    const memberIds = teams.flatMap((t) => t.memberIds);
    const membersById = await loadMembersMap(companyId, memberIds);

    return res.json({
      teams: teams.map((t) => serializeTeam(t, membersById)),
    });
  } catch (err) {
    next(err);
  }
}

async function runAutoGenerate(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const match = await findCompanyMatch(req.params.id, companyId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    assertEditable(match);

    // Persist current squad in the same request, then generate
    if (Array.isArray(req.body?.selectedMemberIds)) {
      await applySelection(match, companyId, req.body.selectedMemberIds);
    }

    if (match.selectedMemberIds.length < 2) {
      return res.status(400).json({
        error: 'Select at least 2 players before generating teams',
      });
    }

    const members = await Member.find({
      _id: { $in: match.selectedMemberIds },
      companyId,
      active: true,
    });

    if (members.length < 2) {
      return res.status(400).json({
        error: 'Need at least 2 active selected players',
      });
    }

    const players = members.map((m) => ({
      id: m._id.toString(),
      name: m.name,
      skills: {
        batting: m.skills.batting,
        bowling: m.skills.bowling,
      },
    }));

    const { teamA, teamB, meta } = generateTeams(players);
    const saved = await replaceTeams(match, teamA, teamB, 'auto');
    const membersById = new Map(players.map((p) => [p.id, p]));

    // Reload so status is definitely 'generated'
    const fresh = await Match.findById(match._id);

    return res.json({
      match: fresh.toSafeJSON(),
      teams: [
        serializeTeam(saved.teamA, membersById),
        serializeTeam(saved.teamB, membersById),
      ],
      meta,
    });
  } catch (err) {
    next(err);
  }
}

export const generateMatchTeams = runAutoGenerate;
export const regenerateMatchTeams = runAutoGenerate;

export async function createManualTeams(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const match = await findCompanyMatch(req.params.id, companyId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    assertEditable(match);

    if (Array.isArray(req.body.selectedMemberIds)) {
      await applySelection(match, companyId, req.body.selectedMemberIds);
    }

    const { teamA, teamB } = req.body;
    const combined = [...teamA, ...teamB];
    const unique = new Set(combined);

    if (unique.size !== combined.length) {
      return res.status(400).json({ error: 'Players cannot be on both teams' });
    }

    const selected = new Set(match.selectedMemberIds.map((id) => id.toString()));
    if (
      combined.length !== selected.size ||
      combined.some((id) => !selected.has(id))
    ) {
      return res.status(400).json({
        error: 'Manual teams must include each selected player exactly once',
      });
    }

    const members = await Member.find({
      _id: { $in: combined },
      companyId,
      active: true,
    });

    if (members.length !== combined.length) {
      return res.status(400).json({ error: 'Invalid member ids' });
    }

    const byId = new Map(members.map((m) => [m._id.toString(), m]));
    const teamAPlayers = teamA.map((id) => ({
      id,
      name: byId.get(id).name,
      skills: byId.get(id).skills,
    }));
    const teamBPlayers = teamB.map((id) => ({
      id,
      name: byId.get(id).name,
      skills: byId.get(id).skills,
    }));

    const saved = await replaceTeams(match, teamAPlayers, teamBPlayers, 'manual');
    const membersById = new Map(
      members.map((m) => [m._id.toString(), m.toSafeJSON()])
    );
    const fresh = await Match.findById(match._id);

    return res.json({
      match: fresh.toSafeJSON(),
      teams: [
        serializeTeam(saved.teamA, membersById),
        serializeTeam(saved.teamB, membersById),
      ],
    });
  } catch (err) {
    next(err);
  }
}

export async function swapTeamMembers(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const match = await findCompanyMatch(req.params.id, companyId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    assertEditable(match);

    const { memberOutId, memberInId, otherTeamId } = req.body;
    const team = await Team.findOne({
      _id: req.params.teamId,
      matchId: match._id,
    });
    const other = await Team.findOne({
      _id: otherTeamId,
      matchId: match._id,
    });

    if (!team || !other) {
      return res.status(404).json({ error: 'Team not found' });
    }

    if (team._id.equals(other._id)) {
      return res.status(400).json({ error: 'Cannot swap within the same team' });
    }

    const outIdx = team.memberIds.findIndex((id) => id.toString() === memberOutId);
    const inIdx = other.memberIds.findIndex((id) => id.toString() === memberInId);

    if (outIdx === -1 || inIdx === -1) {
      return res.status(400).json({
        error: 'Swap members must belong to the specified teams',
      });
    }

    team.memberIds[outIdx] = other.memberIds[inIdx];
    other.memberIds[inIdx] = memberOutId;

    // Clear captains if they left their team
    if (team.captainId?.toString() === memberOutId) team.captainId = null;
    if (other.captainId?.toString() === memberInId) other.captainId = null;
    if (team.captainId?.toString() === memberInId) {
      // captainId now refers to someone who just arrived — keep if still on team
    }
    if (other.captainId?.toString() === memberOutId) other.captainId = null;

    // After swap, if captain is no longer on team, clear
    if (
      team.captainId &&
      !team.memberIds.some((id) => id.toString() === team.captainId.toString())
    ) {
      team.captainId = null;
    }
    if (
      other.captainId &&
      !other.memberIds.some((id) => id.toString() === other.captainId.toString())
    ) {
      other.captainId = null;
    }

    await team.save();
    await other.save();

    const membersById = await loadMembersMap(companyId, [
      ...team.memberIds,
      ...other.memberIds,
    ]);

    return res.json({
      teams: [serializeTeam(team, membersById), serializeTeam(other, membersById)],
    });
  } catch (err) {
    next(err);
  }
}

export async function setTeamCaptain(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const match = await findCompanyMatch(req.params.id, companyId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    assertEditable(match);

    const team = await Team.findOne({
      _id: req.params.teamId,
      matchId: match._id,
    });
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const { memberId } = req.body;
    if (!team.memberIds.some((id) => id.toString() === memberId)) {
      return res.status(400).json({ error: 'Captain must be on this team' });
    }

    team.captainId = memberId;
    await team.save();

    const membersById = await loadMembersMap(companyId, team.memberIds);
    return res.json({ team: serializeTeam(team, membersById) });
  } catch (err) {
    next(err);
  }
}
