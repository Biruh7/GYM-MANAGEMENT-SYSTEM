// ===== Dedication Fitness Center - simple JavaScript =====
// All data is saved in the browser (localStorage). Later, PHP + MySQL can replace it.

var PLANS = {
  Monthly:   { price: 1500,  days: 30 },
  Quarterly: { price: 4000,  days: 90 },
  Yearly:    { price: 14000, days: 365 }
};

// Class timetable shown on the home page: [time, class name, trainer]
var SCHEDULE = {
  Mon: [["06:30", "Morning Strength", "Dawit"], ["12:00", "Lunch HIIT", "Yonas"],      ["18:00", "Yoga Flow", "Selam"]],
  Tue: [["06:30", "Boxing Basics", "Yonas"],    ["12:00", "Core Blast", "Dawit"],      ["18:00", "Stretch and Mobility", "Selam"]],
  Wed: [["06:30", "Cardio Burn", "Yonas"],      ["12:00", "Lunch Strength", "Dawit"],  ["18:00", "Power Yoga", "Selam"]],
  Thu: [["06:30", "Leg Day", "Dawit"],          ["12:00", "Lunch HIIT", "Yonas"],      ["18:00", "Pilates", "Selam"]],
  Fri: [["06:30", "Upper Body", "Dawit"],       ["12:00", "Boxing Cardio", "Yonas"],   ["18:00", "Relax and Stretch", "Selam"]],
  Sat: [["08:00", "Full Body Challenge", "Dawit"], ["10:00", "Group Boxing", "Yonas"], ["12:00", "Yoga Flow", "Selam"]]
};

