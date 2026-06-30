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
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false }
  });

  const email = 'testuser@gradpath.ai';
  const password = 'password123';

  // 1. Get user ID
  console.log(`Logging in as ${email}...`);
  const client = createClient(supabaseUrl, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false }
  });
  const { data: authData, error: authError } = await client.auth.signInWithPassword({
    email,
    password
  });

  if (authError || !authData.user) {
    console.error('Auth login failed:', authError?.message);
    process.exit(1);
  }

  const userId = authData.user.id;
  console.log(`Authenticated User ID: ${userId}`);

  // 2. Delete the conflicting profile
  console.log('Deleting conflicting profile with email testuser@gradpath.ai and wrong user_id...');
  const { error: deleteError } = await supabase
    .from('user_profiles')
    .delete()
    .eq('email', email)
    .neq('user_id', userId);

  if (deleteError) {
    console.error('Failed to delete conflicting profile:', deleteError.message);
  } else {
    console.log('Conflicting profile deleted or none existed.');
  }

  // 3. Update the authenticated user's profile to have the correct email
  console.log(`Updating user_profiles for ${userId} to have email ${email}...`);
  const { error: updateError } = await supabase
    .from('user_profiles')
    .update({ email })
    .eq('user_id', userId);

  if (updateError) {
    console.error('Failed to update email on correct profile:', updateError.message);
  } else {
    console.log('Profile email updated successfully.');
  }

  // 4. Make sure it's marked as incomplete
  const { error: updateIncompleteError } = await supabase
    .from('user_profiles')
    .update({ onboarding_complete: false })
    .eq('user_id', userId);

  if (updateIncompleteError) {
    console.error('Failed to reset onboarding_complete:', updateIncompleteError.message);
  } else {
    console.log('Onboarding complete reset to false.');
  }

  console.log('Cleanup and reset complete!');
}

main().catch(console.error);
