-- Hosts can now answer "They can come in": reception sends the visitor through instead of the host coming down.

alter table public.guests drop constraint if exists guests_host_response_check;
alter table public.guests
  add constraint guests_host_response_check
  check (host_response in ('coming', 'come_in', 'delayed', 'unavailable'));

create or replace function public.submit_host_response(response_token uuid, response text, note text)
returns table(
  host_response text,
  host_response_note text,
  host_response_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  target public.guests%rowtype;
  clean_note text := nullif(btrim(coalesce(submit_host_response.note, '')), '');
begin
  if submit_host_response.response is null
    or submit_host_response.response not in ('coming', 'come_in', 'delayed', 'unavailable') then
    raise exception 'Choose whether you can meet your visitor.';
  end if;

  if clean_note is not null and char_length(clean_note) > 240 then
    raise exception 'Keep your note to 240 characters or fewer.';
  end if;

  select g.* into target
  from public.guests as g
  where g.host_response_token = submit_host_response.response_token;

  if target.id is null then
    raise exception 'This response link is not valid.';
  end if;

  if target.status <> 'checked_in' then
    raise exception 'This visit is no longer active, so a response is not needed.';
  end if;

  return query
    update public.guests as g
    set host_response = submit_host_response.response,
        host_response_note = clean_note,
        host_response_at = now()
    where g.id = target.id
    returning g.host_response, g.host_response_note, g.host_response_at;
end;
$$;
