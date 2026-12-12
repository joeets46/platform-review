// Stansiya səhifəsi
import { $, $$, esc, md, h, D, visit, mastery, grade, cardState, roundel, lineColor, icons, toast, reducedMotion, BOX_NAMES } from "./core.js?v=04105817"
import { mountWidget } from "./widgets.js?v=04105817"
import { openTeach } from "./pages.js?v=04105817"

const TOK = ["#7fb4ff", "#7ee2a8", "#f5c02b", "#ff9f7a", "#c9a0ff", "#6fe3e3", "#ffb3d1", "#d4e157"]

export function renderStation(main, st) {
  visit(st.id)
  const line = D.lineById[st.line]
  const prev = D.stations[st.index - 1]
  const next = D.stations[st.index + 1]
  const nextOnLine = line.stations[st.pos + 1]
  const m = mastery(st)

  const secs = []
  const sec = (id, title, html) => secs.push({ id, title, html })
  sec("mahiyyet", "Bir cümlədə", `<p class="essence">${md(st.essence)}</p>`)
  sec("benzetme", "Bənzətmə", `<div class="analogy">${icons.bulb}<p style="margin:0">${md(st.analogy)}</p></div>`)
  sec("fikirler", "Əsas fikirlər", `<ul class="points">${st.points.map((p) => `<li>${md(p)}</li>`).join("")}</ul>`)
  if (st.table)
    sec(
      "cedvel",
      "Cədvəl",
      `<div class="tbl-wrap"><table class="tbl"><thead><tr>${st.table.cols.map((c) => `<th scope="col">${md(c)}</th>`).join("")}</tr></thead><tbody>${st.table.rows
        .map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></div>`,
    )
  if (st.widget) sec("sinaq", "Canlı sınaq", `<div id="widgetHost"></div>`)
  if (st.commands?.length)
    sec(
      "emrler",
      "Əmrlər",
      st.commands
        .map(
          (c, i) => `<div class="cmd" data-i="${i}">
        <div class="cmd-top"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
          ${c.parts ? `<button type="button" class="anat-btn" aria-expanded="false" aria-controls="anat${i}">Anatomiya</button>` : ""}
          <button type="button" class="copy-btn" aria-label="Əmri kopyala">Kopyala</button></div>
        <pre><span class="ps" aria-hidden="true">$ </span><code>${esc(c.c)}</code></pre>
        <div class="desc">${md(c.d)}</div>
        ${
          c.parts
            ? `<div class="anat" id="anat${i}"><div class="anat-tokens" role="group" aria-label="Əmrin hissələri">${c.parts
                .map((p, k) => `<button type="button" data-k="${k}" aria-pressed="false" style="--tc:${TOK[k % TOK.length]}">${esc(p[0])}</button>`)
                .join("")}</div><ul class="anat-list">${c.parts
                .map((p, k) => `<li data-k="${k}" style="--tc:${TOK[k % TOK.length]}"><code>${esc(p[0])}</code><span>${md(p[1])}</span></li>`)
                .join("")}</ul></div>`
            : ""
        }</div>`,
        )
        .join(""),
    )
  sec(
    "suallar",
    `Müəllim soruşa bilər <small style="font-weight:400;color:var(--ink-3)">(${st.cards.length})</small>`,
    `<p class="prose" style="color:var(--ink-2)">Əvvəl cavabı özün de (ucadan və ya içində), sonra aç və özünü qiymətləndir. Qiymət aralı təkrar cədvəlinə yazılır.</p>
     <div class="chips no-print" style="margin-bottom:12px"><button type="button" class="chip" id="openAll" aria-pressed="false">Hamısını aç</button></div>
     <div class="qa-list">${st.cards
       .map((c, i) => {
         const cs = cardState(c.id)
         return `<div class="qa-card" data-id="${c.id}">
          <div class="q"><span class="mark" aria-hidden="true">?</span><span>${md(c.q)}</span></div>
          <button type="button" class="reveal" aria-expanded="false" aria-controls="ans${i}"><span>Cavabı göstər</span><span class="box-note">${cs ? "Qutu " + cs.b : "Yeni"}</span></button>
          <div class="a" id="ans${i}">${md(c.a)}
            <div class="grade" role="group" aria-label="Özünü qiymətləndir"><span>Necə idi?</span>
              <button type="button" class="g1" data-g="1" aria-pressed="${cs?.l === 1}">Bilmədim</button>
              <button type="button" class="g2" data-g="2" aria-pressed="${cs?.l === 2}">Çətinliklə</button>
              <button type="button" class="g3" data-g="3" aria-pressed="${cs?.l === 3}">Bildim</button>
              <span class="box-after" aria-live="polite"></span></div></div></div>`
       })
       .join("")}</div>`,
  )
  if (st.traps?.length) sec("teleler", "Tələlər və slayd səhvləri", `<ul class="traps">${st.traps.map((t) => `<li>${md(t)}</li>`).join("")}</ul>`)
  sec(
    "qarmaq",
    "Yaddaş qarmağı",
    `<div class="hook">${md(st.hook)}</div>
     ${
       next
         ? `<a class="next-train no-print" href="#/s/${next.id}" style="background:${lineColor(next.line)};color:${next.line === "L3" ? "var(--on-L3)" : "#fff"}"><span><small>${next.line === st.line ? "Növbəti stansiya" : "Keçid: " + esc(D.lineById[next.line].name) + " xətti"}</small><b>${esc(next.title)}</b></span><span class="arr" aria-hidden="true">→</span></a>`
         : `<a class="next-train no-print" href="#/imtahan"><span><small>Son stansiya</small><b>İndi imtahan vaxtıdır</b></span><span class="arr" aria-hidden="true">→</span></a>`
     }
     ${prev ? `<a class="prev-link no-print" href="#/s/${prev.id}">← ${esc(prev.title)}</a>` : ""}`,
  )

  main.innerHTML = `
  <div class="wrap" style="--c:${lineColor(st.line)}">
    <header class="st-head" style="--c:${lineColor(st.line)}">
      <div class="st-sign">${roundel(st.line)}<div><h1>${esc(st.title)}</h1>
        <div class="meta"><b>${esc(line.name)} xətti</b> · ${esc(st.sessions)} · stansiya ${st.pos + 1}/${line.stations.length}</div></div></div>
      <nav class="ride no-print" aria-label="${esc(line.name)} xəttinin stansiyaları">
        <div class="ride-top"><span>${st.line} · ${esc(line.name)}</span>${nextOnLine ? `<span>Növbəti: <b>${esc(nextOnLine.tag)}</b></span>` : `<span><b>Son dayanacaq</b></span>`}</div>
        <ol>${line.stations
          .map((s) => `<li class="${s.pos < st.pos ? "past" : s.pos === st.pos ? "now" : "future"}"><a href="#/s/${s.id}" ${s.id === st.id ? 'aria-current="page"' : ""}><span class="d"></span>${esc(s.tag)}</a></li>`)
          .join("")}</ol>
      </nav>
    </header>
    <div class="st-layout" data-l="${st.line}" style="--c:${lineColor(st.line)}">
      <article class="st-main">${secs
        .map((s, i) => `<section id="sec-${s.id}" aria-labelledby="h-${s.id}"><div class="sec-h"><span class="n">${String(i + 1).padStart(2, "0")}</span><h2 id="h-${s.id}">${s.title}</h2></div>${s.html}</section>`)
        .join("")}</article>
      <aside class="st-aside no-print">
        <div class="mastery"><div class="lbl">Bu stansiya</div><div class="val" id="mVal">${m.ok}/${m.total}</div><div class="bar" style="width:100%;--c:${lineColor(st.line)}"><i id="mBar" style="width:${Math.round(m.pct * 100)}%"></i></div><small style="color:var(--ink-3)">kart 3-cü qutuya çatıb</small></div>
        <div class="aside-actions">
          <button type="button" class="btn" id="teachBtn">Təqdimat rejimi <kbd style="background:transparent;color:inherit;border-color:currentColor">T</kbd></button>
          <a class="btn ghost" href="#/imtahan" id="examThis">Bu stansiyanı imtahan et</a>
        </div>
        <nav class="toc" aria-label="Bölmələr"><h2>Bölmələr</h2><ol>${secs
          .map((s) => `<li><a href="#sec-${s.id}" data-sec="${s.id}"><i></i>${s.title.replace(/<[^>]+>/g, "")}</a></li>`)
          .join("")}</ol></nav>
      </aside>
    </div>
  </div>`

  if (st.widget) mountWidget(st.widget, $("#widgetHost", main), st)

  // əmrlər
  $$(".cmd", main).forEach((box) => {
    const c = st.commands[+box.dataset.i]
    $(".copy-btn", box).addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(c.c)
        toast("Kopyalandı")
      } catch {
        toast("Kopyalamaq olmadı")
      }
    })
    const ab = $(".anat-btn", box)
    if (!ab) return
    const panel = $(".anat", box)
    ab.addEventListener("click", () => {
      const on = ab.getAttribute("aria-expanded") !== "true"
      ab.setAttribute("aria-expanded", String(on))
      panel.classList.toggle("on", on)
    })
    $$(".anat-tokens button", box).forEach((b) =>
      b.addEventListener("click", () => {
        const k = b.dataset.k
        const on = b.getAttribute("aria-pressed") !== "true"
        $$(".anat-tokens button", box).forEach((x) => x.setAttribute("aria-pressed", String(on && x === b)))
        $$(".anat-list li", box).forEach((li) => li.classList.toggle("hl", on && li.dataset.k === k))
      }),
    )
  })

  // suallar
  const refreshMastery = () => {
    const mm = mastery(st)
    $("#mVal", main).textContent = `${mm.ok}/${mm.total}`
    $("#mBar", main).style.width = Math.round(mm.pct * 100) + "%"
  }
  $$(".qa-card", main).forEach((card) => {
    const rv = $(".reveal", card)
    rv.addEventListener("click", () => {
      card.classList.add("open")
      rv.setAttribute("aria-expanded", "true")
      $(".grade button", card).focus({ preventScroll: true })
    })
    $$(".grade button", card).forEach((b) =>
      b.addEventListener("click", () => {
        const box = grade(card.dataset.id, +b.dataset.g)
        $$(".grade button", card).forEach((x) => x.setAttribute("aria-pressed", String(x === b)))
        $(".box-after", card).textContent = `→ Qutu ${box} (${BOX_NAMES[box]} sonra)`
        $(".box-note", card).textContent = "Qutu " + box
        refreshMastery()
      }),
    )
  })
  const openAll = $("#openAll", main)
  openAll.addEventListener("click", () => {
    const on = openAll.getAttribute("aria-pressed") !== "true"
    openAll.setAttribute("aria-pressed", String(on))
    openAll.textContent = on ? "Hamısını bağla" : "Hamısını aç"
    $$(".qa-card", main).forEach((c) => {
      c.classList.toggle("open", on)
      $(".reveal", c).setAttribute("aria-expanded", String(on))
    })
  })

  // bölmələr (scrollspy)
  const tocLinks = $$(".toc a", main)
  tocLinks.forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault()
      const t = $("#sec-" + a.dataset.sec, main)
      t.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" })
      t.querySelector("h2").tabIndex = -1
      t.querySelector("h2").focus({ preventScroll: true })
    }),
  )
  const io = new IntersectionObserver(
    (ents) => {
      ents.forEach((en) => {
        if (en.isIntersecting) {
          const id = en.target.id.replace("sec-", "")
          tocLinks.forEach((a) => a.classList.toggle("on", a.dataset.sec === id))
        }
      })
    },
    { rootMargin: "-30% 0px -60% 0px" },
  )
  $$(".st-main > section", main).forEach((s) => io.observe(s))

  $("#teachBtn", main).addEventListener("click", () => openTeach(st))
  $("#examThis", main).addEventListener("click", () => sessionStorage.setItem("pr.examPreset", JSON.stringify({ station: st.id })))

  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, textarea, select") || document.querySelector("dialog[open], .teach")) return
    if (e.key === "ArrowRight" && next) location.hash = `#/s/${next.id}`
    else if (e.key === "ArrowLeft" && prev) location.hash = `#/s/${prev.id}`
    else if (e.key === "t" || e.key === "T") openTeach(st)
    else return
    e.preventDefault()
  }
  document.addEventListener("keydown", onKey)
  // xəttin cari stansiyasını görünən et
  requestAnimationFrame(() => {
    const cur = $(".ride .now", main)
    const ride = $(".ride", main)
    if (cur && ride) ride.scrollLeft = cur.offsetLeft - ride.clientWidth / 2 + cur.clientWidth / 2
  })
  return () => {
    document.removeEventListener("keydown", onKey)
    io.disconnect()
  }
}
