// Giriş (parol), marşrutlaşdırma, axtarış, ayarlar
import { $, $$, esc, md, plain, h, D, setData, applySettings, settings, setSetting, progress, resetProgress, importProgress, toast, roundel, icons } from "./core.js?v=04105817"
import { renderHome } from "./home.js?v=04105817"
import { renderStation } from "./station.js?v=04105817"
import { renderExam } from "./exam.js?v=04105817"
import { renderTerminal } from "./term.js?v=04105817"
import { renderGitLab } from "./gitlab.js?v=04105817"
import { renderCheat, renderWhy } from "./pages.js?v=04105817"

applySettings()

// ---------- şifrə ----------
const STORE = "platformReviewKey"
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const cfg = JSON.parse($("#cfg").textContent)
const payload = JSON.parse($("#payload").textContent)

async function deriveKey(pw) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"])
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: fromB64(cfg.salt), iterations: cfg.iter, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    true,
    ["decrypt"],
  )
}
async function decrypt(key) {
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(payload.iv) }, key, fromB64(payload.ct))
  return JSON.parse(new TextDecoder().decode(pt))
}
async function tryStoredKey() {
  try {
    const s = JSON.parse(sessionStorage.getItem(STORE) || "null")
    if (!s || s.salt !== cfg.salt) return null
    const key = await crypto.subtle.importKey("raw", fromB64(s.k), "AES-GCM", false, ["decrypt"])
    return await decrypt(key)
  } catch {
    return null
  }
}

async function boot() {
  const gate = $("#gate")
  const err = $("#gateErr")
  if (!window.crypto || !crypto.subtle) {
    $("#boot").hidden = true
    gate.hidden = false
    err.textContent = "Bu brauzer səhifəni aça bilmir (HTTPS lazımdır)."
    $("#gateBtn").disabled = true
    return
  }
  const data = await tryStoredKey()
  if (data) return start(data)
  $("#boot").hidden = true
  gate.hidden = false
  $("#pw").focus()
  $("#gateForm").addEventListener("submit", async (e) => {
    e.preventDefault()
    const pw = $("#pw").value
    if (!pw) return
    const btn = $("#gateBtn")
    btn.disabled = true
    btn.textContent = "Yoxlanır…"
    err.textContent = ""
    try {
      const key = await deriveKey(pw)
      const result = await decrypt(key)
      try {
        sessionStorage.setItem(STORE, JSON.stringify({ salt: cfg.salt, k: toB64(await crypto.subtle.exportKey("raw", key)) }))
      } catch {}
      start(result)
    } catch {
      err.textContent = "Bilet keçmədi: parol səhvdir. Yenidən yoxla."
      btn.disabled = false
      btn.textContent = "Keç →"
      $("#pw").select()
    }
  })
}

// ---------- tətbiq ----------
function start(data) {
  setData(data)
  $("#boot").hidden = true
  $("#gate").hidden = true
  $("#app").hidden = false
  setupChrome()
  window.addEventListener("hashchange", route)
  route()
}

const ROUTES = {
  "": { title: "Xəritə", nav: "home", render: renderHome },
  s: { nav: "home", render: (m, arg) => renderStation(m, D.byId[arg]) },
  x: { nav: "home", render: (m, arg) => renderHome(m, arg) },
  imtahan: { title: "İmtahan", nav: "imtahan", render: renderExam },
  terminal: { title: "Terminal", nav: "terminal", render: renderTerminal },
  "git-lab": { title: "Git laboratoriyası", nav: "git-lab", render: renderGitLab },
  sparqalka: { title: "Şpargalka", nav: "sparqalka", render: renderCheat },
  niye: { title: "Niyə belə?", nav: "niye", render: renderWhy },
}

