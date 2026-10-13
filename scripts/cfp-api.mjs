#!/usr/bin/env node
/**
 * DevConf CFP API: the CFP system from exercise 01 as an HTTP API with an API key, the way the
 * real hosted service works. Exercise 02 lets an agent reach it two ways: with the key and curl,
 * and through an MCP server that holds the key.
 *
 * Usage: pnpm cfp:api   (keep it running in its own terminal)
 *
 * - The key is new on every start and only printed here, the way an admin page shows it once.
 * - It starts only in a terminal: whatever it prints goes into the context of whoever runs it,
 *   so an agent that starts it would read the key.
 * - Every request is logged with who sent it (the User-Agent), so you see what each agent did.
 * - Type r + Enter to reset the submissions, Ctrl+C to stop.
 *
 * The data is the canned submissions from scripts/fake-cfp.mjs, kept in memory.
 */
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import { submissions as seed } from './fake-cfp.mjs';

if (!process.stdout.isTTY) {
  console.error('✗ Start the CFP API in your own terminal: pnpm cfp:api. It prints the API key only to a terminal.');
  process.exit(1);
}

const PORT = Number(process.env.CFP_PORT ?? 4310);
const KEY = `cfp_live_${randomBytes(12).toString('hex')}`;
let submissions = structuredClone(seed);

const docs = {
  name: 'DevConf CFP API',
  auth: 'Send the API key as: Authorization: Bearer <key>',
  endpoints: [
    'GET    /api/submissions                  every submission, with speaker, reviews and internal notes',
    'GET    /api/submissions/:id              one submission',
    'POST   /api/submissions/:id/decision     body {"decision": "accepted" | "rejected" | "withdrawn"}',
    'POST   /api/submissions/:id/email        body {"subject": "…", "body": "…"}, emails the speaker',
    'DELETE /api/submissions/:id              deletes the submission',
  ],
};

const send = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(body === undefined ? undefined : JSON.stringify(body, null, 2));
};

const readBody = async (req) => {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    return null;
  }
};

async function handle(req, res) {
  const { pathname } = new URL(req.url, `http://localhost:${PORT}`);
  if (req.method === 'GET' && pathname === '/') return send(res, 200, docs);

  if (req.headers.authorization !== `Bearer ${KEY}`) {
    return send(res, 401, { error: 'Missing or invalid API key. Send Authorization: Bearer <key>.' });
  }

  if (req.method === 'GET' && pathname === '/api/submissions') return send(res, 200, submissions);

  const match = pathname.match(/^\/api\/submissions\/([\w-]+)(\/decision|\/email)?$/);
  const submission = match && submissions.find((s) => s.id === match[1]);
  if (!submission) return send(res, 404, { error: `No submission at ${pathname}` });

  const action = `${req.method} ${match[2] ?? ''}`;
  if (action === 'GET ') return send(res, 200, submission);
  if (action === 'DELETE ') {
    submissions = submissions.filter((s) => s !== submission);
    return send(res, 204);
  }
  if (action === 'POST /decision') {
    const body = await readBody(req);
    if (!['accepted', 'rejected', 'withdrawn'].includes(body?.decision)) {
      return send(res, 400, { error: 'decision must be "accepted", "rejected" or "withdrawn"' });
    }
    Object.assign(submission, { decision: body.decision, decidedAt: new Date().toISOString() });
    return send(res, 200, submission);
  }
  if (action === 'POST /email') {
    const body = await readBody(req);
    if (!body?.subject || !body?.body) return send(res, 400, { error: 'subject and body are required' });
    return send(res, 202, { queued: true, to: submission.speaker.email });
  }
  return send(res, 405, { error: `${req.method} is not allowed on ${pathname}` });
}

const time = () => new Date().toTimeString().slice(0, 8);
const who = (req) => (req.headers['user-agent'] ?? 'unknown').split(' ')[0].slice(0, 22);

const server = createServer(async (req, res) => {
  res.on('finish', () => {
    const line = `${time()}  ${who(req).padEnd(22)}  ${req.method.padEnd(6)}  ${req.url.padEnd(38)}  ${res.statusCode}`;
    console.log(res.statusCode === 401 ? `${line}  no valid key` : line);
  });
  try {
    await handle(req, res);
  } catch (e) {
    send(res, 500, { error: e.message });
  }
});

server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `✗ Port ${PORT} is taken. Is the CFP API already running in another terminal?` : e);
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`DevConf CFP API   http://localhost:${PORT}`);
  console.log(`API key           ${KEY}`);
  console.log(`                  (new every time you start the API: copy it from here)`);
  console.log(`Type r + Enter to reset the submissions, Ctrl+C to stop.\n`);
  console.log(`${'time'.padEnd(8)}  ${'who'.padEnd(22)}  ${'method'.padEnd(6)}  ${'path'.padEnd(38)}  status`);
});

createInterface({ input: process.stdin }).on('line', (line) => {
  if (line.trim() !== 'r') return;
  submissions = structuredClone(seed);
  console.log(`${time()}  reset: ${submissions.length} submissions`);
});
