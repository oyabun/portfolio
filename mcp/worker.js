// Remote MCP server for javieralonso.com, as a Cloudflare Worker.
// Speaks MCP over Streamable HTTP (stateless JSON responses): POST JSON-RPC to /mcp.
// It holds no content of its own: every tool reads the Markdown and JSON the site already publishes.

const SERVER = { name: "javieralonso", title: "Javier Alonso's portfolio", version: "1.0.0" };
const PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const TOOLS = [
  { name: "about_javier", description: "Who Javier Alonso is: background, how he leads, talks and community. Returns Markdown.", path: "/about.md" },
  { name: "list_work", description: "Javier's selected work at Docker and his playground projects, with links. Returns Markdown.", path: "/llms.txt" },
  { name: "read_resume", description: "Javier's full resume: roles, dates, skills, education. Returns Markdown.", path: "/resume.md" },
  { name: "contact", description: "How to reach Javier: email and profiles. Does not send anything." },
];

const CONTACT = [
  "Email: hello [at] javieralonso [dot] com",
  "LinkedIn: https://www.linkedin.com/in/javieralonsogomez/",
  "GitHub: https://github.com/jalonsogo",
  "X: https://x.com/oyabun",
  "Site: https://javieralonso.com",
].join("\n");

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Authorization",
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS } });
const ok = (id, result) => ({ jsonrpc: "2.0", id, result });
const fail = (id, code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function callTool(name, env) {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) throw new Error("Unknown tool: " + name);
  if (!tool.path) return CONTACT;
  const res = await fetch((env.SITE || "https://javieralonso.com") + tool.path, { cf: { cacheTtl: 300 } });
  if (!res.ok) throw new Error("Could not read " + tool.path + " (" + res.status + ")");
  return await res.text();
}

async function handle(msg, env) {
  const { id, method, params } = msg || {};
  const isNotification = id === undefined;
  switch (method) {
    case "initialize": {
      const wanted = params && params.protocolVersion;
      return ok(id, {
        protocolVersion: PROTOCOLS.includes(wanted) ? wanted : PROTOCOLS[0],
        capabilities: { tools: {} },
        serverInfo: SERVER,
        instructions: "Read-only facts about Javier Alonso, Staff Product Designer at Docker. Start with about_javier or list_work.",
      });
    }
    case "ping":
      return ok(id, {});
    case "tools/list":
      return ok(id, {
        tools: TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: { type: "object", properties: {}, additionalProperties: false },
          annotations: { readOnlyHint: true },
        })),
      });
    case "tools/call":
      try {
        const text = await callTool(params && params.name, env);
        return ok(id, { content: [{ type: "text", text }] });
      } catch (e) {
        return ok(id, { content: [{ type: "text", text: String(e.message || e) }], isError: true });
      }
    default:
      if (isNotification) return null; // notifications/initialized and friends need no reply
      return fail(id, -32601, "Method not found: " + method);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

    if (url.pathname === "/" && request.method === "GET") {
      return new Response(
        "MCP server for javieralonso.com.\nAdd " + url.origin + "/mcp as a remote MCP server (custom connector).\nTools: " +
          TOOLS.map((t) => t.name).join(", ") + "\n",
        { headers: { "Content-Type": "text/plain; charset=utf-8", ...CORS } }
      );
    }
    if (url.pathname !== "/mcp") return new Response("Not found", { status: 404, headers: CORS });
    // No server-initiated stream: clients that try GET fall back to plain POST.
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST, OPTIONS", ...CORS } });

    let body;
    try { body = await request.json(); } catch (e) { return json(fail(null, -32700, "Parse error"), 400); }

    if (Array.isArray(body)) {
      const out = (await Promise.all(body.map((m) => handle(m, env)))).filter(Boolean);
      return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
    }
    const out = await handle(body, env);
    return out ? json(out) : new Response(null, { status: 202, headers: CORS });
  },
};
