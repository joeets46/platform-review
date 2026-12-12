// Ana səhifə: metro xəritəsi, "növbəti qatarlar" lövhəsi, xətlər
import { $, $$, esc, h, D, progress, mastery, lineMastery, isDue, fmtDue, roundel, reducedMotion, lineColor } from "./core.js?v=04105817"

const R = (n) => Math.round(n * 10) / 10

export function ringPos(i) {
  const g = D.map.ring
  const a = ((g.start + g.step * i) * Math.PI) / 180
  return [g.cx + g.r * Math.cos(a), g.cy + g.r * Math.sin(a), Math.cos(a), Math.sin(a)]
}
export function stationXY(id) {
  const p = D.map.st[id]
  if (p[2] === "ring") return ringPos(p[0])
  return [p[0], p[1]]
}

function labelAttrs(id) {
  const p = D.map.st[id]
  const [x, y, c, s] = stationXY(id)
  if (p[2] === "ring") {
    if (c < -0.3) return { x: x + 24, y: y + 6 + s * 10, a: "start" }
    if (c > 0.3) return { x: x - 24, y: y + 6 + s * 10, a: "end" }
    return s < 0 ? { x, y: y + 40, a: "middle" } : { x, y: y - 24, a: "middle" }
  }
  return { n: { x, y: y - 24, a: "middle" }, s: { x, y: y + 38, a: "middle" }, e: { x: x + 22, y: y + 6, a: "start" }, w: { x: x - 22, y: y + 6, a: "end" } }[p[2]]
}

