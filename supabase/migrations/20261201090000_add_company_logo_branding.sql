-- Per-company branding: each company can upload its own logo, and the public check-in, visit and
-- host-answer pages show that company's logo (or its name) instead of a fixed TGM logo.

alter table public.workspaces
  add column if not exists logo_url text
    check (logo_url is null or (char_length(logo_url) <= 500 and logo_url ~ '^https://'));

-- Public bucket: logos are shown to anonymous visitors. SVG is excluded because it can carry script.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-logos', 'company-logos', true, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- A company admin may only write inside the folder named after their own account (= their workspace key).
drop policy if exists "Company admins manage their own logo" on storage.objects;
create policy "Company admins manage their own logo"
  on storage.objects for all to authenticated
  using (
    bucket_id = 'company-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (select 1 from public.workspaces as w where w.owner_id = auth.uid())
  )
  with check (
    bucket_id = 'company-logos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (select 1 from public.workspaces as w where w.owner_id = auth.uid())
  );

-- The three public lookups gain the logo. Their return types change, so they are recreated.
drop function if exists public.get_reception_company_by_qr(uuid);
create function public.get_reception_company_by_qr(reception_token uuid)
returns table(company_name text, logo_url text)
language sql
security definer
set search_path = ''
as $$
  select w.company_name, w.logo_url
  from public.workspaces as w
  where w.reception_token = $1
  limit 1;
$$;

drop function if exists public.get_visit_status(uuid);
create function public.get_visit_status(visit_token uuid)
returns table(
  name text,
  company text,
  host_name text,
  status text,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  company_name text,
  logo_url text
)
language sql
security definer
set search_path = ''
stable
as $$
  select g.name, g.company, g.host_name, g.status, g.checked_in_at, g.checked_out_at, w.company_name, w.logo_url
  from public.guests as g
  join public.workspaces as w on w.owner_id = g.owner_id
  where g.visit_token = $1;
$$;

drop function if exists public.get_host_response_visit(uuid);
create function public.get_host_response_visit(response_token uuid)
returns table(
  visitor_name text,
  visitor_company text,
  purpose text,
  host_name text,
  company_name text,
  status text,
  checked_in_at timestamptz,
  host_response text,
  host_response_note text,
  host_response_at timestamptz,
  company_logo_url text
)
language sql
security definer
set search_path = ''
as $$
  select g.name, g.company, g.purpose, g.host_name, w.company_name, g.status, g.checked_in_at,
    g.host_response, g.host_response_note, g.host_response_at, w.logo_url
  from public.guests as g
  join public.workspaces as w on w.owner_id = g.owner_id
  where g.host_response_token = $1;
$$;

revoke all on function public.get_reception_company_by_qr(uuid) from public;
revoke all on function public.get_visit_status(uuid) from public;
revoke all on function public.get_host_response_visit(uuid) from public;
grant execute on function public.get_reception_company_by_qr(uuid) to anon, authenticated, service_role;
grant execute on function public.get_visit_status(uuid) to anon, authenticated, service_role;
grant execute on function public.get_host_response_visit(uuid) to anon, authenticated, service_role;
