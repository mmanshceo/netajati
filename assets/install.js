// تثبيت المنصة كتطبيق بشعارها: زر مباشر حيث يسمح المتصفح (كروم وإيدج على أندرويد والكمبيوتر)، وخطوات قصيرة على آيفون وسفاري ماك
(function () {
  const KEY = "nitajati_install", ua = navigator.userAgent, mq = (q) => window.matchMedia && matchMedia(q).matches;
  const installed = () => mq("(display-mode: standalone)") || mq("(display-mode: window-controls-overlay)") || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), phone = ios || /Android/i.test(ua);
  const macSafari = !ios && /Macintosh/.test(ua) && /Version\/(1[7-9]|[2-9]\d)[\d.]* Safari/.test(ua), inApp = /FBAN|FBAV|Instagram|Line\/|Snapchat|; wv\)/i.test(ua);
  let ev = null, bar = null;
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }, set = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const hushed = () => { const s = get(); return s.done || (s.at && Date.now() - s.at < 14 * 864e5); };   // بعد الإغلاق لا نعرضه أسبوعين
  const how = ios ? "steps" : macSafari ? "mac" : null, can = () => !installed() && !inApp && (ev || how);
  const css = `.nin{position:fixed;z-index:900;inset-inline:12px;bottom:calc(12px + env(safe-area-inset-bottom));margin:auto;max-width:520px;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:#fffefa;color:#17261d;border:1px solid #dfe3d6;box-shadow:0 14px 40px -12px rgba(6,40,26,.45);font-family:Tajawal,Tahoma,sans-serif;direction:rtl;animation:ninUp .35s ease-out}
    .nin img{width:48px;height:48px;border-radius:12px;border:1px solid #e6e8de;flex:none}.nin .t{flex:1;min-width:0;line-height:1.5}.nin b{display:block;font-size:15.5px}.nin span{font-size:13.5px;color:#4d5a50}
    .nin button{font:700 15px Tajawal,Tahoma,sans-serif;cursor:pointer;border:0;border-radius:12px;min-height:44px}.nin .go{background:#06402a;color:#fff;padding:0 18px;flex:none}.nin .x{background:transparent;color:#4d5a50;width:40px;font-size:22px;line-height:1;flex:none}
    .nin ol{margin:6px 0 0;padding-inline-start:20px;font-size:14.5px;line-height:1.9}.nin.how{align-items:flex-start}
    [data-theme=dark] .nin,.m-dark .nin{background:#17211b;color:#eef2ea;border-color:#33413a}[data-theme=dark] .nin span,.m-dark .nin span,[data-theme=dark] .nin .x,.m-dark .nin .x{color:#b9c4bb}[data-theme=dark] .nin .go,.m-dark .nin .go{background:#2f8060}
    body:has(.nin) .toast{bottom:124px;z-index:901}
    @keyframes ninUp{from{transform:translateY(24px);opacity:0}}@media (prefers-reduced-motion:reduce){.nin{animation:none}}@media print{.nin{display:none}}`;
  function close(hush) { if (bar) bar.remove(); bar = null; if (hush) set({ at: Date.now() }); }
  function links() { document.querySelectorAll("[data-install]").forEach((b) => { b.classList.toggle("hide", !can()); b.onclick = (e) => { e.preventDefault(); go(); }; }); }
  function mount(html, cls) {
    if (!document.getElementById("ninCss")) { const s = document.createElement("style"); s.id = "ninCss"; s.textContent = css; document.head.appendChild(s); }
    if (bar) bar.remove(); bar = document.createElement("div"); bar.className = "nin " + (cls || ""); bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "تثبيت التطبيق");
    bar.innerHTML = `<img src="assets/app-icon-192.png" alt=""><div class="t">${html}</div>${cls ? "" : `<button class="go" type="button">${ev ? "تثبيت" : "كيف؟"}</button>`}<button class="x" type="button" aria-label="إغلاق">×</button>`;
    bar.querySelector(".x").onclick = () => close(true); const g = bar.querySelector(".go"); if (g) g.onclick = go; document.body.appendChild(bar);
  }
  const login = /\/(index\.html)?$/.test(location.pathname);
  function show() { if (!can() || hushed() || bar || (login && innerWidth < 900)) return;   // لا نغطي أزرار الدخول على الهاتف
    mount(`<b>ثبّت نتاجاتي على ${phone ? "هاتفك" : "كمبيوترك"}</b><span>تفتح كأنها تطبيق، بلمسة واحدة.</span>`); }
  async function go() {
    if (ev) { const e = ev; ev = null; close(); e.prompt(); try { const r = await e.userChoice; set(r && r.outcome === "accepted" ? { done: 1 } : { at: Date.now() }); } catch (x) {} links(); return; }
    if (how === "steps") mount(`<b>ثبّتها على ${/iPad|Macintosh/.test(ua) ? "الآيباد" : "الآيفون"} بثلاث خطوات</b><ol><li>اضغط زر المشاركة <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-3px" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M6 11H5v10h14V11h-1"/></svg> في المتصفح.</li><li>اختر «إضافة إلى الشاشة الرئيسية».</li><li>اضغط «إضافة».</li></ol>`, "how");
    else if (how === "mac") mount("<b>ثبّتها على جهاز ماك</b><ol><li>من شريط سفاري افتح قائمة «ملف».</li><li>اختر «إضافة إلى Dock».</li></ol>", "how");
  }
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ev = e; const s = get(); if (s.done) set({}); links(); setTimeout(show, 2500); });   // وصول الحدث يعني أنه غير مثبّت الآن
  window.addEventListener("appinstalled", () => { ev = null; set({ done: 1 }); close(); links(); });
  const init = () => { links(); if (how) setTimeout(show, 4000); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
