Scholarshot backend (Supabase)

This folder contains the initial API spec and Postgres schema to run Scholarshot on Supabase.

Data strategy implemented:
- Bulk seed from OpenAlex via script (`scripts/seed-openalex.mjs`)
- Live enrichment via Supabase Edge Function (`supabase/functions/live-enrich`)
- Optional fallback abstract enrichment from Semantic Scholar
- Read endpoints are implemented as Supabase Edge Functions: `papers`, `paper`, `authors`, `search`
- Bookmark sync endpoint is implemented as `bookmarks`

Quick setup (local dev + Supabase):

1. Install Supabase CLI: https://supabase.com/docs/guides/cli

2. Create a new Supabase project (or use existing):
   - Note the project ref and the `SUPABASE_URL` and `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY`.

3. Apply the schema in `schema.sql` using the Supabase SQL editor, or via CLI:

```bash
# from this repo root
supabase db remote set <YOUR_DB_URL>
supabase db push --file backend/schema.sql
```

Or use the SQL Editor in the Supabase dashboard and paste the contents of `backend/schema.sql`.

4. Configure Row-Level Security (RLS) and Policies for `bookmarks`:
   - Enable RLS for `bookmarks`.
   - Add policy to allow authenticated users to insert/select/delete their own bookmarks:

Example policy (SQL):

```sql
-- allow authenticated users to manage their bookmarks
CREATE POLICY "Bookmarks: users can manage their own" ON bookmarks
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
```

5. Seed initial data (optional): insert sample `authors` and `papers` rows (you can port the current `src/services/api.js` mock data into the DB).

6. Client integration (Expo app):
   - Set these Expo env vars before building the app:
     - `EXPO_PUBLIC_SUPABASE_URL`
     - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - The app now uses `src/services/api.js` to call the Supabase Edge Functions listed above.
   - Bookmark sync uses the authenticated Supabase session token and the `bookmarks` function.

7. Next steps (recommended):
   - Add caching (Redis or Upstash) for heavy queries.
   - Add pagination helpers (cursor-based) in Edge Functions.
   - Add full-text search tuning (pg_trgm indexes) and consider vector search for semantic features.

8. Install backend tool dependencies:

```bash
cd backend
npm install
```

9. Configure environment:

```bash
cd backend
copy .env.example .env
```

Set values in `.env`:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_ANON_KEY`
- optional `OPENALEX_MAILTO`
- optional `SEMANTIC_SCHOLAR_API_KEY`

10. Seed from OpenAlex (query + cursor pagination):

```bash
cd backend
npm run seed:openalex -- --query="machine learning" --pages=3 --perPage=25
```

11. Deploy and test live enrichment Edge Function:

```bash
# from repo root or backend, with Supabase CLI logged in
supabase functions deploy live-enrich
```

Then test using the runner:

```bash
cd backend
npm run test:live-enrich -- --doi=10.1038/s41586-019-1666-5
```

This function:
- accepts `doi` or `openalex_id`
- fetches paper metadata from OpenAlex
- enriches missing abstract from Semantic Scholar when key is configured
- upserts `authors` and `papers` rows in Supabase

12. Deploy the read/bookmark Edge Functions:

```bash
cd backend
supabase functions deploy papers paper authors search bookmarks
```

If you want, I can:
- scaffold Edge Function skeletons for list/detail/search/bookmarks
- convert `src/services/api.js` to a Supabase client wrapper and integrate auth
- seed the DB with current mock data automatically

Which of these should I do next?