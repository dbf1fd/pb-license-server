-- Auto buy orders + payment/settings tables (also see _schema.auto-order.d1.sql for SQLite/D1)
create table if not exists pb.bot_settings (
  key text primary key,
  value text not null default '',
  updated_at bigint not null default 0
);

create table if not exists orders (
  order_code text primary key,
  discord_id text not null default '',
  discord_username text not null default '',
  channel_id text not null default '',
  type text not null default 'new',
  plan text not null default '',
  price integer not null default 0,
  game text not null default 'shootingpoint',
  games text not null default '',
  status text not null default 'pending',
  key_code text not null default '',
  slip_ref text not null default '',
  slip_amount double precision,
  slip_detail text not null default '',
  note text not null default '',
  created_at bigint not null,
  paid_at bigint,
  decided_by text not null default ''
);
create index if not exists idx_orders_discord on orders(discord_id);
create index if not exists idx_orders_status_created on orders(status, created_at desc);
create index if not exists idx_orders_slip_ref on orders(slip_ref);

