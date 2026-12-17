const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Message = require("../models/Message");
const Product = require("../models/Product");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const { notifyUser, roomForUser } = require("../utils/notifications");

function isValidId(value) {
  return mongoose.isValidObjectId(value);
}

function messagePreview(text) {
  const value = String(text || "").trim();
  return value.length > 120 ? `${value.slice(0, 117)}...` : value;
}

function formatMessage(message) {
  const plain = message.toObject ? message.toObject() : message;

  return {
    ...plain,
    deliveredAt: plain.deliveredAt || null,
    readAt: plain.readAt || null
  };
}

async function emitStatusUpdate(io, message) {
  if (!io || !message) return;

  const payload = {
    messageId: String(message._id),
    product: String(message.product?._id || message.product),
    sender: String(message.sender?._id || message.sender),
    receiver: String(message.receiver?._id || message.receiver),
    deliveredAt: message.deliveredAt || null,
    readAt: message.readAt || null
  };

  io.to(roomForUser(payload.sender)).emit("message:status", payload);
  io.to(roomForUser(payload.receiver)).emit("message:status", payload);
}

// SEND MESSAGE
router.post("/send", authMiddleware, async (req, res) => {
  try {
    const receiver = String(req.body.receiver || "").trim();
    const productId = String(req.body.product || "").trim();
    const message = String(req.body.message || "").trim();
    const currentUserId = req.user.userId;

    if (!receiver || !productId || !message) {
      return res.status(400).json({
        message: "Receiver, product and message are required"
      });
    }

    if (!isValidId(receiver) || !isValidId(productId)) {
      return res.status(400).json({
        message: "Invalid receiver or product ID"
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        message: "Messages cannot be longer than 2000 characters"
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    if (receiver === currentUserId) {
      return res.status(400).json({
        message: "You cannot message yourself"
      });
    }

    const sellerId = product.seller.toString();

    if (sellerId === currentUserId) {
      // Sellers can only reply inside conversations started by a buyer.
      const existingConversation = await Message.exists({
        product: product._id,
        $or: [
          { sender: receiver, receiver: currentUserId },
          { sender: currentUserId, receiver }
        ]
      });

      if (!existingConversation) {
        return res.status(400).json({
          message:
            "You can only reply to buyers who have contacted you about this product"
        });
      }
    } else if (receiver !== sellerId) {
      return res.status(400).json({
        message: "Messages about a product must be sent to its seller"
      });
    }

    const io = req.app.get("io");
    let deliveredAt = null;

    // If the recipient is currently connected, the message is delivered to
    // their account in real time.
    if (io) {
      try {
        const sockets = await io.in(roomForUser(receiver)).fetchSockets();
        if (sockets.length > 0) {
          deliveredAt = new Date();
        }
      } catch {
        // Delivery will be recorded when the recipient fetches their messages.
      }
    }

    const newMessage = new Message({
      sender: currentUserId,
      receiver,
      product: product._id,
      message,
      deliveredAt
    });

    await newMessage.save();

    const populatedMessage = await Message.findById(newMessage._id)
      .populate("sender", "name")
      .populate("receiver", "name")
      .populate("product", "title image price");

    // Deliver the message live to both participants.
    if (io) {
      const payload = { message: formatMessage(populatedMessage) };
      io.to(roomForUser(receiver)).emit("message:new", payload);
      io.to(roomForUser(currentUserId)).emit("message:new", payload);

      if (deliveredAt) {
        await emitStatusUpdate(io, populatedMessage);
      }
    }

    await notifyUser(io, {
      recipient: receiver,
      type: "message",
      title: `New message from ${populatedMessage.sender?.name || "a ReWear user"}`,
      message: messagePreview(message),
      link: `/chat/${product._id}/${currentUserId}`,
      meta: {
        productId: String(product._id),
        senderId: String(currentUserId)
      }
    });

    res.status(201).json({
      message: "Message sent successfully",
      data: formatMessage(populatedMessage)
    });

  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid receiver or product ID"
      });
    }

    res.status(500).json({
      message: "Unable to send message right now"
    });
  }
});

// GET TOTAL UNREAD MESSAGES FOR THE LOGGED-IN USER
router.get("/unread-count", authMiddleware, async (req, res) => {
  try {
    const unreadCount = await Message.countDocuments({
      receiver: req.user.userId,
      readAt: null
    });

    res.status(200).json({ unreadCount });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load unread message count right now"
    });
  }
});

