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

  // 1. Get user ID and session token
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
  console.log(`User ID: ${userId}`);

  // Now, let's call the database directly using the same code as the API route to see what error it throws!
  const dbClient = supabase; // Let's use supabase (anon key/auth) to see if it's an RLS issue or what.
  
  // Wait, let's also try supabaseAdmin to see if that works.
  // First, fetch the existing profile:
  const { data: dbProfile, error: profileError } = await dbClient
    .from("user_profiles")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (profileError) {
    console.log('Profile select error:', profileError.message);
  } else {
    console.log('Profile select success');
  }

  const currentPrefs = dbProfile?.preferences || {};
  const existingRepeatedQuestions = dbProfile?.repeated_questions || [];
  const existingLearningPatterns = dbProfile?.learning_patterns || {};

  // Try the upsert under the authenticated user session:
  // We need to set the session on dbClient
  const { error: sessionError } = await dbClient.auth.setSession({
    access_token: authData.session.access_token,
    refresh_token: authData.session.refresh_token
  });
  if (sessionError) {
    console.error('Failed to set session:', sessionError.message);
  }

  console.log('Testing upsert with authenticated client...');
  const { error: upsertError } = await dbClient.from("user_profiles").upsert({
    user_id: userId,
    email: email,
    onboarding_complete: true,
    show_to_recruiters: true,
    weak_topics: [],
    preferences: {
      ...currentPrefs,
      onboarding_complete: true,
    },
    repeated_questions: existingRepeatedQuestions,
    learning_patterns: {
      ...existingLearningPatterns,
      difficultConcepts: [],
      averageSessionLength: 0,
      totalSessions: 0,
    },
  }, { onConflict: "user_id" });

  if (upsertError) {
    console.error('Upsert failed under authenticated client:', upsertError.message);
  } else {
    console.log('Upsert succeeded under authenticated client!');
  }

  console.log('Testing upsert with admin client...');
  const adminClient = createClient(supabaseUrl, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false }
  });
  const { error: adminUpsertError } = await adminClient.from("user_profiles").upsert({
    user_id: userId,
    email: email,
    onboarding_complete: true,
    show_to_recruiters: true,
    weak_topics: [],
    preferences: {
      ...currentPrefs,
      onboarding_complete: true,
    },
    repeated_questions: existingRepeatedQuestions,
    learning_patterns: {
      ...existingLearningPatterns,
      difficultConcepts: [],
      averageSessionLength: 0,
      totalSessions: 0,
    },
  }, { onConflict: "user_id" });

  if (adminUpsertError) {
    console.error('Upsert failed under admin client:', adminUpsertError.message);
  } else {
    console.log('Upsert succeeded under admin client!');
  }
}

main().catch(console.error);
