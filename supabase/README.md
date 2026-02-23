# Supabase migrations

To apply migrations:

1. **Supabase MCP** (when connected): Use `apply_migration` with the SQL from `migrations/20250222120000_create_profiles_and_tasks.sql`.
2. **CLI**: Run `npx supabase link --project-ref <your-project-ref>`, then `npx supabase db push`.
3. **Dashboard**: Copy the migration SQL into Supabase Dashboard → SQL Editor and run it.

After applying, regenerate types: `npx supabase gen types typescript --project-id <project-ref> > types/supabase.ts`
