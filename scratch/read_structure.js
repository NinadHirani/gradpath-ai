const fs = require('fs');
const readline = require('readline');

async function main() {
  const fileStream = fs.createReadStream('/Users/ninadhirani/.gemini/antigravity-ide/brain/5b97de8b-e375-4472-a96f-04fbc92710a3/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let count = 0;
  for await (const line of rl) {
    if (line.includes('capture_browser_console_logs')) {
      const parsed = JSON.parse(line);
      console.log('Keys of parsed line:', Object.keys(parsed));
      console.log('type:', parsed.type);
      console.log('source:', parsed.source);
      console.log('status:', parsed.status);
      console.log('content type:', typeof parsed.content);
      if (parsed.content) {
        console.log('content snippet:', parsed.content.substring(0, 500));
      }
      count++;
      if (count > 5) break;
    }
  }
}

main().catch(console.error);
