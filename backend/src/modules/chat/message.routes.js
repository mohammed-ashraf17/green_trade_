import { Router } from "express";
import { userAuth } from "../../common/middleware/authentication.js";
import { asyncHandler, AppError } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { ChatModel, MessageModel } from "../../DB/models/index.model.js";
import { uploadSingle, uploadMedia } from "../../common/middleware/multer.js";
import { uploadBufferToCloud } from "../../common/utils/cloudinary.js";
import { AdminProductModel, NotificationModel } from "../../DB/models/index.model.js";

const router = Router();
router.use(userAuth);

// POST /messages - send text/image/voice
router.post("/", uploadMedia("media"), asyncHandler(async (req, res) => {
  const { chatId, content, type = "text" } = req.body;
  if (!chatId) throw new AppError("chatId is required", 400);
  if (!content && !req.file) throw new AppError("content or media is required", 400);

  const chat = await ChatModel.findOne({ _id: chatId, participants: req.user._id });
  if (!chat) throw new AppError("Chat not found", 404);

  let mediaUrl = null;
  if (req.file) {
    const uploaded = await uploadBufferToCloud(req.file.buffer, "green_trade/chat_media");
    mediaUrl = uploaded.secure_url;
  }

  const message = await MessageModel.create({
    chat: chatId,
    sender: req.user._id,
    content: content || "",
    type: req.file ? (req.file.mimetype.startsWith("audio") ? "voice" : "image") : type,
    mediaUrl,
  });

  await ChatModel.findByIdAndUpdate(chatId, { lastMessage: message._id, lastMessageAt: new Date() });
  await message.populate("sender", "userName profilePicture");

  // ── Notify the other participant if they haven't read ───
  const otherParticipantId = chat.participants.find(p => p.toString() !== req.user._id.toString());
  if (otherParticipantId) {
    // Count unread messages from this sender in this chat
    const unreadCount = await MessageModel.countDocuments({
      chat: chatId,
      sender: req.user._id,
      isRead: false,
    });
    // Only create a notification if this is the first unread message (avoid spam)
    if (unreadCount <= 1) {
      await NotificationModel.create({
        user: otherParticipantId,
        type: "new_message",
        title: "New Message",
        body: `${req.user.userName || "Someone"} sent you a message`,
        data: { chatId, senderId: req.user._id, redirectTo: "/dashboard/chat" },
        isRead: false,
      });
    }
  }

  // ── AI Bot trigger ────────────────────────────────────
  if (content?.startsWith("/bot") || type === "bot") {
    const botReply = await generateBotReply(content, req.user._id);
    const botMessage = await MessageModel.create({ chat: chatId, sender: req.user._id, content: botReply, type: "bot" });
    await botMessage.populate("sender", "userName profilePicture");
    return successResponse(res, { message: "Message sent", data: { message: await message.populate("sender", "userName profilePicture"), botReply: botMessage }, statusCode: 201 });
  }

  successResponse(res, { message: "Message sent", data: message, statusCode: 201 });
}));

// GET /messages/:chatId
router.get("/:chatId", asyncHandler(async (req, res) => {
  const { page = 1, limit = 30 } = req.query;
  const chat = await ChatModel.findOne({ _id: req.params.chatId, participants: req.user._id });
  if (!chat) throw new AppError("Chat not found", 404);

  const [messages, total] = await Promise.all([
    MessageModel.find({ chat: req.params.chatId })
      .populate("sender", "userName profilePicture _id")
      .skip((page - 1) * limit).limit(Number(limit)).sort({ createdAt: -1 }),
    MessageModel.countDocuments({ chat: req.params.chatId }),
  ]);

  // Mark messages from the other participant as read
  await MessageModel.updateMany(
    { chat: req.params.chatId, sender: { $ne: req.user._id }, isRead: false },
    { isRead: true }
  );

  successResponse(res, { message: "Messages fetched", data: { messages: messages.reverse(), total, pages: Math.ceil(total / limit) } });
}));

// ── Standalone Floating Chatbot endpoint (no chat room needed) ──
router.post("/bot/ask", asyncHandler(async (req, res) => {
  const { question } = req.body;
  if (!question) throw new AppError("question is required", 400);
  const reply = await generateBotReply(question, req.user._id);
  successResponse(res, { message: "Bot reply", data: { reply } });
}));

