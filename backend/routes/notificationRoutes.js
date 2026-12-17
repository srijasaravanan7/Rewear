const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Notification = require("../models/Notification");
const authMiddleware = require("../middleware/authMiddleware");

// GET NOTIFICATIONS FOR THE LOGGED-IN USER
router.get("/", authMiddleware, async (req, res) => {
  try {
    const requestedLimit = Number(req.query.limit);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(Math.trunc(requestedLimit), 1), 100)
      : 50;

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user.userId })
        .sort({ createdAt: -1 })
        .limit(limit),
      Notification.countDocuments({
        recipient: req.user.userId,
        isRead: false
      })
    ]);

    res.status(200).json({
      count: notifications.length,
      unreadCount,
      notifications
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load notifications right now"
    });
  }
});

// GET UNREAD NOTIFICATION COUNT
router.get("/unread-count", authMiddleware, async (req, res) => {
  try {
    const unreadCount = await Notification.countDocuments({
      recipient: req.user.userId,
      isRead: false
    });

    res.status(200).json({ unreadCount });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load notification count right now"
    });
  }
});

// MARK ALL NOTIFICATIONS AS READ
router.put("/read-all", authMiddleware, async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user.userId, isRead: false },
      { $set: { isRead: true } }
    );

    res.status(200).json({
      message: "All notifications marked as read",
      unreadCount: 0
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update notifications right now"
    });
  }
});

// MARK ONE NOTIFICATION AS READ
router.put("/:id/read", authMiddleware, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid notification ID"
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        recipient: req.user.userId
      },
      { $set: { isRead: true } },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found"
      });
    }

    res.status(200).json({
      message: "Notification marked as read",
      notification
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update notification right now"
    });
  }
});

module.exports = router;
