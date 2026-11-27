-- Bugünün Parasıyla · ofis veritabanı kurulumu
-- Supabase panelinde: SQL Editor > New query > bu dosyanın tamamını yapıştır > Run.
-- Birden fazla kez çalıştırmak zarar vermez.

-- 1) Bütün ofis verisi tek tabloda durur: koleksiyon (tasks, agents...) + kimlik + veri.
create table if not exists public.ofis_kayitlari (
  koleksiyon  text        not null,
  kimlik      text        not null,
  veri        jsonb       not null default '{}'::jsonb,
  guncellendi timestamptz not null default now(),
  primary key (koleksiyon, kimlik)
);

-- 2) Ofisin sahipleri: yalnızca bu listedeki kullanıcılar veriyi görebilir.
create table if not exists public.ofis_sahipleri (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- 3) Güvenlik kilidi (Row Level Security): giriş yapmamış kimse hiçbir şey göremez.
alter table public.ofis_kayitlari enable row level security;
alter table public.ofis_sahipleri enable row level security;

drop policy if exists "sahip okur"   on public.ofis_kayitlari;
drop policy if exists "sahip yazar"  on public.ofis_kayitlari;
drop policy if exists "kendini gorur" on public.ofis_sahipleri;

create policy "sahip okur" on public.ofis_kayitlari for select to authenticated
  using (exists (select 1 from public.ofis_sahipleri s where s.user_id = auth.uid()));
create policy "sahip yazar" on public.ofis_kayitlari for all to authenticated
  using (exists (select 1 from public.ofis_sahipleri s where s.user_id = auth.uid()))
  with check (exists (select 1 from public.ofis_sahipleri s where s.user_id = auth.uid()));
create policy "kendini gorur" on public.ofis_sahipleri for select to authenticated
  using (user_id = auth.uid());

-- 4) Canlı güncelleme: bir agent bir şey yazınca uygulama anında görsün.
do $$ begin
  alter publication supabase_realtime add table public.ofis_kayitlari;
exception when duplicate_object then null; end $$;

-- 5) SAHİP EKLEME (yalnızca bir kez, kullanıcınızı oluşturduktan SONRA çalıştırın):
--    Authentication > Users ekranında kendi kullanıcınızı oluşturduktan sonra
--    aşağıdaki satırın başındaki iki tireyi silip yalnızca o satırı çalıştırın.
--    O an sistemde tek kullanıcı siz olduğunuz için sizi sahip yapar.
-- insert into public.ofis_sahipleri (user_id) select id from auth.users on conflict do nothing;
