# Workspace Rules

## Terminal Command Execution
- The default PATH environment variable in the sandbox terminal lacks `/usr/local/bin` where Node.js and npm are installed.
- Always prepend `export PATH="/usr/local/bin:$PATH";` to any terminal commands requiring `node`, `npm`, `npx`, or other JS package managers.
- Example: `export PATH="/usr/local/bin:$PATH"; npm run test`

## Database Schema Conventions
- The unified database table for user metadata and subscription roles is `user_profiles`.
- Do NOT use the table name `profiles` in migrations or queries.
- When writing RLS policies on `user_profiles`, match user ownership using `auth.uid()::text = user_id` because `user_id` is defined as type `TEXT`.
