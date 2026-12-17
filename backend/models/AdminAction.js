const mongoose = require("mongoose");

const adminActionSchema = new mongoose.Schema({
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  action: {
    type: String,
    required: true,
    trim: true
  },
  targetType: {
    type: String,
    enum: ["user", "product", "order", "system"],
    required: true
  },
  targetId: {
    type: String,
    default: ""
  },
  details: {
    type: String,
    default: ""
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("AdminAction", adminActionSchema);
