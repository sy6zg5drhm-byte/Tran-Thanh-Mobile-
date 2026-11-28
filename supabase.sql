-- TT Mobile Manager V4 - dán toàn bộ file này vào Supabase > SQL Editor > Run
create table if not exists shops(id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz default now());
create table if not exists members(user_id uuid references auth.users on delete cascade, shop_id uuid references shops on delete cascade, role text not null check(role in('owner','staff')), name text, primary key(user_id,shop_id));
create table if not exists records(shop_id uuid references shops on delete cascade, store text not null, id text not null, data jsonb not null, updated bigint not null, primary key(shop_id,store,id));
create index if not exists records_updated on records(shop_id,updated);
alter table shops enable row level security; alter table members enable row level security; alter table records enable row level security;
create or replace function my_shop() returns uuid language sql stable security definer set search_path=public as $$ select shop_id from members where user_id=auth.uid() limit 1 $$;
create or replace function is_owner() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from members where user_id=auth.uid() and role='owner') $$;
drop policy if exists m_sel on members; create policy m_sel on members for select using (user_id=auth.uid());
drop policy if exists s_sel on shops; create policy s_sel on shops for select using (id=my_shop());
-- Nhân viên không đọc/ghi được sổ ngày và phiếu nhập. Không có quyền xóa: lịch sử được giữ vĩnh viễn.
drop policy if exists r_sel on records; create policy r_sel on records for select using (shop_id=my_shop() and (store not in('days','purchases') or is_owner()));
drop policy if exists r_ins on records; create policy r_ins on records for insert with check (shop_id=my_shop() and (store not in('days','purchases') or is_owner()));
drop policy if exists r_upd on records; create policy r_upd on records for update using (shop_id=my_shop() and (store not in('days','purchases') or is_owner())) with check (shop_id=my_shop());
-- BƯỚC 5: sau khi tạo người dùng ở Authentication > Users, thay <UUID-NGUOI-DUNG> rồi chạy riêng đoạn dưới:
-- with s as (insert into shops(name) values('TT Mobile') returning id)
-- insert into members(user_id,shop_id,role,name) select '<UUID-NGUOI-DUNG>', id, 'owner', 'Chủ cửa hàng' from s;
-- Thêm nhân viên (dùng đúng shop_id của cửa hàng, xem bảng shops):
-- insert into members(user_id,shop_id,role,name) values('<UUID-NHAN-VIEN>','<SHOP-ID>','staff','Tên nhân viên');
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
