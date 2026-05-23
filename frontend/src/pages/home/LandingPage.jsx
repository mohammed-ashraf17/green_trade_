import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useLang } from "../../context/LanguageContext";

// ─── SVG Icons ────────────────────────────────────────────
const Ic = {
  fruit:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 3C12 3 8 7 8 12s4 9 4 9"/><path d="M12 3c0 0 4 4 4 9s-4 9-4 9"/><line x1="3" y1="12" x2="21" y2="12"/></svg>,
  veg:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg>,
  legume: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2C8 2 5 5 5 9c0 5 7 13 7 13s7-8 7-13c0-4-3-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>,
  leaf:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg>,
  chart:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  shield: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  map:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  chat:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  truck:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>,
  sun:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
  moon:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
  globe:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  arrow:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>,
  check:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
  star:   <svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  users:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  mail:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  fb:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>,
  tw:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/></svg>,
};

const CROP_IMAGES = [
  { url: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&q=80", label: "Tomatoes" },
  { url: "https://images.unsplash.com/photo-1582515073490-39981397c445?w=400&q=80", label: "Cucumbers" },
  { url: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=400&q=80", label: "Apples" },
  { url: "https://images.unsplash.com/photo-1590779033100-9f60a05a013d?w=400&q=80", label: "Peppers" },
  { url: "https://images.unsplash.com/photo-1601004890684-d8cbf643f5f2?w=400&q=80", label: "Grapes" },
  { url: "https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?w=400&q=80", label: "Pomegranate" },
];

const FARMER_IMG = "https://images.unsplash.com/photo-1589923188900-85dae523342b?w=600&q=80";
const TRADER_IMG = "https://images.unsplash.com/photo-1543286386-713bdd548da4?w=600&q=80";
const MARKET_IMG = "https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=800&q=80";

const T = {
  en: {
    dir: "ltr",
    nav: { brand: "Green Trade", market: "Marketplace", signin: "Sign In", start: "Get Started" },
    heroBadge: "Egypt's Smart Agricultural Platform",
    heroTitle1: "Connecting Farmers",
    heroTitle2: "Directly to Traders",
    heroSub: "A location-based agricultural marketplace with real-time pricing, secure trading, direct voice & image chat, and official price controls — built for Egyptian farmers and traders.",
    heroCta: "Start Trading Free", heroLogin: "Sign In",
    heroStats: [{ n: "10K+", l: "Active Farmers" }, { n: "50K+", l: "Monthly Trades" }, { n: "27", l: "Governorates" }, { n: "99%", l: "Satisfaction" }],
    cropsTitle: "Fresh Produce, Direct from Egyptian Farms",
    cropsSub: "Browse categories across Egypt's fertile lands",
    howTitle: "How Green Trade Works",
    howSub: "Three simple steps to start trading agricultural products",
    steps: [
      { n: "01", title: "Create Your Account",      desc: "Register as a Farmer or Trader in minutes. Verify your identity and set up your profile with your governorate and location.", icon: Ic.users },
      { n: "02", title: "List or Browse Products",  desc: "Farmers list crops with ±10 EGP official price controls. Traders browse Fruits, Vegetables, and Legumes and filter by region and price.", icon: Ic.leaf },
      { n: "03", title: "Order, Chat & Deliver",    desc: "Place secure orders, negotiate via direct chat with voice and image support, confirm delivery with truck details.", icon: Ic.truck },
    ],
    featTitle: "Everything You Need to Trade Smarter",
    featSub: "Purpose-built tools for Egypt's agricultural supply chain",
    features: [
      { icon: Ic.map,    color: "#4caf50", title: "Location-Based Marketplace",  desc: "Products sorted by proximity to reduce delivery time and cost. Find the closest farmer with the best price." },
      { icon: Ic.shield, color: "#42a5f5", title: "Official Price Controls",     desc: "Farmers can only adjust prices ±10 EGP from official admin rates, ensuring fair market pricing for all." },
      { icon: Ic.chart,  color: "#ff9800", title: "Real-Time Analytics",         desc: "Track revenue, monitor order history, and analyze performance with beautiful interactive charts." },
      { icon: Ic.chat,   color: "#ab47bc", title: "Direct Chat with Voice",      desc: "Farmers and traders communicate directly via text, image, and voice messages — no middleman needed." },
      { icon: Ic.truck,  color: "#ef5350", title: "Delivery Tracking",           desc: "Farmers confirm orders with truck plate, driver name and phone. Traders get full delivery visibility." },
      { icon: Ic.leaf,   color: "#26a69a", title: "Dual Marketplace",            desc: "Browse official reference prices and the live farmer-to-trader marketplace separately for full transparency." },
    ],
    catTitle: "Shop by Category",
    catSub: "Automatically classified for easy browsing",
    categories: [
      { name: "Fruits",     icon: Ic.fruit, desc: "Mangoes, Oranges, Grapes, Pomegranate, Apples & more",   color: "#e53935" },
      { name: "Vegetables", icon: Ic.veg, desc: "Tomatoes, Cucumbers, Peppers, Onions, Eggplant & more",  color: "#43a047" },
      { name: "Legumes",    icon: Ic.legume, desc: "Lentils, Chickpeas, Fava Beans, Green Beans & more",     color: "#f9a825" },
    ],
    rolesTitle: "Who Is Green Trade For?",
    farmer: {
      title: "For Farmers",
      points: ["List your crops with fair price controls", "Receive orders directly from traders", "Confirm delivery with driver details", "Track your earnings and analytics", "Chat directly with buyers via voice & image"],
    },
    trader: {
      title: "For Traders",
      points: ["Browse fresh produce by category", "Filter by location and price range", "Place orders and pay securely", "Communicate directly with farmers", "Track all your order history"],
    },
    testimonials: [
      { name: "Ahmed Mostafa", role: "Tomato Farmer, Giza",        text: "Green Trade helped me sell directly without a middleman. I get fair prices and traders come to me now.", rating: 5 },
      { name: "Sara Khalil",   role: "Produce Trader, Cairo",      text: "Finding fresh produce directly from farms near me has never been easier. The delivery tracking is excellent.", rating: 5 },
      { name: "Omar Hassan",   role: "Vegetable Farmer, Fayoum",   text: "The price controls protect me and traders. I know my pricing is fair and transparent.", rating: 4 },
    ],
    testimTitle: "Trusted by Farmers Across Egypt",
    ctaTitle: "Ready to Transform Agricultural Trading?",
    ctaSub: "Join thousands of Egyptian farmers and traders building a better supply chain.",
    ctaBtn: "Create Free Account",
    footerDesc: "Egypt's smart agricultural marketplace connecting farmers and traders through technology and transparency.",
    footCols: [
      { title: "Platform", links: [{ label: "Marketplace", to: "/dashboard/marketplace" }, { label: "Official Market", to: "/dashboard/official-market" }, { label: "Analytics", to: "/dashboard/analytics" }] },
      { title: "Account",  links: [{ label: "Sign In", to: "/login" }, { label: "Register", to: "/register" }, { label: "Profile", to: "/dashboard/profile" }] },
      { title: "Contact",  links: [{ label: "Email Support", href: "mailto:support@greentrade.eg" }, { label: "Live Chat", to: "/dashboard/chat" }] },
    ],
    rights: "© 2025 Green Trade. All rights reserved.",
    getStarted: "Get Started",
  },
  ar: {
    dir: "rtl",
    nav: { brand: "جرين تريد", market: "السوق", signin: "تسجيل الدخول", start: "ابدأ الآن" },
    heroBadge: "منصة التداول الزراعي الذكي في مصر",
    heroTitle1: "ربط المزارعين",
    heroTitle2: "مباشرة بالتجار",
    heroSub: "سوق زراعي قائم على الموقع الجغرافي مع تسعير فوري وتداول آمن ودردشة مباشرة بالصوت والصورة وضوابط أسعار رسمية — مصمم للمزارعين والتجار المصريين.",
    heroCta: "ابدأ التداول مجاناً", heroLogin: "تسجيل الدخول",
    heroStats: [{ n: "+10K", l: "مزارع نشط" }, { n: "+50K", l: "صفقة شهرياً" }, { n: "27", l: "محافظة" }, { n: "99%", l: "رضا العملاء" }],
    cropsTitle: "منتجات طازجة مباشرة من المزارع المصرية",
    cropsSub: "تصفح الفئات من أخصب أراضي مصر",
    howTitle: "كيف يعمل جرين تريد؟",
    howSub: "ثلاث خطوات بسيطة لبدء تداول المنتجات الزراعية",
    steps: [
      { n: "01", title: "إنشاء حسابك",            desc: "سجّل كمزارع أو تاجر في دقائق. تحقق من هويتك وأعد ملف تعريفك بمحافظتك وموقعك.", icon: Ic.users },
      { n: "02", title: "أضف أو تصفح المنتجات",   desc: "المزارعون يضيفون المحاصيل بضوابط السعر ±10 جنيه. التجار يتصفحون الفواكه والخضروات والبقوليات مع تصفية حسب المنطقة.", icon: Ic.leaf },
      { n: "03", title: "اطلب، تحدث، استلم",       desc: "أرسل طلبات آمنة، وتفاوض عبر الدردشة المباشرة بالصوت والصورة، وأكد التسليم ببيانات الشاحنة.", icon: Ic.truck },
    ],
    featTitle: "كل ما تحتاجه للتداول الأذكى",
    featSub: "أدوات مصممة خصيصاً لسلسلة الإمداد الزراعي في مصر",
    features: [
      { icon: Ic.map,    color: "#4caf50", title: "سوق قائم على الموقع",     desc: "المنتجات مرتبة حسب القرب لتقليل وقت التوصيل. ابحث عن أقرب مزارع بأفضل سعر." },
      { icon: Ic.shield, color: "#42a5f5", title: "ضوابط الأسعار الرسمية",   desc: "لا يمكن للمزارعين تعديل الأسعار إلا بحدود ±10 جنيه من الأسعار الإدارية الرسمية." },
      { icon: Ic.chart,  color: "#ff9800", title: "تحليلات فورية",           desc: "تتبع الإيرادات وراقب سجل الطلبات وحلل الأداء بمخططات تفاعلية جميلة." },
      { icon: Ic.chat,   color: "#ab47bc", title: "دردشة مباشرة بالصوت",    desc: "يتواصل المزارعون والتجار مباشرة عبر النصوص والصور والرسائل الصوتية." },
      { icon: Ic.truck,  color: "#ef5350", title: "تتبع التوصيل",            desc: "يؤكد المزارعون الطلبات برقم اللوحة واسم وهاتف السائق." },
      { icon: Ic.leaf,   color: "#26a69a", title: "سوق مزدوج",              desc: "تصفح الأسعار الرسمية وسوق المزارع الحي بشكل منفصل لشفافية كاملة." },
    ],
    catTitle: "تسوق حسب الفئة",
    catSub: "تصنيف تلقائي لتسهيل التصفح",
    categories: [
      { name: "فواكه",    icon: Ic.fruit, desc: "مانجو، برتقال، عنب، رمان، تفاح والمزيد",     color: "#e53935" },
      { name: "خضروات",  icon: Ic.veg, desc: "طماطم، خيار، فلفل، بصل، باذنجان والمزيد",    color: "#43a047" },
      { name: "بقوليات", icon: Ic.legume, desc: "عدس، حمص، فول، فاصوليا خضراء والمزيد",       color: "#f9a825" },
    ],
    rolesTitle: "لمن صُمِّم جرين تريد؟",
    farmer: {
      title: "للمزارعين",
      points: ["أضف محاصيلك بضوابط أسعار عادلة", "استقبل الطلبات مباشرة من التجار", "أكّد التسليم ببيانات السائق", "تتبع أرباحك وتحليلاتك", "تحدث مع المشترين بالصوت والصورة"],
    },
    trader: {
      title: "للتجار",
      points: ["تصفح المنتجات الطازجة حسب الفئة", "فلتر حسب الموقع ونطاق السعر", "اطلب وادفع بأمان", "تواصل مباشرة مع المزارعين", "تتبع كل سجل طلباتك"],
    },
    testimonials: [
      { name: "أحمد مصطفى", role: "مزارع طماطم، الجيزة",      text: "جرين تريد ساعدني على البيع مباشرة بدون وسيط. أحصل على أسعار عادلة والتجار يجدونني الآن.", rating: 5 },
      { name: "سارة خليل",  role: "تاجرة خضار، القاهرة",       text: "إيجاد المنتجات الطازجة من مزارع قريبة لم يكن أسهل من ذلك. تتبع التسليم ممتاز.", rating: 5 },
      { name: "عمر حسن",    role: "مزارع خضروات، الفيوم",      text: "ضوابط الأسعار تحمينا أنا والتجار. أعرف أن تسعيري عادل وشفاف.", rating: 4 },
    ],
    testimTitle: "موثوق من مزارعين في جميع أنحاء مصر",
    ctaTitle: "هل أنت مستعد لتحويل التداول الزراعي؟",
    ctaSub: "انضم إلى آلاف المزارعين والتجار المصريين لبناء سلسلة إمداد أفضل.",
    ctaBtn: "إنشاء حساب مجاني",
    footerDesc: "سوق مصر الزراعي الذكي الذي يربط المزارعين والتجار من خلال التكنولوجيا والشفافية.",
    footCols: [
      { title: "المنصة",  links: [{ label: "السوق", to: "/dashboard/marketplace" }, { label: "السوق الرسمي", to: "/dashboard/official-market" }, { label: "التحليلات", to: "/dashboard/analytics" }] },
      { title: "الحساب", links: [{ label: "تسجيل الدخول", to: "/login" }, { label: "إنشاء حساب", to: "/register" }, { label: "الملف الشخصي", to: "/dashboard/profile" }] },
      { title: "التواصل",links: [{ label: "دعم البريد الإلكتروني", href: "mailto:support@greentrade.eg" }, { label: "الدردشة المباشرة", to: "/dashboard/chat" }] },
    ],
    rights: "© 2025 جرين تريد. جميع الحقوق محفوظة.",
    getStarted: "ابدأ الآن",
  },
};



export default function LandingPage() {
  const { theme, toggle, isDark } = useTheme();
  const nav = useNavigate();
  const { lang, switchLang } = useLang();
  const t = T[lang];



  const S = {
    btn: (bg = "var(--accent)", color = "#fff") => ({
      padding: "12px 28px", borderRadius: 10, background: bg, color, textDecoration: "none",
      fontSize: 15, fontWeight: 700, display: "inline-block", border: "none", cursor: "pointer",
    }),
    card: { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 18, padding: 28 },
  };

  return (
    <div style={{ fontFamily: "system-ui, -apple-system, sans-serif", background: "var(--bg)", color: "var(--text-1)", direction: t.dir }}>

      {/* NAV */}
      <nav style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 100, backdropFilter: "blur(16px)", background: "rgba(13,31,14,0.9)", borderBottom: "1px solid var(--border)", padding: "0 32px", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#4caf50,#2e7d32)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
            <span style={{ width: 20, height: 20 }}>{Ic.leaf}</span>
          </div>
          <span style={{ fontWeight: 800, fontSize: 18, color: "#fff" }}>{t.nav.brand}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button onClick={switchLang} style={{ padding: "6px 14px", borderRadius: 8, border: "1px solid var(--border-mid)", background: "transparent", color: "var(--text-2)", cursor: "pointer", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 15, height: 15 }}>{Ic.globe}</span> {lang === "en" ? "عربي" : "EN"}
          </button>
          <button onClick={toggle} style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--border-mid)", background: "transparent", color: "var(--text-2)", cursor: "pointer", display: "flex", alignItems: "center" }}>
            <span style={{ width: 16, height: 16 }}>{isDark ? Ic.sun : Ic.moon}</span>
          </button>
          <Link to="/login" style={{ padding: "8px 18px", borderRadius: 8, border: "1px solid var(--border-mid)", color: "#fff", textDecoration: "none", fontSize: 14, fontWeight: 600 }}>{t.nav.signin}</Link>
          <Link to="/register" style={{ padding: "8px 18px", borderRadius: 8, background: "linear-gradient(135deg,#4caf50,#2e7d32)", color: "#fff", textDecoration: "none", fontSize: 14, fontWeight: 700 }}>{t.nav.start}</Link>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ paddingTop: 100, paddingBottom: 60, padding: "100px 32px 60px" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 60, alignItems: "center" }}>
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 14px", borderRadius: 20, border: "1px solid var(--border-bright)", background: "var(--accent-glow)", marginBottom: 24, fontSize: 13, color: "var(--accent)", fontWeight: 600 }}>
              <span style={{ width: 14, height: 14 }}>{Ic.leaf}</span> {t.heroBadge}
            </div>
            <h1 style={{ fontSize: "clamp(32px,4.5vw,54px)", fontWeight: 900, lineHeight: 1.1, marginBottom: 16, color: "var(--text-1)" }}>
              {t.heroTitle1}<br />
              <span style={{ background: "linear-gradient(135deg,#4caf50,#81c784)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{t.heroTitle2}</span>
            </h1>
            <p style={{ fontSize: 16, color: "var(--text-2)", lineHeight: 1.7, marginBottom: 32, maxWidth: 500 }}>{t.heroSub}</p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link to="/register" style={{ ...S.btn(), boxShadow: "0 4px 20px rgba(76,175,80,0.35)" }}>{t.heroCta}</Link>
              <Link to="/login" style={{ ...S.btn("transparent"), border: "1px solid var(--border-mid)", color: "var(--text-1)" }}>{t.heroLogin}</Link>
            </div>
            <div style={{ display: "flex", gap: 36, marginTop: 44, flexWrap: "wrap" }}>
              {t.heroStats.map((s, i) => (
                <div key={i}>
                  <div style={{ fontSize: 26, fontWeight: 900, color: "var(--accent)" }}>{s.n}</div>
                  <div style={{ fontSize: 12, color: "var(--text-3)", fontWeight: 500 }}>{s.l}</div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ position: "relative" }}>
            <img src={MARKET_IMG} alt="Agricultural market" style={{ width: "100%", borderRadius: 20, objectFit: "cover", height: 400, border: "1px solid var(--border)" }} />
            <div style={{ position: "absolute", bottom: -12, left: 20, background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: "14px 20px", boxShadow: "var(--shadow-lg)" }}>
              <div style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 4 }}>Live Tomato Price</div>
              <div style={{ fontSize: 20, fontWeight: 900, color: "var(--accent)" }}>12 EGP <span style={{ fontSize: 13, color: "var(--success)", fontWeight: 600 }}>/ kg</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* CROPS GALLERY */}
      <section style={{ padding: "60px 32px", background: "var(--bg-panel)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <h2 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>{t.cropsTitle}</h2>
            <p style={{ color: "var(--text-3)", fontSize: 15 }}>{t.cropsSub}</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 12 }}>
            {CROP_IMAGES.map((img, i) => (
              <div key={i} onClick={() => nav("/register")} style={{ borderRadius: 14, overflow: "hidden", border: "1px solid var(--border)", cursor: "pointer", position: "relative" }}>
                <img src={img.url} alt={img.label} style={{ width: "100%", height: 150, objectFit: "cover", display: "block" }} />
                <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent,rgba(0,0,0,0.75))", padding: "24px 10px 10px", color: "#fff", fontWeight: 700, fontSize: 13 }}>{img.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{ padding: "80px 32px" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 52 }}>
            <h2 style={{ fontSize: 34, fontWeight: 800, marginBottom: 12 }}>{t.howTitle}</h2>
            <p style={{ color: "var(--text-3)", fontSize: 16, maxWidth: 500, margin: "0 auto" }}>{t.howSub}</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 28 }}>
            {t.steps.map((step, i) => (
              <div key={i} style={{ ...S.card, position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: 14, right: 18, fontSize: 44, fontWeight: 900, color: "var(--border-mid)", lineHeight: 1 }}>{step.n}</div>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: "var(--accent-glow)", border: "1px solid var(--border-bright)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 18, color: "var(--accent)" }}>
                  <span style={{ width: 22, height: 22 }}>{step.icon}</span>
                </div>
                <h3 style={{ fontSize: 19, fontWeight: 800, marginBottom: 10 }}>{step.title}</h3>
                <p style={{ color: "var(--text-3)", lineHeight: 1.6, fontSize: 14 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section style={{ padding: "80px 32px", background: "var(--bg-panel)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 52 }}>
            <h2 style={{ fontSize: 34, fontWeight: 800, marginBottom: 12 }}>{t.featTitle}</h2>
            <p style={{ color: "var(--text-3)", fontSize: 16 }}>{t.featSub}</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20 }}>
            {t.features.map((f, i) => (
              <div key={i} style={{ ...S.card, display: "flex", gap: 16, alignItems: "flex-start" }}>
                <div style={{ width: 46, height: 46, borderRadius: 12, background: f.color + "20", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: f.color }}>
                  <span style={{ width: 22, height: 22 }}>{f.icon}</span>
                </div>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 7 }}>{f.title}</h3>
                  <p style={{ color: "var(--text-3)", fontSize: 13, lineHeight: 1.6 }}>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section style={{ padding: "80px 32px" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 48 }}>
            <h2 style={{ fontSize: 34, fontWeight: 800, marginBottom: 12 }}>{t.catTitle}</h2>
            <p style={{ color: "var(--text-3)", fontSize: 16 }}>{t.catSub}</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 24 }}>
            {t.categories.map((c, i) => (
              <div key={i} onClick={() => nav("/register")} style={{ background: "var(--bg-card)", border: `2px solid ${c.color}40`, borderRadius: 20, padding: 36, textAlign: "center", cursor: "pointer", transition: "all 0.2s" }}
                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-5px)"; e.currentTarget.style.boxShadow = `0 12px 40px ${c.color}25`; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}>
                <div style={{ width: 60, height: 60, marginBottom: 16, marginLeft: "auto", marginRight: "auto", color: c.color }}>{c.icon}</div>
                <h3 style={{ fontSize: 22, fontWeight: 800, marginBottom: 10, color: c.color }}>{c.name}</h3>
                <p style={{ color: "var(--text-3)", fontSize: 14, lineHeight: 1.6 }}>{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ROLES */}
      <section style={{ padding: "80px 32px", background: "var(--bg-panel)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <h2 style={{ fontSize: 34, fontWeight: 800, textAlign: "center", marginBottom: 52 }}>{t.rolesTitle}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
            {[
              { data: t.farmer, img: FARMER_IMG, color: "#4caf50" },
              { data: t.trader, img: TRADER_IMG, color: "#42a5f5" },
            ].map((r, i) => (
              <div key={i} style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 20, overflow: "hidden" }}>
                <img src={r.img} alt={r.data.title} style={{ width: "100%", height: 220, objectFit: "cover" }} />
                <div style={{ padding: 28 }}>
                  <h3 style={{ fontSize: 22, fontWeight: 800, marginBottom: 18, color: r.color }}>{r.data.title}</h3>
                  <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
                    {r.data.points.map((p, j) => (
                      <li key={j} style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text-2)", fontSize: 14 }}>
                        <span style={{ width: 16, height: 16, color: r.color, flexShrink: 0 }}>{Ic.check}</span> {p}
                      </li>
                    ))}
                  </ul>
                  <Link to="/register" style={{ ...S.btn(r.color), marginTop: 24 }}>{t.getStarted}</Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section style={{ padding: "80px 32px" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <h2 style={{ fontSize: 34, fontWeight: 800, textAlign: "center", marginBottom: 48 }}>{t.testimTitle}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 24 }}>
            {t.testimonials.map((r, i) => (
              <div key={i} style={S.card}>
                <div style={{ display: "flex", gap: 3, marginBottom: 16 }}>
                  {[1,2,3,4,5].map(n => <span key={n} style={{ width: 15, height: 15, color: n <= r.rating ? "#f59e0b" : "var(--border)" }}>{Ic.star}</span>)}
                </div>
                <p style={{ color: "var(--text-2)", lineHeight: 1.7, fontSize: 15, marginBottom: 20, fontStyle: "italic" }}>"{r.text}"</p>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{r.name}</div>
                  <div style={{ color: "var(--text-3)", fontSize: 13 }}>{r.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: "80px 32px", background: "linear-gradient(135deg,#1a3a1c,#0d1f0e)", borderTop: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 700, margin: "0 auto", textAlign: "center" }}>
          <h2 style={{ fontSize: 38, fontWeight: 900, color: "#fff", marginBottom: 16 }}>{t.ctaTitle}</h2>
          <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 17, marginBottom: 36, lineHeight: 1.7 }}>{t.ctaSub}</p>
          <Link to="/register" style={{ display: "inline-block", padding: "16px 40px", borderRadius: 14, background: "linear-gradient(135deg,#4caf50,#2e7d32)", color: "#fff", textDecoration: "none", fontSize: 17, fontWeight: 800, boxShadow: "0 4px 24px rgba(76,175,80,0.5)" }}>
            {t.ctaBtn}
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ background: "#060e07", borderTop: "1px solid var(--border)", padding: "48px 32px 24px" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 40, marginBottom: 40 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: "linear-gradient(135deg,#4caf50,#2e7d32)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>{Ic.leaf}</div>
                <span style={{ fontWeight: 800, color: "#fff", fontSize: 16 }}>{t.nav.brand}</span>
              </div>
              <p style={{ color: "var(--text-3)", fontSize: 13, lineHeight: 1.7, maxWidth: 280 }}>{t.footerDesc}</p>
              <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                {[Ic.fb, Ic.tw, Ic.mail].map((icon, i) => (
                  <div key={i} style={{ width: 34, height: 34, borderRadius: 8, border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-3)" }}>{icon}</div>
                ))}
              </div>
            </div>
            {t.footCols.map((col, i) => (
              <div key={i}>
                <h4 style={{ fontWeight: 700, color: "#fff", marginBottom: 16, fontSize: 14 }}>{col.title}</h4>
                <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
                  {col.links.map((l, j) => (
                    <li key={j}>
                      {l.href
                        ? <a href={l.href} style={{ color: "var(--text-3)", textDecoration: "none", fontSize: 13 }}>{l.label}</a>
                        : <Link to={l.to} style={{ color: "var(--text-3)", textDecoration: "none", fontSize: 13 }}>{l.label}</Link>
                      }
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 20, textAlign: "center", color: "var(--text-4)", fontSize: 12 }}>
            {t.rights}
          </div>
        </div>
      </footer>
    </div>
  );
}
