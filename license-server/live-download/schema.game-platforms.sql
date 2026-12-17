-- Per-game platform binding for keys
-- game_platforms = JSON object mapping game id -> '' (PC+Mobile/all) | 'pc' | 'mobile'
ALTER TABLE pb.keys ADD COLUMN IF NOT EXISTS game_platforms text NOT NULL DEFAULT '';
