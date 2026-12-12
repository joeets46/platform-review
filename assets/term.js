// Terminal sandbox: brauzerdə virtual Linux fayl sistemi + tapşırıqlar
import { $, $$, esc, md, D, progress, saveProgress, toast } from "./core.js?v=04105817"

// ---------- çıxış rəngləri: \u0001sinif\u0002mətn\u0003 ----------
const C = (cls, t) => `\u0001${cls}\u0002${t}\u0003`
const strip = (s) => String(s).replace(/\u0001\w+\u0002/g, "").replace(/\u0003/g, "")
const toHtml = (s) => esc(s).replace(/\u0001(\w+)\u0002/g, '<span class="$1">').replace(/\u0003/g, "</span>")

// ---------- fayl sistemi ----------
let INO = 1000
const now = () => Date.now()
const mkD = (mode, u, g, kids = {}) => ({ t: "d", mode, u, g, kids, mt: now(), ino: ++INO, nlink: 1 })
const mkF = (data, mode = 0o644, u = "student", g = "student") => ({ t: "f", data, mode, u, g, mt: now(), ino: ++INO, nlink: 1 })
const mkL = (target, u = "student") => ({ t: "l", target, mode: 0o777, u, g: u, mt: now(), ino: ++INO, nlink: 1 })

const USERS = {
  root: { home: "/root", groups: ["root"] },
  student: { home: "/home/student", groups: ["student", "sudo"] },
  john: { home: "/home/john", groups: ["john", "devops"] },
}

const NOTES = "Linux qeydlərim\nls -l uzun format göstərir\nchmod 755 skript üçündür\n"
function freshFS() {
  INO = 1000
  const R = (kids) => mkD(0o755, "root", "root", kids)
  return R({
    bin: R({}),
    etc: R({
      hostname: mkF("dpe-vm\n", 0o644, "root", "root"),
      passwd: mkF("root:x:0:0:root:/root:/bin/bash\nstudent:x:1000:1000:student:/home/student:/bin/bash\njohn:x:1001:1001::/home/john:/bin/bash\n", 0o644, "root", "root"),
      group: mkF("root:x:0:\nsudo:x:27:student\nstudent:x:1000:\njohn:x:1001:\ndevops:x:1002:john\n", 0o644, "root", "root"),
      shadow: mkF("root:*:19000:0:99999:7:::\nstudent:$y$j9T$...:19000:0:99999:7:::\n", 0o640, "root", "shadow"),
      "os-release": mkF('PRETTY_NAME="Ubuntu 24.04 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\n', 0o644, "root", "root"),
      ssh: R({ sshd_config: mkF("Port 22\n#PermitRootLogin prohibit-password\nPasswordAuthentication no\nInclude /etc/ssh/sshd_config.d/*.conf\n", 0o644, "root", "root") }),
    }),
    home: R({
      student: mkD(0o750, "student", "student", {
        "notes.txt": mkF(NOTES),
        ".bashrc": mkF("# ~/.bashrc\nalias ll='ls -la'\nexport PATH=$PATH:~/bin\n"),
        ".env": mkF("DB_PASSWORD=demo123\nAPI_KEY=demo-key\n"),
        "app.conf": mkF("host=localhost\nport=5432\ndebug=false\nlog_level=INFO\n"),
        data: mkD(0o755, "student", "student", {
          "sales.csv": mkF("id,product,amount\n1,laptop,1200\n2,mouse,25\n3,monitor,300\n4,keyboard,45\n"),
          "customers.csv": mkF("id,name,city\n1,Aysel,Bakı\n2,Murad,Gəncə\n3,Leyla,Sumqayıt\n"),
        }),
        logs: mkD(0o755, "student", "student", {
          "app.log": mkF(
            "2026-12-12 02:00:01 INFO  pipeline started\n2026-12-12 02:00:05 INFO  reading sales.csv\n2026-12-12 02:00:09 WARN  slow query 2.3s\n2026-12-12 02:00:12 ERROR connection refused: db:5432\n2026-12-12 02:00:15 INFO  retry 1/3\n2026-12-12 02:00:20 ERROR connection refused: db:5432\n2026-12-12 02:00:25 INFO  retry 2/3\n2026-12-12 02:00:31 error timeout while writing\n2026-12-12 02:00:40 ERROR No space left on device\n2026-12-12 02:00:41 INFO  pipeline failed\n",
          ),
          "airflow.log": mkF("[2026-12-12 03:00:00] INFO - Task started\n[2026-12-12 03:00:42] ERROR - Task failed: disk full\n"),
        }),
        scripts: mkD(0o755, "student", "student", {
          "backup.sh": mkF("#!/bin/bash\ntar -czvf /tmp/backup.tar.gz ~/data\n"),
          "etl.py": mkF("print('ETL started')\n"),
        }),
      }),
      john: mkD(0o700, "john", "john", { "secret.txt": mkF("john-un gizli faylı\n", 0o600, "john", "john") }),
    }),
    opt: R({}),
    proc: R({
      cpuinfo: mkF("processor\t: 0\nmodel name\t: Virtual CPU\nprocessor\t: 1\nmodel name\t: Virtual CPU\n", 0o444, "root", "root"),
      meminfo: mkF("MemTotal:        4028536 kB\nMemFree:         1824120 kB\nMemAvailable:    2911032 kB\n", 0o444, "root", "root"),
    }),
    root: mkD(0o700, "root", "root", { "plan.txt": mkF("root-un faylı: adi user görə bilməz\n", 0o600, "root", "root") }),
    tmp: mkD(0o1777, "root", "root"),
    usr: R({ bin: R(Object.fromEntries(["ls", "cat", "grep", "python3", "tar", "git"].map((n) => [n, mkF("ELF binary\n", 0o755, "root", "root")]))), local: R({ bin: R({}) }) }),
    var: R({
      log: R({
        syslog: mkF("Dec 13 02:00:01 dpe-vm systemd[1]: Started cron.service\nDec 13 02:10:44 dpe-vm sshd[811]: Accepted publickey for student\n", 0o640, "syslog", "adm"),
        "auth.log": mkF("Dec 13 02:10:44 dpe-vm sshd[811]: Accepted publickey for student\n", 0o640, "syslog", "adm"),
      }),
    }),
    dev: R({ sda: { t: "f", data: "", mode: 0o660, u: "root", g: "disk", mt: now(), ino: ++INO, nlink: 1, dev: "b" }, null: mkF("", 0o666, "root", "root") }),
    mnt: R({}),
  })
}

let S = null
function freshState() {
  S = { fs: freshFS(), user: "student", cwd: "/home/student", oldpwd: "/home/student", hist: [], lines: [] }
}

