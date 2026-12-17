-- Panel lead text: shown above the embed so @user / #channel mentions actually work.
-- Apply with:  npx wrangler d1 execute pb-licenses --remote --file=schema.panel-content.sql
ALTER TABLE bot_panels ADD COLUMN content TEXT DEFAULT '';
