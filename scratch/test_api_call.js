const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

function loadEnv() {
  const envPath = path.join(__dirname, '../.env.local');
  if (!fs.existsSync(envPath)) {
    console.error('No .env.local file found');
    process.exit(1);
  }
  const content = fs.readFileSync(envPath, 'utf8');
  const env = {};
  content.split('\n').forEach(line => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      let key = match[1];
      let value = match[2] || '';
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
      env[key] = value;
    }
  });
  return env;
}

async function main() {
  const env = loadEnv();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;

  const email = 'testuser@gradpath.ai';
  const password = 'password123';

  console.log(`Logging in to get session...`);
  const client = createClient(supabaseUrl, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false }
  });
  const { data: authData, error: authError } = await client.auth.signInWithPassword({
    email,
    password
  });

  if (authError || !authData.session) {
    console.error('Auth login failed:', authError?.message);
    process.exit(1);
  }

  const token = authData.session.access_token;
  console.log('Login successful. Session token acquired.');

  // Now make the actual API call to the Next.js dev server!
  console.log('Calling /api/onboarding/complete on dev server...');
  const res = await fetch('http://localhost:3000/api/onboarding/complete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // Send the Supabase auth token in the Authorization header
      'Authorization': `Bearer ${token}`,
      // Also send cookies if needed, but resolveRequestUserId uses cookies or headers?
      // Wait, let's see how resolveRequestUserId gets the token!
    },
    body: JSON.stringify({
      skip: true,
      name: "",
      university: "",
      semester: "",
      goal: "",
      subjects: [],
      showToRecruiters: true
    })
  });

  console.log('Response status:', res.status);
  const text = await res.text();
  console.log('Response text:', text);
}

main().catch(console.error);
