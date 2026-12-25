import { Server } from "socket.io";
import { getChatAsMember } from "./models/chatModel.js";

// Prefixed because user ids and chat ids overlap.
export const userRoom = (id) => `user:${id}`;
export const chatRoom = (id) => `chat:${id}`;

export const createSocketServer = (httpServer, { sessionMiddleware, passport }) => {
  const io = new Server(httpServer, {
    pingTimeout: 60000,
    cors: { origin: process.env.FRONTEND_URL, credentials: true },
  });

  // Reuse the login session, so the server never has to trust a client-sent user id.
  io.engine.use(sessionMiddleware);
  io.engine.use(passport.session());
  io.use((socket, next) => next(socket.request.user ? undefined : new Error("Unauthorized")));

  io.on("connection", (socket) => {
    const { user } = socket.request;
    socket.join(userRoom(user.id));

    socket.on("join chat", async (chatId) => {
      try {
        const chat = await getChatAsMember(chatId, user.id);
        socket.join(chatRoom(chat.id));
      } catch (err) {
        console.error(`User ${user.id} could not join chat:`, err.message);
      }
    });

    socket.on("leave chat", (chatId) => socket.leave(chatRoom(chatId)));

    for (const event of ["typing", "stop typing"]) {
      socket.on(event, (chatId) => {
        const room = chatRoom(chatId);
        if (socket.rooms.has(room)) socket.to(room).emit(event, chatId);
      });
    }
  });

  return io;
};
