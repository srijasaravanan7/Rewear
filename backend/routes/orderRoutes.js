const express = require("express");
const router = express.Router();

const Order = require("../models/Order");
const Product = require("../models/Product");
const authMiddleware = require("../middleware/authMiddleware");
const { notifyUser } = require("../utils/notifications");

const ORDER_STATUSES = Order.ORDER_STATUSES;
const PAYMENT_STATUSES = Order.PAYMENT_STATUSES;
const PAYMENT_METHODS = ["Cash on Delivery"];

const ORDER_TRANSITIONS = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Out for Delivery", "Cancelled"],
  "Out for Delivery": ["Delivered"],
  Delivered: [],
  Cancelled: []
};

// Cash is handed over directly between buyer and seller, so the seller can
// confirm collection once the order has moved past the initial stage.
const CASH_COLLECTIBLE_STATUSES = ["Confirmed", "Out for Delivery", "Delivered"];

const PRODUCT_FIELDS = "title description image price category condition";

function normalizeOrderStatus(value) {
  if (value === "Shipped") return "Out for Delivery";
  return ORDER_STATUSES.includes(value) ? value : "Pending";
}

function normalizePaymentStatus(value) {
  if (value === "Paid") return "Cash Collected";
  return PAYMENT_STATUSES.includes(value) ? value : "Cash Pending";
}

function formatOrder(order) {
  const plain = order.toObject ? order.toObject() : order;

  return {
    ...plain,
    quantity: plain.quantity || 1,
    orderStatus: normalizeOrderStatus(
      plain.orderStatus ||
        (plain.status === "Cancelled" ? "Cancelled" : "Pending")
    ),
    paymentStatus: normalizePaymentStatus(plain.paymentStatus)
  };
}

function readDeliveryAddress(body) {
  const address = body && typeof body === "object" ? body : {};

  return {
    fullName: String(address.fullName || "").trim(),
    phone: String(address.phone || "").trim(),
    houseNumber: String(address.houseNumber || "").trim(),
    street: String(address.street || "").trim(),
    city: String(address.city || "").trim(),
    state: String(address.state || "").trim(),
    pincode: String(address.pincode || "").trim()
  };
}

function validateDeliveryAddress(address) {
  const required = [
    address.fullName,
    address.phone,
    address.houseNumber,
    address.street,
    address.city,
    address.state,
    address.pincode
  ];

  if (required.some((value) => !value)) {
    return "Please fill all delivery details";
  }

  if (address.fullName.length < 2) {
    return "Please enter a valid full name";
  }

  if (!/^[0-9]{10}$/.test(address.phone)) {
    return "Please enter a valid 10-digit phone number";
  }

  if (!/^[0-9]{6}$/.test(address.pincode)) {
    return "Please enter a valid 6-digit PIN code";
  }

  return "";
}

async function loadPopulatedOrder(orderId) {
  return Order.findById(orderId)
    .populate("product", PRODUCT_FIELDS)
    .populate("seller", "name")
    .populate("buyer", "name");
}

