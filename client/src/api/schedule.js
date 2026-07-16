import { api } from './client';

export function getSchedule() {
  return api('/api/schedule');
}

export function saveSchedule(body) {
  return api('/api/schedule', {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}
