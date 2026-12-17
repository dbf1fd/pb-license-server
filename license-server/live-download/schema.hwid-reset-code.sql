-- HWID self-reset code per key (shown to buyer in Discord "คีย์ที่ใช้งานได้" ephemeral message)
ALTER TABLE pb.keys ADD COLUMN IF NOT EXISTS hwid_reset_code text NOT NULL DEFAULT '';
