import fs from 'node:fs';
import path from 'node:path';
import config from '../config/index.js';

type RevokeListener = (jti: string) => void;

const listeners: RevokeListener[] = [];
let revoked: Map<string, number> | null = null;

const getFile = () => path.join(config.data.path, 'revoked-sessions.json');

// Kept on disk because a fixed JWT_SECRET keeps old tokens valid across restarts
function load(): Map<string, number> {
  if (revoked) return revoked;
  revoked = new Map();
  try {
    revoked = new Map(Object.entries(JSON.parse(fs.readFileSync(getFile(), 'utf-8')) as Record<string, number>));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error('[Auth] Failed to read revoked sessions:', (e as Error).message);
    }
  }
  return revoked;
}

function save(entries: Map<string, number>): void {
  const file = getFile();
  const temp = `${file}.tmp`;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(temp, JSON.stringify(Object.fromEntries(entries)));
    fs.renameSync(temp, file);
  } catch (e) {
    console.error('[Auth] Failed to save revoked sessions:', (e as Error).message);
  }
}

export function isRevoked(jti: string): boolean {
  return load().has(jti);
}

export function revoke(jti: string, exp: number): void {
  const entries = load();
  const now = Math.floor(Date.now() / 1000);
  for (const [id, expiry] of entries) {
    if (expiry <= now) entries.delete(id);
  }
  entries.set(jti, exp);
  save(entries);
  for (const listener of listeners) listener(jti);
}

export function onRevoke(listener: RevokeListener): void {
  listeners.push(listener);
}
