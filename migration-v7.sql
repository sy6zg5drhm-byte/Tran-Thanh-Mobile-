-- Run after migration-v5.sql. All devices must upgrade together.
begin;
create table if not exists public.tt_batches(shop_id uuid references public.shops(id), id uuid, actor uuid, primary key(shop_id,id));
alter table public.tt_batches enable row level security;
create or replace function public.tt_commit(batch_id uuid, rows jsonb) returns void language plpgsql security definer set search_path=public as $$
declare sh uuid; who text; own boolean; r jsonb; p text; balance numeric; change numeric; olddata jsonb; d jsonb; k text;
begin
 select shop_id,name,role='owner' into sh,who,own from members where user_id=auth.uid() limit 1;
 if sh is null then raise exception 'No shop membership'; end if;
 perform pg_advisory_xact_lock(hashtextextended(sh::text,0));
 if exists(select 1 from tt_batches where shop_id=sh and id=batch_id) then return; end if;
 if jsonb_typeof(rows)<>'array' or jsonb_array_length(rows)=0 then raise exception 'Invalid batch'; end if;
 for r in select value from jsonb_array_elements(rows) loop
 k:=r->>'store'; d:=r->'data';
 if k not in ('products','purchases','sales','ledger','journal','repairs','days') or r->>'id' is distinct from d->>'id' then raise exception 'Invalid record'; end if;
 if not own and k in ('days','purchases') then raise exception 'Owner required'; end if;
 if k='sales' and exists(select 1 from records where shop_id=sh and store=k and id=r->>'id') and exists(select 1 from jsonb_array_elements(rows) x where x->>'store'='ledger' and x->'data'->>'type'='Bán hàng') then raise exception 'Duplicate sale'; end if;
 if k='ledger' and exists(select 1 from records where shop_id=sh and store=k and id=r->>'id') then raise exception 'Duplicate ledger'; end if;
 if k='ledger' and not own and (d->>'delta')::numeric>0 and d->>'type' not in ('Hoàn hàng','Khôi phục hàng lỗi') then raise exception 'Owner required for stock intake'; end if;
 end loop;
 for p,change in select value->'data'->>'pid',sum((value->'data'->>'delta')::numeric) from jsonb_array_elements(rows) where value->>'store'='ledger' group by 1 loop
 select coalesce(sum((data->>'delta')::numeric),0) into balance from records where shop_id=sh and store='ledger' and data->>'pid'=p;
 if balance+change<0 then raise exception 'Stock conflict: % (available %, change %)',p,balance,change; end if;
 end loop;
 for r in select value from jsonb_array_elements(rows) loop
 k:=r->>'store'; d:=r->'data';
 if k='products' and exists(select 1 from jsonb_array_elements(rows) x where x->>'store'='ledger' and x->'data'->>'type'='Bán hàng') then continue; end if;
 d:=jsonb_set(d,'{uby}',to_jsonb(coalesce(who,auth.uid()::text)));
 if k='sales' and not exists(select 1 from records where shop_id=sh and store=k and id=r->>'id') then d:=jsonb_set(d,'{seller}',to_jsonb(coalesce(who,auth.uid()::text))); end if;
 insert into records(shop_id,store,id,data,updated) values(sh,k,r->>'id',d,(extract(epoch from clock_timestamp())*1000)::bigint)
 on conflict(shop_id,store,id) do update set data=excluded.data,updated=greatest(records.updated+1,excluded.updated);
 end loop;
 insert into tt_batches values(sh,batch_id,auth.uid());
end $$;
revoke all on function public.tt_commit(uuid,jsonb) from public;
grant execute on function public.tt_commit(uuid,jsonb) to authenticated;
-- Prevent old clients from bypassing the stock check.
drop policy if exists r_ins on public.records;
drop policy if exists r_upd on public.records;
commit;
