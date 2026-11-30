-- =====================================================================
-- Saborya CRM — 0009 · Despertador mais forte
-- Grava (escrita real) um registro de batimento a cada chamada, para o
-- plano gratuito do Supabase reconhecer atividade e não pausar o projeto.
-- =====================================================================

create table if not exists public.keepalive_heartbeat (
  id integer primary key default 1 check (id = 1),
  last_ping_at timestamptz not null default now(),
  pings bigint not null default 0
);
alter table public.keepalive_heartbeat enable row level security;
revoke all on public.keepalive_heartbeat from anon, authenticated;

create or replace function public.keepalive()
returns timestamptz
language plpgsql volatile security definer set search_path = ''
as $$
declare v timestamptz;
begin
  insert into public.keepalive_heartbeat (id, last_ping_at, pings)
  values (1, now(), 1)
  on conflict (id) do update
    set last_ping_at = now(), pings = public.keepalive_heartbeat.pings + 1
  returning last_ping_at into v;
  return v;
end $$;

revoke execute on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated, service_role;
