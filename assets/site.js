// The menu drawer, the light/dark switch, reading progress, back-to-top, the figure viewer and the offline search.
// Reading marks and the theme are kept in this browser only (localStorage).
(function () {
  var root = document.documentElement, body = document.body;
  var theme = localStorage.getItem("alfa-guide-theme");
  if (theme) root.dataset.theme = theme;
  var themeButton = document.getElementById("theme");
  if (themeButton) themeButton.addEventListener("click", function () {
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    localStorage.setItem("alfa-guide-theme", root.dataset.theme);
  });

  var menu = document.getElementById("menu"), scrim = document.getElementById("scrim");
  function setMenu(open) { body.classList.toggle("menu-open", open); if (menu) menu.setAttribute("aria-expanded", open); }
  if (menu) menu.addEventListener("click", function () { setMenu(!body.classList.contains("menu-open")); });
  if (scrim) scrim.addEventListener("click", function () { setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setMenu(false); closeViewer(); } });
  document.querySelectorAll("aside a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });

  var bar = document.getElementById("progress"), top = document.getElementById("top");
  function onScroll() {
    var h = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + "%";
    if (top) top.classList.toggle("show", scrollY > 600);
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  if (top) top.addEventListener("click", function () { scrollTo({ top: 0 }); });

  var viewer = null;
  function closeViewer() { if (viewer) { viewer.remove(); viewer = null; } }
  document.querySelectorAll("figure > img, details.original img").forEach(function (img) {
    img.addEventListener("click", function () {
      closeViewer();
      viewer = document.createElement("div"); viewer.className = "viewer";
      var big = document.createElement("img"); big.src = img.src; big.alt = img.alt;
      viewer.appendChild(big); viewer.addEventListener("click", closeViewer); body.appendChild(viewer);
    });
  });

  var KEY = "alfa-guide-read", read = JSON.parse(localStorage.getItem(KEY) || "{}");
  function paint() {
    document.querySelectorAll(".done").forEach(function (el) { el.classList.toggle("yes", !!read[el.dataset.page]); });
    document.querySelectorAll("[data-mark]").forEach(function (box) { box.checked = !!read[box.dataset.mark]; });
  }
  document.querySelectorAll("[data-mark]").forEach(function (box) {
    box.addEventListener("change", function () { read[box.dataset.mark] = box.checked; localStorage.setItem(KEY, JSON.stringify(read)); paint(); });
  });
  paint();

  var input = document.getElementById("search"), list = document.getElementById("results");
  if (input) input.addEventListener("input", function () {
    var q = input.value.trim().toLowerCase();
    list.innerHTML = "";
    if (q.length < 2) return;
    (window.SEARCH || []).forEach(function (p) {
      var at = p.text.toLowerCase().indexOf(q);
      if (at < 0 && p.title.toLowerCase().indexOf(q) < 0) return;
      var li = document.createElement("li"), a = document.createElement("a"), s = document.createElement("small");
      a.href = p.file; a.textContent = p.title;
      s.textContent = at < 0 ? "" : "…" + p.text.slice(Math.max(0, at - 50), at + 70) + "…";
      li.appendChild(a); li.appendChild(s); list.appendChild(li);
    });
    if (!list.children.length) list.innerHTML = "<li><small>No matches</small></li>";
  });
})();
