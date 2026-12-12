CREATE TABLE IF NOT EXISTS project_orders (
 id TEXT PRIMARY KEY, access_hash TEXT UNIQUE NOT NULL,
 name TEXT NOT NULL, email TEXT NOT NULL, locale TEXT NOT NULL,
 service TEXT NOT NULL, extra INTEGER NOT NULL, brief TEXT NOT NULL,
 referral TEXT UNIQUE NOT NULL, invited TEXT NOT NULL DEFAULT '',
 discount INTEGER NOT NULL DEFAULT 0,
 stage TEXT NOT NULL DEFAULT 'request', payment TEXT NOT NULL DEFAULT 'none',
 note TEXT NOT NULL DEFAULT '', amount INTEGER NOT NULL DEFAULT 0,
 destination TEXT NOT NULL DEFAULT '', receipt BLOB,
 version INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL, updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS project_orders_email ON project_orders(email);
CREATE INDEX IF NOT EXISTS project_orders_updated ON project_orders(updated);
CREATE TRIGGER IF NOT EXISTS order_alert AFTER INSERT ON project_orders
BEGIN
 INSERT INTO contact_messages (id,name,email,message,locale,created_at)
 VALUES(NEW.id, NEW.name, NEW.email, '[Order] ' || NEW.service || ' / ' || NEW.id || ' — see Orders in admin', NEW.locale, NEW.created);
END;
CREATE TRIGGER IF NOT EXISTS receipt_alert AFTER UPDATE OF payment ON project_orders WHEN NEW.payment='checking' AND OLD.payment!='checking'
BEGIN
 INSERT INTO contact_messages (id,name,email,message,locale,created_at)
 VALUES(NEW.id || '-' || NEW.version,NEW.name,NEW.email,'[Receipt] ' || NEW.service || ' / ' || NEW.id || ' — verify deposit in Orders', NEW.locale, NEW.updated);
END;
