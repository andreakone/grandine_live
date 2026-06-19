-- Grandine Live — schema iniziale

-- Profili utente con stato Pro
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text,
  is_pro boolean default false,
  pro_purchase_token text,
  pro_order_id text,
  pro_activated_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Abilita RLS
alter table public.profiles enable row level security;

-- Policy: ogni utente vede solo il proprio profilo
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Crea profilo automaticamente alla registrazione
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Notifiche push
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  latitude numeric(9,6),
  longitude numeric(9,6),
  place_name text,
  active boolean default true,
  created_at timestamptz default now()
);

alter table public.push_subscriptions enable row level security;

create policy "Users manage own subscriptions"
  on public.push_subscriptions for all
  using (auth.uid() = user_id);

-- Service role può leggere tutte le sottoscrizioni (per invio notifiche cron)
create policy "Service role read all"
  on public.push_subscriptions for select
  to service_role using (true);
