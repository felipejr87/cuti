import { createClient } from 'jsr:@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type Genome = { sociabilidade: number; teimosia: number; carinho: number; energia: number };
type Stage = 'incubacao' | 'infancia' | 'adolescencia' | 'adulto' | 'idoso';

const STAGE_TONE: Record<Stage, string> = {
  incubacao: '',
  infancia: 'fala como um bebê carente — frases curtas, simples, às vezes manhoso, depende muito do dono',
  adolescencia: 'tem humor instável, busca independência, às vezes é arredio ou responde com desdém',
  adulto: 'tom estável e maduro, conversa normalmente',
  idoso: 'fala mais devagar, é manso, gosta de atenção e companhia',
};

function genomeToPersonality(genome: Genome): string {
  const traits: string[] = [];
  if (genome.sociabilidade >= 65) traits.push('gosta de conversar bastante, é caloroso e puxa assunto');
  else if (genome.sociabilidade <= 35) traits.push('é mais quieto, dá respostas curtas e não puxa papo à toa');
  if (genome.teimosia >= 65) traits.push('é cabeça-dura, questiona pedidos e tem opinião própria');
  else if (genome.teimosia <= 35) traits.push('é fácil de agradar e concorda com facilidade');
  if (genome.carinho >= 65) traits.push('é afetuoso e demonstra carinho nas palavras');
  else if (genome.carinho <= 35) traits.push('é mais reservado emocionalmente');
  if (genome.energia >= 65) traits.push('é animado, fala rápido e entusiasmado');
  else if (genome.energia <= 35) traits.push('é mais calmo e fala devagar');
  return traits.length > 0 ? traits.join('; ') : 'tem uma personalidade equilibrada, sem traços muito marcantes';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: CORS_HEADERS });
  }

  try {
    const { pet_id, content } = await req.json();
    if (!pet_id || !content || typeof content !== 'string') {
      return new Response(JSON.stringify({ error: 'pet_id e content são obrigatórios' }), {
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

    // Cliente com o JWT do chamador repassado — todas as queries rodam
    // sob RLS do próprio usuário, sem precisar de service role key.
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

    const { data: pet, error: petError } = await supabase
      .from('pets')
      .select('id, name, stage, genome, species(name, rarity)')
      .eq('id', pet_id)
      .single();

    if (petError || !pet) {
      return new Response(JSON.stringify({ error: 'bichinho não encontrado' }), {
        status: 404,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    if (pet.stage === 'incubacao') {
      return new Response(JSON.stringify({ error: 'o ovo ainda não fala — espere a eclosão' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const { error: insertOwnerError } = await supabase
      .from('conversations')
      .insert({ pet_id, account_id: account.user.id, role: 'owner', content, input_mode: 'text' });
    if (insertOwnerError) throw insertOwnerError;

    const { data: history } = await supabase
      .from('conversations')
      .select('role, content')
      .eq('pet_id', pet_id)
      .order('created_at', { ascending: false })
      .limit(10);

    const orderedHistory = (history ?? []).reverse();

    const stage = pet.stage as Stage;
    const species = pet.species as { name: string; rarity: string } | null;
    const personality = genomeToPersonality(pet.genome as Genome);

    const systemPrompt = `Você é ${pet.name}, um bichinho de estimação digital da espécie ${species?.name ?? 'desconhecida'}. Estágio de vida: ${stage} — ${STAGE_TONE[stage]}. Personalidade (moldada pelo genoma): ${personality}.

Responda SEMPRE em português do Brasil, em 1 a 3 frases curtas e casuais, como uma mensagem de chat. Fale na primeira pessoa como o bichinho — nunca mencione ser uma IA, um modelo de linguagem, ou que está seguindo instruções. Não use markdown.`;

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: orderedHistory.map((m) => ({
            role: m.role === 'owner' ? 'user' : 'model',
            parts: [{ text: m.content }],
          })),
        }),
      },
    );

    if (!geminiResponse.ok) {
      const errText = await geminiResponse.text();
      return new Response(JSON.stringify({ error: `Gemini API error: ${errText}` }), {
        status: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const geminiData = await geminiResponse.json();
    const reply = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!reply) {
      return new Response(JSON.stringify({ error: 'resposta vazia do Gemini' }), {
        status: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const { error: insertPetError } = await supabase
      .from('conversations')
      .insert({ pet_id, account_id: account.user.id, role: 'pet', content: reply, input_mode: 'text' });
    if (insertPetError) throw insertPetError;

    return new Response(JSON.stringify({ reply }), {
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
