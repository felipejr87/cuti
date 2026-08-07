const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Não dá pra fixar um voice_id da "voice library" — planos free da
// ElevenLabs bloqueiam vozes de biblioteca via API (só plano pago).
// Em vez de chutar um ID e travar dependendo do plano da conta, busca
// as vozes que a própria conta já tem acesso e usa a primeira.
async function getAccessibleVoiceId(apiKey: string): Promise<string> {
  const res = await fetch('https://api.elevenlabs.io/v1/voices', {
    headers: { 'xi-api-key': apiKey },
  });
  if (!res.ok) throw new Error(`ElevenLabs voices error: ${await res.text()}`);
  const data = await res.json();
  const voices = data?.voices as { voice_id: string; category?: string }[] | undefined;
  if (!voices || voices.length === 0) {
    throw new Error('nenhuma voz disponível nessa conta ElevenLabs');
  }
  const premade = voices.find((v) => v.category === 'premade');
  return (premade ?? voices[0]).voice_id;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: CORS_HEADERS });
  }

  try {
    const elevenlabsKey = Deno.env.get('ELEVENLABS_API_KEY');
    if (!elevenlabsKey) {
      return new Response(JSON.stringify({ error: 'ELEVENLABS_API_KEY não configurada nas secrets da função' }), {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const { text } = await req.json();
    if (!text || typeof text !== 'string') {
      return new Response(JSON.stringify({ error: 'text é obrigatório' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    let voiceId: string;
    try {
      voiceId = await getAccessibleVoiceId(elevenlabsKey);
    } catch (voiceErr) {
      return new Response(JSON.stringify({ error: `Não consegui achar uma voz disponível: ${voiceErr}` }), {
        status: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const ttsResponse = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': elevenlabsKey,
        },
        body: JSON.stringify({ text, model_id: 'eleven_turbo_v2_5' }),
      },
    );

    if (!ttsResponse.ok) {
      const errText = await ttsResponse.text();
      return new Response(JSON.stringify({ error: `ElevenLabs TTS error: ${errText}` }), {
        status: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const audioBuffer = await ttsResponse.arrayBuffer();

    return new Response(audioBuffer, {
      headers: { ...CORS_HEADERS, 'Content-Type': 'audio/mpeg' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
