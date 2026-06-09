import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import type { AppUser, InstagramAccount, Automation, DMLog, Subscriber } from './src/types/index.js';

const DB = path.join(process.cwd(), 'db_store');
const USERS_F = path.join(DB, 'users.json');

function ensureDir(d: string) { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); }

function udir(uid: string) { const d = path.join(DB, 'u', uid); ensureDir(d); return d; }

function read<T>(f: string, def: T): T {
  ensureDir(path.dirname(f));
  if (!fs.existsSync(f)) { fs.writeFileSync(f, JSON.stringify(def, null, 2)); return def; }
  try { return JSON.parse(fs.readFileSync(f, 'utf-8')); } catch { return def; }
}

function write<T>(f: string, d: T) {
  ensureDir(path.dirname(f));
  fs.writeFileSync(f, JSON.stringify(d, null, 2));
}

export const db = {
  // Users
  users(): AppUser[] { ensureDir(DB); return read(USERS_F, []); },
  userByEmail(e: string) { return this.users().find(u => u.email.toLowerCase() === e.toLowerCase()); },
  userById(id: string) { return this.users().find(u => u.id === id); },
  saveUser(u: AppUser) {
    const all = this.users();
    const i = all.findIndex(x => x.id === u.id);
    if (i !== -1) all[i] = u; else all.push(u);
    write(USERS_F, all);
  },

  // Per-user
  accounts(uid: string): InstagramAccount[] { return read(path.join(udir(uid), 'accounts.json'), []); },
  saveAccounts(uid: string, d: InstagramAccount[]) { write(path.join(udir(uid), 'accounts.json'), d); },

  automations(uid: string): Automation[] { return read(path.join(udir(uid), 'automations.json'), []); },
  saveAutomations(uid: string, d: Automation[]) { write(path.join(udir(uid), 'automations.json'), d); },

  logs(uid: string): DMLog[] { return read(path.join(udir(uid), 'logs.json'), []); },
  saveLogs(uid: string, d: DMLog[]) {
    if (d.length > 1000) d = d.slice(0, 1000);
    write(path.join(udir(uid), 'logs.json'), d);
  },

  subscribers(uid: string): Subscriber[] { return read(path.join(udir(uid), 'subscribers.json'), []); },
  saveSubscribers(uid: string, d: Subscriber[]) { write(path.join(udir(uid), 'subscribers.json'), d); },
};
