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
  const onBlocked = /\/blocked\.html$/.test(location.pathname);
  const tokKey = () => Object.keys(localStorage).find((k) => /^sb-.*-auth-token$/.test(k));
  function tokInfo() { try { const v = JSON.parse(localStorage.getItem(tokKey()) || "null"); return v && v.access_token ? { t: v.access_token, id: (v.user || {}).id || "" } : null; } catch (e) { return null; } }
  const dropTok = () => { try { Object.keys(localStorage).forEach((k) => { if (/^sb-.*-auth-token/.test(k)) localStorage.removeItem(k); }); } catch (e) {} };
  let leaving = false;
  // محظور: صفحة حظر كاملة، وتبقى على هذا المتصفح حتى يُفك الحظر (blocked.html تسأل الخادم)
  function block() {
    if (leaving || onBlocked) return; leaving = true;
    const i = tokInfo(); try { if (i && i.id) localStorage.setItem("nitajati_ban", i.id); } catch (e) {}
    dropTok(); location.replace("blocked.html");
  }
  // حساب محذوف: ننظّف كل ما يخصه ونرجع لصفحة البداية كأنه زائر جديد
  function gone() {
    if (leaving || onBlocked) return; leaving = true;
    try { Object.keys(localStorage).forEach((k) => { if (/^(sb-|nitajati_)/.test(k) && k !== "nitajati_cfg") localStorage.removeItem(k); }); sessionStorage.clear(); } catch (e) {}
    location.replace("index.html");
  }
  try { if (!onBlocked && localStorage.getItem("nitajati_ban")) { leaving = true; location.replace("blocked.html"); } } catch (e) {}
  // فحص عند الفتح، وفورًا عند إشارة الخادم، وكل 15 ثانية احتياطًا لو انقطعت الإشارة: الحظر أو الحذف يسري حتى على صفحة مفتوحة
  function ping(now) { const i = tokInfo(); if (!i || (document.hidden && now !== true) || leaving || onBlocked) return;
    window.fetch(window.APP_CONFIG.SUPABASE_URL + "/rest/v1/rpc/account_ping", { method: "POST", headers: { apikey: window.APP_CONFIG.SUPABASE_KEY, Authorization: "Bearer " + i.t, "Content-Type": "application/json" }, body: "{}" }).catch(() => {}); }
  window.__acctPing = () => ping(true);   // تناديها الإشارة الفورية (auth.js)
  setTimeout(ping, 300); setInterval(ping, 15000); document.addEventListener("visibilitychange", ping);
  function maint(m) {
    if (onBlocked || document.getElementById("__maint")) return;
    const d = document.createElement("div"); d.id = "__maint";
    d.setAttribute("style", "position:fixed;inset:0;z-index:99998;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;background:#06402a;color:#f6f1e6;font:700 19px/1.8 Tajawal,Tahoma,sans-serif;text-align:center;padding:24px;direction:rtl");
    const p = document.createElement("p"); p.style.margin = "0"; p.textContent = m || "المنصة في صيانة قصيرة، نرجع بعد قليل.";
    const a = document.createElement("a"); a.href = "index.html"; a.textContent = "دخول الإدارة"; a.setAttribute("style", "color:#d6ab3c;font-size:14px");
    d.appendChild(p); d.appendChild(a); (document.body || document.documentElement).appendChild(d);
  }
  window.fetch = async function (input, init) {
    const res = await f0(input, init);
    try {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      if (!res.ok && url.indexOf(window.APP_CONFIG.SUPABASE_URL) === 0) {
        const t = await res.clone().text();
        if (t.indexOf("BANNED_ACCOUNT") >= 0 || /user is banned|user_banned/i.test(t)) block();
        else if (t.indexOf("ACCOUNT_GONE") >= 0) gone();
        else if (t.indexOf("MAINTENANCE") >= 0) {
          // صفحة الدخول تبقى تعمل (ليدخل صاحب المنصة)، وأي طلب آخر يُظهر رسالة الصيانة
          const onLogin = /\/(index\.html)?$/.test(location.pathname) && url.indexOf("/rpc/public_settings") > 0;
          if (!onLogin) { let m = ""; try { m = JSON.parse(t).details || ""; } catch (e) {} maint(m); }
        }
      }
    } catch (e) {}
    return res;
  };
})();

// إعدادات المنصة العامة (الأسعار، CliQ، التواصل، مواد كل صف، المحتوى الجاهز) — من لوحة الإدارة
(function () {
  const C = window.APP_CONFIG;
  function apply(c) { if (!c || !c.ok) return; if (c.cliq) C.CLIQ = c.cliq; C.CLIQ_NAME = c.cliq_name || ""; if (c.whatsapp) C.WHATSAPP = c.whatsapp; if (c.phone) C.CONTACT_PHONE = c.phone; }
  try { window.SETTINGS_CACHED = JSON.parse(localStorage.getItem("nitajati_cfg") || "null"); apply(window.SETTINGS_CACHED); } catch (e) {}
  window.SETTINGS = fetch(C.SUPABASE_URL + "/rest/v1/rpc/public_settings", { method: "POST", headers: { apikey: C.SUPABASE_KEY, "Content-Type": "application/json" }, body: "{}" })
    .then((r) => (r.ok ? r.json() : null)).then((c) => { if (c && c.ok) { apply(c); try { localStorage.setItem("nitajati_cfg", JSON.stringify(c)); } catch (e) {} } return c || window.SETTINGS_CACHED; })
    .catch(() => window.SETTINGS_CACHED);
})();
