CREATE TABLE users (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,
  password   TEXT NOT NULL, -- bcrypt hash
  pic        TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE chats (
  id            SERIAL PRIMARY KEY,
  chatname      TEXT NOT NULL,
  isgroupchat   BOOLEAN NOT NULL DEFAULT false,
  groupadmin    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  latestmessage INTEGER, -- foreign key added below, once messages exists
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE chat_users (
  chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (chat_id, user_id)
);

CREATE TABLE messages (
  id         SERIAL PRIMARY KEY,
  sender     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chat       INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE chats
  ADD FOREIGN KEY (latestmessage) REFERENCES messages(id) ON DELETE SET NULL;

CREATE INDEX chat_users_user_id_idx ON chat_users (user_id);
CREATE INDEX messages_chat_created_at_idx ON messages (chat, created_at);
