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

// حساب محظور من الإدارة: الخادم يرفض كل طلباته (BANNED_ACCOUNT)، فنخرجه ونعرض رسالة واضحة
(function () {
  try { localStorage.removeItem("nd"); document.cookie = "nd=; max-age=0; path=/"; } catch (e) {}   // معرّف الجهاز القديم لم يعد مستعملًا
  if (!window.fetch || window.__banWrap) return; window.__banWrap = true;
  const f0 = window.fetch.bind(window);
  function block() {
    if (document.getElementById("__banned")) return;
    try { Object.keys(localStorage).forEach((k) => { if (/^sb-.*-auth-token/.test(k)) localStorage.removeItem(k); }); } catch (e) {}
    const d = document.createElement("div"); d.id = "__banned";
    d.setAttribute("style", "position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:#101513;color:#eef1ef;font:700 18px/1.8 Tajawal,Tahoma,sans-serif;text-align:center;padding:24px;direction:rtl");
    d.textContent = "هذا الحساب محظور من نتاجاتي. إذا كان ذلك خطأ، تواصل مع إدارة المنصة.";
    (document.body || document.documentElement).appendChild(d);
  }
  window.fetch = async function (input, init) {
    const res = await f0(input, init);
    try {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      if (!res.ok && url.indexOf(window.APP_CONFIG.SUPABASE_URL) === 0) {
        const t = await res.clone().text();
        if (t.indexOf("BANNED_ACCOUNT") >= 0 || /user is banned/i.test(t)) block();
      }
    } catch (e) {}
    return res;
  };
})();
