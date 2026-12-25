// التشغيل: السمة، الهيكل، الدخول، تحميل البيانات الموحّد، ثم التوجيه
(function () {
  const { $, toast } = U;
  U.initSkin("teacher");
  T.buildShell();
  async function boot() {
    $("vLogin").classList.add("hide"); $("app").classList.remove("hide");
    $("view").innerHTML = '<div class="loading"><span class="spin"></span>جارٍ تحميل المنظومة…</div>';
    // لوحة الإدارة لا تحتاج بيانات الصفوف القديمة: تحميل خفيف فقط (كل قسم يجلب بياناته من الخادم)
    const S = T.S;
    try { $("searchBtn").classList.add("hide"); } catch (e) {}
    Object.assign(S, { me: { full_name: T.ME_NAME || "صاحب المنصة", school: "لوحة الإدارة" }, subject: {}, sections: [], students: [], exams: [], tools: [], eventTypes: [],
      mastery: [], marks: [], events: [], att: [], alertsSrv: [], photos: {}, photoPending: [], O: {}, ready: true });
    if (!location.hash || !T.NAV.some((n) => n.v && "#" + n.v === location.hash.split("/")[0])) location.hash = "#customers";
    T.route();
  }
  // لوحة الإدارة لا تفتح إلا بجلسة بدأت من Google
  function viaGoogle(t) {
    try { const p = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); return (p.amr || []).some((m) => m.method === "oauth"); } catch (e) { return false; }
  }
  function googleOnly() {
    const v = $("vLogin"); v.classList.remove("hide"); $("app").classList.add("hide");
    v.innerHTML = `<div style="min-height:100vh;display:grid;place-items:center;padding:20px"><div class="card pad" style="width:100%;max-width:420px"><h2 style="font-size:20px;margin-bottom:6px">${window.ic("lock", "sm")} ادخل بحساب Google</h2>
      <p class="tiny" style="line-height:1.9;margin-bottom:14px">لوحة الإدارة تفتح بالدخول من Google فقط. ستعود إلى صفحة الدخول، فاختر «Google» هناك.</p><button class="btn primary block" id="gOnly">إلى صفحة الدخول</button></div></div>`;
    v.querySelector("#gOnly").onclick = async () => { await T.sb.auth.signOut(); location.replace("index.html"); };
  }
  window.addEventListener("hashchange", () => T.route());
  T.wireLogin(boot);
  // بدون جلسة أو بحساب غير معلّم ← صفحة الدخول أو صفحة صاحب الحساب
  T.sb.auth.getSession().then(async ({ data }) => {
    if (!data.session) return location.replace("index.html");
    const r = await T.sb.rpc("my_account");
    const a = r.data || {};
    if (a.role !== "teacher") return location.replace(a.role ? "hub.html" : "index.html");
    if (!a.survey_done && !a.owner) return location.replace("survey.html");
    // صفحة «زوّار القسم العام» لصاحب المنصة فقط: نخفيها عن باقي المعلّمين
    // منظومة المعلّم كلها لصاحب المنصة فقط — أي حساب آخر يذهب للمنصة
    T.S.owner = !!a.owner; T.ME_NAME = a.name;
    if (!T.S.owner) return location.replace("hub.html");
    if (!viaGoogle(data.session.access_token)) return googleOnly();   // والخادم يفرضه أيضًا (_is_owner)
    boot();
  });
  // تحديث صامت للبيانات كل ٣ دقائق إن كانت الصفحة ظاهرة (مثلًا بعد تسليم الطلبة)
  setInterval(async () => {
    if (document.hidden || !T.S.ready || !T.S.exams.length || ["grid", "marks", "people", "settings"].includes(T.S.cur) || document.querySelector(".sheet.on")) return;
    try { await T.refreshExams(); T.fillShell(); } catch (e) {}
  }, 180000);
})();
