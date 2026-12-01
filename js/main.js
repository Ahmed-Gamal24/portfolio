(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var map = $("#map"), svg = $("#wires"), center = $(".center");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";
  var hub = {}, leaves = {};
  ["proj", "exp", "edu", "vol"].forEach(function (k) {
    hub[k] = $(".hub[data-hub=" + k + "]");
    leaves[k] = $$(".leaf[data-hub=" + k + "]");
  });

  /* photo fallback: if the file is missing, show the marked placeholder */
  var img = $("#portrait"), tag = $("#ph-tag");
  img.addEventListener("error", function () {
    if (img.getAttribute("src").indexOf("placeholder") === -1) {
      img.src = img.getAttribute("data-ph") || "assets/portrait-placeholder.svg";
      tag.hidden = false;
    }
  });
  if (/placeholder/.test(img.getAttribute("src"))) tag.hidden = false;

  function put(el, x, y, w) {
    if (w) el.style.width = w + "px";
    el.style.left = Math.round(x) + "px";
    el.style.top = Math.round(y) + "px";
  }
  function path(d, hubKey, delay, pdelay, cls) {
    var g = svg.querySelector("g." + hubKey + (cls ? "." + cls : ""));
    var group = document.createElementNS(NS, "g");
    group.setAttribute("class", hubKey);
    var a = document.createElementNS(NS, "path");
    a.setAttribute("d", d); a.setAttribute("pathLength", "1"); a.setAttribute("class", "w-base");
    a.style.setProperty("--d", delay + "s");
    var b = document.createElementNS(NS, "path");
    b.setAttribute("d", d); b.setAttribute("pathLength", "1"); b.setAttribute("class", "w-pulse");
    b.style.setProperty("--p", pdelay + "s");
    group.appendChild(a); group.appendChild(b);
    svg.appendChild(group);
    return group;
  }

  var order = 0;
  function layout() {
    svg.innerHTML = "";
    order = 0;
    var W = map.clientWidth;
    var vh = window.innerHeight;
    var desktop = W >= 1180;
    var groups = [];
    var delayHub = 0.9, delayLeaf = 1.5;
    var D = desktop ? Math.max(150, Math.min(210, (vh - 190) * 0.36)) : 150;
    map.style.setProperty("--D", D + "px");
    center.style.width = "300px";
    var cw = 300, ch = center.offsetHeight;
    var H;

    if (desktop) {
      var topOff = map.getBoundingClientRect().top + (window.pageYOffset || 0);
      var avail = Math.max(vh - topOff - 20, 560);
      var padT = 22, padB = 22;
      var cx = W / 2;
      var HW = 172, gapH = 38;
      var hubLeftEdge = cx - D / 2 - gapH - HW;
      var room = hubLeftEdge - 20 - 56;
      var LW = Math.max(200, Math.min(290, room));
      var leafLeft = Math.max(16, hubLeftEdge - 56 - LW);
      var leafRightX = W - LW - leafLeft;

      function colHeights(list, w) { list.forEach(function (l) { l.style.width = w + "px"; }); return list.map(function (l) { return l.offsetHeight; }); }
      var groupsL = [leaves.exp, leaves.edu, leaves.vol];
      var left = [].concat.apply([], groupsL), right = leaves.proj;
      var ends = {}, starts = [], acc = 0;
      groupsL.forEach(function (g) { starts.push(acc); acc += g.length; ends[acc - 1] = true; });
      var hl = colHeights(left, LW), hr = colHeights(right, LW);
      var gap = 12, gg = 30;
      var totL = hl.reduce(function (a, b) { return a + b; }, 0) + gap * (left.length - groupsL.length) + gg * (groupsL.length - 1);
      var totR = hr.reduce(function (a, b) { return a + b; }, 0) + gap * (right.length - 1);
      H = Math.max(avail, Math.max(totL, totR) + padT + padB);
      var mid = H / 2;
      var cy = mid;
      var photoCy = cy - ch / 2 + $(".photo", center).offsetTop + D / 2;
      put(center, cx - cw / 2, cy - ch / 2, cw);

      var y = mid - totL / 2, posL = [];
      left.forEach(function (l, i) { put(l, leafLeft, y, LW); posL.push([y, hl[i]]); y += hl[i] + (ends[i] ? gg : gap); });
      y = mid - totR / 2; var posR = [];
      right.forEach(function (l, i) { put(l, leafRightX, y, LW); posR.push([y, hr[i]]); y += hr[i] + gap; });
      left.forEach(function (l) { l.classList.add("side-l"); l.classList.remove("side-r"); });
      right.forEach(function (l) { l.classList.add("side-r"); l.classList.remove("side-l"); });

      function span(arr, a, b) { var t = arr[a][0], e = arr[b][0] + arr[b][1]; return (t + e) / 2; }
      var hubX = cx - D / 2 - gapH - HW;
      var hubs = [];
      ["exp", "edu", "vol"].forEach(function (k, gi) {
        var g = groupsL[gi];
        hubs.push([k, hubX, span(posL, starts[gi], starts[gi] + g.length - 1), -1, g, posL, starts[gi]]);
      });
      hubs.push(["proj", cx + D / 2 + gapH, span(posR, 0, right.length - 1), 1, leaves.proj, posR, 0]);
      hubs.forEach(function (h, hi) {
        var el = hub[h[0]]; el.style.width = HW + "px";
        var hh = el.offsetHeight;
        var hy = h[2] - hh / 2;
        put(el, h[1], hy, HW);
        var ex = h[3] < 0 ? h[1] : h[1] + HW;           // hub outer edge x
        var ix = h[3] < 0 ? h[1] + HW : h[1];           // hub inner edge x
        var d0 = 0.35 + hi * 0.15;
        var g0 = path("M" + (cx + h[3] * (D / 2 - 4)) + "," + photoCy + " C" + (cx + h[3] * (D / 2 + 50)) + "," + photoCy + " " + (ix - h[3] * 40) + "," + h[2] + " " + ix + "," + h[2], h[0], d0, hi * 0.6);
        groups.push([g0, hub[h[0]], d0 + 0.5]);
        h[4].forEach(function (leaf, i) {
          var p = h[5][h[6] + i];
          var ly = p[0] + p[1] / 2;
          var lx = h[3] < 0 ? leafLeft + LW : leafRightX;
          var dd = delayLeaf + order * 0.14;
          var bend = Math.abs(ex - lx) / 2;
          var g = path("M" + ex + "," + h[2] + " C" + (ex + h[3] * bend) + "," + h[2] + " " + (lx - h[3] * bend) + "," + ly + " " + lx + "," + ly, h[0], dd - 0.45, order * 0.35 + 1);
          leaf._g = g; leaf.style.setProperty("--d", (dd + 0.3) + "s");
          order++;
        });
        el.style.setProperty("--d", (d0 + 0.7) + "s");
        el._g = g0;
      });
    } else {
      var pad = 16, trunk = 12;
      var cx2 = W / 2;
      var Wc = Math.min(300, W - 24);
      put(center, cx2 - Wc / 2, 18, Wc);
      ch = center.offsetHeight;
      var photoCy2 = 18 + $(".photo", center).offsetTop + D / 2;
      var yc = 18 + ch + 34;
      var hubsM = [["proj", leaves.proj], ["exp", leaves.exp], ["edu", leaves.edu], ["vol", leaves.vol]];
      hubsM.forEach(function (h, hi) {
        var el = hub[h[0]]; var hw = W - 2 * pad - 14;
        el.style.width = hw + "px";
        put(el, pad + 14 - 0, yc, hw);
        var hh = el.offsetHeight, hy = yc + hh / 2;
        var d0 = 0.35 + hi * 0.15;
        var g0 = path("M" + (cx2 - D / 2) + "," + photoCy2 + " C" + (trunk - 10) + "," + photoCy2 + " " + trunk + "," + (hy - 80) + " " + trunk + "," + (hy - 12) + " Q" + trunk + "," + hy + " " + (trunk + 14) + "," + hy + " L" + (pad + 14) + "," + hy, h[0], d0, hi * 0.6);
        el.style.setProperty("--d", (d0 + 0.7) + "s"); el._g = g0;
        yc += hh + 14;
        var spineX = pad + 14 + 22;
        var lw = W - spineX - 14 - pad;
        h[1].forEach(function (leaf) {
          leaf.style.width = lw + "px";
          var lh = leaf.offsetHeight;
          put(leaf, spineX + 14, yc, lw - 14 + 0);
          leaf.style.width = (lw - 14) + "px";
          lh = leaf.offsetHeight;
          var ly = yc + lh / 2;
          var dd = delayLeaf + order * 0.12;
          var g = path("M" + spineX + "," + (hy + hh / 2) + " V" + (ly - 10) + " Q" + spineX + "," + ly + " " + (spineX + 12) + "," + ly + " H" + (spineX + 14), h[0], dd - 0.4, order * 0.3 + 1);
          leaf._g = g; leaf.style.setProperty("--d", (dd + 0.3) + "s");
          leaf.classList.remove("side-l", "side-r"); leaf.classList.add("side-r");
          yc += lh + 10; order++;
        });
        yc += 18;
      });
      H = yc + 10;
    }
    map.style.height = H + "px";
    if (desktop) map.style.minHeight = ""; else map.style.minHeight = H + "px";
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    $$(".node").forEach(function (n, i) { n.style.setProperty("--f", (i * -0.9) + "s"); });
    center.style.setProperty("--d", "0s");
    /* keep the hint pill close to the profile cluster on desktop */
    var hint = $(".top-hint");
    if (hint) {
      hint.style.position = "relative"; hint.style.top = "0px";
      if (desktop) {
        var dy = center.getBoundingClientRect().top - hint.getBoundingClientRect().bottom - 16;
        if (dy > 0) hint.style.top = Math.round(dy) + "px";
      }
    }
  }

  /* focus a branch */
  function focus(k) {
    if (k && k !== "me") map.setAttribute("data-focus", k); else map.removeAttribute("data-focus");
  }
  function hot(el, on) {
    if (el._g) el._g.classList.toggle("hot", on);
  }
  $$(".leaf,.hub").forEach(function (n) {
    n.addEventListener("mouseenter", function () { focus(n.dataset.hub); hot(n, true); if (n.classList.contains("hub")) leaves[n.dataset.hub].forEach(function (l) { hot(l, true); }); });
    n.addEventListener("mouseleave", function () { if (!panel.classList.contains("on")) focus(null); hot(n, false); if (n.classList.contains("hub")) leaves[n.dataset.hub].forEach(function (l) { hot(l, false); }); });
    n.addEventListener("focus", function () { focus(n.dataset.hub); });
    n.addEventListener("blur", function () { if (!panel.classList.contains("on")) focus(null); });
  });

  /* panel */
  var panel = $("#panel"), scrim = $("#scrim"), pbody = $("#p-body"), pk = $("#p-kicker"), last = null;
  var kickers = { me: "About me", proj: "Software I've built", exp: "Where I've worked", edu: "Education", vol: "Volunteering" };
  var colors = { me: "var(--me)", proj: "var(--proj)", exp: "var(--exp)", edu: "var(--edu)", vol: "var(--vol)" };
  function openNode(n) {
    var d = $(".detail", n); if (!d) return;
    last = n;
    pbody.innerHTML = d.innerHTML;
    $$(".sq", pbody).forEach(function (s) { for (var i = 0; i < 29; i++) { var q = document.createElement("i"); q.style.setProperty("--k", i); s.appendChild(q); } });
    $$(":scope > *", pbody).forEach(function (e, i) { e.style.setProperty("--k", i); });
    var k = n.dataset.hub;
    pk.textContent = kickers[k] || "";
    panel.style.setProperty("--c", colors[k] || "var(--me)");
    panel.classList.add("on"); scrim.classList.add("on");
    panel.setAttribute("aria-hidden", "false");
    panel.scrollTop = 0;
    focus(k);
    if (history.replaceState && n.id) history.replaceState(null, "", "#" + n.id.replace(/^n-/, ""));
    setTimeout(function () { $("#p-close").focus(); }, 60);
  }
  function closeP() {
    panel.classList.remove("on"); scrim.classList.remove("on");
    panel.setAttribute("aria-hidden", "true");
    focus(null);
    if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    if (last) last.focus({ preventScroll: true });
  }
  $$(".leaf,.center").forEach(function (n) {
    n.addEventListener("click", function (e) { if (e.target.closest("a")) return; openNode(n); });
    n.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openNode(n); } });
  });
  $$(".hub").forEach(function (n) {
    n.addEventListener("click", function () { var f = map.getAttribute("data-focus") === n.dataset.hub && n._stick; n._stick = !f; focus(n._stick ? n.dataset.hub : null); });
    n.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); n.click(); } });
  });
  $("#p-close").addEventListener("click", closeP);
  scrim.addEventListener("click", closeP);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel.classList.contains("on")) closeP(); });

  /* pointer spotlight */
  var spot = $(".spot");
  window.addEventListener("pointermove", function (e) {
    spot.style.setProperty("--mx", e.clientX + "px"); spot.style.setProperty("--my", e.clientY + "px");
  }, { passive: true });

  var started = false;
  function start() {
    if (started) return; started = true;
    layout();
    requestAnimationFrame(function () {
      map.classList.add("go");
      setTimeout(function () { map.classList.add("live"); }, reduce ? 0 : 4200);
      var h = location.hash.replace("#", "");
      if (h) { var n = document.getElementById("n-" + h); if (n) setTimeout(function () { openNode(n); }, reduce ? 0 : 3200); }
    });
  }
  var ready = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1200); })]) : Promise.resolve();
  ready.then(start);

  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { if (started) { var live = map.classList.contains("live"); layout(); } }, 120);
  });
  document.fonts && document.fonts.ready.then(function () { if (started) layout(); });
})();