// ── Bot brain ─────────────────────────────────────────────────
async function generateBotReply(content, userId) {
  const { FarmerCropModel } = await import("../../DB/models/farmerCrop.model.js");
  const { UserModel } = await import("../../DB/models/user.model.js");
  const query = (content || "").replace("/bot", "").trim().toLowerCase();

  const [adminProducts, availableCrops] = await Promise.all([
    AdminProductModel.find({ isActive: true }).populate("category", "name"),
    FarmerCropModel.find({ status: "available" }).sort({ pricePerUnit: 1 }).limit(50)
      .populate("farmer", "userName").populate("adminProduct", "officialPrice name"),
  ]);

  // ── Empty query: full greeting ────────────────────────────
  if (!query) return `مرحباً! 👋 أنا المساعد الذكي لـ Green Trade.

يمكنني مساعدتك في:
• أسعار المنتجات الرسمية وعروض المزارعين
• أرخص المنتجات المتاحة وأفضل الخصومات
• كيفية التسجيل وإنشاء حساب
• كيفية رفع أو شراء المنتجات
• طرق الدفع (كاش / فيزا)
• تأكيد التوصيل والطلبات
• الدردشة المباشرة بين المزارعين والتجار
• لوحة التحكم والإحصائيات
• إدارة الملف الشخصي
• نظام الإشعارات

اسألني مثلاً: سعر الطماطم | أرخص المنتجات | كيف أسجل | طرق الدفع`;

  // ── Registration / Sign up ────────────────────────────────
  if (query.includes("تسجيل") || query.includes("حساب") || query.includes("register") || query.includes("sign up") || query.includes("انشاء") || query.includes("إنشاء") || query.includes("انضم") || query.includes("join")) {
    return `📝 **كيفية التسجيل في Green Trade:**

1. اضغط على زر "Get Started" أو "إنشاء حساب" في الصفحة الرئيسية
2. اختر دورك: **مزارع** (Farmer) أو **تاجر** (Trader)
3. أدخل بياناتك: الاسم، الإيميل، كلمة المرور، رقم الهاتف، والعنوان
4. يمكنك رفع صورة شخصية (اختياري)
5. ستصلك رسالة تحقق على بريدك الإلكتروني
6. أدخل الكود المرسل لتفعيل حسابك
7. سجّل الدخول وابدأ التداول!

💡 يمكنك أيضاً التسجيل عبر حساب Google مباشرة.`;
  }

  // ── Sign in / Login ───────────────────────────────────────
  if (query.includes("دخول") || query.includes("login") || query.includes("sign in") || query.includes("كلمة مرور") || query.includes("password") || query.includes("نسيت")) {
    return `🔑 **تسجيل الدخول:**

• اذهب إلى صفحة Sign In وأدخل الإيميل وكلمة المرور
• أو استخدم "Sign in with Google" للدخول السريع

**نسيت كلمة المرور؟**
1. اضغط "Forgot password?" في صفحة تسجيل الدخول
2. أدخل بريدك الإلكتروني
3. ستصلك رسالة برمز التحقق
4. أدخل الرمز وأنشئ كلمة مرور جديدة`;
  }

  // ── Orders ────────────────────────────────────────────────
  if (query.includes("طلب") || query.includes("order") || query.includes("شراء") || query.includes("buy") || query.includes("شتري") || query.includes("اشتري")) {
    return `🛒 **نظام الطلبات:**

**للتجار (شراء):**
1. اذهب إلى Marketplace وابحث عن المنتج المطلوب
2. اضغط على المنتج وأدخل الكمية المطلوبة
3. اختر طريقة الدفع (كاش أو فيزا)
4. أضف عنوان التوصيل
5. أرسل الطلب وانتظر موافقة المزارع

**للمزارعين (استلام):**
• تظهر الطلبات في Dashboard → Orders
• يمكنك قبول الطلب ✅ أو رفضه ❌ مع ذكر السبب
• عند إتمام التوصيل، يؤكد التاجر الاستلام

📊 يمكن متابعة جميع الطلبات من قسم Orders في لوحة التحكم.`;
  }

  // ── Chat / messaging ──────────────────────────────────────
  if (query.includes("دردشة") || query.includes("رسالة") || query.includes("chat") || query.includes("message") || query.includes("تواصل") || query.includes("كلم")) {
    return `💬 **نظام الدردشة المباشرة:**

• يمكن للمزارعين والتجار التواصل المباشر عبر الدردشة
• ادخل قسم **Chat** من القائمة الجانبية
• يمكنك إرسال: نصوص، صور، ورسائل صوتية
• عند وصول رسالة جديدة، تظهر إشعار في الشريط الجانبي
• تُحدَّث عدد الرسائل الغير مقروءة تلقائياً

💡 يمكن بدء محادثة مع المزارع مباشرة من صفحة تفاصيل المنتج.`;
  }

  // ── Notifications ─────────────────────────────────────────
  if (query.includes("إشعار") || query.includes("اشعار") || query.includes("notification") || query.includes("تنبيه") || query.includes("جديد")) {
    return `🔔 **نظام الإشعارات:**

تصلك إشعارات تلقائية عند:
• وصول رسالة دردشة جديدة
• قبول أو رفض طلبك
• إضافة منتج جديد في السوق الرسمي (للمزارعين)
• تأكيد الدفع والتوصيل

يمكن مراجعة جميع الإشعارات من:
**Dashboard → Notifications** أو أيقونة الجرس في الشريط العلوي.`;
  }

  // ── Profile / Account ─────────────────────────────────────
  if (query.includes("ملف") || query.includes("profile") || query.includes("بيانات") || query.includes("تحديث") || query.includes("update") || query.includes("صورة شخصية")) {
    return `👤 **إدارة الملف الشخصي:**

من **Dashboard → Profile** يمكنك:
• تغيير الاسم ورقم الهاتف والعنوان
• رفع أو تغيير الصورة الشخصية وصورة الغلاف
• تغيير كلمة المرور
• تبديل المظهر (Dark / Light mode)

💡 يمكن مشاركة رابط ملفك الشخصي مع الآخرين.`;
  }

  // ── Analytics / Dashboard stats ───────────────────────────
  if (query.includes("إحصاء") || query.includes("analytics") || query.includes("تحليل") || query.includes("إيراد") || query.includes("ربح") || query.includes("dashboard")) {
    return `📊 **لوحة التحليلات:**

من **Dashboard → Analytics** يمكنك مشاهدة:
• إجمالي الإيرادات والطلبات
• رسم بياني لأداء المبيعات شهرياً
• أكثر المنتجات مبيعاً
• إحصاءات الطلبات (مكتمل / معلق / مرفوض)
• طرق الدفع الأكثر استخداماً

المزارعون يرون أرباحهم ورصيدهم، والتجار يرون مشترياتهم وإنفاقهم.`;
  }

  // ── Admin panel ───────────────────────────────────────────
  if (query.includes("admin") || query.includes("مدير") || query.includes("ادمن") || query.includes("لوحة الادارة") || query.includes("إدارة")) {
    return `⚙️ **لوحة الإدارة (Admin Panel):**

المدير يملك صلاحية كاملة على:
• **Users**: عرض / تعليق / حذف أي مستخدم (مع حذف بياناته تلقائياً)
• **Orders**: عرض وحذف جميع الطلبات
• **Payments**: عرض وحذف سجلات الدفع
• **Official Market**: إضافة / تعديل / حذف المنتجات الرسمية
• **Farmer Market**: عرض / إخفاء / حذف قوائم المزارعين
• **Analytics**: إحصاءات شاملة للمنصة بأكملها

⚠️ عند حذف مزارع، تُحذف جميع محاصيله ورسائله وطلباته تلقائياً.`;
  }

  // ── Roles: farmer vs trader ───────────────────────────────
  if (query.includes("مزارع") || query.includes("تاجر") || query.includes("farmer") || query.includes("trader") || query.includes("دور") || query.includes("role") || query.includes("فرق")) {
    return `👥 **الأدوار في المنصة:**

**المزارع (Farmer):**
• يضيف محاصيله للسوق
• يستقبل ويقبل طلبات الشراء
• يتابع أرباحه وطلباته
• يتواصل مع التجار عبر الدردشة

**التاجر (Trader):**
• يتصفح السوق ويشتري من المزارعين
• يتابع طلباته ويؤكد الاستلام
• يتواصل مع المزارعين مباشرة
• يمكنه حذف أي قائمة من السوق

**المدير (Admin):**
• يشرف على كل شيء في المنصة
• يضيف المنتجات الرسمية وأسعارها القصوى
• يدير المستخدمين والطلبات والمدفوعات`;
  }

  // ── Delivery confirmation ─────────────────────────────────
  if (query.includes("توصيل") || query.includes("delivery") || query.includes("تأكيد") || query.includes("استلام")) {
    return `🚚 **تأكيد التوصيل:**

عند استلام الشحنة، يرسل التاجر تأكيداً يشمل:
• صورة المنتج عند الاستلام
• صورة لوحة ترخيص السيارة (للتحقق)
• ملاحظات اختيارية

هذا يحمي حقوق المزارع ويؤكد إتمام الصفقة بشكل رسمي.
بعد التأكيد، يُحوَّل المبلغ إلى رصيد المزارع.`;
  }

  // ── Payment ───────────────────────────────────────────────
  if (query.includes("دفع") || query.includes("payment") || query.includes("فيزا") || query.includes("visa") || query.includes("كاش") || query.includes("cash") || query.includes("سداد")) {
    return `💳 **طرق الدفع:**

• **كاش**: يتم الدفع عند الاستلام الفعلي للشحنة
• **فيزا**: دفع إلكتروني آمن وفوري عند تأكيد الطلب

عند اختيار الفيزا، تظهر نافذة آمنة لإدخال بيانات البطاقة.
يُحوَّل المبلغ للمزارع بعد تأكيد التوصيل ناقصاً عمولة المنصة.

💡 عمولة المنصة تُحتسب تلقائياً وتظهر في تفاصيل الطلب.`;
  }

  // ── Add product / upload crop ─────────────────────────────
  if (query.includes("رفع") || query.includes("upload") || query.includes("إضافة") || query.includes("اضافة") || query.includes("add crop") || query.includes("محصول") || query.includes("أضف")) {
    return `📤 **كيفية إضافة محصول (للمزارعين):**

1. Dashboard → My Crops → زر "Add Crop"
2. اختر المنتج من قائمة السوق الرسمي (إلزامي)
3. حدد السعر — يجب ألا يتجاوز السعر الرسمي
4. أدخل الكمية والوحدة (كيلو / طن)
5. أضف الصور (حتى 5 صور)
6. حدد المحافظة والموقع الجغرافي
7. اضغط حفظ — يظهر المنتج فوراً في السوق

⚠️ لا يمكن إضافة منتج غير موجود في السوق الرسمي.`;
  }

  // ── Official market ───────────────────────────────────────
  if (query.includes("رسمي") || query.includes("official") || query.includes("سعر رسمي") || query.includes("سقف") || query.includes("حد أقصى")) {
    return `🏛️ **السوق الرسمي:**

السوق الرسمي يحتوي على قائمة المنتجات المعتمدة من الإدارة مع أسعارها القصوى.

• يضعها المدير فقط مع صور وأوصاف لكل منتج
• **المزارعون** ملزمون بعدم تجاوز السعر الرسمي عند رفع محاصيلهم
• **التجار** يمكنهم الاطلاع على الأسعار المرجعية
• عند إضافة منتج جديد، يصل إشعار لجميع المزارعين النشطين

📍 المسار: Dashboard → Official Market`;
  }

  // ── Dark/Light theme ──────────────────────────────────────
  if (query.includes("مظهر") || query.includes("theme") || query.includes("dark") || query.includes("light") || query.includes("ليلي") || query.includes("نهاري") || query.includes("لون")) {
    return `🎨 **تغيير المظهر (Dark / Light Mode):**

• من الصفحة الرئيسية: زر الشمس/القمر في شريط التنقل العلوي
• من داخل لوحة التحكم: الزر السفلي في القائمة الجانبية

يُحفظ اختيارك تلقائياً ويبقى حتى تغييره.`;
  }

  // ── Language ──────────────────────────────────────────────
  if (query.includes("لغة") || query.includes("language") || query.includes("عربي") || query.includes("english") || query.includes("arabic")) {
    return `🌐 **تغيير اللغة:**

• في الصفحة الرئيسية: زر "العربية / English" في الشريط العلوي
• يمكن التبديل بين العربية والإنجليزية بضغطة واحدة
• يُحفظ اختيارك في المتصفح تلقائياً

💡 المنصة تدعم اللغتين بالكامل مع دعم اتجاه RTL للعربية.`;
  }

  // ── Product name match ────────────────────────────────────
  const matchedProduct = adminProducts.find(p =>
    query.includes(p.name.toLowerCase()) ||
    p.name.toLowerCase().split(" ").some(w => w.length > 2 && query.includes(w))
  );

  if (matchedProduct) {
    const listings = availableCrops.filter(c => c.name === matchedProduct.name);
    let reply = `📦 **${matchedProduct.name}**\n💰 السعر الرسمي (الحد الأقصى): ${matchedProduct.officialPrice} جنيه/${matchedProduct.unit}\n`;
    if (listings.length > 0) {
      reply += `\n🌾 عروض المزارعين (${listings.length} عرض):\n`;
      listings.slice(0, 6).forEach(c => {
        const maxP = matchedProduct.officialPrice;
        const disc = Math.round((1 - c.pricePerUnit / maxP) * 100);
        reply += `• ${c.pricePerUnit} جنيه/${c.unit} - ${c.farmer.userName}${disc > 0 ? ` 🔥 خصم ${disc}%` : ""}\n`;
      });
    } else {
      reply += "❌ لا توجد عروض متاحة لهذا المنتج حالياً.";
    }
    return reply;
  }

  // ── Cheapest ──────────────────────────────────────────────
  if (query.includes("أرخص") || query.includes("cheap") || query.includes("رخيص") || query.includes("اقل سعر") || query.includes("lowest")) {
    if (!availableCrops.length) return "❌ لا توجد منتجات متاحة حالياً.";
    let reply = "🏷️ **أرخص المنتجات المتاحة:**\n";
    availableCrops.slice(0, 8).forEach(c => {
      const maxP = c.adminProduct?.officialPrice;
      const disc = maxP ? Math.round((1 - c.pricePerUnit / maxP) * 100) : 0;
      reply += `• ${c.name}: ${c.pricePerUnit} جنيه/${c.unit} - ${c.farmer.userName}${disc > 0 ? ` (خصم ${disc}%)` : ""}\n`;
    });
    return reply;
  }

  // ── Deals / discounts ─────────────────────────────────────
  if (query.includes("عرض") || query.includes("deal") || query.includes("خصم") || query.includes("discount") || query.includes("offer")) {
    const deals = availableCrops.filter(c => c.adminProduct?.officialPrice && c.pricePerUnit < c.adminProduct.officialPrice)
      .sort((a, b) => (1 - b.pricePerUnit / b.adminProduct.officialPrice) - (1 - a.pricePerUnit / a.adminProduct.officialPrice));
    if (!deals.length) return "لا توجد خصومات متاحة حالياً، جميع المنتجات بالسعر الرسمي.";
    let reply = "🔥 **أفضل العروض والخصومات:**\n";
    deals.slice(0, 6).forEach(c => {
      const disc = Math.round((1 - c.pricePerUnit / c.adminProduct.officialPrice) * 100);
      reply += `• ${c.name}: ${c.pricePerUnit} جنيه/${c.unit} (خصم ${disc}%) - ${c.farmer.userName}\n`;
    });
    return reply;
  }

  // ── Product list ──────────────────────────────────────────
  if (query.includes("منتج") || query.includes("product") || query.includes("قائمة") || query.includes("list") || query.includes("متاح") || query.includes("available")) {
    let reply = `📦 **المنتجات في السوق الرسمي (${adminProducts.length} منتج):**\n`;
    adminProducts.forEach((p, i) => { reply += `${i + 1}. ${p.name} — الحد الأقصى: ${p.officialPrice} جنيه/${p.unit}\n`; });
    return reply;
  }

  // ── Help / what can you do ─────────────────────────────────
  if (query.includes("مساعدة") || query.includes("help") || query.includes("ماذا") || query.includes("what can") || query.includes("تقدر") || query.includes("capable")) {
    return `🤖 **ما يمكنني مساعدتك به:**

**📦 المنتجات والأسعار:**
أسعار أي منتج | أرخص المنتجات | أفضل الخصومات | قائمة السوق الرسمي

**🛒 التداول:**
كيفية الشراء | كيفية رفع محصول | نظام الطلبات | تأكيد التوصيل

**💳 الدفع:**
طرق الدفع | كاش أم فيزا | العمولات

**👤 الحساب:**
كيفية التسجيل | تسجيل الدخول | نسيت كلمة المرور | تحديث الملف الشخصي

**🔔 المنصة:**
الإشعارات | الدردشة | الإحصائيات | أدوار المستخدمين | إعدادات المظهر واللغة`;
  }

  return `🤔 لم أفهم سؤالك تماماً. يمكنني مساعدتك في:
• "سعر الطماطم" — أسعار أي منتج
• "أرخص المنتجات" — أفضل الأسعار الآن
• "كيف أسجل" — خطوات إنشاء حساب
• "كيف أشتري" — طريقة الطلب
• "طرق الدفع" — كاش أو فيزا
• "مساعدة" — لرؤية كل ما يمكنني فعله`;
}

