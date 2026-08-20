-- Create the journals table
CREATE TABLE IF NOT EXISTS public.journals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    issn TEXT,
    publisher TEXT,
    impact_factor TEXT,
    subject_areas JSONB DEFAULT '[]'::jsonb,
    publishing_timeline JSONB DEFAULT '[]'::jsonb,
    indexing JSONB DEFAULT '[]'::jsonb,
    about_text TEXT,
    cover_image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Note: Since RLS is disabled in your project currently, we don't need policies yet, 
-- but when we secure it for production, we will add SELECT for anon and ALL for admins.
