import type { CareerCharacter } from '../types/career';

export async function fetchCareerCharacter(): Promise<CareerCharacter> {
  const res = await fetch('/api/career');
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function resetCareerCharacter(): Promise<void> {
  const res = await fetch('/api/career/reset', { method: 'POST' });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
}