// ---------- yol ----------
const err = (m) => {
  const e = new Error(m)
  e.sh = true
  return e
}
function absParts(path, cwd = S.cwd) {
  if (path === "") return cwd.split("/").filter(Boolean)
  const base = path.startsWith("/") ? [] : cwd.split("/").filter(Boolean)
  for (const p of path.split("/")) {
    if (!p || p === ".") continue
    if (p === "..") base.pop()
    else base.push(p)
  }
  return base
}
const join = (parts) => "/" + parts.join("/")
const inGroup = (g, user = S.user) => USERS[user]?.groups.includes(g)
function can(n, bit, user = S.user) {
  if (user === "root") return true
  if (n.u === user) return !!((n.mode >> 6) & bit)
  if (inGroup(n.g, user)) return !!((n.mode >> 3) & bit)
  return !!(n.mode & bit)
}
// Node tap. follow: sonuncu symlink-i izlə. Aralıq qovluqlarda x yoxlanır.
function lookup(path, { follow = true, depth = 0 } = {}) {
  if (depth > 8) throw err("Too many levels of symbolic links")
  const parts = absParts(path)
  let n = S.fs
  let dir = []
  for (let i = 0; i < parts.length; i++) {
    if (n.t !== "d") throw err("Not a directory")
    if (!can(n, 1)) throw err("Permission denied")
    let k = n.kids[parts[i]]
    if (!k) return null
    if (k.t === "l" && (i < parts.length - 1 || follow)) {
      const tgt = k.target.startsWith("/") ? k.target : join(dir) + "/" + k.target
      k = lookup(join(absParts(tgt)), { follow: true, depth: depth + 1 })
      if (!k) return i < parts.length - 1 ? null : null
      // izlənmiş yolu davam etdirmək üçün
      dir = absParts(tgt)
      n = k
      continue
    }
    dir.push(parts[i])
    n = k
  }
  return n
}
function parentOf(path) {
  const parts = absParts(path)
  const name = parts.pop()
  const dir = lookup(join(parts))
  return { dir, name, dirPath: join(parts) }
}
const disp = (p) => p

