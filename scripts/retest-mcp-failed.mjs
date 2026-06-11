#!/usr/bin/env node
/** Re-test the two tools that failed in the full run. */

import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

const MCP_PATH = "/Users/ninadhirani/Downloads/mcp-academic-strategist/dist/index.js";
const BASE_URL = "http://localhost:3000";

class McpClient {
  constructor(timeoutMs = 180000) {
    this.id = 0;
    this.pending = new Map();
    this.timeoutMs = timeoutMs;
    this.proc = spawn("node", [MCP_PATH], {
      env: { ...process.env, ACADEMIC_STRATEGIST_URL: BASE_URL, ACADEMIC_STRATEGIST_USER_ID: "anonymous" },
      stdio: ["pipe", "pipe", "inherit"],
    });
    this.rl = createInterface({ input: this.proc.stdout });
    this.rl.on("line", (line) => {
      try {
        const msg = JSON.parse(line);
        if (msg.id !== undefined && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) reject(new Error(JSON.stringify(msg.error)));
          else resolve(msg.result);
        }
      } catch {}
    });
  }

  request(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`Timeout waiting for ${method}`));
        }
      }, this.timeoutMs);
    });
  }

  close() {
    this.proc.stdin.end();
    this.proc.kill();
  }
}

function text(result) {
  return result?.content?.find((c) => c.type === "text")?.text || JSON.stringify(result);
}

async function main() {
  const client = new McpClient(180000);
  await client.request("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "retest", version: "1.0.0" },
  });
  client.proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

  // get_session
  const sessionsRes = await fetch(`${BASE_URL}/api/chat/sessions?limit=1`);
  const sessionsData = await sessionsRes.json();
  const sessionId = sessionsData.sessions?.[0]?.id;
  if (!sessionId) throw new Error("No sessions in API");

  console.log("Testing get_session with", sessionId);
  const sessionResult = await client.request("tools/call", {
    name: "get_session",
    arguments: { session_id: sessionId },
  });
  console.log("✅ get_session\n", text(sessionResult).slice(0, 400), "\n");

  console.log("Testing search_copilot (may take up to 90s)...");
  const copilotResult = await client.request("tools/call", {
    name: "search_copilot",
    arguments: { query: "DSA GTU semester 3" },
  });
  console.log("✅ search_copilot\n", text(copilotResult).slice(0, 600));

  client.close();
}

main().catch((err) => {
  console.error("❌", err.message);
  process.exit(1);
});
