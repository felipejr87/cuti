# Cuti — SCHEMA.md (MVP)

Modelo de dados Supabase (Postgres) para o escopo travado do MVP. Extensão
`pgvector` habilitada para a tabela de memórias.

## accounts

Conta do dono. Adultos e crianças diferenciados por `is_adult` — perfis
infantis vinculados a um adulto responsável (`parent_account_id`), sem
biometria própria (regra LGPD do GDD, mantida no modelo mesmo não sendo
usada nesta fase).

```sql
create table accounts (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  display_name text not null,
  is_adult boolean not null default true,
  parent_account_id uuid references accounts(id),
  created_at timestamptz not null default now()
);
```

## species

Catálogo de espécies disponíveis no sorteio. MVP = só classe Mamíferos.

```sql
create table species (
  id uuid primary key default gen_random_uuid(),
  class text not null,           -- 'mamiferos' (única classe no MVP)
  name text not null,             -- 'Nubo', 'Tarsi', 'Ossi'
  rarity text not null,           -- 'comum' | 'raro' | 'epico'
  base_traits jsonb not null      -- traços base do genoma antes de mutação
);
```

## pets

O bichinho em si. `genome` é o vetor de traços comportamentais (sociabilidade,
teimosia, carinho, energia — ver GDD seção 5.3), moldado por cuidado real ao
longo do tempo, não fixo desde a criação.

```sql
create table pets (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null references accounts(id),
  species_id uuid not null references species(id),
  name text not null,
  stage text not null default 'incubacao',
    -- 'incubacao' | 'infancia' | 'adolescencia' | 'adulto' | 'idoso'
  genome jsonb not null,          -- { sociabilidade, teimosia, carinho, energia, ... }
  bond_score numeric not null default 0,  -- score de vínculo (seção 5.7 do GDD)
  hatched_at timestamptz,
  created_at timestamptz not null default now()
);
```

## pet_stats

Status vitais, atualizados por ação do jogador e decaídos por Edge Function
agendada (pg_cron). Separado de `pets` pra permitir updates de alta
frequência sem tocar na linha principal do bichinho.

```sql
create table pet_stats (
  pet_id uuid primary key references pets(id) on delete cascade,
  fome integer not null default 80 check (fome between 0 and 100),
  humor integer not null default 80 check (humor between 0 and 100),
  energia integer not null default 80 check (energia between 0 and 100),
  higiene integer not null default 80 check (higiene between 0 and 100),
  updated_at timestamptz not null default now()
);
```

Nota: sem coluna de "vida"/óbito no MVP — negligência extrema apenas
mantém humor/energia no piso (0), refletido no comportamento da IA, sem
estado de perda permanente. Estrutura já suporta adicionar isso depois
sem migração destrutiva.

## conversations

Log bruto de mensagens (texto e voz transcrita), usado tanto para exibir o
histórico quanto como fonte para gerar memórias.

```sql
create table conversations (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references pets(id) on delete cascade,
  account_id uuid not null references accounts(id),
  role text not null,             -- 'owner' | 'pet'
  content text not null,
  input_mode text not null default 'text', -- 'text' | 'voice'
  created_at timestamptz not null default now()
);
```

## memories

Memória vetorial por bichinho, usada no RAG (seção 5.2 do GDD). Gerada a
partir de `conversations` relevantes, não de todo o histórico bruto.

```sql
create extension if not exists vector;

create table memories (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references pets(id) on delete cascade,
  account_id uuid not null references accounts(id),
  content text not null,           -- resumo do fato/evento memorável
  embedding vector(1536) not null,
  importance integer not null default 1,  -- pondera recuperação no RAG
  created_at timestamptz not null default now()
);
```

## encounter_rooms

Simulação de encontro social via código de sala/QR (BLE real fica pra fase
2 — não roda em Safari/iOS).

```sql
create table encounter_rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,       -- código curto exibido como QR
  created_by_account_id uuid not null references accounts(id),
  pet_id_a uuid not null references pets(id),
  pet_id_b uuid references pets(id),  -- preenchido quando o segundo entra
  status text not null default 'aberta', -- 'aberta' | 'concluida' | 'expirada'
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '15 minutes')
);
```

## RLS (Row Level Security) — regras essenciais

- `accounts`: usuário só lê/edita a própria linha; conta adulta pode ler
  linhas de contas infantis vinculadas (`parent_account_id`)
- `pets`: dono só lê/edita seus próprios bichinhos
- `pet_stats`, `conversations`, `memories`: acesso via join com `pets.owner_account_id = auth.uid()`
- `encounter_rooms`: leitura permitida a quem criou ou entrou com o código; escrita restrita ao dono de cada `pet_id`

## Fora do schema do MVP (referência futura, não implementar agora)

- Tabelas de `shop_items` / `pet_inventory` (loja cosmética — fase 2)
- Coluna de biometria de voz / perfil de locutor
- Tabela de reprodução/herança genômica entre pais
- Suporte a múltiplas espécies fora de Mamíferos