// PLACE ORDER
router.post("/", authMiddleware, async (req, res) => {
  let claimedProduct = null;

  try {
    const { productId, termsAccepted } = req.body;
    const deliveryAddress = readDeliveryAddress(req.body.deliveryAddress);
    const paymentMethod = String(
      req.body.paymentMethod || "Cash on Delivery"
    ).trim();

    if (!productId) {
      return res.status(400).json({
        message: "Product ID is required"
      });
    }

    if (!termsAccepted) {
      return res.status(400).json({
        message: "Please accept the Terms and Conditions before placing your order"
      });
    }

    const addressError = validateDeliveryAddress(deliveryAddress);

    if (addressError) {
      return res.status(400).json({
        message: addressError
      });
    }

    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        message: "Selected payment method is not available"
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    if (product.seller.toString() === req.user.userId) {
      return res.status(400).json({
        message: "You cannot buy your own product"
      });
    }

    if (product.status !== "Available") {
      return res.status(400).json({
        message: "This product is no longer available"
      });
    }

    const existingOrder = await Order.findOne({
      product: product._id,
      orderStatus: { $ne: "Cancelled" }
    });

    if (existingOrder) {
      return res.status(400).json({
        message: "This product has already been purchased"
      });
    }

    // Atomically reserve the product so two buyers cannot order it together.
    claimedProduct = await Product.findOneAndUpdate(
      { _id: product._id, status: "Available" },
      { $set: { status: "Sold" } },
      { new: true }
    );

    if (!claimedProduct) {
      return res.status(400).json({
        message: "This product is no longer available"
      });
    }

    const order = new Order({
      buyer: req.user.userId,
      seller: product.seller,
      product: product._id,
      productTitle: product.title,
      price: product.price,
      quantity: 1,
      deliveryAddress,
      paymentMethod,
      paymentStatus: "Cash Pending",
      orderStatus: "Pending",
      termsAcceptedAt: new Date()
    });

    await order.save();

    const populatedOrder = await loadPopulatedOrder(order._id);
    const io = req.app.get("io");
    const buyerName = populatedOrder?.buyer?.name || "A buyer";
    const sellerId = populatedOrder?.seller?._id || product.seller;

    await notifyUser(io, {
      recipient: sellerId,
      type: "order",
      title: "New order received",
      message: `${buyerName} placed an order for "${product.title}". Collect ₹${product.price} in cash when you hand over the item.`,
      link: "/seller-orders",
      meta: { orderId: order._id, productId: product._id }
    });

    await notifyUser(io, {
      recipient: req.user.userId,
      type: "order",
      title: "Order placed successfully",
      message: `Your order for "${product.title}" has been placed successfully. Order ID: ${order._id}.`,
      link: "/my-orders",
      meta: { orderId: order._id, productId: product._id }
    });

    res.status(201).json({
      message: "Order placed successfully",
      order: formatOrder(populatedOrder)
    });

  } catch (error) {
    if (claimedProduct) {
      await Product.findByIdAndUpdate(claimedProduct._id, {
        status: "Available"
      }).catch(() => {});
    }

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid product ID"
      });
    }

    res.status(500).json({
      message: "Unable to place order right now. Please try again."
    });
  }
});

// GET LOGGED-IN USER'S ORDERS (BUYER)
router.get("/my-orders", authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find({
      buyer: req.user.userId
    })
      .populate("product", PRODUCT_FIELDS)
      .populate("seller", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: orders.length,
      orders: orders.map(formatOrder)
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to load orders right now"
    });
  }
});

// GET ORDERS FOR THE LOGGED-IN SELLER
router.get("/seller-orders", authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find({
      seller: req.user.userId
    })
      .populate("product", PRODUCT_FIELDS)
      .populate("buyer", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: orders.length,
      orders: orders.map(formatOrder)
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to load orders right now"
    });
  }
});

// GET A SINGLE ORDER (BUYER OR SELLER ONLY)
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const order = await loadPopulatedOrder(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    const userId = req.user.userId;
    const buyerId = String(order.buyer?._id || order.buyer);
    const sellerId = String(order.seller?._id || order.seller);

    if (buyerId !== userId && sellerId !== userId) {
      return res.status(403).json({
        message: "You do not have access to this order"
      });
    }

    res.status(200).json({
      order: formatOrder(order)
    });

  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid order ID"
      });
    }

    res.status(500).json({
      message: "Unable to load order right now"
    });
  }
});

