-- Cache server-only. Kunci pencarian memetakan simbol penyedia ke instrumen lengkap.
create table public.market_prices (
  lookup text not null,
  asset_class text not null,
  venue text not null,
  provider text not null,
  provider_id text not null,
  currency text not null,
  price numeric check (price > 0),
  rates jsonb,
  market_at timestamptz,
  fetched_at timestamptz not null default now(),
  fresh_until timestamptz not null,
  primary key (asset_class, venue, provider, provider_id, currency),
  check ((price is null) <> (rates is null))
);
create index market_lookup on public.market_prices(lookup, fetched_at desc);

create table public.market_articles (
  id text primary key,
  url text not null,
  title text not null,
  publisher text not null,
  published_at timestamptz not null,
  version text not null
);
create table public.market_topics (
  topic text not null,
  article text references public.market_articles(id) on delete cascade,
  primary key(topic, article)
);
create index market_article_topic on public.market_topics(article);
create table public.market_analysis (
  article text not null references public.market_articles(id) on delete cascade,
  version text not null,
  config text not null,
  category text not null,
  summary text not null,
  primary key(article, version, config)
);

-- Reservasi AI berupa hash tetap disimpan setelah isi berita kedaluwarsa.
create table public.market_jobs (
  kind text not null,
  resource text not null,
  slot text not null,
  attempts int not null,
  retry_at timestamptz not null,
  completed boolean not null default false,
  primary key(kind, resource)
);
create table public.market_budget (
  day date not null,
  kind text not null,
  used int not null,
  primary key(day,kind)
);

create function public.market_targets()
returns table(asset_class text, symbol text, automatic boolean)
language sql security definer stable set search_path = '' as $$
  select h.asset_class, case when h.asset_class='gold' then 'XAU' else h.symbol end,
         bool_or(h.price_mode='auto')
  from public.holdings h
  where (select sum(case when t.side='buy' then t.quantity else -t.quantity end)
         from public.asset_transactions t where t.user_id=h.user_id and t.holding_id=h.id) > 0
  group by 1,2 order by 1,2
$$;

-- Satu transaksi untuk anggaran, lease dan batas percobaan semua worker.
create function public.market_claim(bucket text, candidates jsonb)
returns setof text language plpgsql set search_path = '' as $$
declare
  d date := (now() at time zone 'UTC')::date;
  cap int := case bucket when 'ai' then 12 when 'news' then 160 when 'price' then 240 when 'fx' then 3 end;
  batch int := case bucket when 'ai' then 2 when 'news' then 3 else 6 end;
  taken int;
  item jsonb;
  claimed text;
begin
  if cap is null then raise exception 'invalid bucket'; end if;
  insert into public.market_budget values(d,bucket,0) on conflict do nothing;
  select used into taken from public.market_budget where day=d and kind=bucket for update;
  for item in select * from jsonb_array_elements(candidates) loop
    exit when taken >= cap or batch <= 0;
    insert into public.market_jobs as j(kind,resource,slot,attempts,retry_at)
    values(bucket,item->>'key',item->>'slot',1,now()+interval '30 minutes')
    on conflict(kind,resource) do update set
      slot=excluded.slot, completed=false,
      attempts=case when j.slot=excluded.slot then j.attempts+1 else 1 end,
      retry_at=now()+case when j.slot=excluded.slot then interval '2 hours' else interval '30 minutes' end
    where bucket <> 'ai' and
      ((j.slot < excluded.slot and (j.completed or j.retry_at <= now()))
       or (j.slot=excluded.slot and not j.completed and j.retry_at <= now() and j.attempts < 3))
    returning resource into claimed;
    if found then
      taken := taken+1;
      batch := batch-1;
      return next claimed;
    end if;
  end loop;
  update public.market_budget set used=taken where day=d and kind=bucket;
end $$;

create function public.market_pending(model_config text) returns setof public.market_articles
language sql stable set search_path = '' as $$
  select a.* from public.market_articles a
  where a.published_at >= now()-interval '7 days'
    and not exists (select from public.market_jobs j where j.kind='ai'
      and j.resource=a.id||':'||a.version||':'||model_config)
  order by a.published_at desc limit 10
$$;

create function public.market_cleanup() returns void language sql set search_path = '' as $$
  delete from public.market_articles where published_at < now()-interval '14 days';
  delete from public.market_prices where fetched_at < now()-interval '90 days';
  delete from public.market_jobs where kind <> 'ai' and retry_at < now()-interval '30 days';
  delete from public.market_budget where day < current_date-30;
$$;

create function public.market_feed(topics text[], model_config text)
returns table(topic text, title text, url text, publisher text, published_at timestamptz, category text, summary text)
language sql stable set search_path = '' as $$
  select q.topic,q.title,q.url,q.publisher,q.published_at, a.category,a.summary from unnest(topics) as k
  cross join lateral (
    select t.topic,b.title,b.url,b.publisher,b.published_at,b.id,b.version
    from public.market_topics t join public.market_articles b on b.id=t.article
    where t.topic=k and b.published_at >= now()-interval '7 days'
    order by b.published_at desc limit 5
  ) q left join public.market_analysis a on a.article=q.id and a.version=q.version and a.config=model_config
  order by q.published_at desc
$$;

-- Gangguan sumber tidak boleh memundurkan harga.
create function public.market_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(new.market_at,new.fetched_at) < coalesce(old.market_at,old.fetched_at) then return null; end if;
  return new;
end $$;
create trigger market_guard before update on public.market_prices for each row execute function public.market_guard();

do $$
declare t text;
begin
  foreach t in array array['market_prices','market_articles','market_topics','market_analysis','market_jobs','market_budget'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant select,insert,update,delete on public.%I to service_role',t);
  end loop;
  foreach t in array array['market_targets()','market_claim(text,jsonb)','market_pending(text)','market_cleanup()','market_feed(text[],text)'] loop
    execute 'revoke all on function public.'||t||' from public,anon,authenticated';
    execute 'grant execute on function public.'||t||' to service_role';
  end loop;
end $$;
