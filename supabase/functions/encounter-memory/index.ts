import { createClient } from 'jsr:@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function embedText(apiKey: string, text: string): Promise<number[]> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: { parts: [{ text }] },
        embedContentConfig: { outputDimensionality: 1536, taskType: 'RETRIEVAL_DOCUMENT' },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini embed error: ${await res.text()}`);
  const data = await res.json();
  return data.embedding.values as number[];
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: CORS_HEADERS });
  }

  try {
    const { pet_id, other_pet_name } = await req.json();
    if (!pet_id || !other_pet_name || typeof other_pet_name !== 'string') {
      return new Response(JSON.stringify({ error: 'pet_id e other_pet_name são obrigatórios' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiKey) {
      return new Response(JSON.stringify({ error: 'GEMINI_API_KEY não configurada nas secrets da função' }), {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } },
    );

    const { data: account } = await supabase.auth.getUser();
    if (!account?.user) {
      return new Response(JSON.stringify({ error: 'não autenticado' }), {
        status: 401,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const content = `Conheceu o bichinho ${other_pet_name} num encontro social.`;
    const embedding = await embedText(geminiKey, content);

    const { error: insertError } = await supabase
      .from('memories')
      .insert({ pet_id, account_id: account.user.id, content, embedding, importance: 2 });

    if (insertError) throw insertError;

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