// ---------- çıxış köməkçiləri ----------
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const fdate = (t) => {
  const d = new Date(t)
  return `${MON[d.getMonth()]} ${String(d.getDate()).padStart(2, " ")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}
const permStr = (n) => {
  const tc = n.t === "d" ? "d" : n.t === "l" ? "l" : n.dev || "-"
  let s = ""
  for (let sh = 6; sh >= 0; sh -= 3) {
    const b = (n.mode >> sh) & 7
    s += (b & 4 ? "r" : "-") + (b & 2 ? "w" : "-") + (b & 1 ? "x" : "-")
  }
  if (n.mode & 0o1000) s = s.slice(0, 8) + (s[8] === "x" ? "t" : "T")
  return tc + s
}
const size = (n) => (n.t === "d" ? 4096 : n.t === "l" ? n.target.length : new TextEncoder().encode(n.data || "").length)
const human = (b) => (b < 1024 ? String(b) : (b / 1024).toFixed(1) + "K")
const nlinkOf = (n) => (n.t === "d" ? 2 + Object.values(n.kids).filter((k) => k.t === "d").length : n.nlink)
const colorName = (name, n) => (n.t === "d" ? C("dir", name) : n.t === "l" ? C("lnk", name) : n.mode & 0o111 ? C("exe", name) : name)

// ---------- əmrlər ----------
const CMD = {}
const flagsOf = (args, known = "") => {
  const f = new Set()
  const rest = []
  let stop = false
  for (const a of args) {
    if (!stop && a === "--") {
      stop = true
      continue
    }
    if (!stop && /^-[A-Za-z]+$/.test(a)) [...a.slice(1)].forEach((c) => f.add(c))
    else rest.push(a)
  }
  return { f, rest }
}
const need = (cond, msg) => {
  if (!cond) throw err(msg)
}
const readFile = (cmd, p) => {
  let n
  try {
    n = lookup(p)
  } catch (e) {
    throw err(`${cmd}: ${p}: ${e.message}`)
  }
  need(n, `${cmd}: ${p}: No such file or directory`)
  need(n.t !== "d", `${cmd}: ${p}: Is a directory`)
  need(can(n, 4), `${cmd}: ${p}: Permission denied`)
  return n.data
}
const inputOf = (cmd, files, stdin) => (files.length ? files.map((f) => readFile(cmd, f)).join("") : stdin || "")
const lines = (s) => {
  const a = s.split("\n")
  if (a.at(-1) === "") a.pop()
  return a
}
const unl = (a) => (a.length ? a.join("\n") + "\n" : "")

function writeFile(cmd, p, data, append) {
  const n = lookup(p)
  if (n) {
    need(n.t !== "d", `${cmd}: ${p}: Is a directory`)
    need(can(n, 2), `${cmd}: ${p}: Permission denied`)
    n.data = append ? n.data + data : data
    n.mt = now()
    return n
  }
  const { dir, name } = parentOf(p)
  need(dir && dir.t === "d", `${cmd}: ${p}: No such file or directory`)
  need(can(dir, 2) && can(dir, 1), `${cmd}: ${p}: Permission denied`)
  const f = mkF(data, 0o664, S.user, S.user === "root" ? "root" : S.user)
  dir.kids[name] = f
  dir.mt = now()
  return f
}

CMD.help = () =>
  unl([
    "Sandbox əmrləri:",
    "  fayllar:  pwd ls cd mkdir touch cat head tail wc echo cp mv rm rmdir tree file",
    "  axtarış:  find grep sed diff",
    "  icazə:    whoami id groups chmod chown chgrp sudo su",
    "  link:     ln ln -s readlink",
    "  arxiv:    tar gzip gunzip",
    "  sistem:   uname hostname date uptime df du free ps history clear",
    "Boru (|), > , >>, &&, ; işləyir. Tab: tamamlama. ↑ ↓: tarixçə. Ctrl+L: təmizlə.",
  ])
CMD.pwd = () => S.cwd + "\n"
CMD.whoami = () => S.user + "\n"
CMD.groups = () => USERS[S.user].groups.join(" ") + "\n"
CMD.id = () => {
  const ids = { root: 0, student: 1000, john: 1001 }
  const gid = { root: 0, student: 1000, john: 1001, sudo: 27, devops: 1002 }
  const g = USERS[S.user].groups
  return `uid=${ids[S.user]}(${S.user}) gid=${gid[g[0]]}(${g[0]}) groups=${g.map((x) => `${gid[x]}(${x})`).join(",")}\n`
}
CMD.hostname = () => "dpe-vm\n"
CMD.uname = (a) => (a.includes("-a") ? "Linux dpe-vm 6.8.0-45-generic #45-Ubuntu SMP x86_64 GNU/Linux\n" : a.includes("-r") ? "6.8.0-45-generic\n" : "Linux\n")
CMD.date = () => new Date().toString().replace(/ GMT.*/, "") + "\n"
CMD.uptime = () => ` ${new Date().toTimeString().slice(0, 8)} up 3 days,  4:12,  1 user,  load average: 0.08, 0.05, 0.01\n`
CMD.df = () =>
  unl(["Filesystem      Size  Used Avail Use% Mounted on", "/dev/sda1        25G   18G  6.1G  75% /", "tmpfs           2.0G     0  2.0G   0% /dev/shm"])
CMD.free = () => unl(["               total        used        free      shared  buff/cache   available", "Mem:           3.8Gi       1.1Gi       1.7Gi        12Mi       1.0Gi       2.7Gi", "Swap:          2.0Gi          0B       2.0Gi"])
CMD.ps = () =>
  unl([
    "USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND",
    "root           1  0.0  0.3 167000 12000 ?        Ss   Dec10   0:04 /sbin/init",
    "root         811  0.0  0.2  15400  9000 ?        Ss   Dec10   0:00 sshd: /usr/sbin/sshd -D",
    "postgres     902  0.1  1.2 220000 48000 ?        Ss   Dec10   0:12 /usr/lib/postgresql/16/bin/postgres",
    "student     1450  0.0  0.1   8600  5200 pts/0    Ss   02:10   0:00 -bash",
    `student     1502  0.0  0.0  10000  3300 pts/0    R+   ${new Date().toTimeString().slice(0, 5)}   0:00 ps aux`,
  ])
CMD.history = () => unl(S.hist.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`))
CMD.echo = (args) => {
  let e = false
  let nl = true
  while (args[0] === "-e" || args[0] === "-n") {
    if (args[0] === "-e") e = true
    else nl = false
    args = args.slice(1)
  }
  let s = args.join(" ")
  if (e) s = s.replace(/\\n/g, "\n").replace(/\\t/g, "\t")
  return s + (nl ? "\n" : "")
}
CMD.cd = (args) => {
  let p = args[0] ?? USERS[S.user].home
  if (p === "-") p = S.oldpwd
  let n
  try {
    n = lookup(p)
  } catch (e) {
    throw err(`cd: ${p}: ${e.message}`)
  }
  need(n, `cd: ${p}: No such file or directory`)
  need(n.t === "d", `cd: ${p}: Not a directory`)
  need(can(n, 1), `cd: ${p}: Permission denied`)
  S.oldpwd = S.cwd
  S.cwd = join(absParts(p))
  // symlink ilə girəndə yol sadələşdirilir
  return args[0] === "-" ? S.cwd + "\n" : ""
}
function listDir(n, f) {
  let names = Object.keys(n.kids).sort((a, b) => a.replace(/^\./, "").localeCompare(b.replace(/^\./, "")))
  if (!f.has("a")) names = names.filter((x) => !x.startsWith("."))
  const items = names.map((x) => [x, n.kids[x]])
  if (f.has("a")) items.unshift([".", n], ["..", n])
  if (f.has("t")) items.sort((a, b) => b[1].mt - a[1].mt)
  return items
}
function fmtLong(items, f) {
  return items.map(([name, n]) => {
    const sz = f.has("h") ? human(size(n)) : String(size(n))
    const tail = n.t === "l" ? `${colorName(name, n)} -> ${n.target}` : colorName(name, n)
    return `${f.has("i") ? n.ino + " " : ""}${permStr(n)} ${nlinkOf(n)} ${n.u.padEnd(7)} ${n.g.padEnd(7)} ${sz.padStart(5)} ${fdate(n.mt)} ${tail}`
  })
}
CMD.ls = (args) => {
  const { f, rest } = flagsOf(args)
  const paths = rest.length ? rest : ["."]
  const out = []
  let errs = ""
  const files = []
  const dirs = []
  for (const p of paths) {
    let n
    try {
      n = lookup(p)
      if ((f.has("l") || f.has("d")) && !p.endsWith("/")) {
        const ln = lookup(p, { follow: false })
        if (ln && ln.t === "l") n = ln
      }
    } catch (e) {
      errs += `ls: cannot access '${p}': ${e.message}\n`
      continue
    }
    if (!n) {
      errs += `ls: cannot access '${p}': No such file or directory\n`
      continue
    }
    if (n.t === "d" && !f.has("d")) dirs.push([p, n])
    else files.push([p, n])
  }
  const fmt = (items) => (f.has("l") ? fmtLong(items, f) : [items.map(([nm, n]) => (f.has("i") ? n.ino + " " : "") + colorName(nm, n)).join("  ")].filter(Boolean))
  if (files.length) out.push(...fmt(files))
  dirs.forEach(([p, n], i) => {
    if (!can(n, 4)) {
      errs += `ls: cannot open directory '${p}': Permission denied\n`
      return
    }
    if (paths.length > 1) out.push((out.length ? "\n" : "") + p + ":")
    const items = listDir(n, f)
    if (f.has("l")) out.push(`total ${items.length * 4}`)
    out.push(...fmt(items))
  })
  return { out: unl(out.filter((x) => x !== "")), err: errs }
}
CMD.ll = (args) => CMD.ls(["-la", ...args])
CMD.mkdir = (args) => {
  const { f, rest } = flagsOf(args)
  need(rest.length, "mkdir: missing operand")
  for (const p of rest) {
    const parts = absParts(p)
    if (f.has("p")) {
      let cur = []
      for (const part of parts) {
        cur.push(part)
        const n = lookup(join(cur))
        if (n) {
          need(n.t === "d", `mkdir: cannot create directory '${p}': Not a directory`)
          continue
        }
        const { dir, name } = parentOf(join(cur))
        need(can(dir, 2), `mkdir: cannot create directory '${p}': Permission denied`)
        dir.kids[name] = mkD(0o775, S.user, S.user === "root" ? "root" : S.user)
      }
    } else {
      const { dir, name } = parentOf(p)
      need(dir, `mkdir: cannot create directory '${p}': No such file or directory`)
      need(!dir.kids[name], `mkdir: cannot create directory '${p}': File exists`)
      need(can(dir, 2), `mkdir: cannot create directory '${p}': Permission denied`)
      dir.kids[name] = mkD(0o775, S.user, S.user === "root" ? "root" : S.user)
    }
  }
  return ""
}
CMD.touch = (args) => {
  need(args.length, "touch: missing file operand")
  for (const p of args) {
    const n = lookup(p)
    if (n) n.mt = now()
    else writeFile("touch", p, "", false)
  }
  return ""
}
CMD.cat = (args, stdin) => {
  const { f, rest } = flagsOf(args)
  let errs = ""
  let out = ""
  if (!rest.length) out = stdin || ""
  for (const p of rest) {
    try {
      out += readFile("cat", p)
    } catch (e) {
      errs += e.message + "\n"
    }
  }
  if (f.has("n")) out = unl(lines(out).map((l, i) => `${String(i + 1).padStart(6)}\t${l}`))
  return { out, err: errs }
}
const nArg = (args, def = 10) => {
  let n = def
  const rest = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "-n") n = +args[++i]
    else if (/^-\d+$/.test(args[i])) n = +args[i].slice(1)
    else if (args[i] === "-f") rest.f = true
    else rest.push(args[i])
  }
  return { n, rest }
}
CMD.head = (args, stdin) => {
  const { n, rest } = nArg(args)
  return unl(lines(inputOf("head", rest, stdin)).slice(0, n))
}
CMD.tail = (args, stdin) => {
  const { n, rest } = nArg(args)
  const out = unl(lines(inputOf("tail", rest, stdin)).slice(-n))
  return rest.f ? out + C("dim", "(sandbox: -f burada canlı izləmir; real serverdə yeni sətirlər gəldikcə görünür, çıxış Ctrl+C)") + "\n" : out
}
CMD.wc = (args, stdin) => {
  const { f, rest } = flagsOf(args)
  const s = inputOf("wc", rest, stdin)
  const l = lines(s).length
  const w = s.split(/\s+/).filter(Boolean).length
  const c = new TextEncoder().encode(s).length
  const name = rest.length ? " " + rest.join(" ") : ""
  if (f.has("l")) return l + name + "\n"
  if (f.has("w")) return w + name + "\n"
  if (f.has("c")) return c + name + "\n"
  return `${String(l).padStart(3)} ${String(w).padStart(3)} ${String(c).padStart(4)}${name}\n`
}
CMD.sort = (args, stdin) => {
  const { f, rest } = flagsOf(args)
  let a = lines(inputOf("sort", rest, stdin)).sort((x, y) => (f.has("n") ? parseFloat(x) - parseFloat(y) : x.localeCompare(y)))
  if (f.has("r")) a.reverse()
  return unl(a)
}
CMD.uniq = (args, stdin) => unl(lines(inputOf("uniq", args, stdin)).filter((l, i, a) => l !== a[i - 1]))

