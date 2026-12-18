-- Tambor Drinks | Esquema inicial (PostgreSQL / Supabase)
-- Execute somente em um projeto Supabase novo ou após revisar conflitos de nomes.
create extension if not exists pgcrypto;

create type public.member_role as enum ('owner', 'manager', 'operator');
create type public.stock_movement_type as enum ('purchase', 'sale', 'loss', 'adjustment', 'return');
create type public.sale_status as enum ('draft', 'completed', 'cancelled');
create type public.payment_method as enum ('cash', 'pix', 'debit', 'credit', 'other');

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  created_at timestamptz not null default now()
);

create table public.business_members (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.member_role not null default 'operator',
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (business_id, name)
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  phone text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  supplier_id uuid references public.suppliers(id) on delete set null,
  name text not null,
  sku text,
  barcode text,
  -- Unidade-base: unidade na qual o estoque e as vendas são controlados.
  stock_unit text not null default 'un',
  -- Unidade usada normalmente na compra (ex.: caixa).
  purchase_unit text not null default 'un',
  -- Quantas unidades-base existem em uma unidade de compra (ex.: 12).
  units_per_purchase numeric(12,3) not null default 1
    check (units_per_purchase > 0),
  -- Custo sempre armazenado por unidade-base, nunca por caixa.
  cost_price numeric(12,2) not null default 0 check (cost_price >= 0),
  sale_price numeric(12,2) not null default 0 check (sale_price >= 0),
  current_stock numeric(12,3) not null default 0,
  minimum_stock numeric(12,3) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, sku)
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null references public.products(id),
  movement_type public.stock_movement_type not null,
  -- quantity representa sempre a quantidade movimentada na unidade-base.
  quantity numeric(12,3) not null check (quantity > 0),
  -- Dados informados na operação, preservados para auditoria/conferência.
  entered_quantity numeric(12,3),
  entered_unit text,
  conversion_factor numeric(12,3) not null default 1 check (conversion_factor > 0),
  unit_cost numeric(12,2),
  reference_id uuid,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);


-- Compras: registra a quantidade comprada na unidade de compra e sua conversão.
create type public.purchase_status as enum ('draft', 'received', 'cancelled');

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  supplier_id uuid references public.suppliers(id) on delete set null,
  status public.purchase_status not null default 'draft',
  document_number text,
  subtotal numeric(12,2) not null default 0,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  received_at timestamptz
);

create table public.purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases(id) on delete cascade,
  product_id uuid not null references public.products(id),
  product_name_snapshot text not null,
  -- Exemplo: 2 caixas.
  purchase_quantity numeric(12,3) not null check (purchase_quantity > 0),
  purchase_unit_snapshot text not null,
  -- Exemplo: 12 unidades por caixa no momento desta compra.
  conversion_factor_snapshot numeric(12,3) not null
    check (conversion_factor_snapshot > 0),
  -- Quantidade recebida convertida para a unidade-base.
  base_quantity numeric(12,3) generated always as
    (purchase_quantity * conversion_factor_snapshot) stored,
  -- Custo informado por unidade de compra (ex.: preço da caixa).
  purchase_unit_cost numeric(12,2) not null check (purchase_unit_cost >= 0),
  -- Custo equivalente por unidade-base, congelado para histórico.
  base_unit_cost numeric(12,4) generated always as
    (purchase_unit_cost / conversion_factor_snapshot) stored
);

create index purchases_business_date_idx
  on public.purchases(business_id, created_at desc);
