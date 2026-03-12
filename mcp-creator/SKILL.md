---
name: mcp-creator
description: >
  Designs and generates Model Context Protocol (MCP) servers and tool definitions that extend
  Claude or other AI agents with custom capabilities. Trigger this skill whenever the user says
  "create an MCP", "build an MCP server", "make a tool for Claude", "expose this as an MCP tool",
  "integrate with Claude via MCP", "add a custom tool", or wants to give an AI agent the ability
  to interact with an API, database, file system, or external service. Output integrates with
  app-integration and workflow-generator for agentic pipelines.
---

# MCP Creator Skill

Generates complete, ready-to-deploy **Model Context Protocol (MCP) servers** with tool definitions,
schemas, auth, and transport configuration. Designed to extend Claude and other MCP-compatible clients.

---

## Step 1: Define the MCP Server's Purpose

Clarify before generating:

| Question | Purpose |
|---|---|
| What external system does this expose? | DB, REST API, file system, SaaS tool, internal service |
| What operations should tools perform? | Read, Write, Search, Execute, Subscribe |
| Who is the client? | Claude Desktop, Claude Code, custom agent, LLM pipeline |
| Auth mechanism? | API key, OAuth2, service account, no auth |
| Transport? | stdio (local), HTTP+SSE (remote/cloud) |

---

## Step 2: MCP Server Structure

```
mcp-server-[name]/
  src/
    index.ts          # Entry point — creates and starts the server
    tools/
      [tool-name].ts  # One file per tool or logical group
    resources/        # MCP resources (read-only context)
    prompts/          # MCP prompt templates
    lib/
      client.ts       # External API/DB client
      auth.ts         # Authentication helper
      validators.ts   # Input validation (Zod schemas)
  tests/
    tools/            # Unit tests per tool
  package.json
  tsconfig.json
  .env.example
  README.md
  Dockerfile
```

---

## Step 3: Tool Definition Template

Every tool must follow this pattern:

```typescript
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

// Input schema (strict, validated)
const SearchSchema = z.object({
  query: z.string().min(1).max(500).describe("Search query string"),
  limit: z.number().int().min(1).max(100).default(10).describe("Max results"),
  filters: z.record(z.string()).optional().describe("Key-value filters"),
});

// Register tool on the server
server.tool(
  "search_records",                          // Tool name (snake_case)
  "Search CRM records by query and filters", // Human description for LLM
  SearchSchema,                              // Input schema
  async (input) => {
    try {
      const results = await crmClient.search(input);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(results, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [{ type: "text", text: `Error: ${error.message}` }],
        isError: true,
      };
    }
  }
);
```

---

## Step 4: Standard Tool Categories

Generate tools for each applicable category:

### Data Tools
```
list_{resource}(filters, pagination)
get_{resource}(id)
create_{resource}(data)
update_{resource}(id, data)
delete_{resource}(id)
search_{resource}(query, filters)
```

### File / Document Tools
```
read_file(path)
write_file(path, content)
list_directory(path)
upload_document(name, content, mime_type)
```

### Communication Tools
```
send_email(to, subject, body, attachments?)
send_notification(channel, message, metadata?)
create_webhook(event, url, secret?)
```

### Analytics & Query Tools
```
run_query(sql_or_filter)          # Parameterized only, never raw SQL from LLM
get_metrics(metric_names, period)
generate_report(type, params)
```

---

## Step 5: Resources and Prompts

### Resources (read-only context for LLM)

```typescript
server.resource(
  "crm://contacts/schema",
  "CRM Contacts Schema",
  "application/json",
  async () => ({
    contents: [{
      uri: "crm://contacts/schema",
      text: JSON.stringify(contactSchema),
      mimeType: "application/json",
    }],
  })
);
```

### Prompts (reusable LLM prompt templates)

```typescript
server.prompt(
  "analyze_lead",
  "Analyze a lead's likelihood to convert",
  [{ name: "lead_id", description: "Lead ID to analyze", required: true }],
  async ({ lead_id }) => ({
    messages: [{
      role: "user",
      content: {
        type: "text",
        text: `Analyze lead ${lead_id}. Review their activity history, deal value, and engagement score. Provide a conversion likelihood score (0-100) and next best action.`,
      },
    }],
  })
);
```

---

## Step 6: Transport & Deployment

### stdio (local, Claude Desktop)

```typescript
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
const transport = new StdioServerTransport();
await server.connect(transport);
```

`claude_desktop_config.json` entry:
```json
{
  "mcpServers": {
    "my-crm": {
      "command": "node",
      "args": ["path/to/mcp-server/dist/index.js"],
      "env": { "API_KEY": "..." }
    }
  }
}
```

### HTTP + SSE (remote/cloud)

```typescript
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
// Deployed as Express app — see Dockerfile + app-integration handoff
```

---

## Step 7: Security Rules

- **Never** accept raw SQL, shell commands, or file paths from LLM without validation.
- Validate ALL inputs with Zod — reject anything that doesn't match the schema.
- API keys and secrets in env vars only — never in code or tool outputs.
- Implement rate limiting: max 100 tool calls/minute per client.
- Log all tool invocations with timestamp, tool name, and sanitized inputs.
- For write operations: require explicit confirmation parameter (`confirmed: true`).

---

## Handoff

```
## MCP Server Handoff
- **Server name**: mcp-server-[name]
- **Transport**: [stdio / HTTP+SSE]
- **Tools generated**: [list with descriptions]
- **Resources**: [list]
- **Prompts**: [list]
- **Auth**: [API key / OAuth2 / none]
- **Claude Desktop config**: ✅ Generated
- **Next steps**:
  - workflow-generator → use these tools in agentic pipelines
  - app-integration → expose MCP server via the backend API
  - dockerfile-generator → containerize for cloud deployment
```
