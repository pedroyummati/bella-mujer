CREATE TABLE bella_store (
  id integer PRIMARY KEY CHECK (id = 1),
  state jsonb NOT NULL
);
INSERT INTO bella_store VALUES (1, '{}');
CREATE TABLE bella_images (
  id text PRIMARY KEY,
  bytes bytea NOT NULL,
  mime text NOT NULL
);
