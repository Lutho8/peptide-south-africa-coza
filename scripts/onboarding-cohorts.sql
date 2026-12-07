-- Run with a trusted database operator on the production tracker project.
-- Attribution windows start at account confirmation. Only completed windows count.
-- A first save is a Daily Log row still present when this report runs.
with cohorts as (
  select
    id,
    confirmed_at,
    date_trunc('week', confirmed_at at time zone 'Africa/Johannesburg')::date as signup_week
  from auth.users
  where confirmed_at >= now() - interval '56 days'
    and coalesce(is_anonymous, false) = false
), outcomes as (
  select
    c.signup_week,
    c.confirmed_at,
    exists (
      select 1 from tracker.daily_doses d
      where d.user_id = c.id
        and d.created_at >= c.confirmed_at
        and d.created_at < c.confirmed_at + interval '24 hours'
    ) as saved_within_24h,
    exists (
      select 1 from tracker.journey_events e
      where e.user_id = c.id
        and e.event_name = 'dashboard_viewed'
        and e.created_at >= c.confirmed_at + interval '7 days'
        and e.created_at < c.confirmed_at + interval '8 days'
    ) as returned_day_7
  from cohorts c
)
select
  signup_week,
  count(*) as confirmed_accounts,
  count(*) filter (where confirmed_at <= now() - interval '24 hours') as eligible_24h,
  count(*) filter (
    where confirmed_at <= now() - interval '24 hours' and saved_within_24h
  ) as first_saves_24h,
  count(*) filter (where confirmed_at <= now() - interval '8 days') as eligible_day_7,
  count(*) filter (
    where confirmed_at <= now() - interval '8 days' and returned_day_7
  ) as dashboard_returns_day_7
from outcomes
group by signup_week
order by signup_week;
