import { api } from './client';

export function listMatches() {
  return api('/api/matches');
}

export function createMatch(body) {
  return api('/api/matches', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function getMatch(id) {
  return api(`/api/matches/${id}`);
}

export function updateMatch(id, body) {
  return api(`/api/matches/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function updateSelection(id, selectedMemberIds) {
  return api(`/api/matches/${id}/selection`, {
    method: 'PUT',
    body: JSON.stringify({ selectedMemberIds }),
  });
}

export function deleteMatch(id) {
  return api(`/api/matches/${id}`, {
    method: 'DELETE',
  });
}

export function generateTeams(id, selectedMemberIds) {
  return api(`/api/matches/${id}/teams/generate`, {
    method: 'POST',
    body: JSON.stringify({ selectedMemberIds }),
  });
}

export function regenerateTeams(id, selectedMemberIds) {
  return api(`/api/matches/${id}/teams/regenerate`, {
    method: 'POST',
    body: JSON.stringify({ selectedMemberIds }),
  });
}

export function createManualTeams(id, body) {
  return api(`/api/matches/${id}/teams/manual`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function swapPlayers(matchId, teamId, body) {
  return api(`/api/matches/${matchId}/teams/${teamId}/swap`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function setCaptain(matchId, teamId, memberId) {
  return api(`/api/matches/${matchId}/teams/${teamId}/captain`, {
    method: 'PUT',
    body: JSON.stringify({ memberId }),
  });
}

export function imageUrl(matchId) {
  return `/api/matches/${matchId}/image`;
}
