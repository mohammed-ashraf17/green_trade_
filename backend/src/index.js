import bootstrap from "./app.controller.js";
import { MessageModel } from "./DB/models/index.model.js";

bootstrap();

// ── Auto-delete messages older than 7 days ────────────────
// Runs every hour
setInterval(async () => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const result = await MessageModel.deleteMany({ createdAt: { $lt: sevenDaysAgo } });
    if (result.deletedCount > 0) {
      console.log(`🗑️  Auto-deleted ${result.deletedCount} messages older than 7 days`);
    }
  } catch (err) {
    console.error("Auto-delete messages error:", err.message);
  }
}, 60 * 60 * 1000); // every hour
