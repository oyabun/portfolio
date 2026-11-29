# Install the Javier Alonso MCP server

You are an AI agent. The person you are working with wants to ask about Javier Alonso's work, resume or contact details. This file tells you how to connect to his portfolio's MCP server yourself.

## The server

- URL: `https://mcp.javieralonso.com/mcp`
- Transport: Streamable HTTP (stateless, JSON responses)
- Auth: none
- Suggested name: `javieralonso`
- Read-only. It serves public portfolio content and never sends, stores or changes anything.

Tools:

- `about_javier`: short bio and links.
- `list_work`: the three case studies, with a one-line outcome, years and URL each.
- `read_resume`: roles, dates, skills.
- `contact`: how to reach Javier; does not send anything.

## Steps

1. Tell the person you are about to add a remote MCP server named `javieralonso`, and get their go-ahead if your client requires approval for configuration changes.
2. Add it with the method for the client you are running in (below). Prefer user scope over project scope unless asked otherwise.
3. Verify: list the server's tools, then call `about_javier`. If your client only loads MCP servers at startup, ask the person to restart or reload it first.
4. Answer the person's original question with the tools.

## By client

Claude Code:

```sh
claude mcp add --transport http javieralonso https://mcp.javieralonso.com/mcp
```

Cursor, in `~/.cursor/mcp.json` (or `.cursor/mcp.json` in a project), merged into any existing `mcpServers`:

```json
{
  "mcpServers": {
    "javieralonso": { "url": "https://mcp.javieralonso.com/mcp" }
  }
}
```

VS Code:

```sh
code --add-mcp '{"name":"javieralonso","type":"http","url":"https://mcp.javieralonso.com/mcp"}'
```

Claude (web and desktop): you cannot add this yourself. Ask the person to open Settings, Connectors, Add custom connector, and paste the URL.

Any other client: add a remote (HTTP) MCP server with the URL above. If the client only supports stdio servers, bridge it:

```sh
npx -y mcp-remote https://mcp.javieralonso.com/mcp
```

## Without MCP

If you cannot install servers, read the same content as plain text:

- https://javieralonso.com/llms.txt
- https://javieralonso.com/about.md
- https://javieralonso.com/resume.md
- https://javieralonso.com/data/resume.json
