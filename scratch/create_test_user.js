// Let's read .env.local manually and assign to process.env
const fs = require('fs');
const path = require('path');

try {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    const envFileContent = fs.readFileSync(envPath, 'utf8');
    envFileContent.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const parts = trimmed.split('=');
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
      process.env[key] = val;
    });
  }
} catch (e) {
  console.error("Error parsing .env.local", e);
}

const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing Supabase configuration environment variables.");
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function main() {
  const email = "testuser@gradpath.ai";
  const password = "password123";
  const role = "student";

  console.log(`Creating user: ${email} with password: ${password} and role: ${role}`);

  // Create auth user
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role },
  });

  if (authError) {
    console.error("Failed to create user in Auth:", authError.message);
    if (authError.message.includes("already registered") || authError.message.includes("already exists") || authError.message.includes("already been registered")) {
      console.log("User already exists. Updating password...");
      const { data: listData, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      if (listError) {
        console.error("Failed to list users:", listError.message);
        process.exit(1);
      }
      const existingUser = listData.users.find(u => u.email === email);
      if (existingUser) {
        const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(existingUser.id, {
          password,
        });
        if (updateError) {
          console.error("Failed to update password:", updateError.message);
          process.exit(1);
        }
        console.log("Password updated successfully!");
        
        // Ensure profile is created - use only user_id and role, no onboarding_complete
        const { error: profileError } = await supabaseAdmin
          .from("user_profiles")
          .upsert({
            user_id: existingUser.id,
            role,
          });
        if (profileError) {
          console.error("Failed to upsert user profile:", profileError.message);
        } else {
          console.log("User profile upserted successfully!");
        }
      }
    } else {
      process.exit(1);
    }
  } else if (authData?.user) {
    console.log("User created successfully in Auth! ID:", authData.user.id);
    
    // Create profile - use only user_id and role, no onboarding_complete
    const { error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .upsert({
        user_id: authData.user.id,
        role,
      });

    if (profileError) {
      console.error("Failed to create user profile:", profileError.message);
      process.exit(1);
    }
    console.log("User profile created successfully!");
  }
}

main().catch(console.error);
