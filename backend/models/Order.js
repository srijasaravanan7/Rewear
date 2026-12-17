const mongoose = require("mongoose");

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Out for Delivery",
  "Delivered",
  "Cancelled"
];

const PAYMENT_STATUSES = ["Cash Pending", "Cash Collected"];

const orderSchema = new mongoose.Schema({
  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
  },

  productTitle: {
    type: String,
    required: true,
    trim: true
  },

  price: {
    type: Number,
    required: true
  },

  quantity: {
    type: Number,
    default: 1,
    min: 1
  },

  deliveryAddress: {
    fullName: {
      type: String,
      required: true,
      trim: true
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    houseNumber: {
      type: String,
      required: true,
      trim: true
    },

    street: {
      type: String,
      required: true,
      trim: true
    },

    city: {
      type: String,
      required: true,
      trim: true
    },

    state: {
      type: String,
      required: true,
      trim: true
    },

    pincode: {
      type: String,
      required: true,
      trim: true
    }
  },

  paymentMethod: {
    type: String,
    required: true,
    default: "Cash on Delivery",
    trim: true
  },

  paymentStatus: {
    type: String,
    enum: PAYMENT_STATUSES,
    default: "Cash Pending"
  },

  paymentCollectedAt: {
    type: Date
  },

  orderStatus: {
    type: String,
    enum: ORDER_STATUSES,
    default: "Pending"
  },

  termsAcceptedAt: {
    type: Date
  }
}, {
  timestamps: true
});

orderSchema.statics.ORDER_STATUSES = ORDER_STATUSES;
orderSchema.statics.PAYMENT_STATUSES = PAYMENT_STATUSES;

module.exports = mongoose.model("Order", orderSchema);
