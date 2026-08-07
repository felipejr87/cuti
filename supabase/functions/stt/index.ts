const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

    const audioBuffer = await req.arrayBuffer();
    if (audioBuffer.byteLength === 0) {
      return new Response(JSON.stringify({ error: 'áudio vazio' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const contentType = req.headers.get('Content-Type') ?? 'audio/mp4';
    const form = new FormData();
    form.append('model_id', 'scribe_v2');
    form.append('file', new Blob([audioBuffer], { type: contentType }), 'audio');

    const sttResponse = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: { 'xi-api-key': elevenlabsKey },
      body: form,
    });

    if (!sttResponse.ok) {
      const errText = await sttResponse.text();
      return new Response(JSON.stringify({ error: `ElevenLabs STT error: ${errText}` }), {
        status: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const sttData = await sttResponse.json();
    const text = sttData?.text?.trim();

    if (!text) {
      return new Response(JSON.stringify({ error: 'transcrição vazia' }), {
        status: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ text }), {
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