let cleanup = null
function route() {
  const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ""))
  const [name, ...rest] = raw.split("/")
  const arg = rest.join("/")
  let r = ROUTES[name]
  if (name === "s" && !D.byId[arg]) r = null
  if (!r) {
    history.replaceState(null, "", "#/")
    return route()
  }
  try { cleanup?.() } catch {}
  cleanup = null
  const main = $("#main")
  main.innerHTML = ""
  main.className = ""
  const ret = r.render(main, arg)
  cleanup = typeof ret === "function" ? ret : null
  $$(".nav a").forEach((a) => (a.dataset.nav === r.nav ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")))
  const st = name === "s" ? D.byId[arg] : null
  document.title = (st ? st.title : r.title) + " · DPE-01 Metro"
  window.scrollTo(0, 0)
  const h1 = $("h1", main)
  if (h1 && route.count++) {
    h1.tabIndex = -1
    h1.focus({ preventScroll: true })
  }
}
route.count = 0

// ---------- üst panel, axtarış, ayarlar ----------
function setupChrome() {
  $("#searchBtn").addEventListener("click", openSearch)
  $("#setBtn").addEventListener("click", openSettings)
  document.addEventListener("keydown", (e) => {
    const inField = e.target.closest?.("input, textarea, select, [contenteditable]")
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault()
      openSearch()
    } else if (!inField && e.key === "/" && !document.querySelector("dialog[open]")) {
      e.preventDefault()
      openSearch()
    }
  })
}

const fold = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[əä]/g, "e").replace(/ı/g, "i").replace(/İ/g, "i").replace(/ö/g, "o").replace(/ü/g, "u")
    .replace(/ş/g, "s").replace(/ç/g, "c").replace(/ğ/g, "g")

let index = null
function buildIndex() {
  index = []
  D.stations.forEach((s) => {
    const add = (kind, text, w) => index.push({ s, kind, text: plain(text), f: fold(plain(text)), w })
    add("Stansiya", s.title, 10)
    add("Stansiya", s.tag, 9)
    add("Mövzu", s.short, 6)
    ;(s.commands || []).forEach((c) => add("Əmr", c.c + " — " + c.d, 7))
    ;(s.qa || []).forEach((q) => add("Sual", q.q, 5))
    ;(s.traps || []).forEach((t) => add("Tələ", t, 3))
    ;(s.points || []).forEach((p) => add("Fikir", p, 2))
    if (s.table) s.table.rows.forEach((r) => add("Cədvəl", r.join(" · "), 2))
  })
  ;[
    ["İmtahan simulyatoru", "#/imtahan"],
    ["Terminal sandbox", "#/terminal"],
    ["Git laboratoriyası", "#/git-lab"],
    ["Şpargalka (çap)", "#/sparqalka"],
    ["Niyə belə? Araşdırma", "#/niye"],
  ].forEach(([t, href]) => index.push({ page: href, kind: "Səhifə", text: t, f: fold(t), w: 8 }))
}

function search(q) {
  const toks = fold(q).split(/\s+/).filter(Boolean)
  if (!toks.length) return []
  const best = new Map()
  for (const e of index) {
    if (!toks.every((t) => e.f.includes(t))) continue
    const key = e.page || e.s.id
    const score = e.w + (e.f.startsWith(toks[0]) ? 3 : 0)
    const prev = best.get(key)
    if (!prev || prev.score < score) best.set(key, { ...e, score })
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 24)
}

function openSearch() {
  if (!index) buildIndex()
  const dlg = $("#searchDlg")
  const input = $("#searchInput")
  const list = $("#searchList")
  let sel = 0
  let res = []
  const draw = () => {
    if (!input.value.trim()) {
      list.innerHTML = `<div class="sr-empty">Əmr, mövzu və ya sual yaz: <code>chmod</code>, <code>fetch</code>, <code>inode</code>, <code>/var/log</code>…<br><small>Azərbaycan hərfləri olmadan da tapır: \"icaze\" = \"icazə\"</small></div>`
      return
    }
    res = search(input.value)
    sel = Math.min(sel, Math.max(0, res.length - 1))
    if (!res.length) {
      list.innerHTML = `<div class="sr-empty">Heç nə tapılmadı.</div>`
      return
    }
    list.innerHTML = res
      .map((r, i) => {
        const href = r.page || `#/s/${r.s.id}`
        const head = r.page ? `<span class="roundel" style="--c:var(--ink)">→</span>` : roundel(r.s.line)
        const title = r.page ? esc(r.text) : esc(r.s.title)
        const sub = r.page ? "Səhifə" : `${esc(r.kind)}: ${esc(r.text)}`
        return `<a class="sr-item" role="option" id="sr${i}" href="${href}" aria-selected="${i === sel}">${head}<span><b>${title}</b><small>${sub}</small></span></a>`
      })
      .join("")
    input.setAttribute("aria-activedescendant", "sr" + sel)
  }
  input.value = ""
  draw()
  input.oninput = () => {
    sel = 0
    draw()
  }
  input.onkeydown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault()
      dlg.close()
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      sel = Math.max(0, Math.min(res.length - 1, sel + (e.key === "ArrowDown" ? 1 : -1)))
      draw()
      $(`#sr${sel}`)?.scrollIntoView({ block: "nearest" })
    } else if (e.key === "Enter" && res[sel]) {
      e.preventDefault()
      location.hash = (res[sel].page || `#/s/${res[sel].s.id}`).slice(1)
      dlg.close()
    }
  }
  list.onclick = (e) => {
    if (e.target.closest("a")) dlg.close()
  }
  dlg.onclick = (e) => {
    if (e.target === dlg) dlg.close()
  }
  dlg.showModal()
  input.focus()
}

