CREATE TABLE project_mail (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  order_id TEXT NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK(kind IN ('reply','quote','update')),
  available INTEGER NOT NULL DEFAULT (unixepoch()),
  attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX mail_ready ON project_mail(available);
CREATE TRIGGER project_reply AFTER INSERT ON project_chat WHEN NEW.author='admin'
BEGIN
  INSERT INTO project_mail(order_id,kind) VALUES(NEW.order_id,'reply');
END;
CREATE TRIGGER project_quote AFTER UPDATE ON project_orders
WHEN NEW.version > OLD.version AND (
  (NEW.amount>0 AND (NEW.amount<>OLD.amount OR (NEW.stage='quote' AND OLD.stage<>'quote') OR (NEW.payment='due' AND OLD.payment<>'due')))
  OR (NEW.note<>OLD.note AND trim(NEW.note)<>'')
)
BEGIN
  INSERT INTO project_mail(order_id,kind) VALUES(NEW.id,CASE
    WHEN NEW.amount>0 AND (NEW.stage='quote' OR NEW.amount<>OLD.amount OR (NEW.payment='due' AND OLD.payment<>'due')) THEN 'quote'
    ELSE 'update' END);
END;
