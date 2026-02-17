import type { TeamId } from './types';

export function getTeamColor(teamId: TeamId): string {
  if (teamId === 'red') return '#ff7366';
  if (teamId === 'blue') return '#75b7ff';
  return '#f9cd79';
}

export function getTeamLabel(teamId: TeamId): string {
  if (teamId === 'red') return '赤焰队';
  if (teamId === 'blue') return '青岚队';
  return '自由';
}
