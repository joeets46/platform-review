// Şpargalka, "Niyə belə?" və təqdimat rejimi
import { $, $$, esc, md, plain, D, lineColor, roundel, reducedMotion } from "./core.js?v=04105817"

// ---------- Şpargalka ----------
export function renderCheat(main) {
  let traps = false
  const draw = () => {
    main.innerHTML = `<div class="wrap">
      <header class="page-head"><h1>Şpargalka</h1>
        <p>Bütün xətlər bir səhifədə: hər stansiyanın əsas əmrləri və yaddaş qarmağı. Çap et (A4, 3 sütun) və ya imtahandan əvvəl 5 dəqiqəlik baxış üçün işlət.</p>
        <div class="chips no-print" style="margin-top:12px"><button type="button" class="btn small" id="printBtn">Çap et</button><button type="button" class="chip" id="trapT" aria-pressed="${traps}">Tələləri də göstər</button></div></header>
      <div class="cheat">${D.lines
        .map(
          (l) => `<section class="cheat-line" style="--c:${lineColor(l.id)}"><h2>${roundel(l.id)} ${esc(l.name)}</h2>${l.stations
            .map(
              (s) => `<div class="cheat-st"><h3><a href="#/s/${s.id}">${esc(s.title)}</a></h3><dl>${(s.commands || [])
                .slice(0, 4)
                .map((c) => `<dt title="${esc(c.c)}">${esc(c.c)}</dt><dd>${md(c.d)}</dd>`)
                .join("")}</dl><div class="cheat-hook">${md(s.hook)}</div>${
                traps && s.traps?.length ? `<ul style="margin:6px 0 0;padding-left:18px;font-size:.82rem;color:var(--warn-ink)">${s.traps.map((t) => `<li>${md(t)}</li>`).join("")}</ul>` : ""
              }</div>`,
            )
            .join("")}</section>`,
        )
        .join("")}</div></div>`
    $("#printBtn", main).addEventListener("click", () => window.print())
    $("#trapT", main).addEventListener("click", () => {
      traps = !traps
      draw()
      $("#trapT", main).focus()
    })
  }
  draw()
}

// ---------- Niyə belə? ----------
export function renderWhy(main) {
  main.innerHTML = `<div class="wrap">
    <header class="page-head"><h1>Niyə belə?</h1>
      <p>Bu sayt oxumaq üçün yox, <b>xatırlamaq</b> üçün qurulub. Hər dizayn qərarı öyrənmə elmi və əlçatanlıq araşdırmalarına əsaslanır. Aşağıda qısa izah və mənbələr.</p></header>
    <section class="panel" style="margin-bottom:18px"><h2>İmtahandan əvvəlki gecə və səhər: tövsiyə olunan marşrut</h2>
      <ol class="points" style="--c:var(--G)">
        <li><b>Xəritəyə bax</b> (2 dəq): 7 xətti və stansiyaların yerini gör. Bu, yaddaş sarayının \"otaqlarıdır\".</li>
        <li><b>Bir xətt seç, stansiyaları ardıcıl gəz</b>: \"Bir cümlədə\" və \"Bənzətmə\"ni oxu, sonra <b>\"Müəllim soruşa bilər\"</b> kartlarını cavabı açmadan özün de.</li>
        <li><b>İmtahan rejimi, \"Aralı təkrar\"</b>: 20 sual. \"Bilmədim\" dediyin kartlar 4 sual sonra yenidən gəlir.</li>
        <li><b>Əl ilə et</b>: Terminal və Git laboratoriyasında tapşırıqlar. Əmri yazmaq oxumaqdan daha yaxşı yadda qalır.</li>
        <li><b>Səhər</b>: \"Vaxtı çatanlar\"ı təkrar et, sonra Şpargalka ilə 5 dəqiqəlik son baxış. Tələləri xüsusi oxu: müəllim məhz bunları soruşa bilər.</li>
      </ol></section>
    <div class="why">${D.why
      .map((w) => `<article><h2>${esc(w.t)}</h2><p>${md(w.b)}</p><div class="src">${esc(w.src)}${w.url ? ` · <a href="${esc(w.url)}" target="_blank" rel="noopener noreferrer">mənbə</a>` : ""}</div></article>`)
      .join("")}</div>
    <section class="panel" style="margin-bottom:40px"><h2>Başqasına öyrədəndə</h2>
      <p class="prose">Hər stansiyada <b>Təqdimat rejimi</b> var (<kbd>T</kbd>): mövzu böyük slaydlara bölünür, suallar əvvəl sual kimi, sonra cavab kimi açılır. Ardıcıllıq: mahiyyət → bənzətmə → əmr → sual → tələ → qarmaq. Dinləyicidən əvvəl cavabı soruş, sonra aç.</p></section>
  </div>`
}

