# Cuti — ROADMAP.md (build em loop)

Cada spec abaixo é uma unidade fechada: o Claude Code implementa, roda
smoke test, e só avança pra próxima quando o critério de "pronto" for
verificável por você (ou pelo seu amigo, nas specs marcadas). Não pular
etapas — cada uma depende da anterior estar realmente funcional.

---

### Spec 00 — Fundação
**Objetivo**: projeto rodando, vazio, mas real.
- Repositório + branch `dev`
- Supabase project criado, `SCHEMA.md` aplicado via migration
- React + Vite + PWA shell (manifest, ícone, service worker básico)
- Auth por e-mail/senha funcionando (criação de conta = `accounts`)
- Deploy acessível por link (Vercel/Netlify)
- **Pronto quando**: você acessa o link no iPhone, cria conta, consegue "Adicionar à Tela de Início"

### Spec 01 — Nascimento do bichinho
**Objetivo**: mecânica de origem funcionando.
- Sorteio de 3 candidatos da espécie Mamíferos (nunca dois da mesma raridade repetida sem sentido — seguir regras do GDD)
- Exibição de silhueta + som antes da escolha (placeholder de asset é aceitável nesta spec — arte final não é bloqueio)
- Escolha trava (sem re-roll), grava em `pets` com genoma inicial baseado em `base_traits` da espécie
- **Pronto quando**: você cria uma conta nova e nasce um bichinho persistido no banco, estágio `incubacao`

### Spec 02 — Cuidados e decaimento
**Objetivo**: loop de status vivo.
- `pet_stats` decaindo via Edge Function agendada (pg_cron)
- Botões de ação (alimentar, brincar, limpar, descansar) atualizando stats
- UI simples com barras de fome/humor/energia/higiene
- **Pronto quando**: você fecha o app, volta horas depois, e os status caíram sozinhos — e as ações restauram visivelmente

### Spec 03 — Ciclo de vida
**Objetivo**: estágios reais.
- Regra de progresão incubação → infância → adolescência → adulto → idoso (por tempo e/ou bond_score — definir critério simples no código e documentar)
- Comportamento textual muda por estágio (tom da IA ainda que a Spec 04 não exista — pode ser resposta com template por enquanto)
- **Pronto quando**: você consegue (acelerando tempo em ambiente de teste) ver o bichinho evoluir de estágio e a aparência/texto mudar

### Spec 04 — Conversa por texto com IA
**Objetivo**: personalidade via Claude API.
- Prompt dinâmico injetando `genome`, `stage` e últimas mensagens de `conversations`
- Interface de chat simples
- **Pronto quando**: respostas do bichinho variam de forma perceptível entre um bichinho com genoma "carinho alto" e outro com "teimosia alta"

### Spec 05 — Voz (STT + TTS)
**Objetivo**: conversa falada real, funcionando no Safari/iOS.
- Gravação de áudio via `getUserMedia` (funciona em PWA no iPhone)
- Envio pro ElevenLabs Scribe v2 (STT) → texto → Claude → resposta
- Resposta convertida em áudio via ElevenLabs TTS (`eleven_turbo_v2_5`) e tocada no navegador
- **Pronto quando**: você fala no iPhone, vê a transcrição, e ouve a resposta falada — sem app nativo, só PWA

### Spec 06 — Memória (RAG)
**Objetivo**: o bichinho lembra de verdade.
- Geração de `memories` a partir de trechos relevantes de `conversations` (heurística simples de importância é aceitável nesta fase)
- Busca por similaridade (`pgvector`) injetando memórias relevantes no prompt
- **Pronto quando**: você conta um fato específico num dia, volta depois de um tempo, e o bichinho referencia esse fato sem você repetir

### Spec 07 — Vínculo (bond score)
**Objetivo**: consistência de cuidado vira personalidade.
- Cálculo de `bond_score` a partir de frequência + consistência de cuidado
- `bond_score` influenciando visivelmente o `genome` ao longo do tempo
- **Pronto quando**: dois bichinhos cuidados de formas diferentes (um consistente, um esporádico) mostram personalidades perceptivelmente diferentes

### Spec 08 — Encontro social (sala/QR)
**Objetivo**: mecânica social sem depender de BLE.
- Criação de `encounter_rooms`, código exibido como QR
- Segundo dono escaneia/digita o código, os dois bichinhos "se encontram"
- Gera uma `memory` compartilhada nos dois bichinhos
- **Pronto quando**: você e seu amigo, em aparelhos diferentes, conseguem fazer os bichinhos se encontrarem e depois ambos os bichinhos "lembram" do encontro

### Spec 09 — Polish de teste fechado
**Objetivo**: pronto pra validação real com você e seu amigo.
- Revisão de UX das telas principais (ainda sem precisar de arte final)
- Tratamento de erros básico (rede caindo, mic sem permissão, etc.)
- Link de convite simples pro amigo entrar sem fricção
- **Pronto quando**: você consegue mandar o link pro seu amigo sem explicar nada por fora, e ele consegue criar o bichinho dele sozinho

---

## Fora deste roadmap (não iniciar sem sinal explícito)

Loja/cosméticos, reprodução entre bichinhos, biometria de voz real, BLE
nativo, companion de relógio, outras espécies/classes, perda permanente.
Tudo isso é fase 2 — só entra depois que o loop acima validar com vocês
dois.
