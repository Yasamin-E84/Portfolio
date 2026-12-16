ALTER TABLE project_orders ADD COLUMN usdtCents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE project_orders ADD COLUMN txHash TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX unique_order_tx ON project_orders(txHash) WHERE txHash!='';
CREATE TABLE push_registration (
  id INTEGER PRIMARY KEY CHECK (id=1),
  token TEXT NOT NULL,
  updated INTEGER NOT NULL
);
