import db from "../config/db.js";
import { httpError } from "../middleware/errorMiddleware.js";

// Builds each chat with its members and latest message in a single query.
const SELECT_CHAT = `
  SELECT
    c.id, c.chatname, c.isgroupchat, c.groupadmin, c.created_at, c.updated_at,
    (
      SELECT json_agg(
        json_build_object('id', u.id, 'name', u.name, 'email', u.email, 'pic', u.pic)
        ORDER BY u.id
      )
      FROM chat_users cu
      JOIN users u ON u.id = cu.user_id
      WHERE cu.chat_id = c.id
    ) AS users,
    (
      SELECT json_build_object(
        'id', m.id,
        'content', m.content,
        'sender', json_build_object('id', s.id, 'name', s.name, 'pic', s.pic)
      )
      FROM messages m
      JOIN users s ON s.id = m.sender
      WHERE m.id = c.latestmessage
    ) AS latestmessage
  FROM chats c`;

export const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw httpError(400, "Invalid id");
  return id;
};

export const getChat = async (chatId) => {
  const { rows } = await db.query(`${SELECT_CHAT} WHERE c.id = $1`, [chatId]);
  return rows[0];
};

export const getChatsForUser = async (userId) => {
  const { rows } = await db.query(
    `${SELECT_CHAT}
     WHERE c.id IN (SELECT chat_id FROM chat_users WHERE user_id = $1)
     ORDER BY c.updated_at DESC`,
    [userId]
  );
  return rows;
};

// Returns the chat only if the user belongs to it.
export const getChatAsMember = async (chatId, userId) => {
  const chat = await getChat(parseId(chatId));
  if (!chat?.users?.some((u) => u.id === userId)) {
    throw httpError(403, "You are not a member of this chat");
  }
  return chat;
};

export const findDirectChat = async (userA, userB) => {
  const { rows } = await db.query(
    `SELECT c.id
     FROM chats c
     JOIN chat_users a ON a.chat_id = c.id AND a.user_id = $1
     JOIN chat_users b ON b.chat_id = c.id AND b.user_id = $2
     WHERE c.isgroupchat = false`,
    [userA, userB]
  );
  return rows[0] && getChat(rows[0].id);
};

// One statement, so a chat can never be saved without its members.
export const createChat = async ({ name, isGroup, adminId, userIds }) => {
  const { rows } = await db.query(
    `WITH new_chat AS (
       INSERT INTO chats (chatname, isgroupchat, groupadmin)
       VALUES ($1, $2, $3)
       RETURNING id
     )
     INSERT INTO chat_users (chat_id, user_id)
     SELECT new_chat.id, u.id
     FROM new_chat, users u
     WHERE u.id = ANY($4::int[])
     RETURNING chat_id`,
    [name, isGroup, adminId, userIds]
  );
  return getChat(rows[0].chat_id);
};
