#!/usr/bin/env node
/**
 * Grows the DevConf mock API into "DevConf Week": the original day plus more days, rooms,
 * talks and speakers, all passing `pnpm check:api`. The output is deterministic, so everyone
 * in the workshop gets the same data and the same numbers.
 *
 * Usage: pnpm api:week                 (6 extra days × 10 rooms × 8 slots = 480 extra talks)
 *        node scripts/generate-devconf-week.mjs [--days 6] [--rooms 10] [apiDir]
 *
 * It rewrites public/api/. Undo with: git restore public/api && git clean -fd public/api
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  options: { days: { type: 'string', default: '6' }, rooms: { type: 'string', default: '10' } },
  allowPositionals: true,
});
const dir = positionals[0] ?? 'public/api';
const DAYS = Number(values.days);
const ROOMS = Number(values.rooms);
const SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
const NEW_SPEAKERS = 120;

// small seeded PRNG, so the output is the same on every machine
let seed = 22;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const any = (list) => list[Math.floor(random() * list.length)];

const read = (path) => JSON.parse(readFileSync(join(dir, path), 'utf8'));
const write = (path, data) => writeFileSync(join(dir, path), JSON.stringify(data, null, 2) + '\n');

const sessions = read('sessions.json');
const speakers = read('speakers.json');
const tracks = read('tracks.json');

const ROOM_NAMES = [
  'Chopin Hall', 'Copernicus Room', 'Curie Auditorium', 'Kepler Lab', 'Skłodowska Stage',
  'Banach Room', 'Tesla Hall', 'Lovelace Lab', 'Turing Room', 'Hopper Hall',
  'Noether Room', 'Dijkstra Lab', 'Knuth Stage', 'Liskov Room', 'Hamilton Hall',
];
const TOPICS = {
  core: ['signals', 'change-detection', 'zoneless', 'dependency-injection', 'control-flow', 'deferrable-views', 'state'],
  performance: ['resource', 'caching', 'hydration', 'bundle-size', 'profiling', 'lazy-loading', 'http'],
  forms: ['signal-forms', 'validation', 'accessibility', 'cva', 'schema', 'async-validation'],
  testing: ['vitest', 'component-testing', 'e2e', 'mocking', 'harnesses', 'coverage'],
  ai: ['mcp', 'agents', 'code-generation', 'webmcp', 'prompting', 'evals'],
};
const FORMATS = [
  (t) => `${t} in Practice`, (t) => `Deep Dive: ${t}`, (t) => `${t} Without the Pain`, (t) => `Rethinking ${t}`,
  (t) => `${t} at Scale`, (t) => `Debugging ${t}`, (t) => `${t}: Lessons From Production`, (t) => `Migrating to ${t}`,
  (t) => `The Hidden Cost of ${t}`, (t) => `${t} for Everyone`,
];
const FIRST = ['Ala', 'Bruno', 'Celina', 'Dawid', 'Elena', 'Filip', 'Greta', 'Hugo', 'Iga', 'Jonas', 'Kasia', 'Leon', 'Maja', 'Nico', 'Olga', 'Piotr', 'Rosa', 'Stefan', 'Tara', 'Uri', 'Vera', 'Wiktor', 'Yara', 'Zofia'];
const LAST = ['Adler', 'Berg', 'Czerny', 'Dąbrowska', 'Engel', 'Fischer', 'Górski', 'Hart', 'Iwanek', 'Jansen', 'Krause', 'Lindqvist', 'Mazur', 'Novak', 'Olsen', 'Pereira', 'Quinn', 'Rossi', 'Sato', 'Tanaka'];
const COMPANIES = ['Reactive Labs', 'SignalWorks', 'Formation', 'ZoneZero', 'Toolsmith', 'Formbox', 'Hydrate.io', 'Bundlecraft', 'Testbench', 'Agentic', 'Lazyload', 'Schemaforge'];
const title = (topic) => topic.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

// ---- speakers ----
const firstNewSpeaker = speakers.length + 1;
for (let i = 0; i < NEW_SPEAKERS; i++) {
  const [first, last, company] = [FIRST[i % FIRST.length], LAST[(i * 7) % LAST.length], any(COMPANIES)];
  speakers.push({
    id: `s${firstNewSpeaker + i}`,
    name: `${first} ${last}`,
    company,
    avatarUrl: `https://i.pravatar.cc/160?img=${(i % 70) + 1}`,
    sessionIds: [],
    bio: `${first} works on ${any(['developer tooling', 'large Angular apps', 'design systems', 'web performance', 'testing infrastructure'])} at ${company} and ${any(['speaks at meetups across Europe', 'maintains several open-source libraries', 'writes about Angular every week', 'mentors new frontend developers'])}.`,
  });
}

// ---- sessions: every (day, slot, room) gets a talk; consecutive talks get different speakers ----
let k = 0;
for (let day = 1; day <= DAYS; day++) {
  const date = `2026-09-${String(24 + day).padStart(2, '0')}`;
  for (const time of SLOTS) {
    for (const room of ROOM_NAMES.slice(0, ROOMS)) {
      const track = tracks[k % tracks.length];
      const topics = TOPICS[track.id] ?? ['angular'];
      const main = any(topics);
      const name = any(FORMATS)(title(main));
      const speaker = speakers[firstNewSpeaker - 1 + (k % NEW_SPEAKERS)];
      const session = {
        id: `t${sessions.length + 1}`,
        title: name,
        abstract: `${name}. A practical, example-driven session covering the ${track.name.toLowerCase()} concerns of modern Angular, with live profiling and code you can take home.`,
        track: track.id,
        room,
        startTime: `${date}T${time}:00+02:00`,
        durationMin: any([30, 45]),
        level: any(['beginner', 'intermediate', 'advanced']),
        speakerId: speaker.id,
        tags: [...new Set([main, any(topics)])],
        status: random() < 0.1 ? 'draft' : 'confirmed',
      };
      sessions.push(session);
      speaker.sessionIds.push(session.id);
      k++;
    }
  }
}

// ---- write ----
write('sessions.json', sessions);
for (const s of sessions) write(`sessions/${s.id}.json`, s);
write('speakers.json', speakers.map(({ bio, ...summary }) => summary));
for (const sp of speakers.slice(firstNewSpeaker - 1)) write(`speakers/${sp.id}.json`, sp);

console.log(`✓ ${dir}: ${sessions.length} sessions, ${speakers.length} speakers over ${DAYS + 1} days`);
console.log('  undo with: git restore public/api && git clean -fd public/api');
