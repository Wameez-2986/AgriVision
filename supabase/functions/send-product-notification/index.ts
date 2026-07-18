import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // 1. Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? "";
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? "";
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 2. Authorize the user: check Authorization header is present and valid
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: { user }, error: authErr } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized user' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 3. Get the product payload
    const { product } = await req.json();
    if (!product) {
      return new Response(JSON.stringify({ error: 'Missing product details' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 4. Query buyer push tokens server-side
    const { data: tokensData, error: tokensErr } = await supabase
      .from('device_tokens')
      .select('token, users!inner(role)')
      .eq('users.role', 'buyer');

    if (tokensErr) {
      throw tokensErr;
    }

    const tokens = (tokensData || [])
      .map((t: any) => t.token)
      .filter(Boolean);

    if (tokens.length === 0) {
      return new Response(JSON.stringify({ message: 'No buyer tokens found' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 5. Send push notifications using Expo API with Access Token Security
    const expoAccessToken = Deno.env.get('EXPO_PERSONAL_ACCESS_TOKEN') || Deno.env.get('EXPO_PUSH_ACCESS_TOKEN') || "";
    
    // Chunk tokens into batches of no more than 100
    const chunks = [];
    for (let i = 0; i < tokens.length; i += 100) {
      chunks.push(tokens.slice(i, i + 100));
    }

    const title = `🌾 New Produce Listed: ${product.name}`;
    const body = `Category: ${product.category || 'Produce'} | Price: ₹${product.price}/${product.unit || 'kg'} | Location: ${product.location}`;

    for (const chunk of chunks) {
      const messages = chunk.map((token) => ({
        to: token,
        sound: 'default',
        title,
        body,
        data: { screen: 'Products' },
      }));

      await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(expoAccessToken ? { 'Authorization': `Bearer ${expoAccessToken}` } : {}),
        },
        body: JSON.stringify(messages),
      });
    }

    return new Response(JSON.stringify({ success: true, sentCount: tokens.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
