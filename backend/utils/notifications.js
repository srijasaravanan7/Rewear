const Notification = require("../models/Notification");

function roomForUser(userId) {
  return `user:${String(userId)}`;
}

/**
 * Persist an in-app notification and push it to the recipient's
 * connected sockets. Notification failures must never break the
 * business action that triggered them.
 */
async function notifyUser(io, payload) {
  try {
    if (!payload || !payload.recipient) return null;

    const notification = await Notification.create({
      recipient: payload.recipient,
      type: payload.type || "general",
      title: payload.title || "ReWear update",
      message: payload.message || "",
      link: payload.link || "",
      meta: payload.meta || {}
    });

    if (io) {
      io.to(roomForUser(payload.recipient)).emit("notification:new", {
        notification
      });
    }

    return notification;
  } catch (error) {
    console.error("Unable to create notification:", error.message);
    return null;
  }
}

module.exports = { notifyUser, roomForUser };
