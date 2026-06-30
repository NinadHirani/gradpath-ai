const fs = require('fs');
const readline = require('readline');

async function main() {
  const fileStream = fs.createReadStream('/Users/ninadhirani/.gemini/antigravity-ide/brain/5b97de8b-e375-4472-a96f-04fbc92710a3/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    if (line.includes('capture_browser_console_logs')) {
      const parsed = JSON.parse(line);
      // Wait, let's see where the output is.
      // If the source is SYSTEM, it represents the output of the tool call.
      if (parsed.source === 'SYSTEM' && parsed.content) {
        try {
          // Parse the tool response
          const toolResult = JSON.parse(parsed.content);
          if (toolResult.logs) {
            toolResult.logs.forEach(log => {
              if (log.type === 'error' || log.text.includes('error') || log.text.includes('Failed') || log.text.includes('complete')) {
                console.log(`[Console Log] [${log.type}] ${log.text}`);
              }
            });
          }
        } catch (e) {
          // Maybe it's a string, not JSON
          const str = parsed.content;
          if (str.includes('error') || str.includes('Failed')) {
            console.log('Match in raw string:', str.substring(0, 1000));
          }
        }
      }
    }
  }
}

main().catch(console.error);