create index purchase_items_product_idx on public.purchase_items(product_id);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  sale_number bigint generated by default as identity,
  status public.sale_status not null default 'draft',
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid not null references public.products(id),
  product_name_snapshot text not null,
  quantity numeric(12,3) not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  unit_cost_snapshot numeric(12,2) not null default 0,
  line_total numeric(12,2) not null
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  sale_id uuid references public.sales(id),
  method public.payment_method not null,
  amount numeric(12,2) not null check (amount > 0),
  paid_at timestamptz not null default now(),
  notes text
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  description text not null,
  category text,
  amount numeric(12,2) not null check (amount > 0),
  due_date date,
  paid_at timestamptz,
  payment_method public.payment_method,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.cash_registers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  opened_by uuid references public.profiles(id),
  closed_by uuid references public.profiles(id),
  opening_amount numeric(12,2) not null default 0,
  expected_amount numeric(12,2),
  counted_amount numeric(12,2),
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  notes text
);

create index products_business_idx on public.products(business_id);
create index stock_movements_product_idx on public.stock_movements(product_id, created_at desc);
create index sales_business_date_idx on public.sales(business_id, created_at desc);
create index expenses_business_date_idx on public.expenses(business_id, created_at desc);

-- RLS: todos os dados do negócio só podem ser acessados por membros dele.
create or replace function public.is_business_member(target_business uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.business_members
    where business_id = target_business and user_id = auth.uid()
  );
$$;

alter table public.businesses enable row level security;
alter table public.profiles enable row level security;
alter table public.business_members enable row level security;
alter table public.categories enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.stock_movements enable row level security;
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.cash_registers enable row level security;

create policy "members can view their businesses" on public.businesses
for select using (public.is_business_member(id));

create policy "users can view own profile" on public.profiles
for select using (id = auth.uid());

create policy "members can view membership" on public.business_members
for select using (public.is_business_member(business_id));

create policy "members manage categories" on public.categories
for all using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

create policy "members manage suppliers" on public.suppliers
for all using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

create policy "members manage products" on public.products
for all using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

create policy "members manage stock movements" on public.stock_movements
for all using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

create policy "members manage purchases" on public.purchases
for all using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

create policy "members access purchase items" on public.purchase_items
for all using (
  exists (select 1 from public.purchases p
          where p.id = purchase_id and public.is_business_member(p.business_id))
)
with check (
  exists (select 1 from public.purchases p
          where p.id = purchase_id and public.is_business_member(p.business_id))
);

create policy "members manage sales" on public.sales
for all using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

create policy "members access sale items" on public.sale_items
for all using (
  exists (select 1 from public.sales s where s.id = sale_id and public.is_business_member(s.business_id))
)
with check (
  exists (select 1 from public.sales s where s.id = sale_id and public.is_business_member(s.business_id))
);

create policy "members manage payments" on public.payments
for all using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

create policy "members manage expenses" on public.expenses
for all using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

create policy "members manage cash registers" on public.cash_registers
for all using (public.is_business_member(business_id))
with check (public.is_business_member(business_id));

-- REGRA DE CONVERSÃO DE ESTOQUE
-- Exemplo de cadastro:
-- stock_unit = 'un'; purchase_unit = 'caixa'; units_per_purchase = 12.
-- Compra de 3 caixas:
-- purchase_quantity = 3; conversion_factor_snapshot = 12;
-- base_quantity calculada = 36 unidades.
-- Venda de 5 unidades:
-- sale_items.quantity = 5 (sempre na unidade-base).
-- O saldo atual e stock_movements.quantity são sempre expressos na unidade-base.
-- O fator é copiado para purchase_items/stock_movements no momento da operação:
-- alterar o cadastro do produto no futuro não altera o histórico de compras antigas.
--
-- ATENÇÃO:
-- Esta é a base inicial de isolamento por negócio, não a política final de autorização.
-- Antes de produção, restringir INSERT/UPDATE/DELETE por função (owner/manager/operator),
-- implementar convite de usuários e criar RPCs transacionais para receber compras,
-- concluir/cancelar vendas, atualizar saldo e registrar pagamentos atomicamente.
-- Evitar atualizar current_stock diretamente pelo frontend; saldo deve ser alterado
-- exclusivamente por funções transacionais no banco, com bloqueio da linha do produto.
