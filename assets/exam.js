// İmtahan simulyatoru: Leitner (aralı təkrar) + qarışıq suallar
import { $, $$, esc, md, D, progress, grade, isDue, shuffle, roundel, lineColor, BOX_NAMES, toast } from "./core.js?v=04105817"

const opts = { mode: "due", lines: null, count: 20, timer: false, station: null }

function boxCounts(cards) {
  const P = progress()
  const c = [0, 0, 0, 0, 0, 0]
  cards.forEach((k) => c[P.cards[k.id]?.b || 0]++)
  return c
}

function pickCards() {
  const P = progress()
  let pool = opts.station ? D.byId[opts.station].cards : D.cards.filter((c) => opts.lines.has(c.st.line))
  if (opts.mode === "due") {
    const due = pool.filter((c) => P.cards[c.id] && isDue(c.id)).sort((a, b) => P.cards[a.id].b - P.cards[b.id].b)
    const fresh = pool.filter((c) => !P.cards[c.id])
    pool = [...shuffle(due), ...shuffle(fresh)]
  } else if (opts.mode === "weak") {
    pool = shuffle(pool.filter((c) => P.cards[c.id] && P.cards[c.id].b <= 2))
  } else pool = shuffle(pool)
  const n = opts.count === 0 ? pool.length : opts.count
  // xətlər arasında qarışdır (interleaving): eyni stansiyadan ardıcıl iki sual olmasın
  const sel = pool.slice(0, n)
  const out = []
  const rest = sel.slice()
  while (rest.length) {
    const last = out.at(-1)
    let i = rest.findIndex((c) => !last || c.st.id !== last.st.id)
    if (i < 0) i = 0
    out.push(rest.splice(i, 1)[0])
  }
  return out
}