const pathLen = (pts) => pts.reduce((L, p, i) => (i ? L + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0)

let drawnOnce = false

export function mapSVG({ animate = false, highlight = null } = {}) {
  const M = D.map
  const P = progress()
  const lineOrder = ["L1", "L2", "L3", "L4", "L5", "L6"]
  const delay = (i) => `${(i * 0.18).toFixed(2)}s`
  let s = `<svg class="map-svg${animate ? " draw" : ""}${highlight ? " dim-others" : ""}" viewBox="0 0 ${M.w} ${M.h}" role="group" aria-label="Metro xəritəsi: 7 xətt, ${D.stations.length} stansiya. Stansiyaya keçmək üçün Tab və Enter.">`
  s += `<defs><pattern id="dots" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="currentColor" opacity=".07"/></pattern></defs>`
  s += `<rect width="${M.w}" height="${M.h}" fill="url(#dots)" style="color:var(--ink)"/>`
  // başlıq qutusu
  s += `<g class="map-title" transform="translate(40 772)">
    <rect width="600" height="312" rx="22" fill="var(--bg)" stroke="var(--line)" stroke-width="2"/>
    <text x="28" y="62" style="font-family:var(--font-sign);font-size:44px;font-weight:700;fill:var(--ink)">DPE-01 Metro</text>
    <text x="30" y="96" style="font-family:var(--font-sign);font-size:17px;letter-spacing:.2em;fill:var(--ink-3)">LINUX + GIT · TƏKRAR XƏRİTƏSİ</text>
    ${D.lines
      .map((l, i) => {
        const col = i < 4 ? 0 : 1
        const row = i < 4 ? i : i - 4
        const x = 30 + col * 290
        const y = 140 + row * 44
        return `<g><rect x="${x}" y="${y - 10}" width="54" height="12" rx="6" fill="${lineColor(l.id)}"/><text x="${x + 66}" y="${y + 1}" style="font-family:var(--font-sign);font-size:19px;font-weight:600;fill:var(--ink)">${l.id} ${esc(l.name)}</text></g>`
      })
      .join("")}
    <text x="320" y="286" style="font-family:var(--font-body);font-size:14px;fill:var(--ink-3)">○ yeni · ◉ başlanıb · ● mənimsənilib</text>
  </g>`
  // xətlər
  lineOrder.forEach((id, i) => {
    const pts = M.paths[id]
    const d = "M" + pts.map((p) => p.join(" ")).join(" L")
    const hl = highlight === id ? " hl" : ""
    s += `<g class="lnwrap${hl}" data-l="${id}"><path class="ln-casing" d="${d}"/><path class="ln" d="${d}" stroke="${lineColor(id)}" style="--len:${R(pathLen(pts))};--d:${delay(i)}"/></g>`
  })
  // Git dairəsi + keçid
  const g = M.ring
  const circ = R(2 * Math.PI * g.r)
  s += `<g class="lnwrap${highlight === "G" ? " hl" : ""}" data-l="G"><circle class="ln-casing" cx="${g.cx}" cy="${g.cy}" r="${g.r}"/><circle class="ring" cx="${g.cx}" cy="${g.cy}" r="${g.r}" stroke="${lineColor("G")}" transform="rotate(180 ${g.cx} ${g.cy})" style="--len:${circ};--d:${delay(6)}"/>
    <text class="ring-label" x="${g.cx}" y="${g.cy + 24}" text-anchor="middle">Dairəvi xətt</text>
    <text class="hub-label" x="${g.cx}" y="${g.cy + 48}" text-anchor="middle">Git · GitHub · GitLab</text></g>`
  const [t1, t2] = M.transfer
  s += `<g aria-hidden="true"><rect x="${t1[0]}" y="${t1[1] - 9}" width="${t2[0] - t1[0]}" height="18" rx="9" fill="var(--paper)" stroke="var(--ink)" stroke-width="3"/></g>`
  // mərkəz
  const [hx, hy] = M.hub
  s += `<g aria-hidden="true"><circle cx="${hx}" cy="${hy}" r="28" fill="var(--ink)" stroke="var(--paper)" stroke-width="6"/><text x="${hx}" y="${hy + 9}" text-anchor="middle" style="font-family:var(--font-mono);font-weight:700;font-size:26px;fill:var(--bg)">$_</text>
    <text class="hub-label" x="${hx - 26}" y="${hy + 70}" text-anchor="end">Terminal</text></g>`
  // xətt nişanları
  Object.entries(M.tags).forEach(([id, [x, y]]) => {
    s += `<g class="line-tag" data-l="${id}" aria-hidden="true"><rect x="${x - 26}" y="${y - 17}" width="52" height="34" rx="9" fill="${lineColor(id)}"/><text x="${x}" y="${y + 7}" text-anchor="middle">${id}</text></g>`
  })
  // stansiyalar
  const lineIdx = { L1: 0, L2: 1, L3: 2, L4: 3, L5: 4, L6: 5, G: 6 }
  D.stations.forEach((st) => {
    const [x, y] = stationXY(st.id)
    const L = labelAttrs(st.id)
    const m = mastery(st)
    const hl = highlight === st.line ? " hl" : ""
    const d = `${(lineIdx[st.line] * 0.18 + st.pos * 0.06).toFixed(2)}s`
    const label = `${st.title}. Xətt ${st.line}. ${m.m === 2 ? "Mənimsənilib" : m.m === 1 ? "Başlanıb" : "Yeni"}.`
    s += `<g class="st${hl}" data-id="${st.id}" data-l="${st.line}" data-m="${m.m}" style="--c:${lineColor(st.line)};--d:${d}">
      <a href="#/s/${st.id}" aria-label="${esc(label)}">
        <circle class="halo" cx="${R(x)}" cy="${R(y)}" r="20"/>
        <circle cx="${R(x)}" cy="${R(y)}" r="22" fill="transparent"/>
        <circle class="dot" cx="${R(x)}" cy="${R(y)}" r="12" style="stroke:var(--c)"/>
        <circle class="fillc" cx="${R(x)}" cy="${R(y)}" r="0"/>
        <path class="check" d="M${R(x - 5)} ${R(y)} l3.5 3.5 l6.5 -7"/>
        <text class="lbl" x="${R(L.x)}" y="${R(L.y)}" text-anchor="${L.a}">${esc(st.tag)}</text>
      </a></g>`
  })
  // "Siz buradasınız"
  if (P.last && D.byId[P.last]) {
    const [x, y] = stationXY(P.last)
    s += `<g aria-hidden="true" pointer-events="none"><circle class="here" cx="${R(x)}" cy="${R(y)}" r="21"/><circle class="here-pulse" cx="${R(x)}" cy="${R(y)}" r="21"/></g>`
  }
  s += `</svg>`
  return s
}

function boardRows() {
  const now = Date.now()
  const P = progress()
  const rows = []
  const upcoming = []
  D.stations.forEach((st) => {
    const seen = st.cards.filter((c) => P.cards[c.id])
    if (!seen.length) return
    const due = seen.filter((c) => isDue(c.id, now))
    if (due.length) rows.push({ st, n: due.length, t: "İNDİ", cls: "now", sort: Math.min(...due.map((c) => P.cards[c.id].d)) })
    else upcoming.push({ st, n: seen.length, t: fmtDue(Math.min(...seen.map((c) => P.cards[c.id].d)), now), cls: "later", sort: Math.min(...seen.map((c) => P.cards[c.id].d)) })
  })
  rows.sort((a, b) => a.sort - b.sort)
  const fresh = D.stations.filter((st) => !st.cards.some((c) => P.cards[c.id])).slice(0, 6).map((st) => ({ st, n: st.cards.length, t: "YENİ", cls: "new" }))
  upcoming.sort((a, b) => a.sort - b.sort)
  return [...rows, ...fresh, ...upcoming].slice(0, 7)
}

const flap = (txt) => `<span class="flap">${[...txt].map((c, i) => `<span style="--i:${i}">${c === " " ? "&nbsp;" : esc(c)}</span>`).join("")}</span>`

export function renderHome(main, highlight) {
  const P = progress()
  const animate = !drawnOnce && !reducedMotion()
  drawnOnce = true
  const visited = D.stations.filter((s) => P.visited[s.id]).length
  const mastered = D.cards.filter((c) => (P.cards[c.id]?.b || 0) >= 3).length
  const due = D.cards.filter((c) => P.cards[c.id] && isDue(c.id)).length
  const nextSt = (P.last && D.byId[P.last]) || D.stations.find((s) => !P.visited[s.id]) || D.stations[0]
  const startLabel = P.last ? `Davam et: ${nextSt.tag}` : "Səfərə başla"

  main.innerHTML = `
  <div class="wrap">
    <section class="home-hero">
      <div>
        <h1>DPE-01 Metro <span>· Linux + Git</span></h1>
        <p>Kursun 1-ci və 2-ci modulu bir xəritədə: hər mövzu bir stansiya, hər bölmə bir xətt. Stansiyada mövzunun mahiyyəti, əmrlərin anatomiyası, müəllimin soruşa biləcəyi suallar və slayd tələləri var.</p>
        <div class="stats-strip"><span><b>${visited}</b>/ ${D.stations.length} stansiya</span><span><b>${mastered}</b>/ ${D.cards.length} kart mənimsənilib</span><span><b>${due}</b> kartın vaxtı çatıb</span></div>
      </div>
      <div class="hero-actions">
        <a class="btn" href="#/s/${nextSt.id}">${esc(startLabel)} →</a>
        <a class="btn ghost" href="#/imtahan">İmtahana hazırlaş</a>
      </div>
    </section>
    <section class="map-shell" aria-labelledby="mapH">
      <h2 id="mapH" class="sr-only">Xəritə</h2>
      <div class="map-tools no-print">
        <button type="button" data-z="in" aria-label="Yaxınlaşdır">+</button>
        <button type="button" data-z="out" aria-label="Uzaqlaşdır">−</button>
        <button type="button" data-z="fit" aria-label="Bütün xəritə">⤢</button>
        <button type="button" data-z="list" aria-pressed="false" style="padding:0 10px">Siyahı</button>
      </div>
      <div class="map-viewport" id="mapVp">${mapSVG({ animate, highlight })}</div>
      <div class="list-view" id="listView">${D.lines
        .map(
          (l) => `<div style="--c:${lineColor(l.id)}"><h3>${roundel(l.id)} ${esc(l.name)} <small style="color:var(--ink-3);font-weight:400">· ${esc(l.desc)}</small></h3><ol>${l.stations
            .map((s) => {
              const m = mastery(s)
              return `<li><a href="#/s/${s.id}"><b>${esc(s.title)}</b> <small>${esc(s.tag)} · ${esc(s.sessions)} · ${m.ok}/${m.total} kart</small></a></li>`
            })
            .join("")}</ol></div>`,
        )
        .join("")}</div>
      <div class="map-tip" id="mapTip" role="tooltip"></div>
    </section>
    <div class="home-grid">
      <section class="board" aria-labelledby="boardH">
        <h2 id="boardH" class="sign">Növbəti qatarlar <small id="clock"></small></h2>
        <table><thead><tr><th>Xətt</th><th>İstiqamət</th><th>Kart</th><th style="text-align:right">Vaxt</th></tr></thead>
        <tbody>${boardRows()
          .map(
            (r) => `<tr data-href="#/s/${r.st.id}"><td>${roundel(r.st.line)}</td><td><a href="#/s/${r.st.id}">${flap(r.st.tag)}</a></td><td>${r.n}</td><td class="${r.cls}">${flap(r.t)}</td></tr>`,
          )
          .join("")}</tbody></table>
        <div class="board-foot"><span>Aralı təkrar: Leitner 1–5</span><a href="#/imtahan" style="color:#f6e7b0">Təkrara başla →</a></div>
      </section>
      <section class="panel" aria-labelledby="legH">
        <h2 id="legH">Xətlər</h2>
        <div class="legend">${D.lines
          .map((l) => {
            const lm = lineMastery(l)
            return `<a class="legend-row" href="#/x/${l.id}" data-l="${l.id}" style="--c:${lineColor(l.id)}">${roundel(l.id)}<span class="nm">${esc(l.name)}<span class="ds">${esc(l.desc)} · ${l.stations.length} stansiya · ${esc(l.sessions)}</span></span><span><span class="bar"><i style="width:${Math.round(lm.pct * 100)}%"></i></span><span class="pct" style="display:block">${lm.ok}/${lm.total}</span></span></a>`
          })
          .join("")}</div>
      </section>
    </div>
  </div>`

  // lövhə: saat və "flap" animasiyası
  const clock = $("#clock", main)
  const tick = () => (clock.textContent = new Date().toLocaleTimeString("az-AZ", { hour: "2-digit", minute: "2-digit" }))
  tick()
  const clockT = setInterval(tick, 15e3)
  requestAnimationFrame(() => $$(".flap", main).forEach((f) => f.classList.add("go")))
  $$(".board tr[data-href]", main).forEach((tr) => tr.addEventListener("click", (e) => { if (!e.target.closest("a")) location.hash = tr.dataset.href.slice(1) }))

  const stop = setupMap(main, highlight)

  // xətt üzərinə gələndə xəritədə vurğula
  const svg = $(".map-svg", main)
  const apply = (id) => {
    svg.classList.toggle("dim-others", !!id)
    $$(`[data-l]`, svg).forEach((n) => n.classList.toggle("hl", !!id && n.dataset.l === id))
  }
  $$(".legend-row", main).forEach((row) => {
    const on = () => apply(row.dataset.l)
    const off = () => apply(highlight || null)
    row.addEventListener("mouseenter", on)
    row.addEventListener("focus", on)
    row.addEventListener("mouseleave", off)
    row.addEventListener("blur", off)
  })
  if (highlight) setTimeout(() => $(".map-shell", main).scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" }), 50)

  return () => {
    clearInterval(clockT)
    stop()
  }
}

function setupMap(main, highlight) {
  const vp = $("#mapVp", main)
  const svg = $("svg", vp)
  const tip = $("#mapTip", main)
  const shell = $(".map-shell", main)
  const M = D.map
  let vb = [0, 0, M.w, M.h]
  const set = () => svg.setAttribute("viewBox", vb.map((n) => Math.round(n)).join(" "))
  const fit = () => {
    vb = [0, 0, M.w, M.h]
    set()
  }
  const unit = () => Math.max(vb[2] / vp.clientWidth, vb[3] / vp.clientHeight)
  const zoomAt = (f, cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2) => {
    const nw = Math.min(M.w * 1.2, Math.max(300, vb[2] / f))
    const k = nw / vb[2]
    vb = [cx - (cx - vb[0]) * k, cy - (cy - vb[1]) * k, vb[2] * k, vb[3] * k]
    set()
  }
  const toSvg = (ex, ey) => {
    const r = vp.getBoundingClientRect()
    const u = unit()
    const ox = (vp.clientWidth * u - vb[2]) / 2
    const oy = (vp.clientHeight * u - vb[3]) / 2
    return [vb[0] + (ex - r.left) * u - ox, vb[1] + (ey - r.top) * u - oy]
  }
  if (highlight && (M.paths[highlight] || highlight === "G")) {
    const pts = highlight === "G" ? [[M.ring.cx - M.ring.r, M.ring.cy - M.ring.r], [M.ring.cx + M.ring.r, M.ring.cy + M.ring.r]] : M.paths[highlight]
    const xs = pts.map((p) => p[0])
    const ys = pts.map((p) => p[1])
    const pad = 140
    vb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + pad * 2, Math.max(...ys) - Math.min(...ys) + pad * 2]
    set()
  } else if (vp.clientWidth && vp.clientWidth < 640) {
    // telefonda: bütün xəritə çox kiçik olur, mərkəzdən (Terminal) başla; sürüşdür və iki barmaqla böyüt
    let w = 860
    let h = (w * vp.clientHeight) / vp.clientWidth
    if (h > 980) {
      h = 980
      w = (h * vp.clientWidth) / vp.clientHeight
    }
    vb = [M.hub[0] - w * 0.4, Math.max(0, Math.min(M.h - h, M.hub[1] - h * 0.5)), w, h]
    set()
  }

  $$(".map-tools button", main).forEach((b) =>
    b.addEventListener("click", () => {
      const z = b.dataset.z
      if (z === "in") zoomAt(1.4)
      else if (z === "out") zoomAt(1 / 1.4)
      else if (z === "fit") fit()
      else if (z === "list") {
        const on = b.getAttribute("aria-pressed") !== "true"
        b.setAttribute("aria-pressed", String(on))
        $("#listView", main).classList.toggle("on", on)
        vp.hidden = on
        $$(".map-tools button:not([data-z=list])", main).forEach((x) => (x.hidden = on))
      }
    }),
  )

  vp.addEventListener("wheel", (e) => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    const [x, y] = toSvg(e.clientX, e.clientY)
    zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, x, y)
  }, { passive: false })

  const pts = new Map()
  let moved = 0
  let last = null
  let pinch = 0
  vp.addEventListener("pointerdown", (e) => {
    pts.set(e.pointerId, [e.clientX, e.clientY])
    moved = 0
    last = [e.clientX, e.clientY]
    if (pts.size === 2) {
      const [a, b] = [...pts.values()]
      pinch = Math.hypot(a[0] - b[0], a[1] - b[1])
    }
  })
  vp.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return
    pts.set(e.pointerId, [e.clientX, e.clientY])
    if (pts.size === 2) {
      const [a, b] = [...pts.values()]
      const d = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (pinch) {
        const [x, y] = toSvg((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        zoomAt(d / pinch, x, y)
      }
      pinch = d
      moved = 99
      return
    }
    const dx = e.clientX - last[0]
    const dy = e.clientY - last[1]
    moved += Math.abs(dx) + Math.abs(dy)
    last = [e.clientX, e.clientY]
    if (moved > 6) {
      if (!vp.hasPointerCapture(e.pointerId)) vp.setPointerCapture(e.pointerId)
      vp.classList.add("drag")
      const u = unit()
      vb[0] -= dx * u
      vb[1] -= dy * u
      set()
    }
  })
  const up = (e) => {
    pts.delete(e.pointerId)
    if (pts.size < 2) pinch = 0
    vp.classList.remove("drag")
  }
  vp.addEventListener("pointerup", up)
  vp.addEventListener("pointercancel", up)
  vp.addEventListener("click", (e) => {
    if (moved > 6) {
      e.preventDefault()
      e.stopPropagation()
    }
  }, true)

  // ipucu
  const show = (g, ev) => {
    const st = D.byId[g.dataset.id]
    const m = mastery(st)
    tip.innerHTML = `<b>${esc(st.title)}</b>${esc(st.short)}<br><small>${esc(st.sessions)} · ${m.ok}/${m.total} kart</small>`
    const r = shell.getBoundingClientRect()
    let x
    let y
    if (ev && ev.clientX) {
      x = ev.clientX - r.left + 16
      y = ev.clientY - r.top + 16
    } else {
      const b = g.getBoundingClientRect()
      x = b.right - r.left + 8
      y = b.top - r.top
    }
    tip.style.left = Math.min(x, r.width - 290) + "px"
    tip.style.top = Math.min(y, r.height - 110) + "px"
    tip.classList.add("on")
  }
  const hide = () => tip.classList.remove("on")
  $$(".st", svg).forEach((g) => {
    g.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && show(g, e))
    g.addEventListener("pointermove", (e) => e.pointerType === "mouse" && show(g, e))
    g.addEventListener("pointerleave", hide)
    const a = $("a", g)
    a.addEventListener("focus", () => show(g))
    a.addEventListener("blur", hide)
  })
  return () => hide()
}
