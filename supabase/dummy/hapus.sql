-- Menghapus data contoh milik "rangga", termasuk semua transaksi pada rekening contoh dan seluruh riwayat tren.
do $$
declare u uuid; n int; acc uuid[]; hold uuid[];
begin
  select count(*) into n from auth.users a left join public.profiles p on p.user_id = a.id
    where p.display_name ilike 'rangga%' or a.email ilike 'rangga%';
  if n <> 1 then raise exception 'Ditemukan % pengguna rangga, seharusnya 1. Tidak ada yang diubah.', n; end if;
  select a.id into u from auth.users a left join public.profiles p on p.user_id = a.id
    where p.display_name ilike 'rangga%' or a.email ilike 'rangga%';
  acc := array(select md5('dummy-' || k || u)::uuid from unnest(array['bca','cash','gopay','visa','usd']) k);
  hold := array(select md5('dummy-' || k || u)::uuid from unnest(array['BBCAstock_id','TLKMstock_id','AAPLstock_global','BTCcrypto','ETHcrypto','XAUgold','USDforex']) k);
  delete from public.goals where user_id = u and id in (select md5('dummy-goal-' || k || u)::uuid from unnest(array['rumah','nikah','pensiun']) k);
  delete from public.liabilities where user_id = u and id in (md5('dummy-loan' || u)::uuid, md5('dummy-pay' || u)::uuid);
  delete from public.holdings where user_id = u and id = any (hold);
  delete from public.transactions where user_id = u and (account_id = any (acc) or to_account_id = any (acc));
  delete from public.accounts where user_id = u and id = any (acc);
  delete from public.net_worth_snapshots where user_id = u;
end $$;