// UPDATE ORDER DELIVERY STATUS (SELLER ONLY)
router.put("/:id/status", authMiddleware, async (req, res) => {
  try {
    const requestedStatusInput = String(
      req.body.orderStatus || req.body.status || ""
    ).trim();
    const requestedStatus = normalizeOrderStatus(requestedStatusInput);

    if (
      !requestedStatusInput ||
      (!ORDER_STATUSES.includes(requestedStatusInput) &&
        requestedStatusInput !== "Shipped")
    ) {
      return res.status(400).json({
        message: "Please select a valid order status"
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    if (order.seller.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "You can only manage orders for your own products"
      });
    }

    const currentStatus = normalizeOrderStatus(order.orderStatus);
    const paymentStatus = normalizePaymentStatus(order.paymentStatus);

    if (currentStatus === requestedStatus) {
      return res.status(400).json({
        message: `Order is already ${requestedStatus}`
      });
    }

    if (
      requestedStatus === "Cancelled" &&
      paymentStatus === "Cash Collected"
    ) {
      return res.status(400).json({
        message:
          "Cash has already been collected for this order, so it cannot be cancelled"
      });
    }

    const allowedNextStatuses = ORDER_TRANSITIONS[currentStatus] || [];

    if (!allowedNextStatuses.includes(requestedStatus)) {
      return res.status(400).json({
        message: `Order cannot be changed from ${currentStatus} to ${requestedStatus}`
      });
    }

    order.orderStatus = requestedStatus;
    await order.save();

    if (requestedStatus === "Cancelled" && order.product) {
      await Product.findOneAndUpdate(
        { _id: order.product, status: "Sold" },
        { $set: { status: "Available" } }
      );
    }

    const populatedOrder = await loadPopulatedOrder(order._id);
    const io = req.app.get("io");

    if (requestedStatus === "Cancelled") {
      await notifyUser(io, {
        recipient: order.buyer,
        type: "order",
        title: "Order cancelled",
        message: `Your order for "${order.productTitle}" was cancelled by the seller.`,
        link: "/my-orders",
        meta: { orderId: order._id }
      });
    } else {
      const statusMessage =
        requestedStatus === "Out for Delivery"
          ? `Your order for "${order.productTitle}" is out for delivery. Pay the seller in cash when you receive it.`
          : `Your order for "${order.productTitle}" is now ${requestedStatus}.`;

      await notifyUser(io, {
        recipient: order.buyer,
        type: "order",
        title: `Order status: ${requestedStatus}`,
        message: statusMessage,
        link: "/my-orders",
        meta: { orderId: order._id }
      });
    }

    res.status(200).json({
      message: "Order status updated successfully",
      order: formatOrder(populatedOrder)
    });

  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid order ID"
      });
    }

    res.status(500).json({
      message: "Unable to update order right now"
    });
  }
});

// MARK CASH AS COLLECTED (SELLER ONLY, AFTER RECEIVING CASH)
router.put("/:id/payment", authMiddleware, async (req, res) => {
  try {
    const requestedPaymentStatus = String(
      req.body.paymentStatus || ""
    ).trim();

    if (requestedPaymentStatus !== "Cash Collected") {
      return res.status(400).json({
        message: "Only marking cash as collected is supported"
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    if (order.seller.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "Only the seller can update payment status"
      });
    }

    const orderStatus = normalizeOrderStatus(order.orderStatus);
    const paymentStatus = normalizePaymentStatus(order.paymentStatus);

    if (paymentStatus === "Cash Collected") {
      return res.status(400).json({
        message: "Cash has already been marked as collected for this order"
      });
    }

    if (orderStatus === "Cancelled") {
      return res.status(400).json({
        message: "Payment cannot be collected for a cancelled order"
      });
    }

    if (!CASH_COLLECTIBLE_STATUSES.includes(orderStatus)) {
      return res.status(400).json({
        message:
          "Cash can be marked as collected once the order is confirmed and you have received the payment"
      });
    }

    order.paymentStatus = "Cash Collected";
    order.paymentCollectedAt = new Date();
    await order.save();

    const populatedOrder = await loadPopulatedOrder(order._id);
    const io = req.app.get("io");

    await notifyUser(io, {
      recipient: order.buyer,
      type: "payment",
      title: "Cash payment collected",
      message: `The seller has marked your cash payment of ₹${order.price} for "${order.productTitle}" as collected.`,
      link: "/my-orders",
      meta: { orderId: order._id }
    });

    res.status(200).json({
      message: "Cash payment marked as collected",
      order: formatOrder(populatedOrder)
    });

  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid order ID"
      });
    }

    res.status(500).json({
      message: "Unable to update payment status right now"
    });
  }
});

module.exports = router;
