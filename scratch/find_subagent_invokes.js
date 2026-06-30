const fs = require('fs');
const readline = require('readline');

async function main() {
  const fileStream = fs.createReadStream('/Users/ninadhirani/.gemini/antigravity-ide/brain/5b97de8b-e375-4472-a96f-04fbc92710a3/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    const parsed = JSON.parse(line);
    if (parsed.type === 'PLANNER_RESPONSE') {
      const calls = parsed.tool_calls || [];
      const hasBrowser = calls.some(c => c.name === 'browser_subagent');
      if (hasBrowser) {
        console.log('--- Subagent Invoke Step ---');
        console.log(JSON.stringify(calls, null, 2));
      }
    }
  }
}

main().catch(console.error);
