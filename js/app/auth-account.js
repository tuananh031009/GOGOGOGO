// [AI] Đăng nhập/đăng ký, xác minh email, trang Tài khoản (đổi tên, đổi mật khẩu), hộp xác nhận dùng chung, đăng xuất.
// Tách từ app.js (dòng 197–476). Nạp theo đúng thứ tự trong index.html.
// ---- ĐĂNG NHẬP / ĐĂNG KÝ (trang riêng, Firebase Auth) ----
// Đăng nhập bằng email + mật khẩu; số điện thoại nhập bình thường khi đăng ký/đặt hàng, chỉ bắt buộc xác minh email.
const AUTH_ERR = {
  "auth/invalid-email": "Email không hợp lệ.",
  "auth/weak-password": "Mật khẩu cần ít nhất 6 ký tự.",
  "auth/email-already-in-use": "Tài khoản này đã được đăng ký. Hãy đăng nhập.",
  "auth/invalid-credential": "Sai tài khoản hoặc mật khẩu.",
  "auth/user-not-found": "Không tìm thấy tài khoản này.",
  "auth/wrong-password": "Sai mật khẩu.",
  "auth/too-many-requests": "Thử quá nhiều lần. Hãy đợi một lúc rồi thử lại.",
  "auth/network-request-failed": "Lỗi mạng. Kiểm tra kết nối internet.",
  "auth/unauthorized-domain": "Tên miền chưa được cho phép. Thêm vào Firebase → Authentication → Settings → Authorized domains.",
  "auth/operation-not-allowed": "Chưa bật phương thức đăng nhập này trong Firebase → Authentication → Sign-in method (Email/Password).",
  "auth/requires-recent-login": "Phiên đăng nhập đã cũ. Hãy đăng xuất và đăng nhập lại."
};

// Trả về 9 số sau +84 nếu hợp lệ (đầu 3,5,7,8,9), ngược lại ""
function normPhone(v) {
  let d = v.replace(/\D/g, "");
  if (d.startsWith("84")) d = d.slice(2);
  d = d.replace(/^0/, "");
  return /^[35789]\d{8}$/.test(d) ? d : "";
}
const isGmail = v => /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(String(v || "").trim());
const authEmail = () => $("#aEmail").value.trim().toLowerCase();
function authValid() {
  if (authMode === "register" && !guardGmailOk(authEmail())) return false;
  if (!isGmail(authEmail()) || $("#aPass").value.length < 6) return false;
  return authMode !== "register" || (!!$("#aName").value.trim() && !!normPhone($("#aPhone").value));
}
const updateAuthBtn = () => {
  $("#authGo").disabled = !authValid();
  const m = $("#amsg"), e = authEmail();
  if (authMode === "register" && e.includes("@") && !guardGmailOk(e)) { m.className = "msg bad"; m.dataset.g = "1"; m.textContent = /@gmail\.com$/.test(e) ? "Không dùng email có dấu +. Hãy dùng địa chỉ Gmail gốc." : "Chỉ nhận email @gmail.com để tránh tài khoản ảo."; }
  else if (m.dataset.g) { m.textContent = ""; delete m.dataset.g; }
};

let authReason = "";   // lý do mở trang đăng nhập (vd: cần đăng nhập để đặt hàng)
function showReason(t) { const n = $("#authReason"); n.textContent = t || ""; n.hidden = !t; }
function renderAuth() {
  const reg = authMode === "register";
  $("#authTitle").textContent = reg ? "Đăng ký GoNow" : "Đăng nhập vào GoNow";
  $("#authForm").hidden = false; $("#authVerify").hidden = true;
  $("#aName").hidden = !reg; $("#authPhone").hidden = !reg;
  $("#authGo").textContent = reg ? "Tạo tài khoản" : "Đăng nhập";
  $("#aPass").autocomplete = reg ? "new-password" : "current-password";
  $("#authSwitch").innerHTML = (reg
    ? 'Đã có tài khoản? <button class="link2" data-act="authMode" data-id="login">Đăng nhập</button>'
    : 'Chưa có tài khoản? <button class="link2" data-act="authMode" data-id="register">Đăng ký</button>')
    + (!reg ? ' • <button class="link2" data-act="resetPw">Quên mật khẩu</button>' : "");
  $("#authDemo").hidden = useFirebase;
  showReason(authReason);
  $("#amsg").textContent = "";
  updateAuthBtn();
}

