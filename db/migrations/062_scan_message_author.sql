-- Quién de la familia escribió cada mensaje del chat (NULL: quien escaneó o mensajes anteriores).
ALTER TABLE scan_messages
  ADD COLUMN IF NOT EXISTS sender_user_id UUID REFERENCES users (id) ON DELETE SET NULL;
