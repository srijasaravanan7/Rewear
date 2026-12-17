import { io } from "socket.io-client";

const SOCKET_URL = String(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000").replace(/\/+$/, "");

let socket = null;
let socketToken = null;

export function getSocket() {
  const token = localStorage.getItem("token");

  if (!token) {
    disconnectSocket();
    return null;
  }

  if (socket && socketToken === token) {
    return socket;
  }

  disconnectSocket();

  socketToken = token;
  socket = io(SOCKET_URL, {
    auth: { token },
    autoConnect: true
  });

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
  }

  socket = null;
  socketToken = null;
}
