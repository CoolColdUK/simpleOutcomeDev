-- Match rules live on their own rows, each pointing at the category they assign.

create table public.fp_filter (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.pod (id) on delete cascade,
  category_id uuid not null references public.fp_category (id) on delete cascade,
  rule text not null,
  sort_order integer not null default 0,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint fp_filter_rule_not_blank check (char_length(trim(rule)) > 0)
);

comment on table public.fp_filter is 'auto-assign rule; a match assigns the transaction to category_id. Several rules for one category are OR.';
comment on column public.fp_filter.rule is 'same shape as the old category filter string, e.g. DESCRIPTION=netflix,AMOUNT=-10.';

create index fp_filter_pod_sort_idx on public.fp_filter (pod_id, sort_order, created_at);
create index fp_filter_category_id_idx on public.fp_filter (category_id);

create function app_private.fp_filter_enforce_invariants()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_pod uuid;
  v_is_group boolean;
begin
  if tg_op = 'UPDATE' and new.pod_id is distinct from old.pod_id then
    raise exception 'pod_id is immutable';
  end if;
  select c.pod_id, c.is_group into v_pod, v_is_group
  from public.fp_category c
  where c.id = new.category_id;
  if v_pod is null or v_pod is distinct from new.pod_id then
    raise exception 'category must belong to the same pod';
  end if;
  if v_is_group is true then
    raise exception 'filters cannot target a group category';
  end if;
  return new;
end;
$$;

create trigger fp_filter_enforce_invariants
  before insert or update on public.fp_filter
  for each row execute function app_private.fp_filter_enforce_invariants();

create trigger fp_filter_set_updated_at
  before update on public.fp_filter
  for each row execute function extensions.moddatetime('updated_at');

create function app_private.fp_category_clear_group_filters()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.fp_filter where category_id = new.id;
  return new;
end;
$$;

revoke all on function app_private.fp_category_clear_group_filters() from public, anon, authenticated;

create trigger fp_category_clear_group_filters
  after insert or update of is_group on public.fp_category
  for each row
  when (new.is_group)
  execute function app_private.fp_category_clear_group_filters();

-- Copy existing category.filters (rule strings, and the older object shape) into rows.
do $$
declare
  cat record;
  elem jsonb;
  elem_row record;
  ord integer;
  descriptions text[];
  recipients text[];
  amount_text text;
  description_text text;
  recipient_text text;
  parts text[];
  rule text;
begin
  for cat in
    select id, pod_id, filters
    from public.fp_category
    where jsonb_typeof(filters) = 'array' and jsonb_array_length(filters) > 0
  loop
    ord := 0;
    for elem_row in
      select value as elem from jsonb_array_elements(cat.filters)
    loop
      elem := elem_row.elem;
      if jsonb_typeof(elem) = 'string' then
        rule := btrim(elem #>> '{}');
        if rule <> '' then
          insert into public.fp_filter (pod_id, category_id, rule, sort_order)
          values (cat.pod_id, cat.id, rule, ord);
          ord := ord + 1;
        end if;
      elsif jsonb_typeof(elem) = 'object' then
        descriptions := array[]::text[];
        if jsonb_typeof(elem -> 'descriptionContains') = 'string'
          and btrim(elem ->> 'descriptionContains') <> '' then
          descriptions := array[btrim(elem ->> 'descriptionContains')];
        elsif jsonb_typeof(elem -> 'descriptionContains') = 'array' then
          select coalesce(array_agg(btrim(value)), array[]::text[])
            into descriptions
          from jsonb_array_elements_text(elem -> 'descriptionContains') as value
          where btrim(value) <> '';
        end if;
        recipients := array[]::text[];
        if jsonb_typeof(elem -> 'recipientContains') = 'string'
          and btrim(elem ->> 'recipientContains') <> '' then
          recipients := array[btrim(elem ->> 'recipientContains')];
        elsif jsonb_typeof(elem -> 'recipientContains') = 'array' then
          select coalesce(array_agg(btrim(value)), array[]::text[])
            into recipients
          from jsonb_array_elements_text(elem -> 'recipientContains') as value
          where btrim(value) <> '';
        end if;
        amount_text := null;
        if jsonb_typeof(elem -> 'amount') = 'number' then
          amount_text := elem ->> 'amount';
        end if;
        if coalesce(cardinality(descriptions), 0) = 0 then
          descriptions := array[null]::text[];
        end if;
        if coalesce(cardinality(recipients), 0) = 0 then
          recipients := array[null]::text[];
        end if;
        foreach description_text in array descriptions loop
          foreach recipient_text in array recipients loop
            parts := array[]::text[];
            if description_text is not null and description_text <> '' then
              parts := parts || ('DESCRIPTION=' || description_text);
            end if;
            if recipient_text is not null and recipient_text <> '' then
              parts := parts || ('RECIPIENT=' || recipient_text);
            end if;
            if amount_text is not null then
              parts := parts || ('AMOUNT=' || amount_text);
            end if;
            if coalesce(cardinality(parts), 0) > 0 then
              insert into public.fp_filter (pod_id, category_id, rule, sort_order)
              values (cat.pod_id, cat.id, array_to_string(parts, ','), ord);
              ord := ord + 1;
            end if;
          end loop;
        end loop;
      end if;
    end loop;
  end loop;
end $$;

alter table public.fp_category drop constraint fp_category_group_shape_check;

alter table public.fp_category
  add constraint fp_category_group_shape_check check (
    (
      is_group = false
    )
    or (
      is_group = true
      and parent_id is null
      and budget_amount is null
      and budget_period is null
    )
  );

alter table public.fp_category drop column filters;

alter table public.fp_filter enable row level security;

create policy fp_filter_select on public.fp_filter
  for select to authenticated
  using (app_private.fp_can(pod_id, 'transaction', 'read'));
create policy fp_filter_insert on public.fp_filter
  for insert to authenticated
  with check (app_private.fp_can(pod_id, 'category', 'create'));
create policy fp_filter_update on public.fp_filter
  for update to authenticated
  using (app_private.fp_can(pod_id, 'category', 'update'))
  with check (app_private.fp_can(pod_id, 'category', 'update'));
create policy fp_filter_delete on public.fp_filter
  for delete to authenticated
  using (app_private.fp_can(pod_id, 'category', 'update'));
create policy fp_filter_anon_select on public.fp_filter for select to anon using (false);
create policy fp_filter_anon_insert on public.fp_filter for insert to anon with check (false);
create policy fp_filter_anon_update on public.fp_filter for update to anon using (false);
create policy fp_filter_anon_delete on public.fp_filter for delete to anon using (false);

grant select, insert, update, delete on public.fp_filter to authenticated;
grant all on table public.fp_filter to service_role;
revoke all on public.fp_filter from anon, public;