// ---------- Təqdimat rejimi ----------
export function openTeach(st) {
  if ($(".teach")) return
  const line = D.lineById[st.line]
  const next = D.stations[st.index + 1]
  const slides = []
  const add = (kicker, html, extra = {}) => slides.push({ kicker, html, ...extra })
  add(`${st.line} · ${line.name} xətti · ${st.sessions}`, `<div class="huge">${esc(st.title)}</div><p class="big" style="color:var(--ink-2);margin-top:18px">${md(st.short)}</p>`)
  add("Bir cümlədə", `<p class="big">${md(st.essence)}</p>`)
  add("Bənzətmə", `<p class="big">${md(st.analogy)}</p>`)
  for (let i = 0; i < st.points.length; i += 3) {
    const part = st.points.slice(i, i + 3)
    add(`Əsas fikirlər ${Math.floor(i / 3) + 1}/${Math.ceil(st.points.length / 3)}`, `<ul class="points" style="font-size:clamp(1.1rem,2.2vw,1.6rem)">${part.map((p) => `<li>${md(p)}</li>`).join("")}</ul>`)
  }
  if (st.table)
    add(
      "Cədvəl",
      `<div class="tbl-wrap"><table class="tbl" style="font-size:clamp(.95rem,1.7vw,1.25rem)"><thead><tr>${st.table.cols.map((c) => `<th>${md(c)}</th>`).join("")}</tr></thead><tbody>${st.table.rows
        .map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></div>`,
    )
  const cmds = st.commands || []
  for (let i = 0; i < cmds.length; i += 2)
    add(
      "Əmrlər",
      cmds
        .slice(i, i + 2)
        .map((c) => `<div class="cmd"><pre><span class="ps">$ </span><code>${esc(c.c)}</code></pre><div class="desc" style="font-size:1.15rem">${md(c.d)}</div>${c.parts ? `<div class="desc">${c.parts.map((p) => `<code>${esc(p[0])}</code> ${md(p[1])}`).join(" · ")}</div>` : ""}</div>`)
        .join(""),
    )
  st.cards.forEach((c, i) => add(`Sual ${i + 1}/${st.cards.length}`, `<p class="huge" style="font-size:clamp(1.8rem,4.4vw,3.4rem)">${md(c.q)}</p>`, { answer: `<p class="big" style="border-top:3px dashed var(--line);padding-top:18px;margin-top:22px">${md(c.a)}</p>` }))
  if (st.traps?.length) add("Tələlər", `<ul class="traps" style="font-size:clamp(1.05rem,2vw,1.4rem);max-width:none">${st.traps.map((t) => `<li>${md(t)}</li>`).join("")}</ul>`)
  add("Yaddaş qarmağı", `<div class="hook" style="font-size:clamp(1.4rem,3vw,2.4rem);max-width:none">${md(st.hook)}</div>${next ? `<p class="big" style="margin-top:30px;color:var(--ink-3)">Növbəti stansiya: <b style="color:var(--ink)">${esc(next.title)}</b></p>` : ""}`)

  const prevFocus = document.activeElement
  const box = document.createElement("div")
  box.className = "teach"
  box.style.setProperty("--c", lineColor(st.line))
  box.setAttribute("role", "dialog")
  box.setAttribute("aria-modal", "true")
  box.setAttribute("aria-label", "Təqdimat: " + plain(st.title))
  box.innerHTML = `<div class="teach-top">${roundel(st.line)}<span class="t">${esc(st.title)}</span>
      <button type="button" class="btn small ghost" data-a="fs">Tam ekran</button><button type="button" class="btn small" data-a="x">Bağla <kbd style="background:transparent;color:inherit;border-color:currentColor">Esc</kbd></button></div>
    <div class="teach-stage" aria-live="polite"></div>
    <div class="teach-bot"><button type="button" class="btn small ghost" data-a="p" aria-label="Əvvəlki">←</button><span class="cnt mono"></span><div class="prog"><i></i></div><button type="button" class="btn small" data-a="n">Növbəti →</button></div>`
  document.body.append(box)
  document.body.style.overflow = "hidden"
  let i = 0
  let shown = false
  const stage = $(".teach-stage", box)
  const render = () => {
    const s = slides[i]
    stage.innerHTML = `<div class="teach-slide" tabindex="-1"><div class="kicker">${esc(s.kicker)}</div>${s.html}${s.answer && shown ? s.answer : ""}${
      s.answer && !shown ? `<p style="margin-top:26px;color:var(--ink-3)">Əvvəl dinləyicidən soruş. Cavab üçün <kbd>→</kbd> və ya \"Növbəti\".</p>` : ""
    }</div>`
    $(".cnt", box).textContent = `${i + 1}/${slides.length}`
    $(".prog i", box).style.width = ((i + 1) / slides.length) * 100 + "%"
    $('[data-a="p"]', box).disabled = i === 0 && !shown
    $('[data-a="n"]', box).textContent = s.answer && !shown ? "Cavabı aç →" : i === slides.length - 1 ? "Bitir" : "Növbəti →"
  }
  const nextS = () => {
    const s = slides[i]
    if (s.answer && !shown) shown = true
    else if (i < slides.length - 1) {
      i++
      shown = false
    } else return close()
    render()
  }
  const prevS = () => {
    if (shown) shown = false
    else if (i > 0) {
      i--
      shown = !!slides[i].answer
    }
    render()
  }
  const close = () => {
    document.removeEventListener("keydown", onKey, true)
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    box.remove()
    document.body.style.overflow = ""
    prevFocus?.focus?.()
  }
  const onKey = (e) => {
    if (e.key === "Escape") {
      e.preventDefault()
      close()
    } else if (["ArrowRight", "PageDown", " "].includes(e.key) && !e.target.closest("button")) {
      e.preventDefault()
      nextS()
    } else if (["ArrowRight", "PageDown"].includes(e.key)) {
      e.preventDefault()
      nextS()
    } else if (["ArrowLeft", "PageUp"].includes(e.key)) {
      e.preventDefault()
      prevS()
    } else if (e.key === "f" || e.key === "F") {
      toggleFs()
    } else if (e.key === "Tab") {
      const f = $$("button", box)
      if (e.shiftKey && document.activeElement === f[0]) {
        e.preventDefault()
        f.at(-1).focus()
      } else if (!e.shiftKey && document.activeElement === f.at(-1)) {
        e.preventDefault()
        f[0].focus()
      }
    }
    e.stopPropagation()
  }
  const toggleFs = () => (document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen?.())?.catch?.(() => {})
  document.addEventListener("keydown", onKey, true)
  box.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a
    if (a === "x") close()
    else if (a === "n") nextS()
    else if (a === "p") prevS()
    else if (a === "fs") toggleFs()
  })
  let sx = null
  box.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true })
  box.addEventListener("touchend", (e) => {
    if (sx == null) return
    const dx = e.changedTouches[0].clientX - sx
    sx = null
    if (Math.abs(dx) > 60) dx < 0 ? nextS() : prevS()
  }, { passive: true })
  render()
  $('[data-a="n"]', box).focus()
}