// ----- Small helper functions -----
function today() { return new Date().toISOString().slice(0, 10); }          // like 2026-12-16
function addDays(dateText, days) {
  var d = new Date(dateText);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
function daysLeft(dateText) {                                              // days until a date
  return Math.round((new Date(dateText) - new Date(today())) / 86400000);
}
function loadData(key) {                                                   // read a list
  var text = localStorage.getItem(key);
  return text ? JSON.parse(text) : [];
}
function saveData(key, list) { localStorage.setItem(key, JSON.stringify(list)); }
function isActive(member) { return daysLeft(member.expiry) >= 0; }
function safe(text) {                                                      // stops people typing HTML into forms
  var d = document.createElement("div");
  d.textContent = text;
  return d.innerHTML;
}
function el(id) { return document.getElementById(id); }
function toast(message) {                                                  // small popup message
  var t = el("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
  t.textContent = message;
  t.className = "show";
  setTimeout(function () { t.className = ""; }, 2200);
}

// ----- Demo data (added only the very first time) -----
function demoMember(id, name, phone, plan, startOffset) {
  var start = addDays(today(), startOffset);
  return { id: id, name: name, phone: phone, plan: plan, start: start, expiry: addDays(start, PLANS[plan].days) };
}
if (localStorage.getItem("dfc_members") === null) {
  var demo = [
    demoMember(1, "Abel Mekonnen", "0911000001", "Monthly", -10),
    demoMember(2, "Hanna Girma", "0911000002", "Quarterly", -40),
    demoMember(3, "Kirubel Alemu", "0911000003", "Monthly", -45),
    demoMember(4, "Meron Tesfaye", "0911000004", "Yearly", -100),
    demoMember(5, "Rahel Worku", "0911000005", "Monthly", -26)
  ];
  var demoPay = [];
  for (var i = 0; i < demo.length; i++) {
    demoPay.push({ name: demo[i].name, plan: demo[i].plan, amount: PLANS[demo[i].plan].price, date: demo[i].start });
  }
  saveData("dfc_members", demo);
  saveData("dfc_payments", demoPay);
}
if (localStorage.getItem("dfc_trainers") === null) {
  saveData("dfc_trainers", [
    { id: 1, name: "Dawit Bekele", spec: "Strength and conditioning", phone: "0922000001" },
    { id: 2, name: "Selam Tadesse", spec: "Yoga and mobility", phone: "0922000002" },
    { id: 3, name: "Yonas Haile", spec: "Boxing and cardio", phone: "0922000003" }
  ]);
}
if (localStorage.getItem("dfc_visits") === null) {      // fake visits for the last 7 days so the chart looks alive
  var counts = [4, 7, 5, 9, 6, 8, 3], fake = [];
  for (var d = 1; d <= 7; d++) {
    for (var c = 0; c < counts[d - 1]; c++) {
      fake.push({ name: "Member", date: addDays(today(), -d), time: "18:00", out: "19:00" });
    }
  }
  saveData("dfc_visits", fake);
}

// ----- Admin pages need a login -----
if (document.body.getAttribute("data-admin") === "yes" && sessionStorage.getItem("dfc_login") !== "yes") {
  location.href = "login.html";
}
function logout() {
  sessionStorage.removeItem("dfc_login");
  location.href = "login.html";
}
function doLogin(event) {
  event.preventDefault();
  if (el("user").value === "admin" && el("pass").value === "1234") {
    sessionStorage.setItem("dfc_login", "yes");
    location.href = "dashboard.html";
  } else {
    el("loginError").textContent = "Wrong username or password. Try again.";
  }
}

// ===== MEMBERS PAGE =====
var filter = "all";
function setFilter(name, button) {                      // the All / Active / Expiring / Expired buttons
  filter = name;
  var buttons = document.querySelectorAll(".tabs button");
  for (var i = 0; i < buttons.length; i++) buttons[i].className = "";
  button.className = "on";
  showMembers();
}
function showMembers() {
  var members = loadData("dfc_members");
  var search = el("search").value.toLowerCase();
  var rows = "";
  for (var i = 0; i < members.length; i++) {
    var m = members[i], left = daysLeft(m.expiry);
    if (m.name.toLowerCase().indexOf(search) === -1) continue;
    if (filter === "active" && left < 0) continue;
    if (filter === "expired" && left >= 0) continue;
    if (filter === "soon" && !(left >= 0 && left <= 7)) continue;

    var status = '<span class="good">Active</span>';
    if (left < 0) status = '<span class="bad">Expired</span>';
    else if (left <= 7) status = '<span class="warn">Expires soon</span>';

    rows += "<tr><td>" + safe(m.name) + "</td><td>" + safe(m.phone) + "</td><td>" + m.plan + "</td><td>" + m.expiry +
      "</td><td>" + (left < 0 ? "-" : left) + "</td><td>" + status + "</td>" +
      '<td><button class="btn btn-small" onclick="deleteMember(' + m.id + ')">Delete</button></td></tr>';
  }
  if (rows === "") rows = '<tr><td colspan="7" class="empty">No members found.</td></tr>';
  el("memberTable").innerHTML = rows;
  el("count").textContent = members.length + " members in total";
}
function addMember(event) {
  event.preventDefault();
  var members = loadData("dfc_members"), payments = loadData("dfc_payments");
  var plan = el("plan").value, start = el("start").value, name = el("name").value;
  members.push({ id: Date.now(), name: name, phone: el("phone").value, plan: plan, start: start, expiry: addDays(start, PLANS[plan].days) });
  payments.push({ name: name, plan: plan, amount: PLANS[plan].price, date: start });   // joining = first payment
  saveData("dfc_members", members);
  saveData("dfc_payments", payments);
  el("memberForm").reset();
  el("start").value = today();
  showMembers();
  toast(name + " was added");
}
function deleteMember(id) {
  if (!confirm("Delete this member?")) return;
  var members = loadData("dfc_members"), left = [];
  for (var i = 0; i < members.length; i++) if (members[i].id !== id) left.push(members[i]);
  saveData("dfc_members", left);
  showMembers();
  toast("Member deleted");
}

// ===== PAYMENTS PAGE =====
function updateAmount() {
  el("amount").textContent = PLANS[el("payPlan").value].price.toLocaleString() + " ETB";
}
function showPayments() {
  var members = loadData("dfc_members"), payments = loadData("dfc_payments");
  var options = "", rows = "", total = 0;
  for (var i = 0; i < members.length; i++) options += '<option value="' + members[i].id + '">' + safe(members[i].name) + "</option>";
  el("payMember").innerHTML = options;
  for (var j = payments.length - 1; j >= 0; j--) {
    rows += "<tr><td>" + safe(payments[j].name) + "</td><td>" + payments[j].plan + "</td><td>" + payments[j].amount.toLocaleString() + " ETB</td><td>" + payments[j].date + "</td></tr>";
  }
  for (var k = 0; k < payments.length; k++) total += payments[k].amount;
  el("payTable").innerHTML = rows || '<tr><td colspan="4" class="empty">No payments yet.</td></tr>';
  el("payTotal").textContent = total.toLocaleString() + " ETB";
  updateAmount();
}
function payNow(event) {
  event.preventDefault();
  var members = loadData("dfc_members"), payments = loadData("dfc_payments");
  var id = Number(el("payMember").value), plan = el("payPlan").value;
  for (var i = 0; i < members.length; i++) {
    if (members[i].id === id) {
      var from = daysLeft(members[i].expiry) > 0 ? members[i].expiry : today();    // extend from today if already expired
      members[i].expiry = addDays(from, PLANS[plan].days);
      members[i].plan = plan;
      payments.push({ name: members[i].name, plan: plan, amount: PLANS[plan].price, date: today() });
      toast(members[i].name + " renewed until " + members[i].expiry);
    }
  }
  saveData("dfc_members", members);
  saveData("dfc_payments", payments);
  showPayments();
}

// ===== ATTENDANCE PAGE =====
function showAttendance() {
  var members = loadData("dfc_members"), visits = loadData("dfc_visits");
  var options = "", rows = "", inside = 0;
  for (var i = 0; i < members.length; i++) {
    if (isActive(members[i])) options += '<option value="' + safe(members[i].name) + '">' + safe(members[i].name) + "</option>";
  }
  el("memberSelect").innerHTML = options;
  for (var j = visits.length - 1; j >= 0; j--) {
    var v = visits[j];
    if (v.date !== today()) continue;
    var action = v.out ? "Left at " + v.out : '<button class="btn btn-small out" onclick="checkOut(' + j + ')">Check out</button>';
    if (!v.out) inside++;
    rows += "<tr><td>" + safe(v.name) + "</td><td>" + v.time + "</td><td>" + action + "</td></tr>";
  }
  el("visitTable").innerHTML = rows || '<tr><td colspan="3" class="empty">Nobody has checked in today.</td></tr>';
  el("inside").textContent = inside;
}
function checkIn(event) {
  event.preventDefault();
  var name = el("memberSelect").value, visits = loadData("dfc_visits");
  if (name === "") return;
  visits.push({ name: name, date: today(), time: new Date().toLocaleTimeString(), out: "" });
  saveData("dfc_visits", visits);
  showAttendance();
  toast(name + " checked in");
}
function checkOut(index) {
  var visits = loadData("dfc_visits");
  visits[index].out = new Date().toLocaleTimeString();
  saveData("dfc_visits", visits);
  showAttendance();
  toast("Checked out");
}

// ===== TRAINERS PAGE =====
function showTrainers() {
  var trainers = loadData("dfc_trainers"), html = "";
  for (var i = 0; i < trainers.length; i++) {
    var t = trainers[i];
    html += '<div class="card"><div class="avatar">' + safe(t.name.charAt(0)) + "</div><h3>" + safe(t.name) + "</h3><p>" + safe(t.spec) +
      "</p><p>" + safe(t.phone) + '</p><button class="btn btn-small" onclick="deleteTrainer(' + t.id + ')">Remove</button></div>';
  }
  el("trainerList").innerHTML = html || '<p class="empty">No trainers yet. Add the first one above.</p>';
}
function addTrainer(event) {
  event.preventDefault();
  var trainers = loadData("dfc_trainers");
  trainers.push({ id: Date.now(), name: el("tName").value, spec: el("tSpec").value, phone: el("tPhone").value });
  saveData("dfc_trainers", trainers);
  el("trainerForm").reset();
  showTrainers();
  toast("Trainer added");
}
function deleteTrainer(id) {
  if (!confirm("Remove this trainer?")) return;
  var trainers = loadData("dfc_trainers"), left = [];
  for (var i = 0; i < trainers.length; i++) if (trainers[i].id !== id) left.push(trainers[i]);
  saveData("dfc_trainers", left);
  showTrainers();
}

// ===== DASHBOARD PAGE =====
function showDashboard() {
  var members = loadData("dfc_members"), visits = loadData("dfc_visits");
  var payments = loadData("dfc_payments"), enquiries = loadData("dfc_enquiries");
  var active = 0, income = 0, visitsToday = 0, bars = "", soon = "", messages = "";

  for (var i = 0; i < members.length; i++) {
    if (isActive(members[i])) active++;
    var left = daysLeft(members[i].expiry);
    if (left >= 0 && left <= 7) soon += "<li>" + safe(members[i].name) + "<span>" + left + " day(s) left</span></li>";
  }
  for (var p = 0; p < payments.length; p++) income += payments[p].amount;
  for (var v = 0; v < visits.length; v++) if (visits[v].date === today()) visitsToday++;

  // bar chart: check-ins for the last 7 days
  for (var d = 6; d >= 0; d--) {
    var day = addDays(today(), -d), n = 0;
    for (var w = 0; w < visits.length; w++) if (visits[w].date === day) n++;
    var label = new Date(day).toLocaleDateString("en", { weekday: "short" });
    bars += '<div class="bar-col" title="' + n + ' check-ins"><span>' + n + '</span><div class="bar" style="height:' + (n * 16 + 4) + 'px"></div><small>' + label + "</small></div>";
  }
  for (var e = enquiries.length - 1; e >= 0 && e >= enquiries.length - 3; e--) {
    messages += "<li>" + safe(enquiries[e].name) + "<span>" + safe(enquiries[e].phone) + "</span></li>";
  }

  el("total").textContent = members.length;
  el("active").textContent = active;
  el("expired").textContent = members.length - active;
  el("visits").textContent = visitsToday;
  el("income").textContent = income.toLocaleString() + " ETB";
  el("enquiries").textContent = enquiries.length;
  el("chart").innerHTML = bars;
  el("soon").innerHTML = soon || '<li class="empty">Nobody expires this week.</li>';
  el("messages").innerHTML = messages || '<li class="empty">No new enquiries.</li>';
  el("hello").textContent = "Welcome back, admin. Today is " + new Date().toDateString() + ".";
}

// ===== HOME PAGE =====
function showPublicTrainers() {                        // the home page shows the trainers added by the admin
  var trainers = loadData("dfc_trainers"), html = "";
  for (var i = 0; i < trainers.length; i++) {
    html += '<div class="card"><div class="avatar">' + safe(trainers[i].name.charAt(0)) + "</div><h3>" + safe(trainers[i].name) + "</h3><p>" + safe(trainers[i].spec) + "</p></div>";
  }
  el("trainerCards").innerHTML = html;
}
function showSchedule(day, button) {
  var buttons = document.querySelectorAll(".tabs button");
  for (var i = 0; i < buttons.length; i++) buttons[i].className = "";
  button.className = "on";
  var html = "";
  for (var j = 0; j < SCHEDULE[day].length; j++) {
    var c = SCHEDULE[day][j];
    html += '<li><b>' + c[0] + "</b><span>" + c[1] + "</span><em>with " + c[2] + "</em></li>";
  }
  el("classList").innerHTML = html;
}
function calcBMI(event) {
  event.preventDefault();
  var h = Number(el("height").value) / 100, w = Number(el("weight").value);
  var bmi = w / (h * h), text = "Healthy weight", css = "good";
  if (bmi < 18.5) { text = "Underweight"; css = "warn"; }
  else if (bmi >= 30) { text = "Obese"; css = "bad"; }
  else if (bmi >= 25) { text = "Overweight"; css = "warn"; }
  el("bmiResult").innerHTML = '<b class="' + css + '">' + bmi.toFixed(1) + "</b><p>" + text + ". Ask our trainers for a plan that fits you.</p>";
}
function sendEnquiry(event) {
  event.preventDefault();
  var list = loadData("dfc_enquiries");
  list.push({ name: el("cName").value, phone: el("cPhone").value, message: el("cMsg").value, date: today() });
  saveData("dfc_enquiries", list);
  el("thanks").textContent = "Thank you, " + el("cName").value + "! We will call you soon.";
  el("contactForm").reset();
}
function runCounters() {                               // numbers that count up
  var items = document.querySelectorAll(".count");
  for (var i = 0; i < items.length; i++) {
    (function (item) {
      var target = Number(item.getAttribute("data-target")), now = 0;
      var timer = setInterval(function () {
        now += Math.ceil(target / 40);
        if (now >= target) { now = target; clearInterval(timer); }
        item.textContent = now;
      }, 30);
    })(items[i]);
  }
}

// ===== Start the right code on each page =====
if (el("memberTable")) {
  el("start").value = today();
  el("memberForm").onsubmit = addMember;
  el("search").oninput = showMembers;
  showMembers();
}
if (el("payTable")) { el("payForm").onsubmit = payNow; el("payPlan").onchange = updateAmount; showPayments(); }
if (el("visitTable")) { el("checkForm").onsubmit = checkIn; showAttendance(); }
if (el("trainerList")) { el("trainerForm").onsubmit = addTrainer; showTrainers(); }
if (el("chart")) showDashboard();
if (el("loginForm")) el("loginForm").onsubmit = doLogin;
if (el("trainerCards")) {
  showPublicTrainers();
  showSchedule("Mon", document.querySelector(".tabs button"));
  el("bmiForm").onsubmit = calcBMI;
  el("contactForm").onsubmit = sendEnquiry;
  new IntersectionObserver(function (entries, obs) {   // start counting when the strip becomes visible
    if (entries[0].isIntersecting) { runCounters(); obs.disconnect(); }
  }).observe(document.querySelector(".strip"));
}