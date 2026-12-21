// عنوان مشروع Supabase ومفتاحه العام (المفتاح العام آمن للنشر؛ الحماية في قاعدة البيانات)
window.APP_CONFIG = {
  SUPABASE_URL: "https://fxkktozgjcjqfthhsrgm.supabase.co",
  SUPABASE_KEY: "sb_publishable_QgU554zBNz-JfRa0_DEd9g_kMNSn9il",
  APP_NAME: "نتاجاتي للاختبارات الذكية وتقويم الأداء",
  SHORT_NAME: "نتاجاتي",
  CONTACT_PHONE: "0777478595",
  WHATSAPP: "https://whatsapp.com/channel/0029VbDEOn26hENv5mIE1m0L",
  CLIQ: "sahm1990",
  TEACHER_NAME: "الأستاذ سهم العجارمة"
};

// عنوان محظور من الإدارة: الخادم يرفض كل طلباته (BANNED_IP)، فنعرض رسالة واضحة بدل صفحة معطّلة
(function () {
  if (!window.fetch || window.__banWrap) return; window.__banWrap = true;
  const f0 = window.fetch.bind(window);
  // معرّف هذا الجهاز: رقم عشوائي محفوظ في المتصفح (لا يحمل أي معلومة شخصية) — يُستعمل لحظر جهاز المخترِق تحديدًا لا شبكته كاملة
  let nd = "";
  try { nd = localStorage.getItem("nd") || ""; } catch (e) {}
  if (!/^[a-z0-9]{16,64}$/.test(nd)) { const m = document.cookie.match(/(?:^|; )nd=([a-z0-9]{16,64})/); nd = m ? m[1] : ""; }
  if (!nd) { const a = new Uint8Array(20); crypto.getRandomValues(a); nd = Array.from(a, (x) => "abcdefghijklmnopqrstuvwxyz0123456789"[x % 36]).join(""); }
  try { localStorage.setItem("nd", nd); } catch (e) {}
  try { document.cookie = "nd=" + nd + "; max-age=315360000; path=/; SameSite=Lax; Secure"; } catch (e) {}
  function block() {
    if (document.getElementById("__banned")) return;
    const d = document.createElement("div"); d.id = "__banned";
    d.setAttribute("style", "position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:#101513;color:#eef1ef;font:700 18px/1.8 Tajawal,Tahoma,sans-serif;text-align:center;padding:24px;direction:rtl");
    d.textContent = "تم حظر الوصول إلى نتاجاتي من هذا الجهاز. إذا كان ذلك خطأ، تواصل مع إدارة المنصة.";
    (document.body || document.documentElement).appendChild(d);
  }
  window.fetch = async function (input, init) {
    try {
      const u = typeof input === "string" ? input : (input && input.url) || "";
      if (u.indexOf(window.APP_CONFIG.SUPABASE_URL + "/rest/v1/") === 0 || u.indexOf(window.APP_CONFIG.SUPABASE_URL + "/auth/v1/") === 0) {
        const h = new Headers((init && init.headers) || (typeof input !== "string" && input.headers) || undefined);
        h.set("x-nd", nd); init = Object.assign({}, init, { headers: h });
      }
    } catch (e) {}
    const res = await f0(input, init);
    try {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      if (!res.ok && url.indexOf(window.APP_CONFIG.SUPABASE_URL) === 0) {
        const t = await res.clone().text();
        if (t.indexOf("BANNED_IP") >= 0) block();
      }
    } catch (e) {}
    return res;
  };
})();
