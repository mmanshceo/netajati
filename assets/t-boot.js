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
    await T.mfa.gate();   // رمز التلفون أولًا (والخادم يفرضه أيضًا)
    await boot(); T.mfa.banner();
  });
  // تحديث صامت للبيانات كل ٣ دقائق إن كانت الصفحة ظاهرة (مثلًا بعد تسليم الطلبة)
  setInterval(async () => {
    if (document.hidden || !T.S.ready || !T.S.exams.length || ["grid", "marks", "people", "settings"].includes(T.S.cur) || document.querySelector(".sheet.on")) return;
    try { await T.refreshExams(); T.fillShell(); } catch (e) {}
  }, 180000);
})();