function openAuth(reason = "") {
  authMode = "login"; authReason = reason; $("#auth").hidden = false; renderAuth();
  setTimeout(() => $("#aEmail").focus(), 50);
}
const closeAuth = () => { $("#auth").hidden = true; authReason = ""; };
// ---- XÁC MINH EMAIL (bắt buộc trước khi đặt hàng; SĐT nhập bình thường, không qua SMS) ----
const isVerified = u => !!(u && !u.isAnonymous && u.emailVerified);
const verifiedPhone = u => { const m = ((u && u.phoneNumber) || "").match(/^\+84(\d{9})$/); return m ? "0" + m[1] : ""; };
const vMsg = (t, ok) => { const m = $("#vmsg"); m.className = "msg " + (ok ? "ok" : "bad"); m.textContent = t || ""; };
function coolDown(sel, label, sec) {          // khóa nút "gửi lại" trong sec giây để tránh gửi liên tục
  const b = $(sel); if (!b) return;
  let n = sec; b.disabled = true;
  const tick = () => { if (n <= 0) { b.disabled = false; b.textContent = label; return; } b.textContent = `${label} (${n--}s)`; setTimeout(tick, 1000); };
  tick();
}
function openVerify(reason = "") {
  if (!useFirebase || !auth.currentUser || auth.currentUser.isAnonymous) return openAuth(reason);
  $("#auth").hidden = false; $("#authForm").hidden = true; $("#authVerify").hidden = false;
  $("#authTitle").textContent = "Xác minh tài khoản"; showReason(reason);
  renderVerify();
}
function renderVerify() {
  const u = auth.currentUser; if (!u) return;
  const eOk = u.emailVerified;
  $("#vEmailBadge").textContent = eOk ? "Đã xác minh" : "Chưa xác minh"; $("#vEmailBadge").className = "vBadge" + (eOk ? " ok" : "");
  $("#vEmailText").textContent = eOk ? u.email : `Chúng tôi đã gửi email xác minh tới ${u.email}. Mở email, bấm vào đường dẫn, rồi quay lại đây bấm “Tôi đã xác minh”. Hãy xem cả mục Spam.`;
  $("#vEmailActs").hidden = eOk;
  if ($("#vPhoneBadge")) $("#vPhoneBadge").hidden = true;
  if ($("#vPhoneDone")) $("#vPhoneDone").hidden = true;
  if ($("#vPhoneForm")) $("#vPhoneForm").hidden = true;
  if ($("#vCodeForm")) $("#vCodeForm").hidden = true;
  $("#vDone").disabled = !eOk;
}
async function sendVerifyEmail() {
  try { await auth.currentUser.sendEmailVerification(); vMsg("Đã gửi email xác minh. Hãy kiểm tra hộp thư (cả mục Spam).", true); coolDown("#vResend", "Gửi lại email", 60); }
  catch (err) { vMsg(AUTH_ERR[err.code] || "Không gửi được email (" + err.code + ")"); }
}
async function checkEmailVerified() {
  try { await auth.currentUser.reload(); } catch (err) { return vMsg(AUTH_ERR[err.code] || "Không kiểm tra được (" + err.code + ")"); }
  const u = auth.currentUser;
  if (!u.emailVerified) return vMsg("Email chưa được xác minh. Hãy bấm vào đường dẫn trong email rồi thử lại.");
  await u.getIdToken(true);                  // làm mới quyền để máy chủ biết email đã xác minh
  setUser(u); renderVerify(); vMsg("Email đã được xác minh.", true);
}
function finishVerify() {
  if (!isVerified(auth.currentUser)) return vMsg("Cần xác minh email trước.");
  closeAuth(); toast("Tài khoản đã xác minh. Bạn có thể đặt hàng.");
}
// Chặn đặt hàng nếu chưa đăng nhập / chưa xác minh email. Trả về true nếu bị chặn (và mở sẵn màn hình cần làm).
function blockUnverified() {
  if (!useFirebase) { if (user) return false; openAuth("Vui lòng đăng nhập để đặt hàng."); return true; }
  const u = auth.currentUser;
  if (!u || u.isAnonymous) { openAuth("Vui lòng đăng nhập để đặt hàng."); return true; }
  if (!isVerified(u)) { openVerify("Cần xác minh email trước khi đặt hàng."); return true; }
  return false;
}

