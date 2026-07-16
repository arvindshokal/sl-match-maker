import { api } from './client';

export function listMembers() {
  return api('/api/members');
}

export function createMember(body) {
  return api('/api/members', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateMember(id, body) {
  return api(`/api/members/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function deleteMember(id) {
  return api(`/api/members/${id}`, {
    method: 'DELETE',
  });
}
