-- Non-personal spend records survive photo/account deletion, preventing quota resets.
CREATE TABLE ai_spend (
 id TEXT PRIMARY KEY, month TEXT NOT NULL, reserved_micros INTEGER NOT NULL CHECK(reserved_micros>0)
);
CREATE INDEX spend_month ON ai_spend(month);
INSERT INTO ai_spend(id,month,reserved_micros) SELECT id,month,reserved_micros FROM ai_usage;
