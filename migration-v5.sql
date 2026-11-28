-- TT Mobile Manager V5 - migration. Chạy MỘT LẦN trong Supabase > SQL Editor (an toàn khi chạy lại).
alter table records add column if not exists seq bigint;
create sequence if not exists records_seq;
update records set seq=nextval('records_seq') where seq is null;
create index if not exists records_seq_idx on records(shop_id,seq);
create or replace function records_touch() returns trigger language plpgsql as $$
begin
  -- Không cho bản ghi cũ ghi đè bản mới; ghi trùng y hệt thì bỏ qua (chống vòng lặp đồng bộ và trùng giao dịch)
  if tg_op='UPDATE' and new.updated<=old.updated then return null; end if;
  new.seq:=nextval('records_seq'); return new;
end $$;
drop trigger if exists records_touch on records;
create trigger records_touch before insert or update on records for each row execute function records_touch();