function setUser(u) {
  if (!u) user = null;
  else user = {
    name: u.displayName || (u.email || "").split("@")[0],
    email: u.email,
    phone: verifiedPhone(u) || (user && user.phone) || contact.phone || "",
    verified: isVerified(u),
    photo: u.photoURL || ""
  };
  renderUser();
}
const initial = n => (String(n || "?").trim().charAt(0) || "?").toUpperCase();
// Ảnh đại diện tròn: có ảnh thì hiện ảnh, chưa có (hoặc lỗi tải) thì hiện chữ cái đầu
const avatarHTML = (u, cls = "") => `<span class="avatar ${cls}">${esc(initial(u.name))}${u.photo ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</span>`;
function renderUser() {
  const b = $("#loginBtn");
  b.classList.toggle("isUser", !!user);
  b.innerHTML = user ? avatarHTML(user, "sm") : '<span class="lbl">Đăng nhập</span><svg class="uic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>';
  b.setAttribute("aria-label", user ? "Tài khoản của " + user.name : "Đăng nhập");
  renderNavUser();
  if (!$("#account").hidden) { if (user) renderAccount(); else showTab("food"); }   // đăng xuất khi đang xem trang tài khoản → về trang chủ
}

// ---- TÀI KHOẢN: xem thông tin, đổi tên, đổi mật khẩu ----
function renderAccount() {
  if (!user) return;
  const mine = orders.filter(o => !o.uid || o.uid === myUid());
  const done = mine.filter(o => !o.cancelled && o.status === 4);
  const spent = done.reduce((t, o) => t + o.total, 0);
  const ico = {
    bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 016 0"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/></svg>',
    wallet: '<svg viewBox="0 0 24 24"><path d="M3 7h16a2 2 0 012 2v9H5a2 2 0 01-2-2z"/><path d="M3 7l12-3v3"/><circle cx="17" cy="13" r="1.2"/></svg>'
  };
  $("#acMe").innerHTML = `<div class="acBanner"></div>
    <div class="acProfile">${avatarHTML(user)}
      <div class="acWho"><h3>${esc(user.name)}</h3><p>${esc(user.email || "")}${user.phone ? " · " + esc(user.phone) : ""}</p>${useFirebase ? (user.verified ? '<span class="vBadge ok">✓ Đã xác minh email</span>' : '<button class="btn ghost vBtn" data-act="openVerify">Xác minh email</button>') : ""}</div>
      <div class="acts"><button class="btn" data-act="toOrders">Đơn hàng của tôi</button><button class="btn ghost" data-act="logout">Đăng xuất</button></div></div>
    <div class="acStats"><div><i>${ico.bag}</i><b>${mine.length}</b><span>Đơn đã đặt</span></div><div><i>${ico.ok}</i><b>${done.length}</b><span>Hoàn tất</span></div><div><i>${ico.wallet}</i><b>${money(spent)}</b><span>Đã chi tiêu</span></div></div>`;
  const stText = o => o.cancelled ? ["Đã hủy", "x"] : [(o.type === "ride" ? RIDE_STEPS : FOOD_STEPS)[o.status] || "", o.status >= 4 ? "ok" : "go"];
  const recent = mine.slice(0, 3);
  $("#acRecent").innerHTML = recent.length ? recent.map(o => { const s = stText(o); return `<button type="button" class="acOrd" data-act="toOrders">
      <span class="acOrdIc">${o.type === "ride" ? "🛵" : "🍜"}</span>
      <span class="acOrdMain"><b>${o.type === "ride" ? "Chuyến xe" : "Đơn đồ ăn"} #${esc(o.id)}</b><small>${esc(o.createdAt || "")}</small></span>
      <span class="acOrdR"><b>${money(o.total)}</b><em class="st ${s[1]}">${esc(s[0])}</em></span></button>`; }).join("")
    : `<p class="acEmpty">Bạn chưa có đơn nào. <button class="acLink" data-act="toFoods">Đặt món ngay</button></p>`;
  if (document.activeElement !== $("#acName")) $("#acName").value = user.name;
  if (document.activeElement !== $("#acPhone")) $("#acPhone").value = contact.phone || user.phone || "";
  if (document.activeElement !== $("#acAddr")) $("#acAddr").value = contact.addr || "";
  $("#acId").value = user.email || "";
  $("#acPwCard").classList.toggle("off", !useFirebase);
  $("#pwDemo").hidden = useFirebase;
  ["#acNew", "#acCur", "#acNew2"].forEach(id => { $(id).disabled = !useFirebase; });
}
function saveContactInfo() {
  const phone = $("#acPhone").value.replace(/[\s.]/g, ""), addr = $("#acAddr").value.trim(), m = $("#acCtMsg");
  const say = (t, ok) => { m.className = "msg " + (ok ? "ok" : "bad"); m.textContent = t; };
  if (phone && !/^0\d{9}$/.test(phone)) return say("Số điện thoại gồm 10 số, bắt đầu bằng 0.", false);
  if (addr && addr.length < 8) return say("Nhập địa chỉ đầy đủ hơn (số nhà, đường, phường).", false);
  if (addr !== contact.addr) contact.loc = null;     // đổi địa chỉ thì ghim bản đồ cũ không còn đúng
  contact.phone = phone; contact.addr = addr; save("gonow_contact", contact); say("Đã lưu thông tin nhận hàng.", true);
}
const acMsg = (sel, text, ok) => { const m = $(sel); m.className = "msg " + (ok ? "ok" : "bad"); m.textContent = text; };
async function saveName() {
  const name = $("#acName").value.trim().replace(/\s+/g, " ");
  if (name.length < 2) return acMsg("#acMsg", "Tên cần ít nhất 2 ký tự.", false);
  if (name === user.name) return acMsg("#acMsg", "Tên chưa thay đổi.", false);
  try {
    if (useFirebase) { await auth.currentUser.updateProfile({ displayName: name }); setUser(auth.currentUser); }
    else { user = { ...user, name }; save("gonow_user", user); renderUser(); }
    acMsg("#acMsg", "Đã cập nhật tên.", true); renderAccount(); toast("Đã lưu tên mới");
  } catch (err) { acMsg("#acMsg", AUTH_ERR[err.code] || "Không lưu được (" + (err.code || err.message) + ")", false); }
}
async function changePassword() {
  if (!useFirebase) return acMsg("#pwMsg", "Chế độ demo chưa có mật khẩu thật.", false);
  const cur = $("#acCur").value, nw = $("#acNew").value, nw2 = $("#acNew2").value;
  if (!cur) return acMsg("#pwMsg", "Hãy nhập mật khẩu hiện tại.", false);
  if (nw.length < 6) return acMsg("#pwMsg", "Mật khẩu mới cần ít nhất 6 ký tự.", false);
  if (nw !== nw2) return acMsg("#pwMsg", "Hai mật khẩu mới chưa khớp nhau.", false);
  if (nw === cur) return acMsg("#pwMsg", "Mật khẩu mới phải khác mật khẩu cũ.", false);
  const btn = $("#pwGo"); btn.disabled = true;
  try {
    const u = auth.currentUser;
    await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, cur));   // xác nhận lại mật khẩu cũ
    await u.updatePassword(nw);
    ["#acCur", "#acNew", "#acNew2"].forEach(id => { $(id).value = ""; });
    acMsg("#pwMsg", "Đã đổi mật khẩu. Lần đăng nhập sau hãy dùng mật khẩu mới.", true); toast("Đã đổi mật khẩu");
  } catch (err) { acMsg("#pwMsg", AUTH_ERR[err.code] || "Không đổi được mật khẩu (" + (err.code || err.message) + ")", false); }
  btn.disabled = false;
}

