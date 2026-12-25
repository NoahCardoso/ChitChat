# ChitChat

A real-time chat app with one-to-one and group messaging, built with PostgreSQL, Express, React and Node.

![Two users chatting, with a typing indicator](screenshots/typing.png)

## Features

- One-to-one and group chats, with messages delivered instantly over WebSockets
- Typing indicators, and notifications for messages in other chats
- Group management: the admin adds and removes members, and any member can rename the group or leave
- User search by name or email
- Sign-up with an optional profile picture, and session-based login

## Tech stack

| Layer | Tools |
| --- | --- |
| Client | React 18, Chakra UI, React Router, Axios |
| Server | Node.js, Express 5, Socket.IO, Passport |
| Database | PostgreSQL, queried with plain SQL through `pg` |

## How it works

**Sending a message.** The client posts to the REST API. The server checks that the sender belongs to the chat, saves the message, then pushes it over Socket.IO to every other member.

**Authentication.** Passwords are hashed with bcrypt. Login creates a session stored in an HTTP-only cookie, and Socket.IO connections use that same session, so the server never relies on a user id sent by the client.

**Authorization.** Membership is checked on the server for every chat and message request. Only a group's admin can add or remove other people.

**Data model.** Users and chats are many-to-many through `chat_users`. Each chat points to its latest message, and one SQL query loads a user's chats with their members and latest messages. See [backend/schema.sql](backend/schema.sql).

## Running locally

You need Node.js 20 or later and PostgreSQL.

```bash
git clone https://github.com/NoahCardoso/chat-app.git
cd chat-app
npm install
npm install --legacy-peer-deps --prefix frontend

createdb chitchat
psql -d chitchat -f backend/schema.sql

cp .env.example .env   # then fill in PG_PASSWORD and SESSION_SECRET
```

Start the server and the client in separate terminals:

```bash
npm run dev                   # API on http://localhost:5000
npm start --prefix frontend   # client on http://localhost:3000
```

To serve everything from Express instead, run `npm run build`, set `NODE_ENV=production`, then run `npm start`.

## Project structure

```
backend/
  controllers/   request handlers
  models/        chat queries and membership checks
  middleware/    authentication and error handling
  routes/        REST endpoints
  socket.js      Socket.IO connections, rooms and typing events
  schema.sql     database tables
frontend/src/
  Context/       shared chat state
  Pages/         login and chat pages
  components/    UI components
```

## Screenshots

| Creating a group | Notifications |
| --- | --- |
| ![Creating a group chat](screenshots/creategc.png) | ![New message notification](screenshots/notif.png) |

| Searching for users | Managing members |
| --- | --- |
| ![Searching for users](screenshots/searchusers.png) | ![Adding and removing members](screenshots/addrm.png) |
