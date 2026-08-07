# Cuti — Contexto do Projeto para Claude Code

Este arquivo é a fonte de verdade operacional pro Claude Code. Leia junto com
`CUTI_GAME_DESIGN_DOCUMENT.md` (visão/mecânicas) e `SCHEMA.md` (dados) antes
de codar qualquer spec do `ROADMAP.md`.

## O que é o Cuti

Companheiro digital que é conquistado, não controlado. PWA testável por
Felipe e um amigo, no iPhone, nesta primeira rodada. Cuidados clássicos +
conversa por voz/texto com IA + genoma comportamental + memória real +
vínculo com atrito genuíno.

## Nomenclatura

O bichinho se chama **Cuti** (singular) — **Cutties** no plural, quando
o texto se refere a mais de um (ex: encontro social entre dois
donos). Decisão do Felipe, aplicada em toda a UI e nos prompts de IA a
partir de agora.

## Escopo travado do MVP (não expandir sem confirmação)

- **Roster expandido (sinal do Felipe, sessão de arte de espécies)**: 7 espécies jogáveis no sorteio de nascimento — comuns Nubo, Pluma, Gek, Ranu, Bolha; raro Tarsi; épico Ossi. Mais 4 espécies alienígenas lendárias catalogadas (Experimentos, Greys, Mantis, Reptilianos) — existem no banco e têm arte de ovo, mas ficam **fora do sorteio normal** (`BirthScreen.tsx` filtra `rarity != 'lendaria'`) porque as mecânicas de desbloqueio delas (encontro Bluetooth com 3 donos, reprodução por vínculo máximo, 30 dias de cuidado sem falha, evento sazonal) não existem no código — não construir essas mecânicas sem sinal explícito adicional
- **Sem perda permanente** — negligência deixa o Cuti triste/fechado, não mata
- **Sem BLE real** — encontro social simulado por código de sala/QR
- **Sem biometria de voz real** — identidade resolvida por login de conta; voz é conversa (STT+TTS), não reconhecimento de locutor
- **Sem watch nativo** — só PWA mobile/web nesta fase
- Qualquer pilar fora dessa lista (Roblox, Steam, reprodução completa, loja com battle pass sazonal) é fase 2+ — não codar sem sinal explícito do Felipe

## Assets de espécie

- `public/species/{slug}.png` / `{slug}-egg.png` — retrato adulto e arte de
  ovo (renders 2D), usados como fallback e enquanto o `.glb` não existe
- `public/species/{slug}.glb` — malha 3D de verdade (Spec 02b), carregada
  via `react-three-fiber`/`drei` na Home. Pode ser só a malha (animação
  de idle vira procedural, gerada em código) ou vir com clipes de
  animação nomeados `idle`/`tap`, que têm prioridade sobre a procedural
  se existirem. Nenhuma espécie tem `.glb` ainda — até existir, a Home
  usa o PNG com uma animação CSS leve no lugar do 3D, automaticamente,
  sem precisar mudar código

## Stack

- **Frontend**: React + Vite, PWA (manifest + service worker, instalável no iPhone via "Adicionar à Tela de Início"), `react-three-fiber`/`three`/`drei` pra renderizar o Cuti em 3D na Home (Spec 02b)
- **Backend/dados**: Supabase (Postgres, Auth, Edge Functions, pg_cron para decay de stats, pgvector para memória)
- **IA de conversa**: Google Gemini (`gemini-3.6-flash` pra texto, `gemini-embedding-2` pra memória — tier gratuito, trocado do Claude API original porque a Anthropic não tem tier grátis persistente pra API, só crédito de trial que expira; decisão tomada na Spec 04. Modelo original `gemini-2.5-flash` ficou indisponível pra contas novas e foi trocado depois de testar com chave real) — prompt dinâmico injetando genoma + stage + memórias relevantes
- **STT**: ElevenLabs Scribe v2 (mesmo vendor do TTS, já em uso no Jarvis)
- **TTS**: ElevenLabs, modelo `eleven_turbo_v2_5`, mesma lógica de voz já usada no Jarvis
- **Hospedagem**: a definir na Spec 00 (Vercel ou Netlify são compatíveis com PWA + Supabase)

## Convenções

- Branch principal de trabalho: `dev` (padrão que você já usa em outros projetos)
- Diagnosticar antes de implementar — antes de cada spec, o Claude Code deve ler o schema atual e o estado real do banco antes de escrever código
- Smoke test obrigatório ao final de cada spec do roadmap — sem isso, a spec não está "pronta"
- Design system simples antes de HTML: paleta, tipografia e tokens de espaçamento definidos na Spec 00, reutilizados em todo o resto (evita retrabalho visual)
- Cada spec do `ROADMAP.md` é uma unidade fechada — implementar, testar, só then avançar pra próxima. Não pular specs.

## Sinalização

Este é um projeto novo dentro do portfólio do Felipe (ecossistemas AURA e
Sistemas Locais já existentes) — não misturar contexto, dependências ou
credenciais de outros projetos (Report!/Jarvis, Agenda) a menos que
explicitamente reaproveitado (ex: lógica de ElevenLabs TTS do Jarvis pode
servir de referência de implementação).
