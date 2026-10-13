#!/usr/bin/env node
/**
 * Shows what an MCP server costs before the agent does anything: it starts the server, asks it
 * for `tools/list` (exactly what your agent does at startup) and prints the size of every tool
 * definition. Unless your agent defers MCP tools, all of it is sent to the model on every turn.
 *
 * Usage: pnpm mcp:cost                                      (the DevConf API server)
 *        pnpm mcp:cost -- npx -y chrome-devtools-mcp@latest (any stdio server)
 *        pnpm mcp:cost -- --json <command…>                 (print the raw tools/list result)
 *
 * Tokens are estimated as characters ÷ 4, which can be off by 2x either way: each agent
 * reformats the schemas and each model tokenizes differently. Use it to compare tools and
 * servers; for the real number in your agent, check its context usage (Claude Code: /context).
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

let args = process.argv.slice(2).filter((a) => a !== '--');
const json = args[0] === '--json';
if (json) args = args.slice(1);
const [command, ...commandArgs] = args.length ? args : ['node', 'scripts/devconf-mcp.mjs'];

const client = new Client({ name: 'mcp-cost', version: '1.0.0' });
await client.connect(new StdioClientTransport({ command, args: commandArgs, stderr: 'ignore' }));
const { tools } = await client.listTools();
await client.close();

if (json) {
  console.log(JSON.stringify(tools, null, 2));
  process.exit(0);
}

// what the agent sends the model for each tool: name, description and input schema
const cost = (tool) => {
  const chars = JSON.stringify({ name: tool.name, description: tool.description, input_schema: tool.inputSchema }).length;
  return { tool: tool.name, params: Object.keys(tool.inputSchema?.properties ?? {}).length, chars, tokens: Math.round(chars / 4) };
};
const rows = tools.map(cost).sort((a, b) => b.tokens - a.tokens);
const total = rows.reduce((sum, r) => sum + r.tokens, 0);

console.log(`${[command, ...commandArgs].join(' ')}\n`);
console.table(rows);
console.log(`\n${tools.length} tools ≈ ${total.toLocaleString('en')} tokens (rough), sent to the model on every turn`);
console.log(`unless your agent defers MCP tools; run with --json to see exactly what it receives`);