export default router;

// ── PATCH /messages/:id/edit — Edit own message ───────────
router.patch("/:id/edit", asyncHandler(async (req, res) => {
  const { content } = req.body;
  if (!content?.trim()) throw new AppError("content is required", 400);

  const message = await MessageModel.findOne({ _id: req.params.id, sender: req.user._id, isDeleted: false });
  if (!message) throw new AppError("Message not found or not yours", 404);
  if (!["text"].includes(message.type)) throw new AppError("Only text messages can be edited", 400);

  message.content = content.trim();
  message.editedAt = new Date();
  await message.save();
  await message.populate("sender", "userName profilePicture");

  successResponse(res, { message: "Message edited", data: message });
}));

// ── PATCH /messages/:id/pin — Toggle pin ─────────────────
router.patch("/:id/pin", asyncHandler(async (req, res) => {
  const message = await MessageModel.findById(req.params.id);
  if (!message) throw new AppError("Message not found", 404);

  // Verify user is a participant of the chat
  const chat = await ChatModel.findOne({ _id: message.chat, participants: req.user._id });
  if (!chat) throw new AppError("Not a participant of this chat", 403);

  message.isPinned = !message.isPinned;
  await message.save();

  successResponse(res, { message: message.isPinned ? "Message pinned" : "Message unpinned", data: { isPinned: message.isPinned } });
}));

