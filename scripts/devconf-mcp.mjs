#!/usr/bin/env node
/**
 * DevConf API MCP server: lets an AI agent manage the DevConf schedule through tools.
 *
 * One tool per API operation (list / get / create / update / delete for sessions and speakers,
 * list for tracks), plus `validate_api_data`, which runs the project's data checker.
 * Data lives in public/api/ (override with DEVCONF_API_DIR).
 *
 * Usage (stdio): node scripts/devconf-mcp.mjs
 *
 * Every call is appended to tmp/devconf-mcp-calls.jsonl with the size of the response,
 * which is what ends up in the agent's context (override with DEVCONF_MCP_LOG).
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = resolve(root, process.env.DEVCONF_API_DIR ?? 'public/api');
const logFile = resolve(root, process.env.DEVCONF_MCP_LOG ?? 'tmp/devconf-mcp-calls.jsonl');

// ---- data access ----

const read = (path) => JSON.parse(readFileSync(join(dir, path), 'utf8'));
const write = (path, data) => writeFileSync(join(dir, path), JSON.stringify(data, null, 2) + '\n');
const nextId = (items, prefix) => `${prefix}${Math.max(0, ...items.map((x) => Number(x.id.slice(1)))) + 1}`;
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

const SESSION_FIELDS = ['title', 'abstract', 'track', 'room', 'startTime', 'durationMin', 'level', 'speakerId', 'tags', 'status'];
const SPEAKER_FIELDS = ['name', 'company', 'avatarUrl', 'sessionIds'];

function paginate(items, { page = 1, pageSize = 20 }) {
  const size = Math.min(Math.max(pageSize, 1), 50);
  const start = (Math.max(page, 1) - 1) * size;
  return {
    data: items.slice(start, start + size),
    pagination: { page, pageSize: size, total: items.length, totalPages: Math.ceil(items.length / size) },
  };
}

class NotFound extends Error {}
const findOr404 = (items, id, kind) => {
  const item = items.find((x) => x.id === id);
  if (!item) throw new NotFound(`${kind} "${id}" not found`);
  return item;
};

// ---- tools ----

const pageParams = {
  page: { type: 'integer', minimum: 1, default: 1, description: 'Page number to return, starting at 1.' },
  pageSize: { type: 'integer', minimum: 1, maximum: 50, default: 20, description: 'Number of items per page (maximum 50).' },
};
const sessionProperties = {
  title: { type: 'string', description: 'Title of the session as shown in the schedule.' },
  abstract: { type: 'string', description: 'Short description of the session content (1–3 sentences).' },
  track: { type: 'string', description: 'Id of the track this session belongs to. Must be one of the ids returned by list_tracks.' },
  room: { type: 'string', description: 'Name of the room the session takes place in, e.g. "Chopin Hall".' },
  startTime: {
    type: 'string',
    format: 'date-time',
    description: 'Start time in ISO 8601 format with a UTC offset, e.g. 2026-09-24T09:00:00+02:00.',
  },
  durationMin: { type: 'integer', minimum: 15, maximum: 120, description: 'Length of the session in minutes.' },
  level: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'], description: 'Audience level of the session.' },
  speakerId: { type: 'string', description: 'Id of the speaker giving the session, e.g. "s1". See list_speakers.' },
  tags: { type: 'array', items: { type: 'string' }, description: 'Free-form topic tags, e.g. ["signals", "forms"].' },
  status: { type: 'string', enum: ['draft', 'confirmed'], description: 'Publication status of the session.' },
};
const speakerProperties = {
  name: { type: 'string', description: 'Full name of the speaker.' },
  company: { type: 'string', description: 'Company or organisation the speaker works for.' },
  avatarUrl: { type: 'string', format: 'uri', description: 'URL of the speaker avatar image (160×160).' },
  bio: { type: 'string', description: 'Short biography shown on the speaker detail page.' },
  sessionIds: { type: 'array', items: { type: 'string' }, description: 'Ids of the sessions this speaker gives, e.g. ["t1", "t2"].' },
};

const tools = [
  {
    name: 'list_sessions',
    description:
      'Returns a paginated list of sessions from the DevConf schedule. Each session includes id, title, abstract, track, room, startTime, durationMin, level, speakerId, tags and status. Results can be filtered by track, level, status, room or speakerId. Use page and pageSize to paginate through the results; the response includes pagination metadata with the total number of sessions and pages.',
    inputSchema: {
      type: 'object',
      properties: {
        ...pageParams,
        track: { type: 'string', description: 'Only return sessions in this track id.' },
        level: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'], description: 'Only return sessions of this level.' },
        status: { type: 'string', enum: ['draft', 'confirmed'], description: 'Only return sessions with this status.' },
        room: { type: 'string', description: 'Only return sessions in this room.' },
        speakerId: { type: 'string', description: 'Only return sessions given by this speaker id.' },
      },
    },
    run: (args) => {
      const filters = pick(args, ['track', 'level', 'status', 'room', 'speakerId']);
      const sessions = read('sessions.json').filter((s) => Object.entries(filters).every(([k, v]) => s[k] === v));
      return paginate(sessions, args);
    },
  },
  {
    name: 'get_session',
    description: 'Returns a single session by its id, with all of its fields.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Id of the session, e.g. "t1".' } },
      required: ['id'],
    },
    run: ({ id }) => read(`sessions/${findOr404(read('sessions.json'), id, 'Session').id}.json`),
  },
  {
    name: 'create_session',
    description:
      'Creates a new session in the DevConf schedule. The id is assigned automatically and returned in the response. All fields are required.',
    inputSchema: { type: 'object', properties: sessionProperties, required: SESSION_FIELDS },
    run: (args) => {
      const sessions = read('sessions.json');
      const session = { id: nextId(sessions, 't'), ...pick(args, SESSION_FIELDS) };
      write('sessions.json', [...sessions, session]);
      write(`sessions/${session.id}.json`, session);
      return session;
    },
  },
  {
    name: 'update_session',
    description:
      'Updates an existing session. Only the fields you pass are changed; all other fields keep their current values. Returns the updated session.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Id of the session to update.' }, ...sessionProperties },
      required: ['id'],
    },
    run: ({ id, ...changes }) => {
      const sessions = read('sessions.json');
      const session = { ...findOr404(sessions, id, 'Session'), ...pick(changes, SESSION_FIELDS) };
      write('sessions.json', sessions.map((s) => (s.id === id ? session : s)));
      write(`sessions/${id}.json`, session);
      return session;
    },
  },
  {
    name: 'delete_session',
    description: 'Deletes a session from the DevConf schedule by its id. This cannot be undone.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Id of the session to delete.' } },
      required: ['id'],
    },
    run: ({ id }) => {
      const sessions = read('sessions.json');
      findOr404(sessions, id, 'Session');
      write('sessions.json', sessions.filter((s) => s.id !== id));
      rmSync(join(dir, 'sessions', `${id}.json`), { force: true });
      return { deleted: id };
    },
  },
  {
    name: 'list_speakers',
    description:
      'Returns a paginated list of speakers. Each speaker includes id, name, company, avatarUrl and the ids of their sessions. Use get_speaker to get the full profile including the bio.',
    inputSchema: { type: 'object', properties: { ...pageParams } },
    run: (args) => paginate(read('speakers.json'), args),
  },
  {
    name: 'get_speaker',
    description: 'Returns the full profile of a single speaker by id, including their bio and the ids of their sessions.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Id of the speaker, e.g. "s1".' } },
      required: ['id'],
    },
    run: ({ id }) => read(`speakers/${findOr404(read('speakers.json'), id, 'Speaker').id}.json`),
  },
  {
    name: 'create_speaker',
    description:
      'Creates a new speaker profile. The id is assigned automatically and returned in the response. The new speaker starts with no sessions.',
    inputSchema: {
      type: 'object',
      properties: pick(speakerProperties, ['name', 'company', 'avatarUrl', 'bio']),
      required: ['name', 'company', 'avatarUrl', 'bio'],
    },
    run: ({ name, company, avatarUrl, bio }) => {
      const speakers = read('speakers.json');
      const speaker = { id: nextId(speakers, 's'), name, company, avatarUrl, sessionIds: [] };
      write('speakers.json', [...speakers, speaker]);
      write(`speakers/${speaker.id}.json`, { ...speaker, bio });
      return { ...speaker, bio };
    },
  },
  {
    name: 'update_speaker',
    description:
      'Updates an existing speaker profile. Only the fields you pass are changed; all other fields keep their current values. Returns the updated profile.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Id of the speaker to update.' }, ...speakerProperties },
      required: ['id'],
    },
    run: ({ id, bio, ...changes }) => {
      const speakers = read('speakers.json');
      const speaker = { ...findOr404(speakers, id, 'Speaker'), ...pick(changes, SPEAKER_FIELDS) };
      const detail = { ...read(`speakers/${id}.json`), ...speaker, ...(bio !== undefined && { bio }) };
      write('speakers.json', speakers.map((s) => (s.id === id ? speaker : s)));
      write(`speakers/${id}.json`, detail);
      return detail;
    },
  },
  {
    name: 'list_tracks',
    description: 'Returns all conference tracks with their id and display name.',
    inputSchema: { type: 'object', properties: {} },
    run: () => read('tracks.json'),
  },
  {
    name: 'validate_api_data',
    description:
      'Validates the DevConf API data: checks that all files are consistent, that every session points to an existing speaker and track, and that the schedule follows the program committee rules (09:00–17:00 day, start on :00 or :30, 15 minutes of room changeover, no speaker in two sessions at once). Returns the list of problems found, or a success message.',
    inputSchema: { type: 'object', properties: {} },
    run: () => {
      try {
        return { ok: true, output: execFileSync('node', ['scripts/check-api.mjs', relative(root, dir)], { cwd: root, encoding: 'utf8' }) };
      } catch (e) {
        return { ok: false, output: e.stdout };
      }
    },
  },
];

// ---- server ----

function log(entry) {
  try {
    mkdirSync(dirname(logFile), { recursive: true });
    appendFileSync(logFile, JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n');
  } catch {
    // logging must never break a tool call
  }
}

const server = new Server({ name: 'devconf-api', version: '1.0.0' }, { capabilities: { tools: {} } });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
}));

server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  const tool = tools.find((t) => t.name === params.name);
  const args = params.arguments ?? {};
  let text;
  let isError = false;
  try {
    if (!tool) throw new Error(`Unknown tool "${params.name}"`);
    if (!existsSync(dir)) throw new Error(`API directory ${dir} does not exist`);
    text = JSON.stringify(tool.run(args), null, 2);
  } catch (e) {
    isError = true;
    text = e instanceof NotFound ? `Not found: ${e.message}` : `Error: ${e.message}`;
  }
  log({ tool: params.name, args, responseChars: text.length, isError });
  return { content: [{ type: 'text', text }], isError };
});

await server.connect(new StdioServerTransport());