function openSettings() {
  const dlg = $("#setDlg")
  const body = $("#setBody")
  const seg = (key, opts) =>
    `<div class="seg" role="group">${opts
      .map(([v, t]) => `<button type="button" data-k="${key}" data-v="${v}" aria-pressed="${String(settings[key]) === String(v)}">${t}</button>`)
      .join("")}</div>`
  body.innerHTML = `
    <div class="set-row"><span>Tema</span>${seg("theme", [["auto", "Avtomatik"], ["light", "Gündüz"], ["dark", "Gecə"]])}</div>
    <div class="set-row"><span>Şrift ölçüsü</span>${seg("fs", [[15, "A−"], [17, "A"], [19, "A+"], [21, "A++"]])}</div>
    <div class="set-row"><span>Sətir aralığı</span>${seg("lh", [[1.6, "Normal"], [1.85, "Geniş"]])}</div>
    <div class="set-row"><span>Animasiya</span>${seg("motion", [["auto", "Sistemə görə"], ["reduce", "Azalt"], ["full", "Tam"]])}</div>
    <div class="set-row"><span>Proqres</span><div class="chips">
      <button type="button" class="btn small ghost" id="expBtn">Export (JSON)</button>
      <label class="btn small ghost">Import<input type="file" accept="application/json" id="impFile" hidden></label>
      <button type="button" class="btn small ghost" id="rstBtn">Sıfırla</button></div></div>
    <div class="set-row"><span>Qısayollar</span><div><kbd>/</kbd> və ya <kbd>Ctrl</kbd>+<kbd>K</kbd> axtarış · <kbd>←</kbd> <kbd>→</kbd> əvvəlki/növbəti stansiya · <kbd>T</kbd> təqdimat · imtahanda <kbd>Space</kbd>, <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd></div></div>`
  body.onclick = (e) => {
    const b = e.target.closest("button[data-k]")
    if (b) {
      const k = b.dataset.k
      const v = k === "fs" || k === "lh" ? Number(b.dataset.v) : b.dataset.v
      setSetting(k, v)
      $$(`button[data-k="${k}"]`, body).forEach((x) => x.setAttribute("aria-pressed", String(x === b)))
    }
  }
  $("#expBtn", body).onclick = () => {
    const blob = new Blob([JSON.stringify(progress(), null, 1)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "dpe01-metro-proqres.json"
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  $("#impFile", body).onchange = async (e) => {
    try {
      importProgress(JSON.parse(await e.target.files[0].text()))
      toast("Proqres yükləndi")
      route()
    } catch {
      toast("Fayl oxunmadı")
    }
  }
  $("#rstBtn", body).onclick = () => {
    if (confirm("Bütün proqres (kartlar, ziyarətlər, tapşırıqlar) silinsin? Bunu geri qaytarmaq olmur.")) {
      resetProgress()
      toast("Proqres sıfırlandı")
      route()
    }
  }
  dlg.onclick = (e) => {
    if (e.target === dlg) dlg.close()
  }
  dlg.showModal()
}

boot()
