import { Member } from '../models/Member.js';
import { Match } from '../models/Match.js';
import { Team } from '../models/Team.js';
import { generateTeams } from '../utils/generateTeams.js';
import { pickRandomTeamNames } from '../utils/teamNames.js';
import { pickFairCaptains } from '../utils/pickCaptains.js';

export async function replaceTeams(match, teamAPlayers, teamBPlayers, method) {
  await Team.deleteMany({ matchId: match._id });

  const [nameA, nameB] = pickRandomTeamNames();
  const memberIdsA = teamAPlayers.map((p) => p.id || p._id);
  const memberIdsB = teamBPlayers.map((p) => p.id || p._id);

  const { captainA, captainB } = await pickFairCaptains(
    match.companyId,
    memberIdsA,
    memberIdsB,
    match._id
  );

  const [teamA, teamB] = await Team.create([
    {
      matchId: match._id,
      name: nameA,
      captainId: captainA,
      memberIds: memberIdsA,
      generationMethod: method,
    },
    {
      matchId: match._id,
      name: nameB,
      captainId: captainB,
      memberIds: memberIdsB,
      generationMethod: method,
    },
  ]);

  match.status = 'generated';
  await match.save();

  return { teamA, teamB };
}

export async function createCompanyMatch({
  companyId,
  title,
  matchDate,
}) {
  const activeMembers = await Member.find({ companyId, active: true }).select(
    '_id'
  );

  return Match.create({
    companyId,
    title,
    matchDate,
    status: 'selecting',
    selectedMemberIds: activeMembers.map((m) => m._id),
  });
}

/** Auto-generate teams for a match if enough players. Returns null if skipped. */
export async function autoGenerateTeamsForMatch(match) {
  if (match.status === 'generated' || match.status === 'finalized') {
    return null;
  }

  const existing = await Team.countDocuments({ matchId: match._id });
  if (existing >= 2) {
    match.status = 'generated';
    await match.save();
    return null;
  }

  const members = await Member.find({
    _id: { $in: match.selectedMemberIds },
    companyId: match.companyId,
    active: true,
  });

  if (members.length < 2) {
    console.warn(
      `[schedule] Skip auto-generate for match ${match._id}: need ≥2 active players`
    );
    return null;
  }

  const players = members.map((m) => ({
    id: m._id.toString(),
    name: m.name,
    skills: {
      batting: m.skills.batting,
      bowling: m.skills.bowling,
    },
  }));

  const { teamA, teamB } = generateTeams(players);
  return replaceTeams(match, teamA, teamB, 'auto');
}
