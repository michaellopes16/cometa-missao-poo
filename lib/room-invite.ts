/** Invitations carry only the public classroom code, never a host/student session. */
export function roomCode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const code = value.trim().toUpperCase();
  return /^[A-F0-9]{8}$/.test(code) ? code : null;
}

export function roomInviteUrl(origin: string, code: string): string {
  const normalized = roomCode(code);
  if (!normalized) throw new Error('Invalid room code');
  const url = new URL('/', origin);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid invitation origin');
  const invite = new URL('/', url.origin);
  invite.searchParams.set('sala', normalized);
  return invite.href;
}

export function roomProjectionPath(code: string): string {
  const normalized = roomCode(code);
  if (!normalized) throw new Error('Invalid room code');
  return `/convite?sala=${normalized}`;
}

export function shouldResumeRoom(savedCode: unknown, invitedCode: string | null): boolean {
  return !invitedCode || roomCode(savedCode) === invitedCode;
}
