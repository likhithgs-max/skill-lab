create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  title text not null check (char_length(title) between 1 and 100),
  type text not null check (type in ('lost', 'found')),
  category text not null,
  location text not null,
  occurred_at date not null,
  description text not null check (char_length(description) between 1 and 2000),
  image_url text,
  tags text[] not null default '{}',
  recovered boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists items_type_created_at_idx on public.items (type, created_at desc);
create index if not exists items_owner_id_idx on public.items (owner_id);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'items'
    ) then
    alter publication supabase_realtime add table public.items;
  end if;
end
$$;

alter table public.items enable row level security;
grant select on public.items to anon, authenticated;
grant insert, update, delete on public.items to authenticated;

drop policy if exists "Anyone can view item reports" on public.items;
create policy "Anyone can view item reports"
  on public.items for select
  using (true);

drop policy if exists "Authenticated students can report items" on public.items;
create policy "Authenticated students can report items"
  on public.items for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can update their own reports" on public.items;
create policy "Owners can update their own reports"
  on public.items for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can delete their own reports" on public.items;
create policy "Owners can delete their own reports"
  on public.items for delete to authenticated
  using ((select auth.uid()) = owner_id);

create table if not exists public.saved_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.saved_items enable row level security;
grant select, insert, delete on public.saved_items to authenticated;

drop policy if exists "Students can view their saved items" on public.saved_items;
create policy "Students can view their saved items"
  on public.saved_items for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can save items for themselves" on public.saved_items;
create policy "Students can save items for themselves"
  on public.saved_items for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can unsave their own items" on public.saved_items;
create policy "Students can unsave their own items"
  on public.saved_items for delete to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.item_claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  claimant_id uuid not null references auth.users(id) on delete cascade,
  claimant_email text not null,
  message text not null check (char_length(message) between 1 and 1000),
  created_at timestamptz not null default now(),
  unique (item_id, claimant_id)
);

create index if not exists item_claims_claimant_id_idx on public.item_claims (claimant_id);

alter table public.item_claims enable row level security;
grant select, insert on public.item_claims to authenticated;

drop policy if exists "Claimants and report owners can view claims" on public.item_claims;
create policy "Claimants and report owners can view claims"
  on public.item_claims for select to authenticated
  using (
    (select auth.uid()) = claimant_id
    or exists (
      select 1
      from public.items
      where items.id = item_claims.item_id
        and items.owner_id = (select auth.uid())
    )
  );

drop policy if exists "Students can claim another student's found item" on public.item_claims;
create policy "Students can claim another student's found item"
  on public.item_claims for insert to authenticated
  with check (
    (select auth.uid()) = claimant_id
    and exists (
      select 1
      from public.items
      where items.id = item_claims.item_id
        and items.owner_id is not null
        and items.owner_id <> (select auth.uid())
        and items.type = 'found'
        and not items.recovered
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-images', 'item-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can view item photos" on storage.objects;
create policy "Anyone can view item photos"
  on storage.objects for select
  using (bucket_id = 'item-images');

drop policy if exists "Students can upload their own item photos" on storage.objects;
create policy "Students can upload their own item photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Students can update their own item photos" on storage.objects;
create policy "Students can update their own item photos"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Students can delete their own item photos" on storage.objects;
create policy "Students can delete their own item photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
