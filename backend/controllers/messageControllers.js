import db from "../config/db.js";
import { httpError } from "../middleware/errorMiddleware.js";
import { getChatAsMember } from "../models/chatModel.js";
import { userRoom } from "../socket.js";

export const sendMessage = async (req, res) => {
  const { content, chatId } = req.body ?? {};
  if (!content || !chatId) throw httpError(400, "Message content and chat are required");

  const chat = await getChatAsMember(chatId, req.user.id);
  const { rows } = await db.query(
    "INSERT INTO messages (sender, content, chat) VALUES ($1, $2, $3) RETURNING id, content, created_at",
    [req.user.id, content, chat.id]
  );
  await db.query("UPDATE chats SET latestmessage = $1, updated_at = now() WHERE id = $2", [
    rows[0].id,
    chat.id,
  ]);

  const message = { ...rows[0], sender: req.user, chat };

  // Goes to each member's own room, so they're notified even with another chat open.
  const recipients = chat.users.filter((u) => u.id !== req.user.id).map((u) => userRoom(u.id));
  if (recipients.length) req.app.get("io").to(recipients).emit("message received", message);

  res.status(201).json(message);
};

export const allMessages = async (req, res) => {
  const chat = await getChatAsMember(req.params.chatId, req.user.id);
  const { rows } = await db.query(
    `SELECT m.id, m.content, m.created_at,
       json_build_object('id', u.id, 'name', u.name, 'email', u.email, 'pic', u.pic) AS sender
     FROM messages m
     JOIN users u ON u.id = m.sender
     WHERE m.chat = $1
     ORDER BY m.created_at, m.id`,
    [chat.id]
  );
  res.json(rows);
};
