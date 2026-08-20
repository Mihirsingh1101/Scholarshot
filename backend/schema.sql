-- Supabase / Postgres schema for Scholarshot
-- Run via `supabase db reset` or via SQL editor

-- extensions
create extension if not exists pg_trgm;
create extension if not exists unaccent;

-- AUTHORS
CREATE TABLE IF NOT EXISTS authors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  title TEXT,
  institution TEXT,
  avatar_url TEXT,
  verified BOOLEAN DEFAULT false,
  bio TEXT,
  stats JSONB,
  publications JSONB,
  co_authors JSONB,
  citations_by_year JSONB,
  created_at timestamptz DEFAULT now()
);

-- PAPERS
CREATE TABLE IF NOT EXISTS papers (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  authors TEXT,
  author_id TEXT REFERENCES authors(id) ON DELETE SET NULL,
  year TEXT,
  journal TEXT,
  abstract TEXT,
  full_abstract TEXT,
  tag TEXT,
  image_url TEXT,
  pdf_url TEXT,
  doi TEXT,
  story_headline TEXT,
  story_content TEXT,
  story_tags TEXT[],
  research_sections JSONB,
  citation_count INTEGER DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- full text search tsvector column and index
ALTER TABLE papers ADD COLUMN IF NOT EXISTS search_vector tsvector;
CREATE INDEX IF NOT EXISTS papers_search_idx ON papers USING GIN (search_vector);

CREATE OR REPLACE FUNCTION papers_search_vector_trigger() RETURNS trigger AS $$
begin
  new.search_vector :=
    to_tsvector('english', coalesce(new.title,'')) ||
    to_tsvector('english', coalesce(new.abstract,'')) ||
    to_tsvector('english', coalesce(new.full_abstract,''));
  return new;
end
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tsvectorupdate ON papers;
CREATE TRIGGER tsvectorupdate BEFORE INSERT OR UPDATE
  ON papers FOR EACH ROW EXECUTE PROCEDURE papers_search_vector_trigger();

-- BOOKMARKS (per-user)
-- Supabase auth users live in `auth.users`; user_id type is uuid
CREATE TABLE IF NOT EXISTS bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  paper_id TEXT REFERENCES papers(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, paper_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_papers_tag ON papers(tag);
CREATE INDEX IF NOT EXISTS idx_papers_author ON papers(author_id);
CREATE INDEX IF NOT EXISTS idx_papers_year ON papers(year);
CREATE INDEX IF NOT EXISTS idx_papers_citation_count ON papers(citation_count DESC);

-- RLS
ALTER TABLE papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read papers" ON papers;
CREATE POLICY "Public read papers" ON papers
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Public read authors" ON authors;
CREATE POLICY "Public read authors" ON authors
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Bookmarks select own" ON bookmarks;
CREATE POLICY "Bookmarks select own" ON bookmarks
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Bookmarks insert own" ON bookmarks;
CREATE POLICY "Bookmarks insert own" ON bookmarks
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Bookmarks update own" ON bookmarks;
CREATE POLICY "Bookmarks update own" ON bookmarks
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Bookmarks delete own" ON bookmarks;
CREATE POLICY "Bookmarks delete own" ON bookmarks
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- SAMPLE DATA (optional) - keep empty for migration
-- You can insert initial mock data here or seed from the client

-- Row-level security should be configured for bookmarks table to allow only authenticated users to manage own bookmarks

-- Enable pgcrypto for gen_random_uuid on some Postgres setups
CREATE EXTENSION IF NOT EXISTS pgcrypto;
