const fs = require('fs');
const readline = require('readline');

async function main() {
  const fileStream = fs.createReadStream('/Users/ninadhirani/.gemini/antigravity-ide/brain/5b97de8b-e375-4472-a96f-04fbc92710a3/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    if (line.includes('Supabase upsert error')) {
      // Find the index of "Supabase upsert error" and print around it
      const idx = line.indexOf('Supabase upsert error');
      console.log('Match found:');
      console.log(line.substring(idx - 100, idx + 300));
    }
  }
}

main().catch(console.error);
