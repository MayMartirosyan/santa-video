-- Оплата, язык заказа и заказы из админки
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('awaiting_payment', 'pending', 'processing', 'ready', 'failed'));
ALTER TABLE orders ALTER COLUMN status SET DEFAULT 'awaiting_payment';

ALTER TABLE orders ALTER COLUMN parent_name DROP NOT NULL;
ALTER TABLE orders ALTER COLUMN email DROP NOT NULL;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS locale     TEXT NOT NULL DEFAULT 'ru';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS currency   TEXT NOT NULL DEFAULT 'RUB';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS amount     INT  NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS source     TEXT NOT NULL DEFAULT 'site'; -- site | admin
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at    TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at DESC);