function removeNode(cmd, p, f) {
  const ln = lookup(p, { follow: false })
  need(ln, `${cmd}: cannot remove '${p}': No such file or directory`)
  const { dir, name } = parentOf(p)
  need(can(dir, 2), `${cmd}: cannot remove '${p}': Permission denied`)
  if (ln.t === "d") need(f.has("r") || f.has("R"), `${cmd}: cannot remove '${p}': Is a directory`)
  delete dir.kids[name]
  ln.nlink = Math.max(0, ln.nlink - 1)
}
CMD.rm = (args) => {
  const { f, rest } = flagsOf(args)
  need(rest.length || f.has("f"), "rm: missing operand")
  let errs = ""
  for (const p of rest) {
    if (["/", "/home", "/etc", "/usr"].includes(join(absParts(p)))) {
      errs += `rm: '${p}' silinməsi sandbox-da bloklanıb (real serverdə fəlakət olardı)\n`
      continue
    }
    try {
      removeNode("rm", p, f)
    } catch (e) {
      if (!(f.has("f") && /No such/.test(e.message))) errs += e.message + "\n"
    }
  }
  return { out: "", err: errs }
}
CMD.rmdir = (args) => {
  for (const p of args) {
    const n = lookup(p)
    need(n, `rmdir: failed to remove '${p}': No such file or directory`)
    need(n.t === "d", `rmdir: failed to remove '${p}': Not a directory`)
    need(!Object.keys(n.kids).length, `rmdir: failed to remove '${p}': Directory not empty`)
    const { dir, name } = parentOf(p)
    need(can(dir, 2), `rmdir: failed to remove '${p}': Permission denied`)
    delete dir.kids[name]
  }
  return ""
}
const clone = (n) => (n.t === "d" ? { ...mkD(n.mode, S.user, S.user === "root" ? "root" : S.user), kids: Object.fromEntries(Object.entries(n.kids).map(([k, v]) => [k, clone(v)])) } : n.t === "l" ? mkL(n.target, S.user) : mkF(n.data, n.mode, S.user, S.user === "root" ? "root" : S.user))
function copyOrMove(cmd, args, move) {
  const { f, rest } = flagsOf(args)
  need(rest.length >= 2, `${cmd}: missing destination file operand after '${rest[0] || ""}'`)
  const dest = rest.pop()
  const dn = lookup(dest)
  need(rest.length === 1 || (dn && dn.t === "d"), `${cmd}: target '${dest}' is not a directory`)
  for (const src of rest) {
    const sn = lookup(src, { follow: !move })
    need(sn, `${cmd}: cannot stat '${src}': No such file or directory`)
    if (!move) need(sn.t !== "d" || f.has("r") || f.has("R"), `${cmd}: -r not specified; omitting directory '${src}'`)
    if (!move && sn.t !== "d") need(can(sn, 4), `${cmd}: cannot open '${src}' for reading: Permission denied`)
    const target = dn && dn.t === "d" ? join(absParts(dest)) + "/" + absParts(src).pop() : dest
    const { dir, name } = parentOf(target)
    need(dir, `${cmd}: cannot create '${target}': No such file or directory`)
    need(can(dir, 2), `${cmd}: cannot create '${target}': Permission denied`)
    if (move) {
      const sp = parentOf(src)
      need(can(sp.dir, 2), `${cmd}: cannot move '${src}': Permission denied`)
      delete sp.dir.kids[sp.name]
      dir.kids[name] = sn
      sn.mt = now()
    } else dir.kids[name] = clone(sn)
  }
  return ""
}
CMD.cp = (args) => copyOrMove("cp", args, false)
CMD.mv = (args) => copyOrMove("mv", args, true)

