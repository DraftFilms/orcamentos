-- Cole tudo isto no Supabase: SQL Editor > New query > Run
create table if not exists orcamentos (
  id text primary key,
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);
create table if not exists catalogo (
  id text primary key,
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);
alter table orcamentos enable row level security;
alter table catalogo enable row level security;
-- só quem estiver logado (você e a Janaína) lê e escreve
drop policy if exists "logado orcamentos" on orcamentos;
drop policy if exists "logado catalogo" on catalogo;
create policy "logado orcamentos" on orcamentos for all to authenticated using (true) with check (true);
create policy "logado catalogo" on catalogo for all to authenticated using (true) with check (true);
