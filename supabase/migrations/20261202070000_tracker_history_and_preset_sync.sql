begin;

alter table tracker.tracking_periods
  add column if not exists ended_before date,
  add column if not exists previous_period_id uuid;

create unique index if not exists tracking_periods_id_owner
  on tracker.tracking_periods (id, user_id);

create table if not exists tracker.tracking_period_entries (
  period_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  entry_time time not null,
  status text not null check (status in ('missed', 'skipped')),
  primary key (period_id, entry_date, entry_time),
  foreign key (period_id, user_id) references tracker.tracking_periods (id, user_id) on delete cascade
);

alter table tracker.tracking_period_entries enable row level security;
drop policy if exists owner_entries on tracker.tracking_period_entries;
create policy owner_entries on tracker.tracking_period_entries
  for all to authenticated using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and entry_date + entry_time <= (now() at time zone 'Africa/Johannesburg')
    and exists (
      select 1 from tracker.tracking_periods as period
      where period.id = period_id and entry_date >= period.start_date
        and (period.ended_before is null or entry_date < period.ended_before)
    )
  );
grant select, insert, update, delete on tracker.tracking_period_entries to authenticated;
grant all on tracker.tracking_period_entries to service_role;

create table if not exists tracker.measurement_presets (
  user_id uuid not null references auth.users(id) on delete cascade,
  preset_id text not null,
  preset jsonb,
  primary key (user_id, preset_id),
  check (preset is null or (jsonb_typeof(preset) = 'object' and (preset->>'id') is not distinct from preset_id))
);

alter table tracker.measurement_presets enable row level security;
drop policy if exists owner_presets on tracker.measurement_presets;
create policy owner_presets on tracker.measurement_presets
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update on tracker.measurement_presets to authenticated;
grant all on tracker.measurement_presets to service_role;

create or replace function tracker.revise_tracking_period(
  current_period_id uuid, new_period_id uuid, effective_date date,
  new_amount text, new_frequency text, new_duration integer
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  original tracker.tracking_periods%rowtype;
  owner_id uuid := auth.uid();
begin
  if owner_id is null or effective_date is distinct from (now() at time zone 'Africa/Johannesburg')::date
    or new_amount is null or length(btrim(new_amount)) not between 1 and 120
    or new_frequency is null or length(btrim(new_frequency)) not between 1 and 120
    or new_duration is null or new_duration not between 1 and 3650 then
    raise exception 'Enter a recorded amount, schedule and duration effective today.';
  end if;

  select * into original from tracker.tracking_periods
  where id = current_period_id and user_id = owner_id for update;
  if not found then raise exception 'Tracking period could not be found.'; end if;

  if exists (
    select 1 from tracker.tracking_periods
    where id = new_period_id and previous_period_id = current_period_id and user_id = owner_id
  ) then return; end if;

  if original.status = 'completed' or effective_date < original.start_date then
    raise exception 'This tracking period cannot be revised.';
  end if;
  update tracker.tracking_periods
  set status = 'completed', ended_before = effective_date
  where id = current_period_id and user_id = owner_id;

  insert into tracker.tracking_periods (
    id, user_id, peptide_id, peptide_name, recorded_amount, recorded_frequency,
    start_date, planned_duration_days, previous_period_id, status, reminder_enabled
  ) values (
    new_period_id, owner_id, original.peptide_id, original.peptide_name,
    btrim(new_amount), btrim(new_frequency), effective_date, new_duration,
    current_period_id, original.status, false
  );
end;
$$;
revoke all on function tracker.revise_tracking_period(uuid, uuid, date, text, text, integer) from public, anon;
grant execute on function tracker.revise_tracking_period(uuid, uuid, date, text, text, integer) to authenticated;

notify pgrst, 'reload schema';
commit;
