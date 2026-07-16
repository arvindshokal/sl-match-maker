import { Match } from '../models/Match.js';
import { Team } from '../models/Team.js';

/**
 * Prefer members who have captained the fewest times in older matches
 * for this company. Ties broken randomly.
 */
export async function pickFairCaptains(
  companyId,
  teamAMemberIds,
  teamBMemberIds,
  excludeMatchId = null
) {
  const matchQuery = { companyId };
  if (excludeMatchId) {
    matchQuery._id = { $ne: excludeMatchId };
  }

  const pastMatches = await Match.find(matchQuery).select('_id');
  const pastMatchIds = pastMatches.map((m) => m._id);

  const pastTeams = pastMatchIds.length
    ? await Team.find({
        matchId: { $in: pastMatchIds },
        captainId: { $ne: null },
      }).select('captainId')
    : [];

  const captainCounts = new Map();
  for (const team of pastTeams) {
    const id = team.captainId.toString();
    captainCounts.set(id, (captainCounts.get(id) || 0) + 1);
  }

  function pickFrom(memberIds) {
    const ids = memberIds.map((id) => id.toString());
    if (ids.length === 0) return null;

    ids.sort((a, b) => {
      const diff = (captainCounts.get(a) || 0) - (captainCounts.get(b) || 0);
      if (diff !== 0) return diff;
      return Math.random() - 0.5;
    });

    return ids[0];
  }

  return {
    captainA: pickFrom(teamAMemberIds),
    captainB: pickFrom(teamBMemberIds),
  };
}
