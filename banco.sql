create table filme (
  id bigint generated always as identity primary key,
  titulo text not null,
  ator text,
  produtora text,
  quantidade integer not null default 1 check (quantidade >= 0),
  capa text,
  sinopse text,
  criado_em timestamptz not null default now()
);

alter table filme enable row level security;
drop policy if exists "ler filmes" on filme;
drop policy if exists "cadastrar filmes" on filme;
drop policy if exists "editar filmes" on filme;
drop policy if exists "excluir filmes" on filme;

create policy "ler filmes" on filme
  for select to authenticated using (true);

create policy "cadastrar filmes" on filme
  for insert to authenticated with check (true);

create policy "editar filmes" on filme
  for update to authenticated using (true) with check (true);

create policy "excluir filmes" on filme
  for delete to authenticated using (true);