-- ============================================================
-- AJIA DOCUMENT EDITOR - COMPLETE DATABASE SETUP
-- Supabase / PostgreSQL
-- ============================================================

-- ============================================================
-- 1. CLEANUP
-- ============================================================

-- Drop triggers first
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists set_updated_at on public.documents;

-- Drop policies
drop policy if exists "Public profiles are viewable by everyone." on public.profiles;
drop policy if exists "Users can insert their own profile." on public.profiles;
drop policy if exists "Users can update own profile." on public.profiles;

drop policy if exists "Users can view their own documents." on public.documents;
drop policy if exists "Users can view documents shared with them." on public.documents;
drop policy if exists "Users can insert their own documents." on public.documents;
drop policy if exists "Users can update their own documents." on public.documents;
drop policy if exists "Users can update documents shared with them." on public.documents;
drop policy if exists "Users can delete their own documents." on public.documents;

drop policy if exists "Users can view shares for their documents." on public.document_shares;
drop policy if exists "Users can view shares that belong to them." on public.document_shares;
drop policy if exists "Users can insert shares for their own documents." on public.document_shares;
drop policy if exists "Users can delete shares for their own documents." on public.document_shares;

-- Drop tables
drop table if exists public.document_shares;
drop table if exists public.documents;
drop table if exists public.profiles;


-- ============================================================
-- 2. PROFILES TABLE
-- ============================================================

create table public.profiles (
  id uuid
    references auth.users(id)
    on delete cascade
    not null
    primary key,

  email text not null,

  name text,

  created_at timestamp with time zone
    default timezone('utc'::text, now())
    not null
);


-- ============================================================
-- 3. DOCUMENTS TABLE
-- ============================================================

create table public.documents (
  id uuid
    default gen_random_uuid()
    primary key,

  owner_id uuid
    references public.profiles(id)
    on delete cascade
    not null,

  title text
    not null
    default 'Untitled Document',

  content_json jsonb
    default '{}'::jsonb
    not null,

  created_at timestamp with time zone
    default timezone('utc'::text, now())
    not null,

  updated_at timestamp with time zone
    default timezone('utc'::text, now())
    not null
);


-- ============================================================
-- 4. DOCUMENT SHARES TABLE
-- ============================================================

create table public.document_shares (
  id uuid
    default gen_random_uuid()
    primary key,

  document_id uuid
    references public.documents(id)
    on delete cascade
    not null,

  shared_with_user_id uuid
    references public.profiles(id)
    on delete cascade
    not null,

  created_at timestamp with time zone
    default timezone('utc'::text, now())
    not null,

  unique(document_id, shared_with_user_id)
);


-- ============================================================
-- 5. ENABLE ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.document_shares enable row level security;


-- ============================================================
-- 6. PROFILE RLS POLICIES
-- ============================================================

-- Everyone authenticated can view profiles.
-- This is useful for selecting users when sharing a document.
create policy "Public profiles are viewable by everyone."
on public.profiles
for select
using (
  auth.uid() is not null
);


-- Users can create their own profile.
create policy "Users can insert their own profile."
on public.profiles
for insert
with check (
  auth.uid() = id
);


-- Users can update their own profile.
create policy "Users can update own profile."
on public.profiles
for update
using (
  auth.uid() = id
)
with check (
  auth.uid() = id
);


-- ============================================================
-- 7. SECURITY DEFINER HELPER FUNCTIONS
-- ============================================================

-- Check whether the current authenticated user owns a document.
--
-- SECURITY DEFINER is important here.
-- It prevents RLS recursion when document_shares policies
-- need to check the documents table.

create or replace function public.is_document_owner(
  doc_id uuid
)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.documents
    where documents.id = doc_id
      and documents.owner_id = auth.uid()
  );
$$;


-- Check whether the current authenticated user has access
-- to a document through document_shares.
--
-- SECURITY DEFINER prevents RLS recursion when documents
-- policies need to check document_shares.