// ── DELETE /messages/:id — Soft-delete own message ───────
router.delete("/:id", asyncHandler(async (req, res) => {
  const message = await MessageModel.findOne({ _id: req.params.id, sender: req.user._id });
  if (!message) throw new AppError("Message not found or not yours", 404);

  message.isDeleted = true;
  message.content = "";
  await message.save();

  successResponse(res, { message: "Message deleted" });
}));

// ── DELETE /chats/:chatId — Delete entire chat ───────────
router.delete("/chat/:chatId", asyncHandler(async (req, res) => {
  const chat = await ChatModel.findOne({ _id: req.params.chatId, participants: req.user._id });
  if (!chat) throw new AppError("Chat not found", 404);

  await MessageModel.deleteMany({ chat: chat._id });
  await ChatModel.findByIdAndDelete(chat._id);

  successResponse(res, { message: "Chat deleted" });
}));

// ── POST /messages/location — Send live location ──────────
router.post("/location", asyncHandler(async (req, res) => {
  const { chatId, latitude, longitude, address } = req.body;
  if (!chatId) throw new AppError("chatId is required", 400);
  if (!latitude || !longitude) throw new AppError("latitude and longitude are required", 400);

  const chat = await ChatModel.findOne({ _id: chatId, participants: req.user._id });
  if (!chat) throw new AppError("Chat not found", 404);

  const message = await MessageModel.create({
    chat: chatId,
    sender: req.user._id,
    content: address || `Location: ${latitude}, ${longitude}`,
    type: "location",
    location: { latitude: parseFloat(latitude), longitude: parseFloat(longitude), address: address || "" },
  });

  await ChatModel.findByIdAndUpdate(chatId, { lastMessage: message._id, lastMessageAt: new Date() });
  await message.populate("sender", "userName profilePicture");

  successResponse(res, { message: "Location sent", data: message, statusCode: 201 });
}));
