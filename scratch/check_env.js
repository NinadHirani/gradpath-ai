const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envFileContent = fs.readFileSync(envPath, 'utf8');
  envFileContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const parts = trimmed.split('=');
    const key = parts[0].trim();
    if (key.includes('DATABASE') || key.includes('CONN') || key.includes('URL') || key.includes('PASSWORD')) {
      console.log('Env var present:', key);
    }
  });
} else {
  console.log('.env.local not found');
}
