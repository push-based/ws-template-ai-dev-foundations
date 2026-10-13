#!/usr/bin/env node
/**
 * Talks to an MCP server the way an agent does, without the agent: starts it over stdio, then
 * lists its tools (all the model knows before it calls one) or calls one and prints the result,
 * which is exactly what would land in the agent's context.
 *
 * Usage: pnpm mcp:try                              (tools/list of scripts/cfp-mcp.mjs)
 *        pnpm mcp:try -- <tool> ['<json args>']    (tools/call)
 *        pnpm mcp:try -- --server <file> …         (any other stdio server script)
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

let args = process.argv.slice(2).filter((a) => a !== '--');
let serverFile = 'scripts/cfp-mcp.mjs';
if (args[0] === '--server') [, serverFile, ...args] = args;
const [tool, json = '{}'] = args;

const client = new Client({ name: 'mcp-try', version: '1.0.0' });
// pass the whole environment, so `CFP_KEY=… pnpm mcp:try` reaches the server like an agent's MCP config does
await client.connect(new StdioClientTransport({ command: 'node', args: [serverFile], stderr: 'inherit', env: process.env }));
try {
  if (!tool) {
    const { tools } = await client.listTools();
    console.log(JSON.stringify(tools, null, 2));
    console.log(`\n${tools.length} tool(s). Until it calls one, this is all the agent knows about them.`);
  } else {
    const result = await client.callTool({ name: tool, arguments: JSON.parse(json) });
    const text = result.content.map((c) => c.text ?? '').join('\n');
    console.log(text);
    if (result.isError) process.exitCode = 1;
    console.log(`\n${result.isError ? '✗ tool error' : '✓ ok'}: ${text.length.toLocaleString('en')} characters would go into the agent's context`);
  }
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exitCode = 1;
} finally {
  await client.close();
}