export function renderExam(main) {
  if (!opts.lines) opts.lines = new Set(D.lines.map((l) => l.id))
  const preset = sessionStorage.getItem("pr.examPreset")
  if (preset) {
    sessionStorage.removeItem("pr.examPreset")
    try {
      const p = JSON.parse(preset)
      if (p.station && D.byId[p.station]) {
        opts.station = p.station
        opts.mode = "all"
        opts.count = 0
      }
    } catch {}
  }
  let stopRun = null
  const setup = () => {
    stopRun?.()
    stopRun = null
    const counts = boxCounts(D.cards)
    const max = Math.max(1, ...counts)
    const chip = (group, val, label, on) => `<button type="button" class="chip" data-g="${group}" data-v="${val}" aria-pressed="${on}">${label}</button>`
    main.innerHTML = `<div class="wrap">
      <header class="page-head"><h1>İmtahan simulyatoru</h1>
        <p>Müəllim kimi sual verir. Cavabı əvvəl özün de (ucadan daha yaxşıdır), sonra aç və dürüst qiymətləndir. Bilmədiyin kart tez qayıdır, bildiyin getdikcə gec qayıdır.</p></header>
      <div class="exam-setup">
        ${opts.station ? `<div class="panel" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">${roundel(D.byId[opts.station].line)}<b>Yalnız: ${esc(D.byId[opts.station].title)}</b><button type="button" class="btn small ghost" id="clearSt">Bütün stansiyalar</button></div>` : ""}
        <fieldset><legend>Rejim</legend><div class="chips">
          ${chip("mode", "due", "Aralı təkrar: vaxtı çatanlar + yenilər", opts.mode === "due")}
          ${chip("mode", "all", "Hamısı qarışıq", opts.mode === "all")}
          ${chip("mode", "weak", "Zəif kartlar (qutu 1–2)", opts.mode === "weak")}</div></fieldset>
        ${opts.station ? "" : `<fieldset><legend>Xətlər</legend><div class="chips">${D.lines.map((l) => `<button type="button" class="chip" data-g="line" data-v="${l.id}" aria-pressed="${opts.lines.has(l.id)}">${roundel(l.id)} ${esc(l.name)}</button>`).join("")}</div></fieldset>`}
        <fieldset><legend>Sual sayı</legend><div class="chips">${[10, 20, 40, 0].map((n) => chip("count", n, n || "Hamısı", opts.count === n)).join("")}</div></fieldset>
        <fieldset><legend>Müəllim tempi</legend><div class="chips">${chip("timer", "1", "Hər suala 45 saniyə", opts.timer)}</div></fieldset>
        <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><button type="button" class="btn" id="startBtn"></button><span id="startNote" style="color:var(--ink-3)"></span></div>
        <section class="panel"><h2>Leitner qutuları</h2>
          <div class="leitner" aria-hidden="true">${counts.slice(1).map((c) => `<div style="height:${Math.max(4, (c / max) * 100)}%"><span>${c}</span></div>`).join("")}</div>
          <div class="leitner-lbl" aria-hidden="true">${[1, 2, 3, 4, 5].map((b) => `<span>Qutu ${b}<br>${BOX_NAMES[b]}</span>`).join("")}</div>
          <p class="sr-only">Qutulardakı kart sayı: ${counts.slice(1).map((c, i) => `qutu ${i + 1}: ${c}`).join(", ")}. Yeni kartlar: ${counts[0]}.</p>
          <p style="color:var(--ink-3);margin:12px 0 0">Hələ görülməmiş: <b>${counts[0]}</b> kart · Cəmi: ${D.cards.length}</p></section>
      </div></div>`
    const upd = () => {
      const n = pickCards().length
      const b = $("#startBtn", main)
      b.textContent = n ? `Başla: ${n} sual →` : "Bu seçimdə sual yoxdur"
      b.disabled = !n
      $("#startNote", main).textContent = opts.mode === "due" && n ? "Əvvəl vaxtı çatan kartlar, sonra yenilər" : ""
    }
    $$(".chip[data-g]", main).forEach((b) =>
      b.addEventListener("click", () => {
        const g = b.dataset.g
        const v = b.dataset.v
        if (g === "mode") opts.mode = v
        if (g === "count") opts.count = +v
        if (g === "timer") opts.timer = !opts.timer
        if (g === "line") {
          if (opts.lines.has(v) && opts.lines.size > 1) opts.lines.delete(v)
          else opts.lines.add(v)
        }
        $$(`.chip[data-g="${g}"]`, main).forEach((x) =>
          x.setAttribute("aria-pressed", String(g === "line" ? opts.lines.has(x.dataset.v) : g === "timer" ? opts.timer : String(opts[g]) === x.dataset.v)),
        )
        upd()
      }),
    )
    $("#clearSt", main)?.addEventListener("click", () => {
      opts.station = null
      opts.mode = "due"
      opts.count = 20
      setup()
    })
    $("#startBtn", main).addEventListener("click", () => run(pickCards()))
    upd()
  }

  const run = (queue) => {
    const results = []
    const requeued = new Map()
    let i = 0
    let revealed = false
    let timerT = 0
    const total0 = queue.length
    const show = () => {
      clearInterval(timerT)
      if (i >= queue.length) return finish()
      const c = queue[i]
      revealed = false
      main.innerHTML = `<div class="wrap"><div class="exam-card" style="--c:${lineColor(c.st.line)}">
        <div class="exam-top"><span class="cnt">${i + 1} / ${queue.length}</span><div class="prog" aria-hidden="true"><i style="width:${(i / queue.length) * 100}%"></i></div><span class="cnt" id="tmr" aria-live="off"></span><button type="button" class="btn small ghost" id="endBtn">Bitir</button></div>
        <div class="exam-body">
          <div class="exam-ctx">${roundel(c.st.line)} <span>${esc(c.st.title)}</span></div>
          <h1 class="exam-q" tabindex="-1">${md(c.q)}</h1>
          <label class="sr-only" for="myAns">Cavabın (könüllü)</label>
          <textarea id="myAns" placeholder="Cavabını qısa yaz (könüllü): yazmaq xatırlamağı gücləndirir. Və ya ucadan de."></textarea>
          <div class="exam-ans" id="ans" hidden></div>
        </div>
        <div class="exam-actions" id="acts"><button type="button" class="btn" id="revBtn">Cavabı göstər</button><span class="hint"><kbd>Space</kbd> və ya <kbd>Enter</kbd> (yazı sahəsindən kənarda)</span></div>
      </div></div>`
      $(".exam-q", main).focus({ preventScroll: true })
      $("#revBtn", main).addEventListener("click", reveal)
      $("#endBtn", main).addEventListener("click", finish)
      if (opts.timer) {
        let left = 45
        const t = $("#tmr", main)
        const tick = () => {
          t.textContent = `⏱ ${left}s`
          if (left-- <= 0) {
            clearInterval(timerT)
            t.textContent = "Vaxt bitdi"
            t.style.color = "var(--bad)"
          }
        }
        tick()
        timerT = setInterval(tick, 1000)
      }
    }
    const reveal = () => {
      if (revealed) return
      revealed = true
      clearInterval(timerT)
      const c = queue[i]
      const mine = $("#myAns", main).value.trim()
      const a = $("#ans", main)
      a.hidden = false
      a.innerHTML = `${mine ? `<div class="yours">Sənin cavabın: ${esc(mine)}</div>` : ""}<div>${md(c.a)}</div><p style="margin:12px 0 0"><a href="#/s/${c.st.id}" target="_self" style="color:var(--ink-2)">Stansiyaya bax: ${esc(c.st.title)} →</a></p>`
      $("#acts", main).innerHTML = `<button type="button" class="gbtn g1" data-g="1"><kbd>1</kbd> Bilmədim</button><button type="button" class="gbtn g2" data-g="2"><kbd>2</kbd> Çətinliklə</button><button type="button" class="gbtn g3" data-g="3"><kbd>3</kbd> Bildim</button><span class="hint">Dürüst ol: bu, növbəti təkrarın vaxtını təyin edir</span>`
      $$(".gbtn", main).forEach((b) => b.addEventListener("click", () => rate(+b.dataset.g)))
      $(".gbtn.g3", main).focus({ preventScroll: true })
    }
    const rate = (g) => {
      const c = queue[i]
      const box = grade(c.id, g)
      if (!requeued.has(c.id)) results.push({ c, g, box })
      if (g === 1 && (requeued.get(c.id) || 0) < 2) {
        requeued.set(c.id, (requeued.get(c.id) || 0) + 1)
        queue.splice(Math.min(queue.length, i + 4), 0, c)
      }
      i++
      show()
    }
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target.closest?.("textarea, input")) {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) reveal()
        return
      }
      if (!revealed && (e.key === " " || e.key === "Enter")) {
        if (e.target.closest?.("button, a")) return
        e.preventDefault()
        reveal()
      } else if (revealed && ["1", "2", "3"].includes(e.key)) {
        e.preventDefault()
        rate(+e.key)
      }
    }
    document.addEventListener("keydown", onKey)
    stopRun = () => {
      clearInterval(timerT)
      document.removeEventListener("keydown", onKey)
    }
    const finish = () => {
      stopRun()
      stopRun = null
      if (!results.length) return setup()
      const n = results.length
      const k = (g) => results.filter((r) => r.g === g).length
      const pct = Math.round((k(3) / n) * 100)
      const weak = [...new Set(results.filter((r) => r.g < 3).map((r) => r.c.st))]
      main.innerHTML = `<div class="wrap"><div class="exam-card"><div class="exam-body">
        <p class="exam-ctx">Nəticə · ${n} sual${total0 !== n ? "" : ""}</p>
        <h1 class="result-big" tabindex="-1">${pct}%</h1>
        <p style="font-size:1.1rem">ilk cəhddə \"Bildim\". <b style="color:var(--ok)">${k(3)}</b> bildim · <b>${k(2)}</b> çətinliklə · <b style="color:var(--bad)">${k(1)}</b> bilmədim</p>
        ${weak.length ? `<h2 style="margin-top:24px">Təkrar et</h2><ul class="weak-list">${weak.map((s) => `<li><a href="#/s/${s.id}">${roundel(s.line)} <span><b>${esc(s.title)}</b></span></a></li>`).join("")}</ul>` : `<p style="font-size:1.1rem">Hamısını bildin. Bir az sonra aralı təkrar üçün yenə qayıt.</p>`}
        </div><div class="exam-actions"><button type="button" class="btn" id="again">Yeni sessiya</button><a class="btn ghost" href="#/">Xəritəyə qayıt</a></div></div></div>`
      $(".result-big", main).focus({ preventScroll: true })
      $("#again", main).addEventListener("click", setup)
      toast("Proqres yadda saxlandı")
    }
    if (!queue.length) return setup()
    show()
  }

  setup()
  return () => stopRun?.()
}
