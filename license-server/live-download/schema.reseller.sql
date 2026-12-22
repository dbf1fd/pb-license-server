-- Reseller ("child panel") tables and ownership tags.
-- Apply on D1 (wrangler d1 execute pb-licenses --remote --file=schema.reseller.sql)
-- and Supabase pb schema via pb_exec / SQL editor.

create table if not exists resellers (
  discord_id text primary key,
  name text not null default '',
  note text not null default '',
  status text not null default 'active',
  created_at bigint not null,
  updated_at bigint not null
);

create table if not exists reseller_quotas (
  reseller_id text not null,
  game text not null,
  platform text not null,
  quota integer not null default 0,
  used integer not null default 0,
  updated_at bigint not null,
  primary key (reseller_id, game, platform)
);

alter table keys add column reseller_id text not null default '';
alter table audit_logs add column reseller_id text not null default '';

create index if not exists idx_keys_reseller on keys(reseller_id);
create index if not exists idx_audit_logs_reseller on audit_logs(reseller_id);

-- Extra Discord representatives allowed to login to the same reseller shop.
create table if not exists reseller_members (
  discord_id text primary key,
  reseller_id text not null,
  created_at bigint not null
);
create index if not exists idx_reseller_members_reseller on reseller_members(reseller_id);
