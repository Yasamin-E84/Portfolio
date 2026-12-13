CREATE TABLE IF NOT EXISTS project_chat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
  author TEXT NOT NULL CHECK (author IN ('admin','client')),
  nonce TEXT NOT NULL,
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1500),
  created INTEGER NOT NULL,
  UNIQUE (order_id,author,nonce)
);
CREATE INDEX IF NOT EXISTS chat_history ON project_chat(order_id,id);
CREATE INDEX IF NOT EXISTS chat_rate ON project_chat(order_id,author,created);
CREATE TRIGGER IF NOT EXISTS chat_alert AFTER INSERT ON project_chat WHEN NEW.author='client'
BEGIN
  UPDATE project_orders SET updated=max(updated,NEW.created) WHERE id=NEW.order_id;
  INSERT INTO contact_messages (id,name,email,message,locale,created_at)
  SELECT 'chat-' || NEW.id,name,email,'[Project chat] ' || service || ' / ' || id || ' — open Orders to reply',locale,NEW.created
  FROM project_orders WHERE id=NEW.order_id;
END;
