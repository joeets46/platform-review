// Ümumi köməkçilər, məlumat, proqres (localStorage), ayarlar
export const $ = (s, r = document) => r.querySelector(s)
export const $$ = (s, r = document) => [...r.querySelectorAll(s)]

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])

// Mətn işarələri: `kod` və **qalın**. Əvvəl kod hissələri qorunur ki, içindəki ** qalın olmasın.
export function md(s) {
  const codes = []
  let t = String(s ?? "").replace(/`([^`]+)`/g, (_, c) => {
    codes.push(c)
    return `\u0000${codes.length - 1}\u0000`
  })
  t = esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`)
}
export const plain = (s) => String(s ?? "").replace(/`|\*\*/g, "")

export function h(html) {
  const t = document.createElement("template")
  t.innerHTML = html.trim()
  return t.content.firstElementChild
}

export const D = { stations: [], byId: {}, lines: [], lineById: {}, map: null, widgets: null, missions: [], gitTasks: [], why: [] }

export function setData(data) {
  Object.assign(D, data)
  D.byId = {}
  D.lineById = {}
  D.lines.forEach((l) => {
    l.stations = []
    D.lineById[l.id] = l
  })
  D.stations.forEach((s, i) => {
    s.index = i
    D.byId[s.id] = s
    const l = D.lineById[s.line]
    s.pos = l.stations.length
    l.stations.push(s)
    s.tag = D.map.st[s.id]?.[3] || s.title
    s.cards = (s.qa || []).map((qa, k) => ({ id: `${s.id}:${k}`, st: s, q: qa.q, a: qa.a }))
  })
  D.cards = D.stations.flatMap((s) => s.cards)
}

export const lineColor = (id) => `var(--${id})`
export function roundel(lineId, extra = "") {
  return `<span class="roundel" data-l="${lineId}" style="--c:${lineColor(lineId)}" ${extra}>${lineId}</span>`
}

// ---------- proqres ----------
const PKEY = "pr.progress.v1"
let P = load(PKEY, { cards: {}, visited: {}, last: null, missions: {}, git: {} })
function load(k, def) {
  try {
    return Object.assign(def, JSON.parse(localStorage.getItem(k) || "null") || {})
  } catch {
    return def
  }
}
let saveT = 0
export function saveProgress() {
  clearTimeout(saveT)
  saveT = setTimeout(() => {
    try { localStorage.setItem(PKEY, JSON.stringify(P)) } catch {}
  }, 120)
}
export const progress = () => P
export function resetProgress() {
  P = { cards: {}, visited: {}, last: null, missions: {}, git: {} }
  try { localStorage.removeItem(PKEY) } catch {}
}
export function importProgress(obj) {
  P = Object.assign({ cards: {}, visited: {}, last: null, missions: {}, git: {} }, obj)
  saveProgress()
}

export const MIN = 60e3
export const BOX_WAIT = [0, 0, 10 * MIN, 60 * MIN, 24 * 60 * MIN, 3 * 24 * 60 * MIN]
export const BOX_NAMES = ["", "Bu gün", "10 dəq", "1 saat", "1 gün", "3 gün"]

export function grade(cardId, g) {
  const c = P.cards[cardId] || { b: 0, n: 0 }
  let b = c.b || 0
  if (g === 1) b = 1
  else if (g === 2) b = Math.max(2, Math.min(b, 3))
  else b = Math.min(5, Math.max(1, b) + 1)
  P.cards[cardId] = { b, n: (c.n || 0) + 1, d: Date.now() + BOX_WAIT[b], l: g, t: Date.now() }
  saveProgress()
  return b
}
export const cardState = (id) => P.cards[id]
export function isDue(id, now = Date.now()) {
  const c = P.cards[id]
  return !c || c.d <= now
}

export function visit(id) {
  P.visited[id] = Date.now()
  P.last = id
  saveProgress()
}

// 0 = görülməyib, 1 = başlanıb, 2 = mənimsənilib (bütün kartlar ≥ 3-cü qutu)
export function mastery(st) {
  const cs = st.cards
  const ok = cs.filter((c) => (P.cards[c.id]?.b || 0) >= 3).length
  const seen = cs.filter((c) => P.cards[c.id]).length
  const m = cs.length && ok === cs.length ? 2 : seen || P.visited[st.id] ? 1 : 0
  return { m, ok, seen, total: cs.length, pct: cs.length ? ok / cs.length : 0 }
}
export function lineMastery(line) {
  let ok = 0
  let total = 0
  line.stations.forEach((s) => {
    const m = mastery(s)
    ok += m.ok
    total += m.total
  })
  return { ok, total, pct: total ? ok / total : 0 }
}

// ---------- ayarlar ----------
const SKEY = "pr.settings.v1"
export const settings = load(SKEY, { theme: "auto", fs: 17, motion: "auto", lh: 1.6 })
export function applySettings() {
  const r = document.documentElement
  if (settings.theme === "auto") r.removeAttribute("data-theme")
  else r.dataset.theme = settings.theme
  if (settings.motion === "auto") r.removeAttribute("data-motion")
  else r.dataset.motion = settings.motion
  r.style.setProperty("--fs", settings.fs + "px")
  r.style.setProperty("--lh", settings.lh)
}
export function setSetting(k, v) {
  settings[k] = v
  try { localStorage.setItem(SKEY, JSON.stringify(settings)) } catch {}
  applySettings()
}
export const reducedMotion = () =>
  settings.motion === "reduce" || (settings.motion === "auto" && matchMedia("(prefers-reduced-motion: reduce)").matches)

// ---------- kiçik UI ----------
let toastT = 0
export function toast(msg) {
  let t = $("#toast")
  if (!t) {
    t = h(`<div id="toast" class="toast" role="status" aria-live="polite"></div>`)
    document.body.append(t)
  }
  t.textContent = msg
  t.classList.add("on")
  clearTimeout(toastT)
  toastT = setTimeout(() => t.classList.remove("on"), 2200)
}

export function shuffle(a) {
  a = a.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function fmtDue(ts, now = Date.now()) {
  const d = ts - now
  if (d <= 0) return "İNDİ"
  if (d < 60 * MIN) return Math.ceil(d / MIN) + " DƏQ"
  if (d < 24 * 60 * MIN) return Math.round(d / (60 * MIN)) + " SAAT"
  return Math.round(d / (24 * 60 * MIN)) + " GÜN"
}

export const icons = {
  search: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  gear: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  bulb: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>`,
  map: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6H14a4 4 0 0 1 0 8h-4a4 4 0 0 0 0 8h5.5"/></svg>`,
  exam: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>`,
  term: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M12 15h5"/></svg>`,
  git: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="9" r="2"/><path d="M6 7v10M18 11c0 4-6 3-11 6"/></svg>`,
  sheet: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v16H4zM4 10h16M10 4v16"/></svg>`,
  why: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01"/></svg>`,
}
