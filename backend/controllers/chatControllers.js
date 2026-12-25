import db from "../config/db.js";
import { httpError } from "../middleware/errorMiddleware.js";
import {
  createChat,
  findDirectChat,
  getChat,
  getChatAsMember,
  getChatsForUser,
  parseId,
} from "../models/chatModel.js";
import { chatRoom, userRoom } from "../socket.js";

const getGroupAsMember = async (chatId, userId) => {
  const chat = await getChatAsMember(chatId, userId);
  if (!chat.isgroupchat) throw httpError(400, "This is not a group chat");
  return chat;
};

// Opens the one-to-one chat with a user, creating it the first time.
export const accessChat = async (req, res) => {
  const userId = parseId(req.body?.userId);
  if (userId === req.user.id) throw httpError(400, "You cannot chat with yourself");

  const existing = await findDirectChat(req.user.id, userId);
  if (existing) return res.json(existing);

  const { rows } = await db.query("SELECT 1 FROM users WHERE id = $1", [userId]);
  if (!rows[0]) throw httpError(404, "User not found");

  const chat = await createChat({
    name: "sender",
    isGroup: false,
    adminId: req.user.id,
    userIds: [req.user.id, userId],
  });
  res.json(chat);
};

export const fetchChats = async (req, res) => {
  res.json(await getChatsForUser(req.user.id));
};

export const createGroupChat = async (req, res) => {
  const { name, users } = req.body ?? {};
  if (!name || !Array.isArray(users) || users.length === 0) {
    throw httpError(400, "Please provide a name and at least one user");
  }

  const chat = await createChat({
    name,
    isGroup: true,
    adminId: req.user.id,
    userIds: [req.user.id, ...users.map(parseId)],
  });
  res.status(201).json(chat);
};

export const renameGroup = async (req, res) => {
  const { chatId, chatName } = req.body ?? {};
  if (!chatName) throw httpError(400, "Please provide a name");

  const chat = await getGroupAsMember(chatId, req.user.id);
  await db.query("UPDATE chats SET chatname = $1 WHERE id = $2", [chatName, chat.id]);
  res.json({ ...chat, chatname: chatName });
};

export const addToGroup = async (req, res) => {
  const { chatId } = req.body ?? {};
  const userId = parseId(req.body?.userId);

  const chat = await getGroupAsMember(chatId, req.user.id);
  if (chat.groupadmin !== req.user.id) throw httpError(403, "Only admins can add someone");
  if (chat.users.some((u) => u.id === userId)) throw httpError(400, "User already in group");

  const { rowCount } = await db.query(
    "INSERT INTO chat_users (chat_id, user_id) SELECT $1, id FROM users WHERE id = $2",
    [chat.id, userId]
  );
  if (!rowCount) throw httpError(404, "User not found");
  res.json(await getChat(chat.id));
};

export const removeFromGroup = async (req, res) => {
  const { chatId } = req.body ?? {};
  const userId = parseId(req.body?.userId);

  const chat = await getGroupAsMember(chatId, req.user.id);
  if (chat.groupadmin !== req.user.id && userId !== req.user.id) {
    throw httpError(403, "Only admins can remove someone");
  }

  await db.query("DELETE FROM chat_users WHERE chat_id = $1 AND user_id = $2", [chat.id, userId]);
  req.app.get("io").in(userRoom(userId)).socketsLeave(chatRoom(chat.id));
  res.json(await getChat(chat.id));
};
