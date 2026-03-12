import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { createApiClient } from './client.js';
import { handlePromptGet, prompts } from './prompts/index.js';
import { handleResourceRead, resources } from './resources/index.js';
import { allTools, handleToolCall } from './tools/index.js';

const BASE_URL = process.env.NEURALHIRE_API_URL ?? 'http://localhost:8000/api/v1';
const API_KEY = process.env.NEURALHIRE_API_KEY ?? '';

const api = createApiClient(BASE_URL, API_KEY);

const server = new Server(
  { name: 'neuralhire', version: '1.0.0' },
  {
    capabilities: {
      tools: {},
      resources: {},
      prompts: {},
    },
  },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: allTools }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const result = await handleToolCall(name, (args ?? {}) as Record<string, unknown>, api);
  return { content: [{ type: 'text', text: result }] };
});

server.setRequestHandler(ListResourcesRequestSchema, async () => ({ resources }));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const text = handleResourceRead(request.params.uri);
  return { contents: [{ uri: request.params.uri, mimeType: 'application/json', text }] };
});

server.setRequestHandler(ListPromptsRequestSchema, async () => ({ prompts }));

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  return handlePromptGet(name, (args ?? {}) as Record<string, string>);
});

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write('NeuralHire MCP server running on stdio\n');
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${err}\n`);
  process.exit(1);
});
