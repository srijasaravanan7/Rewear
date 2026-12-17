const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Message = require("../models/Message");
const Notification = require("../models/Notification");
const AdminAction = require("../models/AdminAction");
const { logAdminAction } = require("../utils/adminLog");

router.use(authMiddleware, adminMiddleware);

function isValidId(value) {
  return mongoose.isValidObjectId(value);
}

function safeUser(user) {
  if (!user) return null;
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role || "user",
    isActive: user.isActive !== false,
    createdAt: user.createdAt
  };
}

// DASHBOARD OVERVIEW
router.get("/overview", async (req, res) => {
  try {
    const [
      totalUsers,
      totalAdmins,
      activeUsers,
      inactiveUsers,
      totalProducts,
      availableProducts,
      soldProducts,
      removedProducts,
      totalOrders,
      pendingOrders,
      confirmedOrders,
      outForDeliveryOrders,
      deliveredOrders,
      cancelledOrders,
      cashPendingOrders,
      cashCollectedOrders,
      totalMessages,
      unreadMessages,
      totalNotifications,
      unreadNotifications,
      recentUsers,
      recentProducts,
      recentOrders,
      recentActions
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: "admin" }),
      User.countDocuments({ isActive: { $ne: false } }),
      User.countDocuments({ isActive: false }),
      Product.countDocuments({}),
      Product.countDocuments({ status: "Available" }),
      Product.countDocuments({ status: "Sold" }),
      Product.countDocuments({ status: "Removed" }),
      Order.countDocuments({}),
      Order.countDocuments({ orderStatus: { $in: ["Pending", "Placed"] } }),
      Order.countDocuments({ orderStatus: "Confirmed" }),
      Order.countDocuments({ orderStatus: { $in: ["Out for Delivery", "Shipped"] } }),
      Order.countDocuments({ orderStatus: "Delivered" }),
      Order.countDocuments({ orderStatus: "Cancelled" }),
      Order.countDocuments({ paymentStatus: { $ne: "Cash Collected" } }),
      Order.countDocuments({ paymentStatus: "Cash Collected" }),
      Message.countDocuments({}),
      Message.countDocuments({ readAt: null }),
      Notification.countDocuments({}),
      Notification.countDocuments({ readAt: null }),
      User.find({}).select("name email role isActive createdAt").sort({ createdAt: -1 }).limit(5),
      Product.find({}).select("title price status createdAt").populate("seller", "name email").sort({ createdAt: -1 }).limit(5),
      Order.find({}).select("orderStatus paymentStatus totalAmount createdAt").populate("buyer", "name email").populate("seller", "name email").sort({ createdAt: -1 }).limit(5),
      AdminAction.find({}).populate("admin", "name email").sort({ createdAt: -1 }).limit(8)
    ]);

    const buyersAgg = await Order.distinct("buyer");
    const sellersAgg = await Product.distinct("seller");

    res.status(200).json({
      stats: {
        users: {
          total: totalUsers,
          admins: totalAdmins,
          normalUsers: Math.max(totalUsers - totalAdmins, 0),
          active: activeUsers,
          inactive: inactiveUsers,
          buyers: buyersAgg.length,
          sellers: sellersAgg.length
        },
        products: {
          total: totalProducts,
          available: availableProducts,
          sold: soldProducts,
          removed: removedProducts
        },
        orders: {
          total: totalOrders,
          pending: pendingOrders,
          confirmed: confirmedOrders,
          outForDelivery: outForDeliveryOrders,
          delivered: deliveredOrders,
          cancelled: cancelledOrders,
          cashPending: cashPendingOrders,
          cashCollected: cashCollectedOrders
        },
        messages: {
          total: totalMessages,
          unread: unreadMessages
        },
        notifications: {
          total: totalNotifications,
          unread: unreadNotifications
        }
      },
      recent: {
        users: recentUsers.map(safeUser),
        products: recentProducts.map((p) => ({
          id: p._id,
          title: p.title,
          price: p.price,
          status: p.status,
          seller: p.seller ? { name: p.seller.name, email: p.seller.email } : null,
          createdAt: p.createdAt
        })),
        orders: recentOrders.map((o) => ({
          id: o._id,
          orderStatus: o.orderStatus,
          paymentStatus: o.paymentStatus,
          totalAmount: o.totalAmount,
          buyer: o.buyer ? { name: o.buyer.name, email: o.buyer.email } : null,
          seller: o.seller ? { name: o.seller.name, email: o.seller.email } : null,
          createdAt: o.createdAt
        })),
        adminActions: recentActions.map((a) => ({
          id: a._id,
          action: a.action,
          targetType: a.targetType,
          targetId: a.targetId,
          details: a.details,
          admin: a.admin ? { name: a.admin.name, email: a.admin.email } : null,
          createdAt: a.createdAt
        }))
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load admin overview right now"
    });
  }
});