create or replace function public.is_document_shared_with_user(
  doc_id uuid
)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.document_shares
    where document_shares.document_id = doc_id
      and document_shares.shared_with_user_id = auth.uid()
  );
$$;


-- ============================================================
-- 8. DOCUMENT RLS POLICIES
-- ============================================================

-- ------------------------------------------------------------
-- SELECT
-- ------------------------------------------------------------

-- Owners can view their own documents.
create policy "Owners can view their documents"
on public.documents
for select
using (
  auth.uid() = owner_id
);


-- Users can view documents shared with them.
create policy "Shared users can view documents"
on public.documents
for select
using (
  public.is_document_shared_with_user(id)
);


-- ------------------------------------------------------------
-- INSERT
-- ------------------------------------------------------------

-- Users can create documents only for themselves.
create policy "Users can create their own documents"
on public.documents
for insert
with check (
  auth.uid() = owner_id
);


-- ------------------------------------------------------------
-- UPDATE
-- ------------------------------------------------------------

-- Owners can update their documents.
create policy "Owners can update documents"
on public.documents
for update
using (
  auth.uid() = owner_id
)
with check (
  auth.uid() = owner_id
);


-- Shared users can edit documents shared with them.
create policy "Shared users can update documents"
on public.documents
for update
using (
  public.is_document_shared_with_user(id)
)
with check (
  public.is_document_shared_with_user(id)
);


-- ------------------------------------------------------------
-- DELETE
-- ------------------------------------------------------------

-- Only document owners can delete documents.
create policy "Owners can delete documents"
on public.documents
for delete
using (
  auth.uid() = owner_id
);


-- ============================================================
-- 9. DOCUMENT SHARING RLS POLICIES
-- ============================================================

-- ------------------------------------------------------------
-- SELECT
-- ------------------------------------------------------------

-- Document owners can see all shares for their documents.
create policy "Owners can view document shares"
on public.document_shares
for select
using (
  public.is_document_owner(document_id)
);


-- Shared users can see their own share records.
create policy "Users can view their own shares"
on public.document_shares
for select
using (
  auth.uid() = shared_with_user_id
);


-- ------------------------------------------------------------
-- INSERT
-- ------------------------------------------------------------

-- Only document owners can share their documents.
create policy "Owners can create document shares"
on public.document_shares
for insert
with check (
  public.is_document_owner(document_id)
);


-- ------------------------------------------------------------
-- DELETE
-- ------------------------------------------------------------

-- Only document owners can remove sharing access.
create policy "Owners can delete document shares"
on public.document_shares
for delete
using (
  public.is_document_owner(document_id)
);


-- ============================================================
-- 10. NEW USER PROFILE TRIGGER
-- ============================================================

-- Function automatically creates a profile when a user
-- signs up through Supabase Auth.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin

  insert into public.profiles (
    id,
    email,
    name
  )

  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'name'
  );

  return new;

end;
$$;


-- Create trigger.
create trigger on_auth_user_created
after insert on auth.users
for each row
execute procedure public.handle_new_user();


-- ============================================================
-- 11. UPDATED_AT TRIGGER
-- ============================================================

-- Automatically updates updated_at whenever a document changes.

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin

  new.updated_at = now();

  return new;

end;
$$;


-- Create updated_at trigger.
create trigger set_updated_at
before update on public.documents
for each row
execute procedure public.handle_updated_at();


-- ============================================================
-- 12. INDEXES
-- ============================================================

-- Speed up document queries by owner.
create index documents_owner_id_idx
on public.documents(owner_id);


-- Speed up document sharing lookups.
create index document_shares_document_id_idx
on public.document_shares(document_id);


-- Speed up queries for documents shared with a user.
create index document_shares_shared_with_user_id_idx
on public.document_shares(shared_with_user_id);


-- ============================================================
-- COMPLETE
-- ============================================================