#!/usr/bin/env node
/**
 * Validates the DevConf mock API in public/api/. `pnpm build` copies these files as-is,
 * so this script is the only thing that catches broken data before the browser does.
 *
 * Usage: pnpm check:api            (or: node scripts/check-api.mjs [apiDir])
 *
 * Structure: every session in sessions.json has an identical sessions/<id>.json, points to an
 * existing speaker and track, and is listed in that speaker's sessionIds; every speaker has a
 * speakers/<id>.json with the same fields plus a bio.
 *
 * Schedule (program committee rules): the day runs 09:00–17:00, talks start on :00 or :30,
 * a room needs 15 minutes of changeover between talks, a speaker is never in two talks at once.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] ?? 'public/api';
const errors = [];
const fail = (msg) => errors.push(msg);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const read = (path) => {
  try {
    return JSON.parse(readFileSync(join(dir, path), 'utf8'));
  } catch (e) {
    fail(`${path}: cannot read or parse (${e.code ?? e.message})`);
    return null;
  }
};

const sessions = read('sessions.json') ?? [];
const speakers = read('speakers.json') ?? [];
const tracks = (read('tracks.json') ?? []).map((t) => t.id);
const SESSION_KEYS = ['id', 'title', 'abstract', 'track', 'room', 'startTime', 'durationMin', 'level', 'speakerId', 'tags', 'status'];
const SPEAKER_KEYS = ['id', 'name', 'company', 'avatarUrl', 'sessionIds'];
const sameKeys = (obj, keys) => same(Object.keys(obj).sort(), [...keys].sort());
const duplicates = (ids) => ids.filter((id, i) => ids.indexOf(id) !== i);

// ---- structure ----
for (const id of duplicates(sessions.map((s) => s.id))) fail(`duplicate session id ${id}`);
for (const id of duplicates(speakers.map((s) => s.id))) fail(`duplicate speaker id ${id}`);

for (const s of sessions) {
  if (!sameKeys(s, SESSION_KEYS)) fail(`${s.id}: fields are ${Object.keys(s).join(', ')}`);
  if (!/^t\d+$/.test(s.id)) fail(`${s.id}: session ids look like t13`);
  if (!tracks.includes(s.track)) fail(`${s.id}: unknown track "${s.track}"`);
  if (!['beginner', 'intermediate', 'advanced'].includes(s.level)) fail(`${s.id}: unknown level "${s.level}"`);
  if (!['confirmed', 'draft'].includes(s.status)) fail(`${s.id}: unknown status "${s.status}"`);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/.test(s.startTime)) {
    fail(`${s.id}: startTime "${s.startTime}" must be ISO with an offset, e.g. 2026-09-24T09:00:00+02:00`);
  }
  if (!existsSync(join(dir, 'sessions', `${s.id}.json`))) {
    fail(`${s.id}: missing sessions/${s.id}.json (its detail page shows an error)`);
  } else if (!same(read(`sessions/${s.id}.json`), s)) {
    fail(`${s.id}: sessions/${s.id}.json differs from its entry in sessions.json`);
  }
  const speaker = speakers.find((sp) => sp.id === s.speakerId);
  if (!speaker) fail(`${s.id}: speaker "${s.speakerId}" is not in speakers.json`);
  else if (!speaker.sessionIds.includes(s.id)) {
    fail(`${s.id}: missing from ${speaker.id}.sessionIds in speakers.json (/speakers shows the wrong count)`);
  }
}
for (const file of existsSync(join(dir, 'sessions')) ? readdirSync(join(dir, 'sessions')) : []) {
  if (!sessions.some((s) => `${s.id}.json` === file)) fail(`sessions/${file}: not listed in sessions.json`);
}

for (const sp of speakers) {
  if (!sameKeys(sp, SPEAKER_KEYS)) fail(`${sp.id}: fields are ${Object.keys(sp).join(', ')}`);
  for (const id of sp.sessionIds) {
    const s = sessions.find((x) => x.id === id);
    if (!s) fail(`${sp.id}.sessionIds: "${id}" does not exist`);
    else if (s.speakerId !== sp.id) fail(`${sp.id}.sessionIds: "${id}" belongs to ${s.speakerId}`);
  }
  if (!existsSync(join(dir, 'speakers', `${sp.id}.json`))) {
    fail(`${sp.id}: missing speakers/${sp.id}.json (their talks' detail pages show an error)`);
    continue;
  }
  const detail = read(`speakers/${sp.id}.json`);
  if (!detail) continue;
  const { bio, ...summary } = detail;
  if (typeof bio !== 'string' || !bio) fail(`speakers/${sp.id}.json: missing bio`);
  if (!same(summary, sp)) fail(`speakers/${sp.id}.json differs from its entry in speakers.json`);
}

// ---- schedule ----
const minutes = (s) => {
  const [h, m] = s.startTime.slice(11, 16).split(':').map(Number);
  return h * 60 + m;
};
const clock = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const slot = (s) => `${s.id} ${clock(minutes(s))}–${clock(minutes(s) + s.durationMin)}`;
const byStart = (list) => [...list].sort((a, b) => a.startTime.localeCompare(b.startTime));
const groupBy = (key) => Object.values(Object.groupBy(sessions, (s) => s[key])).map(byStart);

for (const s of sessions) {
  if (minutes(s) % 30 !== 0) fail(`${slot(s)}: talks start on :00 or :30`);
  if (minutes(s) < 9 * 60 || minutes(s) + s.durationMin > 17 * 60) fail(`${slot(s)}: outside the 09:00–17:00 day`);
}
for (const room of groupBy('room')) {
  for (let i = 1; i < room.length; i++) {
    const [a, b] = [room[i - 1], room[i]];
    const gap = minutes(b) - (minutes(a) + a.durationMin);
    if (a.startTime.slice(0, 10) === b.startTime.slice(0, 10) && gap < 15) {
      fail(`${a.room}: ${slot(a)} then ${slot(b)} leaves ${gap} min, a room needs 15 min changeover`);
    }
  }
}
for (const talks of groupBy('speakerId')) {
  for (let i = 1; i < talks.length; i++) {
    const [a, b] = [talks[i - 1], talks[i]];
    const sameDay = a.startTime.slice(0, 10) === b.startTime.slice(0, 10);
    if (sameDay && minutes(b) < minutes(a) + a.durationMin) {
      fail(`speaker ${a.speakerId}: ${slot(a)} overlaps ${slot(b)}`);
    }
  }
}

for (const msg of errors) console.log(`✗ ${msg}`);
console.log(
  errors.length
    ? `\n${errors.length} problem(s) in ${dir}`
    : `✓ ${dir}: ${sessions.length} sessions, ${speakers.length} speakers, all checks pass`,
);
process.exit(errors.length ? 1 : 0);
