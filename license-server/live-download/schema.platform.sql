-- Platform separation for keys (pc | mobile | '' = all) and orders
ALTER TABLE pb.keys ADD COLUMN IF NOT EXISTS platform text NOT NULL DEFAULT '';
ALTER TABLE pb.orders ADD COLUMN IF NOT EXISTS platform text NOT NULL DEFAULT '';
ALTER TABLE pb.keys ADD COLUMN IF NOT EXISTS game_platforms text NOT NULL DEFAULT '';
