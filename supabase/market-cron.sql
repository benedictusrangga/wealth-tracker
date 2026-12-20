-- Proyek Wealth Tracker. Sesuaikan kedua URL untuk deployment lain.
-- Aman dijalankan ulang. Jadwal baru selalu nonaktif hingga worker siap.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
do $setup$
declare jid bigint;
begin
if not exists(select from cron.job where jobname='wealth-market-refresh') then
  jid := cron.schedule('wealth-market-refresh','*/15 * * * *',$job$
    select net.http_post(url:=u.decrypted_secret,
      headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||s.decrypted_secret),
      body:='{}'::jsonb, timeout_milliseconds:=55000)
    from vault.decrypted_secrets u cross join vault.decrypted_secrets s
    where u.name='market_refresh_url' and s.name='market_cron_secret'
      and u.decrypted_secret='https://wealth-tracker-snowy.vercel.app/api/internal/market-refresh'
      and length(s.decrypted_secret)>=32;
  $job$);
  perform cron.alter_job(jid,active:=false);
end if;
if not exists(select from vault.secrets where name='market_refresh_url') then
  perform vault.create_secret('https://wealth-tracker-snowy.vercel.app/api/internal/market-refresh','market_refresh_url');
end if;
end $setup$;
commit;
select jobname,schedule,active,to_regclass('net._http_response') as network from cron.job where jobname='wealth-market-refresh';

-- Setelah Vault dan Vercel cocok dan endpoint POST terverifikasi, jalankan terpisah
-- select cron.alter_job(jobid,active:=true) from cron.job where jobname='wealth-market-refresh';
-- Untuk menjeda tanpa menghapus konfigurasi
-- select cron.alter_job(jobid,active:=false) from cron.job where jobname='wealth-market-refresh';
