-- Per-link platform for customer download links
-- platform = '' (auto from label) | 'pc' | 'mobile'
ALTER TABLE pb.download_links ADD COLUMN IF NOT EXISTS platform text NOT NULL DEFAULT '';
