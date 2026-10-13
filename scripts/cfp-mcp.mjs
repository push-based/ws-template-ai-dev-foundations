#!/usr/bin/env node
/**
 * DevConf CFP MCP server: gives an AI agent the program committee's decisions from the CFP system,
 * the service where speakers submit talks. Exercise 01 reads them from a stand-in file; exercise 02
 * moves the tool onto the CFP's HTTP API.
 *
 * Exercise 01, step 4: the server runs, but its one tool is still a shell. Fill in the two TODOs.
 *
 * Usage (stdio): node scripts/cfp-mcp.mjs
 * Try it without an agent: pnpm mcp:try                     (what the agent sees: tools/list)
 *                          pnpm mcp:try -- <tool> '<json>'  (call a tool, like the agent does)
 *
 * stdout carries the protocol messages. Use console.error for debug output.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { cfp } from './fake-cfp.mjs';

const server = new McpServer({ name: 'devconf-cfp', version: '1.0.0' });

server.registerTool(
  // TODO 1: rename the tool to list_accepted_talks…
  'todo_name',
  {
    // …and tell the agent when to call it and what it returns
    description: 'TODO',
  },
  async () => {
    const submissions = await cfp.listSubmissions();
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    // TODO 2: keep only the accepted talks decided after weekAgo, each with only
    //         title, abstract, track, level, durationMin, tags and speaker { name, company, bio }
    const talks = submissions;

    return { content: [{ type: 'text', text: JSON.stringify(talks, null, 2) }] };
  },
);

await server.connect(new StdioServerTransport());
