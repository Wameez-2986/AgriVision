-- ==========================================================
-- Supabase Storage Bucket Setup Script for Kisan-Seva
-- ==========================================================

-- 1. Create the 'agrivision-images' storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'agrivision-images',
  'agrivision-images',
  true,
  5242880, -- 5 MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET 
  public = true,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Create Storage Security Policies for 'agrivision-images'

-- Enable Public Read Access
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND schemaname = 'storage' 
    AND policyname = 'Public Read Access for agrivision-images'
  ) THEN
    CREATE POLICY "Public Read Access for agrivision-images"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'agrivision-images');
  END IF;
END $$;

-- Enable Authenticated Upload Access for Owner
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND schemaname = 'storage' 
    AND (policyname = 'Authenticated Upload Access for agrivision-images' OR policyname = 'Public Upload Access for agrivision-images')
  ) THEN
    CREATE POLICY "Authenticated Upload Access for agrivision-images"
    ON storage.objects FOR INSERT
    WITH CHECK (
      bucket_id = 'agrivision-images' 
      AND auth.role() = 'authenticated' 
      AND (auth.uid() = owner OR owner IS NULL)
    );
  END IF;
END $$;

-- Enable Authenticated Update Access for Owner
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND schemaname = 'storage' 
    AND (policyname = 'Authenticated Update Access for agrivision-images' OR policyname = 'Public Update Access for agrivision-images')
  ) THEN
    CREATE POLICY "Authenticated Update Access for agrivision-images"
    ON storage.objects FOR UPDATE
    USING (
      bucket_id = 'agrivision-images' 
      AND auth.role() = 'authenticated' 
      AND auth.uid() = owner
    )
    WITH CHECK (
      bucket_id = 'agrivision-images' 
      AND auth.role() = 'authenticated' 
      AND auth.uid() = owner
    );
  END IF;
END $$;