// GET INBOX / CONVERSATION LIST FOR THE LOGGED-IN USER
router.get("/inbox", authMiddleware, async (req, res) => {
  try {
    const currentUserId = req.user.userId;
    const io = req.app.get("io");

    // Receiving the inbox means these messages have been delivered to the
    // recipient's account.
    const undelivered = await Message.find({
      receiver: currentUserId,
      deliveredAt: null
    }).select("_id sender receiver product deliveredAt readAt");

    if (undelivered.length > 0) {
      const deliveredAt = new Date();
      await Message.updateMany(
        { _id: { $in: undelivered.map((item) => item._id) } },
        { $set: { deliveredAt } }
      );

      for (const item of undelivered) {
        item.deliveredAt = deliveredAt;
        await emitStatusUpdate(io, item);
      }
    }

    const messages = await Message.find({
      $or: [{ sender: currentUserId }, { receiver: currentUserId }]
    })
      .sort({ createdAt: -1 })
      .populate("product", "title image price status")
      .populate("sender", "name")
      .populate("receiver", "name");

    const conversations = new Map();
    const unreadByConversation = new Map();

    messages.forEach((item) => {
      const senderId = String(item.sender?._id || item.sender);
      const receiverId = String(item.receiver?._id || item.receiver);
      const otherUser = senderId === currentUserId ? item.receiver : item.sender;
      const otherUserId = senderId === currentUserId ? receiverId : senderId;
      const productId = item.product?._id
        ? String(item.product._id)
        : "removed";
      const conversationId = `${productId}_${otherUserId}`;

      if (receiverId === currentUserId && !item.readAt) {
        unreadByConversation.set(
          conversationId,
          (unreadByConversation.get(conversationId) || 0) + 1
        );
      }

      // Messages are newest first, so the first entry is the latest one.
      if (conversations.has(conversationId)) return;

      conversations.set(conversationId, {
        conversationId,
        productId: productId === "removed" ? null : productId,
        product: item.product || null,
        otherUser: {
          id: otherUserId,
          name: otherUser?.name || "ReWear User"
        },
        lastMessage: item.message,
        lastMessageAt: item.createdAt,
        lastSenderId: senderId,
        unreadCount: 0
      });
    });

    const list = Array.from(conversations.values()).map((conversation) => ({
      ...conversation,
      unreadCount: unreadByConversation.get(conversation.conversationId) || 0
    }));

    const totalUnread = list.reduce(
      (sum, conversation) => sum + conversation.unreadCount,
      0
    );

    res.status(200).json({
      count: list.length,
      totalUnread,
      conversations: list
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to load your messages right now"
    });
  }
});

// GET CHAT MESSAGES FOR ONE PRODUCT AND ONE PARTICIPANT
router.get("/:productId/:userId", authMiddleware, async (req, res) => {
  try {
    const { productId, userId } = req.params;
    const currentUserId = req.user.userId;

    if (!isValidId(productId) || !isValidId(userId)) {
      return res.status(400).json({
        message: "Invalid product or user ID"
      });
    }

    if (userId === currentUserId) {
      return res.status(400).json({
        message: "You cannot open a conversation with yourself"
      });
    }

    const product = await Product.findById(productId).populate(
      "seller",
      "name"
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    const sellerId = product.seller?._id
      ? String(product.seller._id)
      : String(product.seller);

    const currentUserIsSeller = sellerId === currentUserId;
    const otherUserIsSeller = sellerId === userId;

    if (!currentUserIsSeller && !otherUserIsSeller) {
      return res.status(403).json({
        message: "You do not have access to this conversation"
      });
    }

    const io = req.app.get("io");
    const now = new Date();

    // Opening a conversation marks incoming messages as delivered and read.
    const unreadMessages = await Message.find({
      product: product._id,
      sender: userId,
      receiver: currentUserId,
      readAt: null
    }).select("_id sender receiver product deliveredAt readAt");

    if (unreadMessages.length > 0) {
      await Message.updateMany(
        { _id: { $in: unreadMessages.map((item) => item._id) } },
        {
          $set: {
            readAt: now,
            deliveredAt: now
          }
        }
      );

      for (const item of unreadMessages) {
        item.readAt = now;
        item.deliveredAt = item.deliveredAt || now;
        await emitStatusUpdate(io, item);
      }
    }

    // Any remaining undelivered messages to this user in this conversation
    // are also delivered once the conversation is opened.
    const deliveredOnly = await Message.find({
      product: product._id,
      sender: userId,
      receiver: currentUserId,
      readAt: { $ne: null },
      deliveredAt: null
    }).select("_id sender receiver product deliveredAt readAt");

    if (deliveredOnly.length > 0) {
      await Message.updateMany(
        { _id: { $in: deliveredOnly.map((item) => item._id) } },
        { $set: { deliveredAt: now } }
      );

      for (const item of deliveredOnly) {
        item.deliveredAt = now;
        await emitStatusUpdate(io, item);
      }
    }

    const messages = await Message.find({
      product: product._id,
      $or: [
        { sender: currentUserId, receiver: userId },
        { sender: userId, receiver: currentUserId }
      ]
    })
      .populate("sender", "name")
      .populate("receiver", "name")
      .sort({ createdAt: 1 });

    let otherUserName = "ReWear User";

    if (currentUserIsSeller) {
      const otherUser = await User.findById(userId).select("name");

      if (!otherUser) {
        return res.status(404).json({
          message: "User not found"
        });
      }

      otherUserName = otherUser.name;
    } else if (product.seller?.name) {
      otherUserName = product.seller.name;
    }

    res.status(200).json({
      count: messages.length,
      product: {
        id: product._id,
        title: product.title,
        image: product.image || "",
        price: product.price,
        status: product.status,
        seller: {
          id: sellerId,
          name: product.seller?.name || "ReWear Seller"
        }
      },
      otherUser: {
        id: userId,
        name: otherUserName
      },
      messages: messages.map(formatMessage)
    });

  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid product or user ID"
      });
    }

    res.status(500).json({
      message: "Unable to load conversation right now"
    });
  }
});

module.exports = router;
