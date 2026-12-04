-- ИИ-видео: текст речи, каким способом сделано видео и его длина
ALTER TABLE orders ADD COLUMN IF NOT EXISTS script         TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS video_mode     TEXT;  -- ai | voice | titles
ALTER TABLE orders ADD COLUMN IF NOT EXISTS video_duration REAL;