async function submitAuth() {
  if (!authValid()) return;
  const reg = authMode === "register", name = $("#aName").value.trim(), email = authEmail(), pass = $("#aPass").value;
  const msg = $("#amsg"), btn = $("#authGo"), fromOrder = !!authReason;
  if (!useFirebase) {   // chế độ demo: không kiểm tra mật khẩu, không xác minh được
    const phone = reg ? "0" + normPhone($("#aPhone").value) : "";
    user = { name: reg ? name : email.split("@")[0], email, phone }; save("gonow_user", user);
    renderUser(); closeAuth(); if (!fromOrder) { showTab("account"); window.scrollTo({ top: 0 }); } return toast("Đăng nhập thành công (chế độ demo)");
  }
  btn.disabled = true; msg.textContent = "";
  try {
    await auth.setPersistence($("#remember").checked ? firebase.auth.Auth.Persistence.LOCAL : firebase.auth.Auth.Persistence.SESSION);
    if (reg) {
      const cred = await auth.createUserWithEmailAndPassword(email, pass);
      await cred.user.updateProfile({ displayName: name });
      const phone = normPhone($("#aPhone").value);
      if (phone) { contact.phone = "0" + phone; save("gonow_contact", contact); }
      try { await cred.user.sendEmailVerification(); } catch (e) { console.warn("Không gửi được email xác minh:", e.code); }
      setUser(auth.currentUser); openVerify("Đăng ký thành công! Hãy xác minh email để đặt hàng.");
      coolDown("#vResend", "Gửi lại email", 60);
    } else {
      await auth.signInWithEmailAndPassword(email, pass);
      const u = auth.currentUser; setUser(u);
      if (isVerified(u)) { closeAuth(); if (!fromOrder) { showTab("account"); window.scrollTo({ top: 0 }); } toast("Đăng nhập thành công!"); }
      else openVerify("Tài khoản chưa xác minh email.");
    }
  } catch (err) {
    msg.textContent = err.code === "auth/operation-not-allowed"
      ? "Dự án Firebase “" + FIREBASE_CONFIG.projectId + "” chưa bật đăng nhập Email/Password (Authentication → Sign-in method). Mã lỗi: " + err.code
      : (AUTH_ERR[err.code] || "Có lỗi xảy ra (" + err.code + ")");
    updateAuthBtn();
  }
}

