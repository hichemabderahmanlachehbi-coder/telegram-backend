// تم تعديل جلب التوكن ليكون آمناً 100% عبر البيئة السحابية
const BOT_TOKEN = process.env.BOT_TOKEN;
const CHAT_ID = process.env.CHAT_ID;

const express = require("express");
const cors = require("cors");
const path = require("path");
const app = express();

app.use(cors());
app.use(express.json());

// تشغيل الملفات الثابتة إذا كانت متوفرة
app.use(express.static(path.resolve(__dirname, "..")));

console.log("🚀 SERVER STARTED");

/* =========================
   استقبال الطلب من الموقع
========================= */
app.post("/order", async (req, res) => {
  try {
    const { name, phone, wilaya, commune, address, pack, deliveryType, total } =
      req.body;

    console.log("ORDER RECEIVED:", req.body);

    // التحقق من البيانات المطلوبة
    if (!name || !wilaya || !pack) {
      return res.status(400).json({
        message: "بيانات ناقصة",
      });
    }

    // التحقق من وجود التوكنات لضمان عدم توقف السيرفر
    if (!BOT_TOKEN || !CHAT_ID) {
      console.error(
        "❌ خطأ: BOT_TOKEN أو CHAT_ID غير معرفين في إعدادات السيرفر!",
      );
      return res.status(500).json({ message: "خطأ في إعدادات البوت السحابية" });
    }

    const deliveryLabel =
      deliveryType === "home" ? "🏠 المنزل" : "📦 مكتب التوصيل";

    // رسالة الطلب
    const orderMessage = `
🛒 طلب جديد

👤 الاسم: ${name}
📞 الهاتف: ${phone || "غير متوفر"}
📍 الولاية: ${wilaya}
🏘 البلدية: ${commune || "غير متوفر"}
🏠 العنوان: ${address || "غير متوفر"}
📦 الباك: ${pack} قرورة
🚚 التوصيل: ${deliveryLabel}
💰 المجموع: ${total || 0} دج
`;

    // إرسال تفاصيل الطلب إلى Telegram
    const response = await fetch(
      `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: orderMessage,
        }),
      },
    );

    const data = await response.json();
    console.log("Telegram response:", data);

    if (!data.ok) {
      return res.status(500).json({
        message: "فشل إرسال الرسالة إلى Telegram",
      });
    }

    // الرد على المتصفح فورًا
    res.json({
      success: true,
      message: "تم إرسال الطلب بنجاح",
    });

    // إرسال رسالة تنظيمية ثانية في الخلفية
    fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: `
━━━━━━━━━━━━━━

✅ تم تسجيل الطلب بنجاح

📌 الحالة: قيد المعالجة
📦 لم يتم الشحن بعد

⚠️ لا تقم بشحن هذا الطلب مرتين.

━━━━━━━━━━━━━━
`,
      }),
    }).catch((err) => {
      console.error("خطأ في إرسال رسالة التأكيد:", err);
    });
  } catch (error) {
    console.error("ERROR:", error);
    return res.status(500).json({
      message: "خطأ في السيرفر",
    });
  }
});

/* =========================
   الصفحة الرئيسية
========================= */
app.get("/", (req, res) => {
  res.send("✅ Server is running successfully on Hugging Face!");
});

/* =========================
   تشغيل السيرفر
========================= */
// تعديل المنفذ ليتوافق إجبارياً مع منافذ الـ Docker في الاستضافات
const PORT = process.env.PORT || 7860;

app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
