#!/usr/bin/env node
/**
 * End-to-end test for all MCP Academic Strategist tools.
 * Calls each tool via the MCP stdio server against a running Next.js app.
 */

import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

const MCP_PATH = "/Users/ninadhirani/Downloads/mcp-academic-strategist/dist/index.js";
const BASE_URL = process.env.ACADEMIC_STRATEGIST_URL || "http://localhost:3000";
const USER_ID = process.env.ACADEMIC_STRATEGIST_USER_ID || "anonymous";

const TOOL_TESTS = [
  { name: "get_profile", args: {} },
  { name: "list_documents", args: {} },
  { name: "list_sessions", args: { limit: 5 } },
  { name: "get_srs_due", args: {} },
  { name: "get_pyq_patterns", args: { subject: "DSA" } },
  { name: "get_career_profile", args: {} },
  {
    name: "chat",
    args: { message: "What is a binary search tree? One paragraph.", mode: "study", use_rag: false },
  },
  {
    name: "get_daily_briefing",
    args: {},
  },
  {
    name: "search_copilot",
    args: { query: "GTU DSA semester 3 syllabus overview" },
  },
];

function waitForServer(url, maxAttempts = 30) {
  return new Promise(async (resolve, reject) => {
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const res = await fetch(`${url}/api/profile`, { signal: AbortSignal.timeout(3000) });
        if (res.ok || res.status === 401 || res.status === 500) {
          resolve();
          return;
        }
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
    reject(new Error(`Server not ready at ${url} after ${maxAttempts} attempts`));
  });
}

class McpClient {
  constructor() {
    this.id = 0;
    this.pending = new Map();
    this.proc = spawn("node", [MCP_PATH], {
      env: {
        ...process.env,
        ACADEMIC_STRATEGIST_URL: BASE_URL,
        ACADEMIC_STRATEGIST_USER_ID: USER_ID,
      },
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
      } catch {
        // ignore non-json stderr noise routed to stdout
      }
    });
  }

  request(method, params = {}) {
    const id = ++this.id;
    const payload = JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n";
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.proc.stdin.write(payload);
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`Timeout waiting for ${method}`));
        }
      }, 180000);
    });
  }

  close() {
    this.proc.stdin.end();
    this.proc.kill();
  }
}

function summarize(result) {
  const text = result?.content?.find((c) => c.type === "text")?.text || JSON.stringify(result);
  if (text.length > 280) return text.slice(0, 277) + "...";
  return text;
}

async function main() {
  console.log(`\n⏳ Waiting for Next.js at ${BASE_URL}...`);
  await waitForServer(BASE_URL);
  console.log("✅ Next.js is up\n");

  const client = new McpClient();

  try {
    await client.request("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "mcp-test-runner", version: "1.0.0" },
    });
    client.proc.stdin.write(
      JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n"
    );

    const toolsList = await client.request("tools/list", {});
    const toolNames = toolsList.tools.map((t) => t.name);
    console.log(`📦 MCP tools registered: ${toolNames.join(", ")}\n`);

    const results = [];
    let sessionId = null;

    for (const test of TOOL_TESTS) {
      process.stdout.write(`Testing ${test.name}... `);
      const start = Date.now();
      try {
        const result = await client.request("tools/call", {
          name: test.name,
          arguments: test.args,
        });
        const elapsed = Date.now() - start;
        const preview = summarize(result);
        console.log(`✅ (${elapsed}ms)`);
        console.log(`   ${preview.replace(/\n/g, "\n   ")}\n`);

        if (test.name === "chat") {
          const full = summarize(result);
          const match = full.match(/`(session-\d+-\d+)`/);
          if (match) sessionId = match[1];
        }

        results.push({ tool: test.name, ok: true, ms: elapsed });
      } catch (err) {
        const elapsed = Date.now() - start;
        console.log(`❌ (${elapsed}ms)`);
        console.log(`   ${err.message}\n`);
        results.push({ tool: test.name, ok: false, ms: elapsed, error: err.message });
      }
    }

    // get_session — needs a session id from list_sessions or chat
    process.stdout.write("Testing get_session... ");
    const start = Date.now();
    try {
      if (!sessionId) {
        const sessions = await client.request("tools/call", {
          name: "list_sessions",
          arguments: { limit: 1 },
        });
        const sessionsText = summarize(sessions);
        const match = sessionsText.match(/`(session-\d+-\d+)`/);
        if (match) sessionId = match[1];
      }

      if (!sessionId) {
        throw new Error("No session ID available — chat may not have created a session");
      }

      const result = await client.request("tools/call", {
        name: "get_session",
        arguments: { session_id: sessionId },
      });
      const elapsed = Date.now() - start;
      console.log(`✅ (${elapsed}ms)`);
      console.log(`   ${summarize(result).replace(/\n/g, "\n   ")}\n`);
      results.push({ tool: "get_session", ok: true, ms: elapsed });
    } catch (err) {
      const elapsed = Date.now() - start;
      console.log(`❌ (${elapsed}ms)`);
      console.log(`   ${err.message}\n`);
      results.push({ tool: "get_session", ok: false, ms: elapsed, error: err.message });
    }

    const passed = results.filter((r) => r.ok).length;
    const failed = results.filter((r) => !r.ok).length;
    console.log("═".repeat(50));
    console.log(`RESULTS: ${passed} passed, ${failed} failed out of ${results.length} tools`);
    console.log("═".repeat(50));
    for (const r of results) {
      console.log(`${r.ok ? "✅" : "❌"} ${r.tool} (${r.ms}ms)${r.error ? " — " + r.error : ""}`);
    }

    client.close();
    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    client.close();
    console.error("Fatal:", err);
    process.exit(1);
  }
}

main();
