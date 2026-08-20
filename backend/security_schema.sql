-- 1. Enable Row Level Security (RLS) on all public tables
ALTER TABLE public.papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journals ENABLE ROW LEVEL SECURITY;

-- 2. Create an admins table to strictly control who has Admin Panel access
CREATE TABLE IF NOT EXISTS public.admins (
  email text PRIMARY KEY
);

-- 3. Grant public read access (SELECT) to everyone (including unauthenticated app users)
DROP POLICY IF EXISTS "Allow public read access to papers" ON public.papers;
CREATE POLICY "Allow public read access to papers" ON public.papers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read access to authors" ON public.authors;
CREATE POLICY "Allow public read access to authors" ON public.authors FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read access to journals" ON public.journals;
CREATE POLICY "Allow public read access to journals" ON public.journals FOR SELECT USING (true);

-- 4. Bookmarks logic: Users can only see and manage their own bookmarks
DROP POLICY IF EXISTS "Users can view their own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can view their own bookmarks" ON public.bookmarks FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can insert their own bookmarks" ON public.bookmarks FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can delete their own bookmarks" ON public.bookmarks FOR DELETE USING (auth.uid() = user_id);

-- 5. STRICT ADMIN WRITE ACCESS: Only users whose email is in the `admins` table can write!
-- First, drop the old insecure policies if they exist:
DROP POLICY IF EXISTS "Allow authenticated users to insert papers" ON public.papers;
DROP POLICY IF EXISTS "Allow authenticated users to update papers" ON public.papers;
DROP POLICY IF EXISTS "Allow authenticated users to delete papers" ON public.papers;
DROP POLICY IF EXISTS "Allow authenticated users to insert authors" ON public.authors;
DROP POLICY IF EXISTS "Allow authenticated users to update authors" ON public.authors;
DROP POLICY IF EXISTS "Allow authenticated users to delete authors" ON public.authors;
DROP POLICY IF EXISTS "Allow authenticated users to insert journals" ON public.journals;
DROP POLICY IF EXISTS "Allow authenticated users to update journals" ON public.journals;
DROP POLICY IF EXISTS "Allow authenticated users to delete journals" ON public.journals;

-- Now create the ultra-secure policies:
DROP POLICY IF EXISTS "Admin full access to papers" ON public.papers;
CREATE POLICY "Admin full access to papers" ON public.papers FOR ALL TO authenticated 
USING ( (SELECT auth.jwt()->>'email') IN (SELECT email FROM public.admins) );

DROP POLICY IF EXISTS "Admin full access to authors" ON public.authors;
CREATE POLICY "Admin full access to authors" ON public.authors FOR ALL TO authenticated 
USING ( (SELECT auth.jwt()->>'email') IN (SELECT email FROM public.admins) );

DROP POLICY IF EXISTS "Admin full access to journals" ON public.journals;
CREATE POLICY "Admin full access to journals" ON public.journals FOR ALL TO authenticated 
USING ( (SELECT auth.jwt()->>'email') IN (SELECT email FROM public.admins) );

-- We also need to let admins read the admins table so the Admin Panel can verify them
-- Using USING (true) prevents Postgres infinite recursion errors when evaluating policies!
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read admins table" ON public.admins;
CREATE POLICY "Admins can read admins table" ON public.admins FOR SELECT TO authenticated USING (true);