function walk(path, n, cb, errs) {
  cb(path, n)
  if (n.t !== "d") return
  if (!can(n, 4) || !can(n, 1)) {
    errs.push(`find: '${path}': Permission denied`)
    return
  }
  for (const [k, v] of Object.entries(n.kids)) walk(path === "/" ? "/" + k : path + "/" + k, v, cb, errs)
}
const globRe = (pat, i) => new RegExp("^" + pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", i ? "i" : "")
CMD.find = (args) => {
  let start = "."
  let i = 0
  if (args[0] && !args[0].startsWith("-")) start = args[i++]
  let name = null
  let type = null
  for (; i < args.length; i++) {
    if (args[i] === "-name" || args[i] === "-iname") name = globRe(args[++i] ?? "", args[i - 1] === "-iname")
    else if (args[i] === "-type") type = args[++i]
  }
  const n = lookup(start)
  need(n, `find: '${start}': No such file or directory`)
  const out = []
  const errs = []
  walk(start, n, (p, x) => {
    const nm = p.split("/").pop() || p
    if (name && !name.test(nm)) return
    if (type && !((type === "d" && x.t === "d") || (type === "f" && x.t === "f") || (type === "l" && x.t === "l"))) return
    out.push(p)
  }, errs)
  return { out: unl(out), err: unl(errs) }
}
CMD.grep = (args, stdin) => {
  const { f, rest } = flagsOf(args)
  need(rest.length, "Usage: grep [OPTION]... PATTERNS [FILE]...")
  const pat = rest.shift()
  let re
  try {
    const src = f.has("w") ? `\\b(?:${pat})\\b` : f.has("F") ? pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : pat
    re = new RegExp(src, f.has("i") ? "gi" : "g")
  } catch {
    throw err("grep: Invalid regular expression")
  }
  let files = rest
  const errs = []
  if (f.has("r") || f.has("R")) {
    const roots = files.length ? files : ["."]
    files = []
    roots.forEach((r) => {
      const n = lookup(r)
      if (n) walk(r, n, (p, x) => x.t === "f" && can(x, 4) && files.push(p), errs)
    })
  }
  const multi = files.length > 1 || f.has("r")
  const out = []
  const srcs = files.length ? files.map((p) => [p, (() => { try { return readFile("grep", p) } catch (e) { errs.push(e.message); return null } })()]) : [[null, stdin || ""]]
  for (const [p, data] of srcs) {
    if (data == null) continue
    let cnt = 0
    lines(data).forEach((l, k) => {
      re.lastIndex = 0
      const m = re.test(l)
      if (m === f.has("v")) return
      cnt++
      if (f.has("c") || f.has("l")) return
      re.lastIndex = 0
      const shown = f.has("v") ? l : l.replace(re, (x) => C("hl", x))
      out.push((multi ? C("lnk", p) + ":" : "") + (f.has("n") ? C("ok", k + 1) + ":" : "") + shown)
    })
    if (f.has("c")) out.push((multi ? p + ":" : "") + cnt)
    if (f.has("l") && cnt) out.push(p)
  }
  return { out: unl(out), err: unl(errs), code: out.length ? 0 : 1 }
}
function sedScript(script, text, quiet) {
  const L = lines(text)
  const m = script.match(/^(?:(\d+|\$)(?:,(\d+|\$))?|\/([^/]*)\/)?\s*([spd])(.*)$/)
  need(m, `sed: -e expression #1: unknown command: '${script}'`)
  const [, a, b, re, cmd, restS] = m
  const last = L.length
  const num = (x) => (x === "$" ? last : +x)
  const inRange = (i) => {
    if (re !== undefined) return new RegExp(re).test(L[i - 1])
    if (a === undefined) return true
    if (b === undefined) return i === num(a)
    return i >= num(a) && i <= num(b)
  }
  const out = []
  if (cmd === "s") {
    const d = restS[0]
    const parts = restS.slice(1).split(d)
    need(parts.length >= 3, "sed: -e expression #1: unterminated `s' command")
    const [from, to, fl] = parts
    const rx = new RegExp(from, (fl.includes("g") ? "g" : "") + (fl.includes("I") || fl.includes("i") ? "i" : ""))
    L.forEach((l, k) => {
      const nl = inRange(k + 1) ? l.replace(rx, to.replace(/\\\//g, "/").replace(/&/g, "$&")) : l
      if (!quiet) out.push(nl)
      else if (fl.includes("p") && nl !== l) out.push(nl)
    })
  } else if (cmd === "d") L.forEach((l, k) => !inRange(k + 1) && out.push(l))
  else if (cmd === "p")
    L.forEach((l, k) => {
      if (!quiet) out.push(l)
      if (inRange(k + 1)) out.push(l)
    })
  return unl(out)
}
CMD.sed = (args, stdin) => {
  let inplace = false
  let quiet = false
  const rest = []
  for (const a of args) {
    if (a === "-i") inplace = true
    else if (a === "-n") quiet = true
    else if (a === "-in" || a === "-ni") (inplace = true), (quiet = true)
    else if (a === "-e") continue
    else rest.push(a)
  }
  need(rest.length, "Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...")
  const script = rest.shift()
  if (inplace) {
    need(rest.length, "sed: no input files")
    rest.forEach((p) => {
      const data = readFile("sed", p)
      writeFile("sed", p, sedScript(script, data, quiet), false)
    })
    return ""
  }
  return sedScript(script, inputOf("sed", rest, stdin), quiet)
}
CMD.diff = (args) => {
  need(args.length === 2, "diff: missing operand")
  const a = lines(readFile("diff", args[0]))
  const b = lines(readFile("diff", args[1]))
  const out = []
  const n = Math.max(a.length, b.length)
  for (let i = 0; i < n; i++) {
    if (a[i] === b[i]) continue
    out.push(`${i + 1}c${i + 1}`)
    if (a[i] !== undefined) out.push("< " + a[i])
    out.push("---")
    if (b[i] !== undefined) out.push("> " + b[i])
  }
  return { out: unl(out), code: out.length ? 1 : 0 }
}
function applyMode(n, spec) {
  if (/^[0-7]{3,4}$/.test(spec)) {
    n.mode = (n.mode & ~0o7777) | parseInt(spec, 8)
    return
  }
  for (const part of spec.split(",")) {
    const m = part.match(/^([ugoa]*)([+\-=])([rwxt]*)$/)
    need(m, `chmod: invalid mode: '${spec}'`)
    const who = m[1] || "a"
    let bits = 0
    if (m[3].includes("r")) bits |= 4
    if (m[3].includes("w")) bits |= 2
    if (m[3].includes("x")) bits |= 1
    const shifts = []
    if (/[ua]/.test(who)) shifts.push(6)
    if (/[ga]/.test(who)) shifts.push(3)
    if (/[oa]/.test(who)) shifts.push(0)
    for (const sh of shifts) {
      if (m[2] === "+") n.mode |= bits << sh
      else if (m[2] === "-") n.mode &= ~(bits << sh)
      else n.mode = (n.mode & ~(7 << sh)) | (bits << sh)
    }
  }
}
CMD.chmod = (args) => {
  const { f, rest } = flagsOf(args.filter((a) => !/^[-+=][rwx]+$/.test(a) || a.startsWith("-R")))
  const modeArg = args.find((a) => /^[ugoa]*[+\-=][rwxt]*(,[ugoa]*[+\-=][rwxt]*)*$/.test(a) || /^[0-7]{3,4}$/.test(a))
  need(modeArg, "chmod: missing operand")
  const paths = rest.filter((a) => a !== modeArg)
  need(paths.length, `chmod: missing operand after '${modeArg}'`)
  const apply = (p, n) => {
    need(S.user === "root" || n.u === S.user, `chmod: changing permissions of '${p}': Operation not permitted`)
    applyMode(n, modeArg)
  }
  for (const p of paths) {
    const n = lookup(p)
    need(n, `chmod: cannot access '${p}': No such file or directory`)
    if (f.has("R")) walk(p, n, (pp, x) => x.t !== "l" && apply(pp, x), [])
    else apply(p, n)
  }
  return ""
}
CMD.chown = (args) => {
  const { f, rest } = flagsOf(args)
  const spec = rest.shift()
  need(spec && rest.length, "chown: missing operand")
  const [u, g] = spec.split(":")
  if (u) need(USERS[u], `chown: invalid user: '${spec}'`)
  if (g) need(["root", "student", "john", "devops", "sudo", "adm"].includes(g), `chown: invalid group: '${spec}'`)
  for (const p of rest) {
    const n = lookup(p)
    need(n, `chown: cannot access '${p}': No such file or directory`)
    const set = (pp, x) => {
      need(S.user === "root", `chown: changing ownership of '${pp}': Operation not permitted`)
      if (u) x.u = u
      if (g) x.g = g
    }
    if (f.has("R")) walk(p, n, set, [])
    else set(p, n)
  }
  return ""
}
CMD.chgrp = (args) => CMD.chown([...args.filter((a) => a.startsWith("-")), ":" + args.filter((a) => !a.startsWith("-"))[0], ...args.filter((a) => !a.startsWith("-")).slice(1)])
CMD.ln = (args) => {
  const { f, rest } = flagsOf(args)
  need(rest.length === 2, "ln: missing file operand")
  const [target, name] = rest
  const { dir, name: nm } = parentOf(name)
  need(dir, `ln: failed to create link '${name}': No such file or directory`)
  need(!dir.kids[nm], `ln: failed to create ${f.has("s") ? "symbolic" : "hard"} link '${name}': File exists`)
  need(can(dir, 2), `ln: failed to create link '${name}': Permission denied`)
  if (f.has("s")) dir.kids[nm] = mkL(target, S.user)
  else {
    const t = lookup(target)
    need(t, `ln: failed to access '${target}': No such file or directory`)
    need(t.t !== "d", `ln: ${target}: hard link not allowed for directory`)
    t.nlink++
    dir.kids[nm] = t
  }
  return ""
}
CMD.readlink = (args) => {
  const { f, rest } = flagsOf(args)
  const l = lookup(rest[0] || "", { follow: false })
  if (!l) return { out: "", code: 1 }
  if (f.has("f")) {
    const parts = absParts(rest[0])
    let p = join(parts)
    let x = l
    let guard = 0
    while (x && x.t === "l" && guard++ < 8) {
      const base = p.split("/").slice(0, -1).join("/") || "/"
      p = join(absParts(x.target, base))
      x = lookup(p, { follow: false })
    }
    return p + "\n"
  }
  return l.t === "l" ? l.target + "\n" : { out: "", code: 1 }
}
CMD.file = (args) =>
  unl(
    args.map((p) => {
      const n = lookup(p, { follow: false })
      if (!n) return `${p}: cannot open \`${p}' (No such file or directory)`
      if (n.t === "d") return `${p}: directory`
      if (n.t === "l") return `${p}: symbolic link to ${n.target}`
      if (n.dev) return `${p}: block special`
      if (n.archive) return `${p}: gzip compressed data`
      if ((n.data || "").startsWith("#!/bin/bash")) return `${p}: Bourne-Again shell script, ASCII text executable`
      if (n.data === "") return `${p}: empty`
      return `${p}: ${/[^\x00-\x7f]/.test(n.data) ? "Unicode text, UTF-8 text" : "ASCII text"}`
    }),
  )
CMD.which = (args) => ({ out: unl(args.filter((a) => CMD[a]).map((a) => (["sudo", "su"].includes(a) ? "/usr/bin/" : "/usr/bin/") + a)), code: args.every((a) => CMD[a]) ? 0 : 1 })
CMD.tree = (args) => {
  const p = args[0] || "."
  const n = lookup(p)
  need(n && n.t === "d", `${p} [error opening dir]`)
  const out = [C("dir", p)]
  let dc = 0
  let fc = 0
  const rec = (x, pre) => {
    const ks = Object.keys(x.kids).filter((k) => !k.startsWith(".")).sort()
    ks.forEach((k, i) => {
      const c = x.kids[k]
      const lastK = i === ks.length - 1
      out.push(pre + (lastK ? "└── " : "├── ") + colorName(k, c) + (c.t === "l" ? " -> " + c.target : ""))
      if (c.t === "d") {
        dc++
        if (can(c, 4) && can(c, 1)) rec(c, pre + (lastK ? "    " : "│   "))
      } else fc++
    })
  }
  rec(n, "")
  out.push("", `${dc} directories, ${fc} files`)
  return unl(out)
}
CMD.du = (args) => {
  const { rest } = flagsOf(args)
  const p = rest[0] || "."
  const n = lookup(p)
  need(n, `du: cannot access '${p}': No such file or directory`)
  let t = 0
  walk(p, n, (pp, x) => (t += x.t === "d" ? 4096 : size(x)), [])
  return `${human(t)}\t${p}\n`
}
CMD.tar = (args) => {
  const flags = (args[0] || "").replace(/^-/, "")
  need(/^[cxtzvf]+$/.test(flags) && flags.includes("f"), "tar: You must specify one of the '-Acdtrux' options")
  need(flags.endsWith("f"), `tar: '-f' arxiv adından dərhal əvvəl olmalıdır. Sən yazdın: -${flags} → arxiv adı \"${flags.slice(flags.indexOf("f") + 1)}\" olardı`)
  const name = args[1]
  need(name, "tar: option requires an argument -- 'f'")
  const v = flags.includes("v")
  if (flags.includes("c")) {
    const items = []
    args.slice(2).forEach((p) => {
      const n = lookup(p)
      need(n, `tar: ${p}: Cannot stat: No such file or directory`)
      walk(p.replace(/\/$/, ""), n, (pp, x) => items.push({ p: pp.replace(/^\/?/, "").replace(/^\.\//, "") + (x.t === "d" ? "/" : ""), d: x.t === "f" ? x.data : null, mode: x.mode }), [])
    })
    const f = writeFile("tar", name, `\u0000tar${flags.includes("z") ? ".gz" : ""}`, false)
    f.archive = items
    return v ? unl(items.map((i) => i.p)) : ""
  }
  const n = lookup(name)
  need(n && n.archive, `tar: ${name}: Cannot open: No such file or directory`)
  if (flags.includes("t")) return unl(n.archive.map((i) => (v ? `${i.d == null ? "drwxr-xr-x" : "-rw-r--r--"} ${S.user}/${S.user} ${String(i.d?.length ?? 0).padStart(5)} ${i.p}` : i.p)))
  if (flags.includes("x")) {
    n.archive.forEach((i) => {
      if (i.d == null) CMD.mkdir(["-p", i.p])
      else writeFile("tar", i.p, i.d, false)
    })
    return v ? unl(n.archive.map((i) => i.p)) : ""
  }
  throw err("tar: You must specify one of the '-Acdtrux' options")
}
CMD.gzip = (args) => {
  const { f, rest } = flagsOf(args)
  for (const p of rest) {
    const n = lookup(p)
    need(n, `gzip: ${p}: No such file or directory`)
    need(n.t !== "d", `gzip: ${p} is a directory -- ignored`)
    if (f.has("d")) return CMD.gunzip([p])
    const { dir, name } = parentOf(p)
    const z = mkF(`\u0000gz`, n.mode, n.u, n.g)
    z.archive = [{ p: name, d: n.data }]
    dir.kids[name + ".gz"] = z
    if (!f.has("k")) delete dir.kids[name]
  }
  return ""
}
CMD.gunzip = (args) => {
  for (const p of args) {
    const n = lookup(p)
    need(n && n.archive && p.endsWith(".gz"), `gunzip: ${p}: not in gzip format`)
    const { dir, name } = parentOf(p)
    dir.kids[name.replace(/\.gz$/, "")] = mkF(n.archive[0].d, n.mode, n.u, n.g)
    delete dir.kids[name]
  }
  return ""
}
CMD.clear = () => {
  S.lines = []
  return { out: "", clear: true }
}
CMD.man = (args) => {
  const m = {
    ls: "ls: qovluğun içindəkiləri göstərir. -l uzun, -a gizli, -h oxunaqlı ölçü, -i inode, -d qovluğun özü.",
    grep: "grep: sətirlərdə nümunə axtarır. -i hərf fərqi yox, -n sətir nömrəsi, -c say, -v tərsi, -r rekursiv.",
    chmod: "chmod: icazəni dəyişir. Rəqəmli (755) və ya simvolik (u+x, g-w, o=r).",
    find: "find: faylları ad (-name), növ (-type f/d) üzrə ağac boyu axtarır.",
    sed: "sed: axın redaktoru. s/köhnə/yeni/g əvəzləyir, -i faylın özündə, -n '5,10p' çap, '5,10d' sil.",
    tar: "tar: arxiv. -c yarat, -x aç, -t siyahı, -z gzip, -v göstər, -f arxiv adı (sonda).",
  }
  return (m[args[0]] || `${args[0] || "man"}: sandbox-da qısa man yalnız ls, grep, chmod, find, sed, tar üçündür. Real serverdə: man ${args[0] || "<əmr>"}, çıxış q.`) + "\n"
}
const notHere = {
  nano: "Redaktor sandbox-da yoxdur. Əvəzinə: echo \"mətn\" >> fayl, və ya sed -i.",
  vi: "Redaktor sandbox-da yoxdur. Real vi-də: i yaz, Esc, :wq saxla və çıx, :q! saxlamadan çıx.",
  vim: "Redaktor sandbox-da yoxdur. Real vim-də: i yaz, Esc, :wq saxla və çıx, :q! saxlamadan çıx.",
  less: "less burada yoxdur: cat və ya head işlət. Real less-də çıxış: q.",
  top: "top canlı ekrandır, sandbox-da yoxdur: ps aux işlət. Real top-da çıxış: q.",
  kill: "Proseslər sandbox-da simulyasiya olunmur. Real serverdə: kill PID (15, yumşaq), kill -9 PID (məcburi).",
  apt: "Paket quraşdırmaq sandbox-da yoxdur. Real: sudo apt update && sudo apt install paket -y.",
  systemctl: "Servislər sandbox-da yoxdur. Real: sudo systemctl status|start|stop|restart|enable servis.",
  ssh: "Şəbəkə sandbox-da yoxdur. Real: ssh user@host -p 22.",
  scp: "Şəbəkə sandbox-da yoxdur. Real: scp fayl user@host:/yol (port üçün böyük -P).",
  ping: "Şəbəkə sandbox-da yoxdur. Real: ping -c 4 host.",
  curl: "Şəbəkə sandbox-da yoxdur.",
  wget: "Şəbəkə sandbox-da yoxdur.",
  crontab: "cron sandbox-da yoxdur. Real: crontab -e, format: dəq saat gün ay həftəgünü əmr.",
  git: "Git üçün ayrıca Git laboratoriyası var: yuxarıdakı menyudan \"Git lab\".",
  useradd: "İstifadəçi yaratmaq sandbox-da yoxdur. Ubuntu-da: sudo useradd -m -s /bin/bash ad (və ya adduser).",
  passwd: "Şifrə dəyişmək sandbox-da yoxdur. Real: passwd (özün), sudo passwd user.",
}

// ---------- tokenizer və icra ----------
function tokenize(line) {
  const toks = []
  let cur = null
  let i = 0
  const push = () => {
    if (cur) toks.push(cur)
    cur = null
  }
  while (i < line.length) {
    const c = line[i]
    if (/\s/.test(c)) {
      push()
      i++
      continue
    }
    if (c === "|" || c === ";" || (c === "&" && line[i + 1] === "&")) {
      push()
      const op = c === "&" ? "&&" : line[i + 1] === "|" && c === "|" ? "||" : c
      toks.push({ op })
      i += op.length
      continue
    }
    if (c === ">" || (c === "2" && line[i + 1] === ">" && !cur)) {
      push()
      let op = c === "2" ? "2>" : ">"
      i += op.length
      if (line[i] === ">") {
        op += ">"
        i++
      }
      if (op.startsWith("2") && line.slice(i, i + 2) === "&1") {
        i += 2
        toks.push({ op: "2>&1" })
        continue
      }
      toks.push({ op })
      continue
    }
    cur = cur || { v: "", q: false }
    if (c === "'" || c === '"') {
      const j = line.indexOf(c, i + 1)
      if (j < 0) throw err("bash: açılan dırnaq bağlanmayıb")
      let s = line.slice(i + 1, j)
      if (c === '"') s = expandVars(s)
      cur.v += s
      cur.q = true
      i = j + 1
      continue
    }
    if (c === "\\" && i + 1 < line.length) {
      cur.v += line[i + 1]
      cur.q = true
      i += 2
      continue
    }
    if (c === "$") {
      const m = line.slice(i).match(/^\$(\w+|\{\w+\})/)
      if (m) {
        cur.v += expandVars(m[0])
        i += m[0].length
        continue
      }
    }
    cur.v += c
    i++
  }
  push()
  return toks
}
function expandVars(s) {
  return s.replace(/\$\{?(HOME|USER|PWD|SHELL)\}?/g, (_, k) => ({ HOME: USERS[S.user].home, USER: S.user, PWD: S.cwd, SHELL: "/bin/bash" })[k])
}
function expandWord(t) {
  if (t.q) return [t.v]
  let v = t.v
  if (v === "~" || v.startsWith("~/")) v = USERS[S.user].home + v.slice(1)
  // {a,b}
  const br = v.match(/^(.*?)\{([^{}]*,[^{}]*)\}(.*)$/)
  if (br) return br[2].split(",").flatMap((x) => expandWord({ v: br[1] + x + br[3], q: false }))
  if (/[*?]/.test(v)) {
    const idx = v.lastIndexOf("/")
    const dirP = idx >= 0 ? v.slice(0, idx) || "/" : "."
    const pat = v.slice(idx + 1)
    try {
      const d = lookup(dirP)
      if (d && d.t === "d" && can(d, 4)) {
        const re = globRe(pat)
        const hits = Object.keys(d.kids).filter((k) => re.test(k) && (pat.startsWith(".") || !k.startsWith("."))).sort()
        if (hits.length) return hits.map((k) => (idx >= 0 ? v.slice(0, idx + 1) : "") + k)
      }
    } catch {}
  }
  return [v]
}

function runSimple(words, stdin) {
  if (!words.length) return { out: "" }
  let [cmd, ...args] = words
  if (cmd === "sudo") {
    if (args[0] === "su" || args[0] === "-i" || (args[0] === "-s")) {
      S.user = "root"
      S.cwd = args.includes("-") || args[0] === "-i" ? "/root" : S.cwd
      return { out: C("dim", "(indi root-san: prompt # oldu. Çıxmaq: exit)") + "\n" }
    }
    need(args.length, "usage: sudo command")
    need(inGroup("sudo") || S.user === "root", `${S.user} is not in the sudoers file.`)
    const prev = S.user
    S.user = "root"
    try {
      return runSimple(args, stdin)
    } finally {
      S.user = prev
    }
  }
  if (cmd === "su") {
    if (S.user === "root" && args.filter((a) => a !== "-")[0]) {
      const u = args.filter((a) => a !== "-")[0]
      need(USERS[u], `su: user ${u} does not exist`)
      S.user = u
      S.cwd = USERS[u].home
      return { out: "" }
    }
    return { err: "Password: \nsu: Authentication failure\n" + C("dim", "(sandbox-da root şifrəsi yoxdur: sudo su - işlət)") + "\n", code: 1 }
  }
  if (cmd === "exit" || cmd === "logout") {
    if (S.user !== "student") {
      S.user = "student"
      S.cwd = "/home/student"
      return { out: "logout\n" }
    }
    return { out: C("dim", "(bu sandbox-dur: çıxmaq üçün başqa səhifəyə keç)") + "\n" }
  }
  if (notHere[cmd]) return { out: C("dim", notHere[cmd]) + "\n", code: 0 }
  const fn = CMD[cmd]
  if (!fn) return { err: `${cmd}: command not found\n`, code: 127 }
  try {
    const r = fn(args, stdin)
    return typeof r === "string" ? { out: r, code: 0 } : { code: r.err ? 1 : 0, ...r }
  } catch (e) {
    if (!e.sh) console.error(e)
    return { err: (e.sh ? e.message : `${cmd}: daxili xəta`) + "\n", code: 1 }
  }
}

function runPipeline(toks) {
  // bir pipeline: söz | söz ... və yönləndirmələr
  const segs = [[]]
  const redir = []
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]
    if (t.op === "|") segs.push([])
    else if (t.op === ">" || t.op === ">>" || t.op === "2>" || t.op === "2>>") {
      const f = toks[++i]
      need(f && !f.op, "bash: syntax error near unexpected token `newline'")
      redir.push({ op: t.op, f: expandWord(f)[0] })
    } else if (t.op === "2>&1") redir.push({ op: "2>&1" })
    else segs.at(-1).push(t)
  }
  let data = ""
  let errs = ""
  let code = 0
  let clear = false
  segs.forEach((seg, k) => {
    const words = seg.flatMap(expandWord)
    const r = runSimple(words, k ? strip(data) : "")
    data = r.out || ""
    if (r.err) errs += r.err
    code = r.code ?? 0
    if (r.clear) clear = true
  })
  for (const r of redir) {
    if (r.op === "2>&1") {
      data += errs
      errs = ""
    } else if (r.op.startsWith("2")) {
      if (r.f !== "/dev/null") writeFile("bash", r.f, strip(errs), r.op === "2>>")
      errs = ""
    } else {
      try {
        writeFile("bash", r.f, strip(data), r.op === ">>")
      } catch (e) {
        errs += "bash: " + e.message.replace(/^bash: /, "") + "\n"
        code = 1
      }
      data = ""
    }
  }
  return { out: data, err: errs, code, clear }
}

function execLine(line) {
  const toks = tokenize(line)
  const groups = [[]]
  const ops = []
  toks.forEach((t) => {
    if (t.op === "&&" || t.op === ";" || t.op === "||") {
      ops.push(t.op)
      groups.push([])
    } else groups.at(-1).push(t)
  })
  let out = ""
  let code = 0
  let clear = false
  for (let i = 0; i < groups.length; i++) {
    if (i > 0 && ((ops[i - 1] === "&&" && code !== 0) || (ops[i - 1] === "||" && code === 0))) continue
    if (!groups[i].length) continue
    const r = runPipeline(groups[i])
    if (r.clear) {
      clear = true
      out = ""
    }
    out += (r.out || "") + (r.err ? C("err", r.err.replace(/\n$/, "")) + "\n" : "")
    code = r.code
  }
  return { out, code, clear }
}

// ---------- tapşırıq yoxlanışı ----------
function checkMission(m, line) {
  const c = m.check
  try {
    if (c.cmd) return new RegExp(c.cmd).test(line.trim())
    const asStudent = (fn) => {
      const u = S.user
      S.user = "root"
      try {
        return fn()
      } finally {
        S.user = u
      }
    }
    if (c.exists) return asStudent(() => !!lookup(c.exists))
    if (c.mode) return asStudent(() => {
      const n = lookup(c.mode[0])
      return n && (n.mode & 0o777).toString(8) === c.mode[1]
    })
    if (c.has) return asStudent(() => (lookup(c.has[0])?.data || "").includes(c.has[1]))
    if (c.appended) return asStudent(() => {
      const d = lookup(c.appended)?.data || ""
      return d.startsWith(NOTES) && d.length > NOTES.length
    })
    if (c.link) return asStudent(() => {
      const n = lookup(c.link[0], { follow: false })
      return n && n.t === "l" && n.target.replace(/^\.\//, "").endsWith(c.link[1])
    })
  } catch {}
  return false
}

// ---------- görünüş ----------
export function renderTerminal(main) {
  if (!S) freshState()
  const P = progress()
  P.missions = P.missions || {}
  main.innerHTML = `<div class="wrap">
    <header class="page-head"><h1>Terminal sandbox</h1>
      <p>Brauzerdə işləyən virtual Ubuntu. Heç nə real serverə toxunmur: sındırmaqdan qorxma. Sağdakı tapşırıqlar əmr yazdıqca avtomatik yoxlanır. <code>help</code> yaz.</p></header>
    <div class="term-layout">
      <div>
        <div class="term" id="term" role="log" aria-live="polite" aria-label="Terminal çıxışı">
          <pre class="out" id="tOut"></pre>
          <div class="line"><label for="tIn" class="ps1" id="tPs"></label><input id="tIn" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Əmr yaz və Enter bas"></div>
        </div>
        <div class="chips" style="margin-top:10px"><button type="button" class="btn small ghost" id="tReset">Fayl sistemini sıfırla</button><span style="color:var(--ink-3);font-size:.9rem;align-self:center"><kbd>Tab</kbd> tamamlama · <kbd>↑</kbd> <kbd>↓</kbd> tarixçə · <kbd>Ctrl</kbd>+<kbd>L</kbd> təmizlə</span></div>
      </div>
      <aside class="missions" aria-label="Tapşırıqlar"><h2 style="margin:0">Tapşırıqlar <small id="mCount" style="color:var(--ink-3);font-weight:400"></small></h2><div id="mList"></div></aside>
    </div></div>`
  const out = $("#tOut", main)
  const inp = $("#tIn", main)
  const term = $("#term", main)
  let hIdx = -1

  const prompt = () => {
    const home = USERS[S.user].home
    const p = S.cwd === home ? "~" : S.cwd.startsWith(home + "/") ? "~" + S.cwd.slice(home.length) : S.cwd
    return `${S.user}@dpe-vm:${p}${S.user === "root" ? "#" : "$"} `
  }
  const drawPrompt = () => {
    const ps = $("#tPs", main)
    const pr = prompt()
    const [uh, rest] = [pr.split(":")[0], pr.slice(pr.indexOf(":"))]
    ps.innerHTML = `${esc(uh)}<span class="p">${esc(rest.slice(0, -2))}</span>${esc(rest.slice(-2))}`
    ps.classList.toggle("root", S.user === "root")
  }
  const render = () => {
    out.innerHTML = S.lines.map(toHtml).join("")
    term.scrollTop = term.scrollHeight
  }
  const drawMissions = () => {
    const ms = D.missions
    const done = ms.filter((_, i) => P.missions[i]).length
    $("#mCount", main).textContent = `${done}/${ms.length}`
    const cur = ms.findIndex((_, i) => !P.missions[i])
    $("#mList", main).innerHTML = ms
      .map(
        (m, i) => `<div class="mission ${P.missions[i] ? "done" : ""} ${i === cur ? "cur" : ""}"><h3><span class="tick" aria-hidden="true">${P.missions[i] ? "✓" : i + 1}</span>${esc(m.t)}<span class="sr-only">${P.missions[i] ? " (tamamlandı)" : ""}</span></h3><p>${md(m.d)}</p>${
          P.missions[i] ? "" : `<details><summary>İpucu</summary>${md(m.hint)}</details>`
        }</div>`,
      )
      .join("")
  }
  if (!S.lines.length) S.lines.push(C("dim", "Ubuntu 24.04 LTS · sandbox. Yazmağa başla: ls, pwd, help…") + "\n")
  drawPrompt()
  render()
  drawMissions()

  const run = (line) => {
    S.lines.push(toHtmlSafePrompt(prompt()) + line + "\n")
    if (line.trim()) S.hist.push(line)
    hIdx = -1
    let r
    try {
      r = execLine(line)
    } catch (e) {
      r = { out: C("err", e.message) + "\n" }
    }
    if (r.clear) S.lines = []
    if (r.out) S.lines.push(r.out)
    if (S.lines.length > 400) S.lines = S.lines.slice(-400)
    let newly = 0
    D.missions.forEach((m, i) => {
      if (!P.missions[i] && checkMission(m, line)) {
        P.missions[i] = true
        newly++
        S.lines.push(C("ok", `✓ Tapşırıq tamamlandı: ${m.t}`) + "\n")
      }
    })
    if (newly) {
      saveProgress()
      drawMissions()
    }
    drawPrompt()
    render()
  }
  const toHtmlSafePrompt = (p) => (S.user === "root" ? C("err", p) : C("ok", p.split(":")[0]) + ":" + C("dir", p.slice(p.indexOf(":") + 1, -2)) + p.slice(-2))

  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault()
      run(inp.value)
      inp.value = ""
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!S.hist.length) return
      e.preventDefault()
      if (hIdx === -1) hIdx = S.hist.length
      hIdx = Math.max(0, Math.min(S.hist.length, hIdx + (e.key === "ArrowUp" ? -1 : 1)))
      inp.value = S.hist[hIdx] ?? ""
    } else if (e.key === "Tab") {
      e.preventDefault()
      const v = inp.value
      const m = v.match(/(\S*)$/)
      const word = m[1]
      const idx = word.lastIndexOf("/")
      const dirP = idx >= 0 ? word.slice(0, idx) || "/" : "."
      const pre = word.slice(idx + 1)
      const isCmd = !v.trim().includes(" ")
      let cands = []
      if (isCmd) cands = Object.keys(CMD).filter((k) => k.startsWith(pre))
      else {
        try {
          const d = lookup(dirP.startsWith("~") ? USERS[S.user].home + dirP.slice(1) : dirP)
          if (d && d.t === "d" && can(d, 4)) cands = Object.keys(d.kids).filter((k) => k.startsWith(pre) && (pre.startsWith(".") || !k.startsWith("."))).map((k) => k + (d.kids[k].t === "d" ? "/" : ""))
        } catch {}
      }
      if (cands.length === 1) inp.value = v.slice(0, v.length - pre.length) + cands[0] + (isCmd ? " " : "")
      else if (cands.length > 1) {
        let common = cands[0]
        cands.forEach((c) => {
          while (!c.startsWith(common)) common = common.slice(0, -1)
        })
        if (common.length > pre.length) inp.value = v.slice(0, v.length - pre.length) + common
        else {
          S.lines.push(toHtmlSafePrompt(prompt()) + v + "\n" + cands.join("  ") + "\n")
          render()
        }
      }
    } else if (e.key.toLowerCase() === "l" && e.ctrlKey) {
      e.preventDefault()
      S.lines = []
      render()
    } else if (e.key.toLowerCase() === "c" && e.ctrlKey && !window.getSelection().toString()) {
      e.preventDefault()
      S.lines.push(toHtmlSafePrompt(prompt()) + inp.value + "^C\n")
      inp.value = ""
      render()
    }
  })
  term.addEventListener("click", () => {
    if (!window.getSelection().toString()) inp.focus()
  })
  $("#tReset", main).addEventListener("click", () => {
    freshState()
    S.lines.push(C("dim", "Fayl sistemi sıfırlandı.") + "\n")
    drawPrompt()
    render()
    inp.focus()
  })
  setTimeout(() => inp.focus({ preventScroll: true }), 50)
}

// testlər üçün (Node-da)
export const _test = { freshState, execLine: (l) => strip(execLine(l).out), state: () => S }
