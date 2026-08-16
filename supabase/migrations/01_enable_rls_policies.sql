-- ============================================================================
-- AGRIVISION SUPABASE DATABASE SECURITY & ROW LEVEL SECURITY (RLS) POLICIES
-- Idempotent & Fault-Tolerant: Safely skips tables that haven't been created yet.
-- Execute this SQL script in your Supabase Dashboard -> SQL Editor
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Helper function to extract Clerk User ID from custom Clerk Supabase JWT
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION current_clerk_user_id() 
RETURNS text 
LANGUAGE sql STABLE 
AS $$
  SELECT NULLIF(
    COALESCE(
      current_setting('request.jwt.claims', true)::json->>'sub',
      current_setting('request.jwt.claims', true)::json->'user_metadata'->>'clerk_id'
    ),
    ''
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. USERS TABLE
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'users') THEN
    ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Allow authenticated read on users" ON public.users;
    CREATE POLICY "Allow authenticated read on users"
      ON public.users FOR SELECT
      USING (clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id());

    DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
    CREATE POLICY "Users can update own profile"
      ON public.users FOR UPDATE
      USING (clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id());

    DROP POLICY IF EXISTS "Users can insert own user profile" ON public.users;
    CREATE POLICY "Users can insert own user profile"
      ON public.users FOR INSERT
      WITH CHECK (
        clerk_user_id = current_clerk_user_id() 
        OR id::text = current_clerk_user_id()
      );
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 3. FARMER KYC TABLE
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'farmer_kyc') THEN
    ALTER TABLE public.farmer_kyc ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Farmers can read own KYC only" ON public.farmer_kyc;
    CREATE POLICY "Farmers can read own KYC only"
      ON public.farmer_kyc FOR SELECT
      USING (
        "userId" IN (
          SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id()
        )
      );

    DROP POLICY IF EXISTS "Farmers can insert own KYC only" ON public.farmer_kyc;
    CREATE POLICY "Farmers can insert own KYC only"
      ON public.farmer_kyc FOR INSERT
      WITH CHECK (
        "userId" IN (
          SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id()
        )
      );

    DROP POLICY IF EXISTS "Farmers can update own KYC only" ON public.farmer_kyc;
    CREATE POLICY "Farmers can update own KYC only"
      ON public.farmer_kyc FOR UPDATE
      USING (
        "userId" IN (
          SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id()
        )
      );
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 4. PRODUCTS TABLE (MARKETPLACE)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'products') THEN
    ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Anyone can view products" ON public.products;
    CREATE POLICY "Anyone can view products"
      ON public.products FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Farmers can create products" ON public.products;
    CREATE POLICY "Farmers can create products"
      ON public.products FOR INSERT
      WITH CHECK (
        "farmerId" IN (
          SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id()
        )
      );

    DROP POLICY IF EXISTS "Farmers can update own products" ON public.products;
    CREATE POLICY "Farmers can update own products"
      ON public.products FOR UPDATE
      USING (
        "farmerId" IN (
          SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id()
        )
      );

    DROP POLICY IF EXISTS "Farmers can delete own products" ON public.products;
    CREATE POLICY "Farmers can delete own products"
      ON public.products FOR DELETE
      USING (
        "farmerId" IN (
          SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id()
        )
      );
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 5. ORDERS TABLE
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'orders') THEN
    ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Order participants can view orders" ON public.orders;
    CREATE POLICY "Order participants can view orders"
      ON public.orders FOR SELECT
      USING (
        "buyerId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
        OR "farmerId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
      );

    DROP POLICY IF EXISTS "Buyers can create orders" ON public.orders;
    CREATE POLICY "Buyers can create orders"
      ON public.orders FOR INSERT
      WITH CHECK (
        "buyerId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
      );

    DROP POLICY IF EXISTS "Order participants can update orders" ON public.orders;
    CREATE POLICY "Order participants can update orders"
      ON public.orders FOR UPDATE
      USING (
        "buyerId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
        OR "farmerId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
      )
      WITH CHECK (
        "buyerId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
        OR "farmerId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
      );
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 6. MESSAGES TABLE
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'messages') THEN
    ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Chat participants can view messages" ON public.messages;
    CREATE POLICY "Chat participants can view messages"
      ON public.messages FOR SELECT
      USING (
        "senderId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
        OR "receiverId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
      );

    DROP POLICY IF EXISTS "Users can send messages as sender" ON public.messages;
    CREATE POLICY "Users can send messages as sender"
      ON public.messages FOR INSERT
      WITH CHECK (
        "senderId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
      );
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 7. DEVICE TOKENS TABLE
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'device_tokens') THEN
    ALTER TABLE public.device_tokens ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users manage own device tokens" ON public.device_tokens;
    CREATE POLICY "Users manage own device tokens"
      ON public.device_tokens FOR ALL
      USING (
        "userId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
      )
      WITH CHECK (
        "userId" IN (SELECT id FROM public.users WHERE clerk_user_id = current_clerk_user_id() OR id::text = current_clerk_user_id())
      );
  END IF;
END $$;
