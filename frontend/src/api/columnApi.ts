import type { Column } from '../types/task';

export async function fetchColumns(): Promise<Column[]> {
  const res = await fetch('/api/columns');
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function createColumn(name: string): Promise<Column> {
  const res = await fetch('/api/columns', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function deleteColumn(id: number): Promise<void> {
  const res = await fetch(`/api/columns/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
}

export async function reorderColumns(positions: { id: number; position: number }[]): Promise<void> {
  const res = await fetch('/api/columns/reorder', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(positions),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
}

export async function archiveColumn(id: number): Promise<void> {
  const res = await fetch(`/api/columns/${id}/archive`, { method: 'POST' });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
}

export async function fetchArchivedColumns(): Promise<Column[]> {
  const res = await fetch('/api/columns/archived');
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function restoreColumn(id: number): Promise<void> {
  const res = await fetch(`/api/columns/${id}/restore`, { method: 'POST' });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
}

export async function renameColumn(id: number, name: string): Promise<void> {
  const res = await fetch(`/api/columns/${id}/name`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
}

export async function clearColumnTasks(id: number): Promise<void> {
  const res = await fetch(`/api/columns/${id}/tasks`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
}

export async function updateColumnColor(id: number, color: string | null): Promise<void> {
  const res = await fetch(`/api/columns/${id}/color`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ color }),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
}
