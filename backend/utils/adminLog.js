const AdminAction = require("../models/AdminAction");

async function logAdminAction({ adminId, action, targetType, targetId = "", details = "" }) {
  try {
    if (!adminId || !action || !targetType) return null;

    return await AdminAction.create({
      admin: adminId,
      action,
      targetType,
      targetId: String(targetId || ""),
      details: String(details || "")
    });
  } catch {
    // Logging must not block admin actions.
    return null;
  }
}

module.exports = { logAdminAction };