// LIST USERS
router.get("/users", async (req, res) => {
  try {
    const users = await User.find({})
      .select("name email phone role isActive createdAt")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: users.length,
      users: users.map(safeUser)
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load users right now"
    });
  }
});

// UPDATE USER (role / active status) - no self-lockout/demotion
router.put("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isSelf = String(user._id) === String(req.user.userId);
    const updates = {};

    if (typeof req.body.isActive === "boolean") {
      if (isSelf && req.body.isActive === false) {
        return res.status(400).json({
          message: "You cannot deactivate your own admin account"
        });
      }
      updates.isActive = req.body.isActive;
    }

    if (typeof req.body.role === "string") {
      const role = req.body.role === "admin" ? "admin" : req.body.role === "user" ? "user" : null;
      if (!role) {
        return res.status(400).json({ message: "Invalid role" });
      }

      if (isSelf && role !== "admin") {
        return res.status(400).json({
          message: "You cannot remove your own admin role"
        });
      }

      if (user.role === "admin" && role !== "admin") {
        const otherAdmins = await User.countDocuments({
          _id: { $ne: user._id },
          role: "admin",
          isActive: { $ne: false }
        });

        if (otherAdmins === 0) {
          return res.status(400).json({
            message: "At least one active admin account must remain"
          });
        }
      }

      updates.role = role;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No valid updates provided" });
    }

    Object.assign(user, updates);
    await user.save();

    await logAdminAction({
      adminId: req.user.userId,
      action: "update_user",
      targetType: "user",
      targetId: user._id,
      details: `Updated user ${user.email}: ${Object.keys(updates).join(", ")}`
    });

    res.status(200).json({
      message: "User updated successfully",
      user: safeUser(user)
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update user right now"
    });
  }
});

// LIST PRODUCTS
router.get("/products", async (req, res) => {
  try {
    const products = await Product.find({})
      .populate("seller", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: products.length,
      products: products.map((p) => ({
        id: p._id,
        title: p.title,
        price: p.price,
        category: p.category,
        condition: p.condition,
        status: p.status,
        seller: p.seller ? { id: p.seller._id, name: p.seller.name, email: p.seller.email } : null,
        createdAt: p.createdAt
      }))
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load products right now"
    });
  }
});

// UPDATE PRODUCT STATUS (admin moderation)
router.put("/products/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const status = String(req.body.status || "");

    if (!isValidId(id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    if (!Product.PRODUCT_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid product status" });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    product.status = status;
    await product.save();

    await logAdminAction({
      adminId: req.user.userId,
      action: "update_product_status",
      targetType: "product",
      targetId: product._id,
      details: `Set product "${product.title}" status to ${status}`
    });

    res.status(200).json({
      message: "Product status updated successfully",
      product: {
        id: product._id,
        title: product.title,
        status: product.status
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update product right now"
    });
  }
});

// LIST ORDERS
router.get("/orders", async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate("buyer", "name email")
      .populate("seller", "name email")
      .populate("product", "title price status")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: orders.length,
      orders: orders.map((o) => ({
        id: o._id,
        buyer: o.buyer ? { id: o.buyer._id, name: o.buyer.name, email: o.buyer.email } : null,
        seller: o.seller ? { id: o.seller._id, name: o.seller.name, email: o.seller.email } : null,
        product: o.product ? { id: o.product._id, title: o.product.title, status: o.product.status } : null,
        quantity: o.quantity,
        totalAmount: o.totalAmount,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        orderStatus: o.orderStatus,
        createdAt: o.createdAt
      }))
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load orders right now"
    });
  }
});

// ADMIN ACTION LOG
router.get("/actions", async (req, res) => {
  try {
    const actions = await AdminAction.find({})
      .populate("admin", "name email")
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      count: actions.length,
      actions: actions.map((a) => ({
        id: a._id,
        action: a.action,
        targetType: a.targetType,
        targetId: a.targetId,
        details: a.details,
        admin: a.admin ? { name: a.admin.name, email: a.admin.email } : null,
        createdAt: a.createdAt
      }))
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load admin activity right now"
    });
  }
});

module.exports = router;
