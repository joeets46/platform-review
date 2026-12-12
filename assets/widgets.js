// Stansiyalardakı interaktiv vidcetlər
import { $, $$, esc, md, h, D, shuffle, toast } from "./core.js?v=04105817"

export function mountWidget(name, host, st) {
  const fn = W[name]
  if (!fn) return
  host.className = "widget"
  fn(host, st)
}

const W = {}

// ---------- Fayl ağacı ----------
W["fs-tree"] = (host, st) => {
  const rows = st.table.rows.map((r) => ({ dir: r[0].replace(/`/g, ""), desc: r[1], win: r[2] }))
  host.innerHTML = `<div class="w-title">Fayl ağacını gəz</div>
    <div class="w-help">Qovluğa kliklə: nə saxlandığını və Windows bənzərini gör. Sonra aşağıdakı sualı cavabla.</div>
    <div class="fs-grid">
      <ul class="fs-list">${rows.map((r, i) => `<li><button type="button" data-i="${i}" aria-pressed="false">${i ? "├── " : ""}${esc(r.dir)}</button></li>`).join("")}</ul>
      <div class="fs-detail" aria-live="polite"><p style="color:var(--ink-3)">Soldan bir qovluq seç.</p></div>
    </div>
    <div class="fs-quiz" style="margin-top:16px;border-top:1px dashed var(--line);padding-top:14px"></div>`
  const det = $(".fs-detail", host)
  $$(".fs-list button", host).forEach((b) =>
    b.addEventListener("click", () => {
      $$(".fs-list button", host).forEach((x) => x.setAttribute("aria-pressed", String(x === b)))
      const r = rows[+b.dataset.i]
      det.innerHTML = `<h3>${esc(r.dir)}</h3><p>${md(r.desc)}</p><p style="color:var(--ink-3);margin:0">Windows-da: ${md(r.win)}</p>`
    }),
  )
  const qz = $(".fs-quiz", host)
  const dirs = rows.map((r) => r.dir).filter((d) => d !== "/")
  let order = shuffle(D.widgets.fsQuiz)
  let i = 0
  let score = 0
  const ask = () => {
    const q = order[i % order.length]
    const opts = shuffle([q.a, ...shuffle(dirs.filter((d) => d !== q.a)).slice(0, 3)])
    qz.innerHTML = `<p style="margin:0 0 8px"><b>Hansı qovluq?</b> ${esc(q.q)}</p><div class="chips">${opts.map((o) => `<button type="button" class="chip" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div><p class="fb" aria-live="polite" style="margin:8px 0 0;min-height:1.6em"></p>`
    $$(".chip", qz).forEach((b) =>
      b.addEventListener("click", () => {
        const ok = b.dataset.o === q.a
        if (ok) score++
        b.style.borderColor = ok ? "var(--ok)" : "var(--bad)"
        $(".fb", qz).innerHTML = ok
          ? `<span style="color:var(--ok);font-weight:700">Düzdür.</span> Xal: ${score}. <button type="button" class="btn small ghost nx">Növbəti →</button>`
          : `<span style="color:var(--bad);font-weight:700">Yox.</span> Düzgün cavab: <code>${esc(q.a)}</code>. <button type="button" class="btn small ghost nx">Növbəti →</button>`
        $$(".chip", qz).forEach((x) => (x.disabled = true))
        $(".nx", qz).addEventListener("click", () => {
          i++
          ask()
          $(".chip", qz)?.focus()
        })
      }),
    )
  }
  ask()
}

// ---------- ls -l anatomiyası ----------
W["ls-anatomy"] = (host) => {
  const L = D.widgets.ls
  host.innerHTML = `<div class="w-title">Bir sətri hissələrə böl</div>
    <div class="w-help">Hər hissəyə kliklə. Sonra \"kimsən?\" seç: hansı icazə bloku sənə tətbiq olunur?</div>
    <div class="lsa" role="group" aria-label="ls -l sətri">${L.tokens
      .map((t, i) => `<button type="button" data-i="${i}" aria-pressed="false" style="--tc:${t[2]}">${esc(t[0])}</button>${i === 0 || i === 1 || i === 2 ? "" : " "}`)
      .join("")}</div>
    <div class="lsa-out" aria-live="polite"><p style="color:var(--ink-3);margin:0">Bir hissə seç.</p></div>
    <div style="margin-top:12px"><b>Kimsən?</b> <span class="chips" style="display:inline-flex;margin-left:6px">${L.people
      .map((p, i) => `<button type="button" class="chip" data-p="${i}" aria-pressed="false">${esc(p.who)} <small style="font-weight:400;opacity:.75">${esc(p.role)}</small></button>`)
      .join("")}</span></div>
    <p class="who-out" aria-live="polite" style="margin:10px 0 0;min-height:1.6em"></p>`
  const out = $(".lsa-out", host)
  const toks = $$(".lsa button", host)
  const sel = (i) => toks.forEach((x, k) => x.setAttribute("aria-pressed", String(k === i)))
  toks.forEach((b) =>
    b.addEventListener("click", () => {
      const i = +b.dataset.i
      sel(i)
      out.innerHTML = `<p style="margin:0"><code>${esc(L.tokens[i][0])}</code>: ${md(L.tokens[i][1])}</p>`
    }),
  )
  $$("[data-p]", host).forEach((b) =>
    b.addEventListener("click", () => {
      const p = L.people[+b.dataset.p]
      $$("[data-p]", host).forEach((x) => x.setAttribute("aria-pressed", String(x === b)))
      sel(p.block || -1)
      $(".who-out", host).innerHTML = md(p.text)
    }),
  )
}

// ---------- chmod kalkulyatoru ----------
W["chmod-calc"] = (host) => {
  const who = [["u", "Owner"], ["g", "Group"], ["o", "Others"]]
  const bits = [["r", 4], ["w", 2], ["x", 1]]
  host.innerHTML = `<div class="w-title">chmod kalkulyatoru</div>
    <div class="w-help">Qutuları işarələ və ya rəqəmi yaz: ikisi də bir-birini yeniləyir.</div>
    <div class="cc-grid" role="group" aria-label="İcazələr">
      <span></span>${bits.map((b) => `<span class="h">${b[0]} = ${b[1]}</span>`).join("")}<span class="h">Cəm</span>
      ${who
        .map(
          ([w, n]) => `<span class="rh">${n} <small style="color:var(--ink-3)">(${w})</small></span>${bits
            .map(([b, v]) => `<label title="${n}: ${b}"><input type="checkbox" data-w="${w}" data-v="${v}" aria-label="${n} ${b}">${b}</label>`)
            .join("")}<span class="dig" data-d="${w}">0</span>`,
        )
        .join("")}
    </div>
    <div class="cc-out">
      <label>Rəqəm <input type="text" inputmode="numeric" maxlength="3" class="mono" id="ccNum" value="644" aria-label="Rəqəmli icazə"></label>
      <span class="big" id="ccSym" aria-live="polite"></span>
    </div>
    <p id="ccCmd" style="margin:12px 0 4px;font-family:var(--font-mono)"></p>
    <p id="ccSay" style="margin:0;color:var(--ink-2)"></p>
    <div class="cc-presets">${["755", "644", "600", "700", "750", "400", "777"].map((p) => `<button type="button" class="chip" data-p="${p}">${p}</button>`).join("")}</div>
    <div class="cc-ch" style="margin-top:14px;border-top:1px dashed var(--line);padding-top:12px"></div>`
  const boxes = $$("input[type=checkbox]", host)
  const num = $("#ccNum", host)
  const digit = (w) => boxes.filter((b) => b.dataset.w === w && b.checked).reduce((s, b) => s + +b.dataset.v, 0)
  const sym = (d) => (d & 4 ? "r" : "-") + (d & 2 ? "w" : "-") + (d & 1 ? "x" : "-")
  const words = (d) => {
    const a = []
    if (d & 4) a.push("oxuya")
    if (d & 2) a.push("yaza")
    if (d & 1) a.push("icra edə")
    return a.length ? a.join(", ") + " bilər" : "heç nə edə bilməz"
  }
  const fromBoxes = () => {
    const ds = who.map(([w]) => digit(w))
    who.forEach(([w], i) => ($(`[data-d="${w}"]`, host).textContent = ds[i]))
    num.value = ds.join("")
    const s = ds.map(sym)
    $("#ccSym", host).textContent = "-" + s.join("")
    $("#ccCmd", host).innerHTML = `$ chmod ${ds.join("")} fayl &nbsp;≡&nbsp; chmod u=${s[0].replace(/-/g, "")},g=${s[1].replace(/-/g, "")},o=${s[2].replace(/-/g, "")} fayl`
    $("#ccSay", host).innerHTML = `Sahib ${words(ds[0])}; qrup ${words(ds[1])}; qalanlar ${words(ds[2])}.${ds.join("") === "777" ? ' <b style="color:var(--bad)">Production-da təhlükəlidir.</b>' : ""}`
  }
  const fromNum = (v) => {
    if (!/^[0-7]{3}$/.test(v)) return
    who.forEach(([w], i) => boxes.filter((b) => b.dataset.w === w).forEach((b) => (b.checked = !!(+v[i] & +b.dataset.v))))
    fromBoxes()
  }
  boxes.forEach((b) => b.addEventListener("change", fromBoxes))
  num.addEventListener("input", () => fromNum(num.value))
  $$("[data-p]", host).forEach((b) => b.addEventListener("click", () => fromNum(b.dataset.p)))
  fromNum("644")
  // mini tapşırıq
  const ch = $(".cc-ch", host)
  const pool = ["755", "644", "600", "700", "750", "640", "400", "711", "775", "664"]
  const task = () => {
    const t = pool[Math.floor(Math.random() * pool.length)]
    ch.innerHTML = `<label><b>Tapşırıq:</b> <code>-${[...t].map((d) => sym(+d)).join("")}</code> neçədir? <input type="text" inputmode="numeric" maxlength="3" class="mono" style="width:6ch;padding:6px;border-radius:8px;border:2px solid var(--line);background:var(--bg)"></label> <button type="button" class="btn small">Yoxla</button> <span class="r" aria-live="polite"></span>`
    const inp = $("input", ch)
    const go = () => {
      const ok = inp.value.trim() === t
      $(".r", ch).innerHTML = ok
        ? `<b style="color:var(--ok)">Düzdür!</b> <button type="button" class="btn small ghost nx">Yenisi</button>`
        : `<b style="color:var(--bad)">Yox</b>, cavab <code>${t}</code>. <button type="button" class="btn small ghost nx">Yenisi</button>`
      $(".nx", ch).addEventListener("click", () => {
        task()
        $("input", ch).focus()
      })
    }
    $("button", ch).addEventListener("click", go)
    inp.addEventListener("keydown", (e) => e.key === "Enter" && go())
  }
  task()
}

// ---------- Port viktorinası ----------
W["port-quiz"] = (host) => {
  const P = D.widgets.ports
  let streak = 0
  let best = 0
  host.innerHTML = `<div class="w-title">Port viktorinası</div><div class="w-help">Bəzən servis, bəzən port soruşulur. Ardıcıl düzgün cavab seriyası saxlanır.</div><div class="pq"></div>`
  const box = $(".pq", host)
  const ask = () => {
    const [port, svc] = P[Math.floor(Math.random() * P.length)]
    const rev = Math.random() < 0.5
    const others = shuffle(P.filter((p) => p[0] !== port)).slice(0, 3)
    const opts = shuffle([[port, svc], ...others])
    box.innerHTML = `<p style="font-family:var(--font-sign);font-size:1.5rem;margin:0 0 10px">${rev ? `Port <code>${port}</code> hansı servisdir?` : `<b>${esc(svc)}</b> hansı portdadır?`}</p>
      <div class="chips">${opts.map((o) => `<button type="button" class="chip" data-ok="${o[0] === port}">${esc(rev ? o[1] : o[0])}</button>`).join("")}</div>
      <p aria-live="polite" class="fb" style="margin:10px 0 0">Seriya: <b>${streak}</b> · Rekord: <b>${best}</b></p>`
    $$(".chip", box).forEach((b) =>
      b.addEventListener("click", () => {
        const ok = b.dataset.ok === "true"
        streak = ok ? streak + 1 : 0
        best = Math.max(best, streak)
        $$(".chip", box).forEach((x) => {
          x.disabled = true
          if (x.dataset.ok === "true") x.style.borderColor = "var(--ok)"
        })
        if (!ok) b.style.borderColor = "var(--bad)"
        $(".fb", box).innerHTML = `${ok ? '<b style="color:var(--ok)">Düzdür!</b>' : `<b style="color:var(--bad)">Yox:</b> ${port} = ${esc(svc)}.`} Seriya: <b>${streak}</b> · Rekord: <b>${best}</b> <button type="button" class="btn small ghost nx">Növbəti →</button>`
        $(".nx", box).addEventListener("click", () => {
          ask()
          $(".chip", box).focus()
        })
      }),
    )
  }
  ask()
}

// ---------- inode: softlink və hardlink ----------
W.inode = (host) => {
  let S
  const reset = () => (S = { file1: true, hard: false, soft: false, content: "Salam", hardRemovedOrig: false })
  reset()
  host.innerHTML = `<div class="w-title">Ad → inode → data</div>
    <div class="w-help">Əmrləri ardıcıl sına: link yarat, orijinalı sil, nə qaldığına bax.</div>
    <div class="chips" role="group" aria-label="Əmrlər">
      <button type="button" class="chip" data-a="hard"><code>ln file1 hard1</code></button>
      <button type="button" class="chip" data-a="soft"><code>ln -s file1 soft1</code></button>
      <button type="button" class="chip" data-a="edit"><code>echo Dünya >> file1</code></button>
      <button type="button" class="chip" data-a="rm"><code>rm file1</code></button>
      <button type="button" class="chip" data-a="reset">Sıfırla</button>
    </div>
    <div class="ino" style="margin-top:12px"></div>
    <div class="ino-out" aria-live="polite"></div>`
  const draw = (msg) => {
    const links = (S.file1 ? 1 : 0) + (S.hard ? 1 : 0)
    const alive = links > 0
    const names = []
    if (S.file1) names.push(["file1", 40, "h"])
    if (S.hard) names.push(["hard1", 110, "h"])
    if (S.soft) names.push(["soft1", 190, "s"])
    const broken = S.soft && !S.file1
    let svg = `<svg viewBox="0 0 640 250" role="img" aria-label="inode diaqramı"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="var(--ink-2)"/></marker></defs>`
    svg += `<text x="20" y="20" style="font-weight:700">Adlar (qovluq)</text><text x="250" y="20" style="font-weight:700">inode</text><text x="470" y="20" style="font-weight:700">Data blokları</text>`
    names.forEach(([n, y, t]) => {
      svg += `<rect class="box" x="20" y="${y}" width="120" height="44" rx="10"/><text x="80" y="${y + 27}" text-anchor="middle">${n}</text>`
      if (t === "h") svg += `<path class="arrow" d="M140 ${y + 22} C 190 ${y + 22}, 200 90, 248 90"/>`
    })
    svg += `<g class="${alive ? "" : "gone"}"><rect class="data" x="250" y="60" width="150" height="70" rx="12"/><text x="325" y="88" text-anchor="middle">inode 1001</text><text x="325" y="110" text-anchor="middle">link sayı: ${links}</text></g>`
    svg += `<path class="arrow ${alive ? "" : "gone"}" d="M400 95 L 466 95"/><g class="${alive ? "" : "gone"}"><rect class="box" x="470" y="66" width="150" height="58" rx="10"/><text x="545" y="100" text-anchor="middle">"${esc(S.content)}"</text></g>`
    if (S.soft) {
      svg += `<rect class="data" x="250" y="170" width="150" height="56" rx="12"/><text x="325" y="194" text-anchor="middle">inode 1002</text><text x="325" y="214" text-anchor="middle">data: "file1"</text>`
      svg += `<path class="arrow" d="M140 212 L 248 200"/>`
      svg += broken
        ? `<path class="arrow broken" d="M325 170 C 300 120, 150 130, 120 90"/><text x="150" y="150" style="fill:var(--bad);font-weight:700">qırıq: file1 yoxdur</text>`
        : `<path class="arrow" d="M325 170 C 300 130, 170 110, 140 70"/>`
    }
    svg += `</svg>`
    $(".ino", host).innerHTML = svg
    const ls = []
    if (S.file1) ls.push(`1001 -rw-r--r-- ${links} student student ${S.content.length + 1} file1`)
    if (S.hard) ls.push(`1001 -rw-r--r-- ${links} student student ${S.content.length + 1} hard1`)
    if (S.soft) ls.push(`1002 lrwxrwxrwx 1 student student 5 soft1 -> file1`)
    let out = `$ ls -li\n${ls.join("\n") || "(boş)"}`
    if (S.soft) out += `\n$ cat soft1\n${broken ? "cat: soft1: No such file or directory" : S.content}`
    if (S.hard) out += `\n$ cat hard1\n${S.content}`
    $(".ino-out", host).textContent = (msg ? "# " + msg + "\n" : "") + out
  }
  $$("[data-a]", host).forEach((b) =>
    b.addEventListener("click", () => {
      const a = b.dataset.a
      let msg = ""
      if (a === "reset") reset()
      else if (a === "hard") {
        if (!S.file1) msg = "ln: file1 yoxdur"
        else (S.hard = true), (msg = "Hardlink: eyni inode (1001), link sayı artdı")
      } else if (a === "soft") (S.soft = true), (msg = "Softlink: yeni inode (1002), datası sadəcə \"file1\" yoludur")
      else if (a === "edit") {
        if (!S.file1) msg = "file1 yoxdur: echo yeni boş fayl yaradardı (sadələşdirmə üçün buraxılır)"
        else (S.content = S.content.includes("Dünya") ? S.content : S.content + " Dünya"), (msg = "Məzmun dəyişdi: hər iki link yeni məzmunu görür")
      } else if (a === "rm") {
        if (!S.file1) msg = "rm: file1 artıq yoxdur"
        else (S.file1 = false), (msg = S.hard ? "file1 adı silindi, amma data qalır: hard1 hələ inode 1001-ə bağlıdır" : "Son ad silindi: link sayı 0, data həqiqətən silindi")
      }
      draw(msg)
    }),
  )
  draw("")
}

// ---------- Git: 3 zona + remote ----------
W["git-zones"] = (host) => {
  let S
  const reset = () => (S = { wd: [], st: [], repo: ["a1b2c3d ilk commit"], remote: ["a1b2c3d ilk commit"], n: 1 })
  reset()
  host.innerHTML = `<div class="w-title">Fayl zonalardan necə keçir</div>
    <div class="w-help">Düymələri sıra ilə bas və hər addımda <code>git status</code> nəticəsinə bax.</div>
    <div class="zones"></div>
    <div class="zone-actions" role="group" aria-label="Git əmrləri">
      <button type="button" class="chip" data-a="edit"><code>echo x >> app.py</code></button>
      <button type="button" class="chip" data-a="new"><code>touch test.py</code></button>
      <button type="button" class="chip" data-a="add"><code>git add .</code></button>
      <button type="button" class="chip" data-a="unstage"><code>git restore --staged .</code></button>
      <button type="button" class="chip" data-a="restore"><code>git restore app.py</code></button>
      <button type="button" class="chip" data-a="commit"><code>git commit -m "..."</code></button>
      <button type="button" class="chip" data-a="push"><code>git push</code></button>
      <button type="button" class="chip" data-a="reset">Sıfırla</button>
    </div>
    <div class="zone-log" aria-live="polite"></div>`
  const hex = () => Math.random().toString(16).slice(2, 9)
  const status = () => {
    const out = []
    const ahead = S.repo.length - S.remote.length
    out.push(ahead > 0 ? `Your branch is ahead of 'origin/main' by ${ahead} commit${ahead > 1 ? "s" : ""}.` : "Your branch is up to date with 'origin/main'.")
    if (S.st.length) out.push("Changes to be committed:\n" + S.st.map((f) => `\t${f.n ? "new file" : "modified"}:   ${f.f}`).join("\n"))
    const mod = S.wd.filter((f) => !f.n)
    const un = S.wd.filter((f) => f.n)
    if (mod.length) out.push("Changes not staged for commit:\n" + mod.map((f) => `\tmodified:   ${f.f}`).join("\n"))
    if (un.length) out.push("Untracked files:\n" + un.map((f) => `\t${f.f}`).join("\n"))
    if (!S.st.length && !S.wd.length) out.push("nothing to commit, working tree clean")
    return out.join("\n\n")
  }
  const chip = (f) => `<span class="file-chip ${f.n ? "new" : "mod"}">${esc(f.f)} <small>${f.n ? "yeni" : "dəyişib"}</small></span>`
  const draw = (cmd, msg) => {
    $(".zones", host).innerHTML = `
      <div class="zone"><h4>Working Dir <small>${S.wd.length}</small></h4>${S.wd.map(chip).join("")}</div>
      <div class="zone"><h4>Staging <small>${S.st.length}</small></h4>${S.st.map(chip).join("")}</div>
      <div class="zone"><h4>Local repo <small>${S.repo.length}</small></h4>${S.repo.slice(-4).reverse().map((c) => `<span class="file-chip">${esc(c)}</span>`).join("")}</div>
      <div class="zone"><h4>Remote <small>${S.remote.length}</small></h4>${S.remote.slice(-4).reverse().map((c) => `<span class="file-chip">${esc(c)}</span>`).join("")}</div>`
    $(".zone-log", host).textContent = (cmd ? "$ " + cmd + "\n" + (msg ? msg + "\n" : "") + "\n" : "") + "$ git status\n" + status()
  }
  const has = (arr, f) => arr.some((x) => x.f === f)
  $$("[data-a]", host).forEach((b) =>
    b.addEventListener("click", () => {
      const a = b.dataset.a
      const cmd = b.textContent.trim()
      let msg = ""
      if (a === "reset") {
        reset()
        return draw()
      }
      if (a === "edit" && !has(S.wd, "app.py")) S.wd.push({ f: "app.py" })
      if (a === "new" && !has(S.wd, "test.py") && !has(S.st, "test.py")) S.wd.push({ f: "test.py", n: true })
      if (a === "add") {
        S.wd.forEach((f) => !has(S.st, f.f) && S.st.push(f))
        S.wd = []
      }
      if (a === "unstage") {
        S.st.forEach((f) => !has(S.wd, f.f) && S.wd.push(f))
        S.st = []
      }
      if (a === "restore") {
        if (has(S.wd, "app.py")) {
          S.wd = S.wd.filter((f) => f.f !== "app.py")
          msg = "(app.py-dəki commit olunmamış dəyişiklik geri qaytarılmaz silindi)"
        }
      }
      if (a === "commit") {
        if (!S.st.length) msg = "nothing added to commit (əvvəl git add)"
        else {
          const id = hex()
          S.repo.push(`${id} ${S.st.map((f) => f.f).join(", ")}`)
          msg = `[main ${id}] ${S.st.length} file changed`
          S.st = []
        }
      }
      if (a === "push") {
        if (S.repo.length === S.remote.length) msg = "Everything up-to-date"
        else {
          msg = `To github.com:user/repo.git\n   ${S.remote.at(-1).slice(0, 7)}..${S.repo.at(-1).slice(0, 7)}  main -> main`
          S.remote = S.repo.slice()
        }
      }
      draw(cmd, msg)
    }),
  )
  draw()
}

// ---------- reset rejimləri ----------
W["reset-modes"] = (host) => {
  host.innerHTML = `<div class="w-title">git reset HEAD~1: dəyişikliklər hara gedir?</div>
    <div class="w-help">C3 commit-i geri alınır. Rejimi seç və C3-ün dəyişikliyinin (<code>login.py</code>) hansı zonada qaldığına bax.</div>
    <div class="chips" role="group" aria-label="Rejim">${["soft", "mixed", "hard"].map((m) => `<button type="button" class="chip" data-m="${m}" aria-pressed="false"><code>--${m}</code></button>`).join("")}<button type="button" class="chip" data-m="">Başlanğıc</button></div>
    <div class="zones" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:12px"></div>
    <p class="rm-say" aria-live="polite" style="margin:10px 0 0"></p>`
  const draw = (m) => {
    $$("[data-m]", host).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === m)))
    const chip = `<span class="file-chip mod">login.py <small>C3-ün dəyişikliyi</small></span>`
    const head = m ? "C1 — C2 ← HEAD" : "C1 — C2 — C3 ← HEAD"
    $(".zones", host).innerHTML = `
      <div class="zone"><h4>Repository (HEAD)</h4><span class="file-chip">${head}</span>${m ? `<span class="file-chip" style="opacity:.5;text-decoration:line-through">C3</span>` : ""}</div>
      <div class="zone"><h4>Staging</h4>${m === "soft" ? chip : ""}</div>
      <div class="zone"><h4>Working Dir</h4>${m === "soft" || m === "mixed" ? chip : m === "hard" ? `<span class="file-chip" style="border-color:var(--bad)">login.py dəyişikliyi <b>itdi</b></span>` : ""}</div>`
    $(".rm-say", host).innerHTML = {
      "": "Hələ heç nə edilməyib: HEAD C3-dədir.",
      soft: "<b>--soft</b>: HEAD geri getdi, dəyişiklik <b>staged</b> qaldı. Dərhal yenidən <code>git commit</code> edə bilərsən (məs. mesajı düzəltmək).",
      mixed: "<b>--mixed</b> (default): HEAD geri getdi, staging təmizləndi, dəyişiklik <b>working dir</b>-də qaldı. Yenidən <code>git add</code> lazımdır.",
      hard: "<b>--hard</b>: hər şey C2-yə qayıtdı, dəyişiklik <b>silindi</b>. Xilas yolu: <code>git reflog</code> → köhnə hash → <code>git reset --hard &lt;hash&gt;</code>.",
    }[m]
  }
  $$("[data-m]", host).forEach((b) => b.addEventListener("click", () => draw(b.dataset.m)))
  draw("")
}

// ---------- merge: fast-forward və three-way ----------
W["git-dag"] = (host) => {
  host.innerHTML = `<div class="w-title">Fast-forward, yoxsa merge commit?</div>
    <div class="w-help">Ssenarini seç, sonra <code>git merge feature</code> et. Daha çoxu üçün <a href="#/git-lab">Git laboratoriyası</a>.</div>
    <div class="chips" role="group"><button type="button" class="chip" data-s="ff" aria-pressed="true">A: main dəyişməyib</button><button type="button" class="chip" data-s="3w" aria-pressed="false">B: main də dəyişib</button><button type="button" class="btn small" id="mgBtn">git merge feature</button></div>
    <div class="mg" style="margin-top:12px"></div><p class="mg-say" aria-live="polite" style="margin:8px 0 0"></p>`
  let sc = "ff"
  let merged = false
  const draw = () => {
    const C = (x, y, t, fill) => `<g><circle cx="${x}" cy="${y}" r="16" fill="${fill || "var(--paper)"}" stroke="currentColor" stroke-width="4"/><text x="${x}" y="${y + 38}" text-anchor="middle" style="font-family:var(--font-mono);font-size:13px;fill:var(--ink-2)">${t}</text></g>`
    const ref = (x, ry, t, c) => `<g><rect x="${x - 40}" y="${ry}" width="80" height="24" rx="8" fill="${c}"/><text x="${x}" y="${ry + 17}" text-anchor="middle" style="font-family:var(--font-mono);font-size:12px;font-weight:700;fill:#fff">${t}</text></g>`
    let s = `<svg viewBox="0 0 640 210" style="width:100%;max-width:640px;color:var(--G)" role="img" aria-label="Commit qrafı">`
    const mainTip = sc === "ff" ? (merged ? 420 : 180) : merged ? 500 : 300
    s += `<path d="M60 130 L180 130" stroke="currentColor" stroke-width="4" fill="none"/>`
    s += `<path d="M180 130 C 220 130, 220 70, 260 70 L420 70" stroke="var(--L6)" stroke-width="4" fill="none"/>`
    if (sc === "3w") s += `<path d="M180 130 L300 130" stroke="currentColor" stroke-width="4" fill="none"/>`
    if (sc === "3w" && merged) s += `<path d="M300 130 L500 130 M420 70 C 460 70, 460 130, 500 130" stroke="currentColor" stroke-width="4" fill="none"/>`
    s += C(60, 130, "C1") + C(180, 130, "C2")
    s += `<g style="color:var(--L6)">${C(300, 70, "F1")}${C(420, 70, "F2")}</g>`
    if (sc === "3w") s += C(300, 130, "M1")
    if (sc === "3w" && merged) s += C(500, 130, "M2*", "var(--G)")
    s += ref(420, 14, "feature", "var(--L6)")
    s += sc === "ff" && merged ? ref(420, 116, "main", "var(--G)") : ref(mainTip, 180, "main", "var(--G)")
    s += `</svg>`
    $(".mg", host).innerHTML = s
    $(".mg-say", host).innerHTML = !merged
      ? sc === "ff"
        ? "feature C2-dən ayrılıb, main isə C2-də qalıb."
        : "feature C2-dən ayrılıb, main-də də yeni commit (M1) var: tarixçə ayrılıb."
      : sc === "ff"
        ? "<b>Fast-forward:</b> main pointer-i sadəcə F2-yə sürüşdü. Yeni commit yoxdur, tarixçə düz xətdir."
        : "<b>Three-way merge:</b> ortaq əcdad C2 + M1 + F2 müqayisə olundu, <b>2 valideynli</b> merge commit M2* yarandı."
  }
  $$("[data-s]", host).forEach((b) =>
    b.addEventListener("click", () => {
      sc = b.dataset.s
      merged = false
      $$("[data-s]", host).forEach((x) => x.setAttribute("aria-pressed", String(x === b)))
      draw()
    }),
  )
  $("#mgBtn", host).addEventListener("click", () => {
    merged = true
    draw()
  })
  draw()
}
