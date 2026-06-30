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

  if (!supabaseUrl || !serviceKey) {
    console.error('Supabase credentials missing in .env.local');
    process.exit(1);
  }

  console.log('Connecting to Supabase...');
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
  console.log(`User ID: ${userId}`);

  // 2. Fetch existing profile
  console.log('Fetching profile...');
  const { data: profile, error: selectError } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (selectError) {
    console.error('Profile fetch failed:', selectError.message);
  } else {
    console.log('Profile found:', JSON.stringify(profile));
  }

  // Update profile
  console.log('Updating profile in database...');
  const currentPrefs = profile?.preferences || {};
  delete currentPrefs.onboarding_complete;
  delete currentPrefs.full_name;
  delete currentPrefs.university;
  delete currentPrefs.semester;
  delete currentPrefs.primary_goal;
  delete currentPrefs.subjects;

  const { data, error: updateError } = await supabase
    .from('user_profiles')
    .update({
      onboarding_complete: false,
      weak_topics: [],
      strong_topics: [],
      repeated_questions: [],
      learning_patterns: {},
      preferences: currentPrefs
    })
    .eq('user_id', userId);

  if (updateError) {
    console.error('Database update failed:', updateError.message);
  } else {
    console.log('Database updated successfully: onboarding_complete = false');
  }

  // 3. Clear user_insights
  console.log('Clearing user_insights table...');
  const { error: deleteInsightsError } = await supabase
    .from('user_insights')
    .delete()
    .eq('user_id', userId);
  
  if (deleteInsightsError) {
    console.log('No user_insights to delete or error:', deleteInsightsError.message);
  } else {
    console.log('User insights cleared.');
  }

  // 4. Update local JSON file
  const jsonPath = path.join(__dirname, '../data/user_profile.json');
  if (fs.existsSync(jsonPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      if (data[userId]) {
        console.log('Resetting user in local JSON...');
        data[userId].onboarding_complete = false;
        if (data[userId].preferences) {
          delete data[userId].preferences.onboarding_complete;
          delete data[userId].preferences.full_name;
          delete data[userId].preferences.university;
          delete data[userId].preferences.semester;
          delete data[userId].preferences.primary_goal;
          delete data[userId].preferences.subjects;
        }
        fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2), 'utf8');
        console.log('Local JSON profile updated.');
      }
    } catch (e) {
      console.error('Failed local JSON update:', e.message);
    }
  }

  console.log('Reset complete!');
}

main().catch(console.error);