async function resetPassword() {
  const email = $("#aEmail").value.trim(), m = $("#amsg");
  if (!/^\S+@\S+\.\S+$/.test(email)) { m.className = "msg bad"; m.textContent = "Nhập email của bạn rồi bấm lại “Quên mật khẩu”."; return; }
  if (!useFirebase) { m.className = "msg bad"; m.textContent = "Cần cấu hình Firebase để gửi email đặt lại mật khẩu."; return; }
  try { await auth.sendPasswordResetEmail(email); m.className = "msg ok"; m.textContent = "Đã gửi email đặt lại mật khẩu. Hãy kiểm tra hộp thư (cả mục Spam)."; }
  catch (err) { m.className = "msg bad"; m.textContent = AUTH_ERR[err.code] || "Không gửi được email (" + err.code + ")"; }
}

// ---- HỘP XÁC NHẬN dùng chung (thay cho confirm() mặc định của trình duyệt) ----
const CFM_ICONS = {
  logout: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
  trash: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg>',
  warn: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l10 18H2L12 3zM12 10v5M12 18h.01"/></svg>'
};
let cfmResolve = null;
function askConfirm({ title, text = "", yes = "Xác nhận", no = "Quay lại", danger = false, icon = "warn" }) {
  closeConfirm(false);
  return new Promise(res => {
    cfmResolve = res;
    $("#cfmIcon").innerHTML = CFM_ICONS[icon] || CFM_ICONS.warn;
    $("#cfmIcon").className = "cfmIcon" + (danger ? " danger" : "");
    $("#cfmTitle").textContent = title; $("#cfmText").textContent = text;
    $("#cfmYes").textContent = yes; $("#cfmYes").className = "btn" + (danger ? " danger" : "");
    $("#cfmNo").textContent = no;
    $("#confirmWrap").hidden = false; $("#cfmNo").focus();
  });
}
function closeConfirm(result) {
  if (!cfmResolve) return;
  const r = cfmResolve; cfmResolve = null;
  $("#confirmWrap").hidden = true; r(result);
}

async function logout() {
  const ok = await askConfirm({ icon: "logout", danger: true, yes: "Đăng xuất", no: "Ở lại",
    title: "Đăng xuất khỏi GoNow?",
    text: useFirebase ? `Bạn đang đăng nhập với tên “${user.name}”. Giỏ hàng và đơn hàng được lưu theo tài khoản, đăng nhập lại là thấy.` : `Bạn đang đăng nhập với tên “${user.name}”. Giỏ hàng và lịch sử đơn vẫn được giữ trên thiết bị này.` });
  if (!ok) return;
  if (useFirebase) auth.signOut(); else { user = null; localStorage.removeItem("gonow_user"); renderUser(); }
  toast("Đã đăng xuất");
}

