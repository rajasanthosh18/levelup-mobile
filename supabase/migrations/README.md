# Supabase migrations

Apply migrations in **timestamp order**. Do not add combined or "ensure columns" migrations; keep one logical change per file.

## Applying migrations

**Option 1 – Supabase MCP (Cursor)**

The project uses **Supabase MCP** (configured in `.cursor/mcp.json`, scoped to this project).

1. **Connect**: Open **Cursor Settings → Tools & MCP**. Ensure the **supabase** server is enabled and connected. If prompted, sign in to Supabase and grant access.
2. **Apply migrations**: Ask Cursor to run migrations via MCP, e.g. *"Apply the migrations in supabase/migrations using Supabase MCP"*. The MCP tool `apply_migration` runs SQL against the linked project.
3. **Other MCP tools**: `list_tables`, `execute_sql`, `list_migrations`, `generate_typescript_types`, etc.

**Option 2 – Supabase CLI**

```bash
npx supabase db push
```

Requires the project to be linked (`supabase link`). Migrations run in order against the linked remote database.

**Option 3 – Supabase Dashboard**

1. Open your project → **SQL Editor**.
2. Run each migration file in order by timestamp:
   - `20250222120000_create_profiles_and_tasks.sql`
   - `20250224120000_add_tasks_priority.sql`
   - `20250224130000_add_tasks_penalty.sql`
   - `20250225120000_add_user_penalties.sql`

## After schema changes

Regenerate TypeScript types:

```bash
npx supabase gen types typescript --project-id <your-project-ref> > types/supabase.ts
```
