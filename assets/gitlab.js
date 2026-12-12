// Git laboratoriyası: brauzerdə simulyasiya olunan git + canlı commit qrafı
import { $, $$, esc, md, D, progress, saveProgress, toast } from "./core.js?v=04105817"

let G = null
const hex = () => {
  let s
  do s = Math.random().toString(16).slice(2, 9).padEnd(7, "0")
  while (G && G.commits[s])
  return s
}
function fresh() {
  G = {
    commits: {},
    n: 0,
    lanes: { main: 0 },
    laneN: 1,
    branches: {},
    head: { ref: "main" },
    tags: {},
    wd: {},
    index: {},
    known: new Set(),
    remote: { branches: {}, tags: {}, known: new Set() },
    tracking: {},
    upstream: {},
    stash: [],
    merging: null,
    reflog: [],
    flags: {},
    lines: [],
  }
  const c0 = mk(["a"], [], "ilk commit: layihə strukturu", { "README.md": "# Layihə\n", "app.py": "print('salam')\n" }, "main", "sən")
  G.branches.main = c0
  G.wd = { ...G.commits[c0].files }
  G.index = { ...G.commits[c0].files }
  G.remote.branches.main = c0
  G.remote.known.add(c0)
  G.tracking["origin/main"] = c0
  G.upstream.main = "origin/main"
  G.reflog.push(`${c0} HEAD@{0}: commit (initial): ilk commit`)
}
function mk(_, parents, msg, files, laneKey, by = "sən") {
  const id = hex()
  if (G.lanes[laneKey] === undefined) G.lanes[laneKey] = G.laneN++
  G.commits[id] = { id, parents, msg, files: { ...files }, lane: G.lanes[laneKey], order: G.n++, by }
  if (by !== "yoldaş") G.known.add(id)
  return id
}

// ---------- köməkçilər ----------
const headId = () => (G.head.ref ? G.branches[G.head.ref] : G.head.detached)
const headFiles = () => G.commits[headId()].files
const short = (id) => id.slice(0, 7)
function ancestors(id) {
  const s = new Set()
  const st = [id]
  while (st.length) {
    const x = st.pop()
    if (!x || s.has(x)) continue
    s.add(x)
    st.push(...G.commits[x].parents)
  }
  return s
}
const isAnc = (a, b) => ancestors(b).has(a)
function mergeBase(a, b) {
  const A = ancestors(a)
  let best = null
  ancestors(b).forEach((x) => {
    if (A.has(x) && (!best || G.commits[x].order > G.commits[best].order)) best = x
  })
  return best
}
const E = (m) => {
  const e = new Error(m)
  e.git = true
  return e
}
function resolve(ref) {
  if (!ref) return null
  const m = ref.match(/^(.*?)(?:~(\d*)|(\^+))$/)
  if (m) {
    let id = resolve(m[1])
    let k = m[3] ? m[3].length : m[2] === "" ? 1 : +m[2]
    while (id && k--) id = G.commits[id].parents[0]
    if (!id) throw E(`fatal: ambiguous argument '${ref}': unknown revision`)
    return id
  }
  if (ref === "HEAD" || ref === "@") return headId()
  if (G.branches[ref]) return G.branches[ref]
  if (G.tracking[ref]) return G.tracking[ref]
  if (G.tags[ref]) return G.tags[ref].id
  if (/^[0-9a-f]{4,}$/.test(ref)) {
    const hits = Object.keys(G.commits).filter((k) => k.startsWith(ref) && G.known.has(k))
    if (hits.length === 1) return hits[0]
  }
  return null
}
const need = (c, m) => {
  if (!c) throw E(m)
}
function changed(a, b) {
  const ks = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...ks].filter((k) => a[k] !== b[k])
}
const dirtyFiles = () => [...new Set([...changed(G.wd, G.index), ...changed(G.index, headFiles())])]
function logRef(msg) {
  G.reflog.unshift(`${short(headId())} HEAD@{0}: ${msg}`)
  G.reflog = G.reflog.map((l, i) => l.replace(/HEAD@\{\d+\}/, `HEAD@{${i}}`))
}
function moveHead(id) {
  if (G.head.ref) G.branches[G.head.ref] = id
  else G.head.detached = id
}
function laneKey() {
  return G.head.ref || "detached@" + G.head.detached
}
function commitNow(msg, extraParent) {
  const parents = [headId()]
  if (extraParent) parents.push(extraParent)
  const id = mk(null, parents, msg, G.index, G.head.ref || "detached", "sən")
  if (!G.head.ref) G.commits[id].detached = true
  moveHead(id)
  logRef(`commit${extraParent ? " (merge)" : ""}: ${msg}`)
  return id
}
const done = (k) => {
  const P = progress()
  P.git = P.git || {}
  if (!P.git[k]) {
    P.git[k] = true
    saveProgress()
    const t = D.gitTasks.find((x) => x.id === k)
    G.lines.push({ c: "ok", t: `✓ Tapşırıq tamamlandı: ${t?.t || k}` })
  }
}
function merge3(base, ours, theirs, label) {
  const files = {}
  const conflicts = []
  const ks = new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)])
  ks.forEach((k) => {
    const b = base[k]
    const o = ours[k]
    const t = theirs[k]
    if (o === t) files[k] = o
    else if (o === b) files[k] = t
    else if (t === b) files[k] = o
    else {
      conflicts.push(k)
      files[k] = `<<<<<<< HEAD\n${o ?? ""}=======\n${t ?? ""}>>>>>>> ${label}\n`
    }
    if (files[k] === undefined) delete files[k]
  })
  return { files, conflicts }
}

// ---------- git əmrləri ----------
function git(args) {
  const sub = args[0]
  const rest = args.slice(1)
  const has = (f) => rest.includes(f)
  const pos = rest.filter((a) => !a.startsWith("-"))
  const opt = (f) => {
    const i = rest.indexOf(f)
    return i >= 0 ? rest[i + 1] : undefined
  }
  switch (sub) {
    case undefined:
    case "help":
      return "İşləyən əmrlər: status add commit log diff show restore reset revert branch switch checkout merge rebase cherry-pick stash tag remote fetch pull push reflog\nShell: echo \"mətn\" >> fayl, echo \"mətn\" > fayl, cat fayl, touch fayl, ls, clear"
    case "init":
      return "Reinitialized existing Git repository in /home/student/layihe/.git/"
    case "clone":
      return "Bu laboratoriyada repo artıq klonlanıb: origin = https://github.com/sen/layihe.git"
    case "config":
      return ""
    case "remote":
      return has("-v") ? "origin\thttps://github.com/sen/layihe.git (fetch)\norigin\thttps://github.com/sen/layihe.git (push)" : "origin"
    case "status": {
      const out = []
      if (G.head.ref) out.push(`On branch ${G.head.ref}`)
      else out.push(`HEAD detached at ${short(G.head.detached)}`)
      const up = G.head.ref && G.upstream[G.head.ref]
      if (up && G.tracking[up]) {
        const L = ancestors(headId())
        const R = ancestors(G.tracking[up])
        const ahead = [...L].filter((x) => !R.has(x)).length
        const behind = [...R].filter((x) => !L.has(x)).length
        if (ahead && behind) out.push(`Your branch and '${up}' have diverged,\nand have ${ahead} and ${behind} different commits each, respectively.`)
        else if (ahead) out.push(`Your branch is ahead of '${up}' by ${ahead} commit${ahead > 1 ? "s" : ""}.\n  (use "git push" to publish your local commits)`)
        else if (behind) out.push(`Your branch is behind '${up}' by ${behind} commit${behind > 1 ? "s" : ""}, and can be fast-forwarded.\n  (use "git pull" to update your local branch)`)
        else out.push(`Your branch is up to date with '${up}'.`)
      }
      if (G.merging) {
        out.push("\nYou have unmerged paths.\n  (fix conflicts and run \"git commit\")\n  (use \"git merge --abort\" to abort the merge)")
        const un = G.merging.conflicts.filter((f) => !G.merging.resolved.includes(f))
        if (un.length) out.push("\nUnmerged paths:\n  (use \"git add <file>...\" to mark resolution)\n" + un.map((f) => `\tboth modified:   ${f}`).join("\n"))
      }
      const H = headFiles()
      const staged = changed(G.index, H).filter((f) => !(G.merging && G.merging.conflicts.includes(f) && !G.merging.resolved.includes(f)))
      const tracked = Object.keys(G.index)
      const unstaged = tracked.filter((f) => G.wd[f] !== G.index[f] && !(G.merging && G.merging.conflicts.includes(f) && !G.merging.resolved.includes(f)))
      const untracked = Object.keys(G.wd).filter((f) => !(f in G.index))
      if (staged.length) out.push("\nChanges to be committed:\n" + staged.map((f) => `\t${f in H ? (f in G.index ? "modified" : "deleted") : "new file"}:   ${f}`).join("\n"))
      if (unstaged.length) out.push("\nChanges not staged for commit:\n  (use \"git add <file>...\" to update what will be committed)\n" + unstaged.map((f) => `\tmodified:   ${f}`).join("\n"))
      if (untracked.length) out.push("\nUntracked files:\n" + untracked.map((f) => `\t${f}`).join("\n"))
      if (!staged.length && !unstaged.length && !untracked.length && !G.merging) out.push("\nnothing to commit, working tree clean")
      return out.join("\n")
    }
    case "add": {
      need(pos.length, "Nothing specified, nothing added.")
      const files = pos.includes(".") || has("-A") || has("--all") ? Object.keys(G.wd) : pos
      for (const f of files) {
        need(f in G.wd, `fatal: pathspec '${f}' did not match any files`)
        G.index[f] = G.wd[f]
        if (G.merging?.conflicts.includes(f) && !G.merging.resolved.includes(f)) {
          G.merging.resolved.push(f)
          if (G.wd[f].includes("<<<<<<<")) G.lines.push({ c: "err", t: `⚠ ${f} hələ də <<<<<<< işarələri saxlayır. Real layihədə kod sınar: əvvəl faylı düzəlt (məs. echo "son versiya" > ${f}).` })
        }
      }
      return ""
    }
    case "rm":
      return "Laboratoriyada git rm simulyasiya olunmur. Xatırla: adi forması faylı həm diskdən, həm indeksdən götürür; --cached ilə fayl diskdə qalır, sadəcə izlənmir."
    case "commit": {
      if (has("-a") || has("-am") || rest.some((a) => /^-a\w*m$/.test(a))) Object.keys(G.index).forEach((f) => f in G.wd && (G.index[f] = G.wd[f]))
      const mi = rest.findIndex((a) => a === "-m" || /^-\w*m$/.test(a))
      const msg = mi >= 0 ? rest[mi + 1] : undefined
      if (G.merging) {
        const un = G.merging.conflicts.filter((f) => !G.merging.resolved.includes(f))
        need(!un.length, `error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use 'git add <file>'\nfatal: Exiting because of an unresolved conflict.`)
        const theirs = G.merging.theirs
        const label = G.merging.label
        const hadConf = G.merging.conflicts.length > 0
        G.merging = null
        const id = commitNow(msg || `Merge branch '${label}'`, theirs)
        if (hadConf) done("conflict")
        done("threeway")
        return `[${G.head.ref || "detached HEAD"} ${short(id)}] ${msg || `Merge branch '${label}'`}`
      }
      need(msg !== undefined, "Sandbox-da redaktor açılmır: git commit -m \"mesaj\" yaz.")
      if (has("--amend")) {
        const old = headId()
        const oc = G.commits[old]
        const id = mk(null, oc.parents, msg, G.index, G.head.ref || "detached", "sən")
        moveHead(id)
        logRef(`commit (amend): ${msg}`)
        return `[${G.head.ref || "detached HEAD"} ${short(id)}] ${msg}\n(köhnə ${short(old)} əvəz olundu: hash dəyişdi, commit sayı artmadı)`
      }
      const ch = changed(G.index, headFiles())
      need(ch.length, Object.keys(G.wd).some((f) => G.wd[f] !== G.index[f]) ? 'no changes added to commit (use "git add" and/or "git commit -a")' : "nothing to commit, working tree clean")
      const id = commitNow(msg)
      if (!G.commits[id].detached) done("commit")
      return `[${G.head.ref || "detached HEAD"} ${short(id)}] ${msg}\n ${ch.length} file${ch.length > 1 ? "s" : ""} changed`
    }
    case "log": {
      const all = has("--all")
      const start = all ? [...Object.values(G.branches), ...Object.values(G.tracking).filter((x) => G.known.has(x)), headId()] : [pos[0] ? resolve(pos[0]) : headId()]
      const set = new Set()
      start.forEach((s) => s && ancestors(s).forEach((x) => G.known.has(x) && set.add(x)))
      const list = [...set].sort((a, b) => G.commits[b].order - G.commits[a].order)
      const n = rest.find((a) => /^-\d+$/.test(a))
      const shown = n ? list.slice(0, +n.slice(1)) : list
      return shown
        .map((id) => {
          const refs = decorations(id)
          const c = G.commits[id]
          const dec = refs.length ? ` (${refs.join(", ")})` : ""
          if (has("--oneline")) return `${has("--graph") ? (c.parents.length > 1 ? "*   " : "* ") : ""}${short(id)}${dec} ${c.msg}`
          return `commit ${id}${dec}${c.parents.length > 1 ? `\nMerge: ${c.parents.map(short).join(" ")}` : ""}\nAuthor: ${c.by === "yoldaş" ? "Yoldaş <yoldas@example.com>" : "Sən <sen@example.com>"}\n\n    ${c.msg}\n`
        })
        .join("\n")
    }
    case "show": {
      const id = resolve(pos[0] || "HEAD")
      need(id, `fatal: ambiguous argument '${pos[0]}': unknown revision`)
      const c = G.commits[id]
      const p = c.parents[0] ? G.commits[c.parents[0]].files : {}
      const ch = changed(p, c.files)
      return `commit ${id}\n\n    ${c.msg}\n\n` + ch.map((f) => `--- a/${f}\n+++ b/${f}\n${diffText(p[f] || "", c.files[f] || "")}`).join("\n")
    }
    case "diff": {
      const staged = has("--staged") || has("--cached")
      const a = staged ? headFiles() : pos[0] ? G.commits[resolve(pos[0])]?.files : G.index
      const b = staged ? G.index : pos[1] ? G.commits[resolve(pos[1])]?.files : pos[0] ? G.wd : G.wd
      need(a && b, "fatal: bad revision")
      const ch = changed(a, b).filter((f) => staged || pos[0] || f in G.index)
      return ch.map((f) => `diff --git a/${f} b/${f}\n--- a/${f}\n+++ b/${f}\n${diffText(a[f] || "", b[f] || "")}`).join("\n")
    }
    case "restore": {
      need(pos.length, "fatal: you must specify path(s) to restore")
      for (const f of pos) {
        if (has("--staged")) {
          if (f in headFiles()) G.index[f] = headFiles()[f]
          else delete G.index[f]
        } else {
          need(f in G.index, `error: pathspec '${f}' did not match any file(s) known to git`)
          G.wd[f] = G.index[f]
        }
      }
      return ""
    }
    case "reset": {
      const mode = has("--hard") ? "hard" : has("--soft") ? "soft" : "mixed"
      const id = resolve(pos[0] || "HEAD")
      need(id, `fatal: ambiguous argument '${pos[0]}': unknown revision`)
      moveHead(id)
      const F = G.commits[id].files
      if (mode !== "soft") G.index = { ...F }
      if (mode === "hard") G.wd = { ...F }
      G.merging = null
      logRef(`reset: moving to ${pos[0] || "HEAD"}`)
      return mode === "hard" ? `HEAD is now at ${short(id)} ${G.commits[id].msg}` : mode === "mixed" ? "Unstaged changes after reset:\n" + changed(G.wd, G.index).map((f) => `M\t${f}`).join("\n") : ""
    }
    case "revert": {
      need(!dirtyFiles().length, "error: your local changes would be overwritten by revert.\nhint: commit your changes or stash them to proceed.")
      const id = resolve(pos[0] || "HEAD")
      need(id, "fatal: bad revision")
      const c = G.commits[id]
      need(c.parents.length === 1, "error: commit is a merge but no -m option was given.")
      const P = G.commits[c.parents[0]].files
      const cur = { ...headFiles() }
      for (const f of changed(P, c.files)) {
        need(cur[f] === c.files[f], `error: could not revert ${short(id)}... (konflikt; sandbox-da sadələşdirilib)`)
        if (P[f] === undefined) delete cur[f]
        else cur[f] = P[f]
      }
      G.index = { ...cur }
      G.wd = { ...cur }
      const nid = commitNow(`Revert "${c.msg}"`)
      done("revert")
      return `[${G.head.ref || "detached HEAD"} ${short(nid)}] Revert "${c.msg}"`
    }
    case "branch": {
      if (has("-d") || has("-D")) {
        const b = pos[0]
        need(G.branches[b], `error: branch '${b}' not found.`)
        need(b !== G.head.ref, `error: Cannot delete branch '${b}' checked out at '/home/student/layihe'`)
        need(has("-D") || isAnc(G.branches[b], headId()), `error: The branch '${b}' is not fully merged.\nIf you are sure you want to delete it, run 'git branch -D ${b}'.`)
        const id = G.branches[b]
        delete G.branches[b]
        return `Deleted branch ${b} (was ${short(id)}).`
      }
      if (has("-m")) {
        const [a, b] = pos.length === 2 ? pos : [G.head.ref, pos[0]]
        need(G.branches[a], `error: refname refs/heads/${a} not found`)
        G.branches[b] = G.branches[a]
        delete G.branches[a]
        G.lanes[b] = G.lanes[a]
        if (G.head.ref === a) G.head.ref = b
        return ""
      }
      if (pos[0]) {
        need(!G.branches[pos[0]], `fatal: a branch named '${pos[0]}' already exists`)
        need(/^[\w./-]+$/.test(pos[0]), `fatal: '${pos[0]}' is not a valid branch name`)
        G.branches[pos[0]] = pos[1] ? resolve(pos[1]) : headId()
        if (!G.head.ref && G.lanes[pos[0]] === undefined && G.lanes.detached !== undefined) G.lanes[pos[0]] = G.lanes.detached
        if (!G.head.ref && G.commits[headId()].detached) done("detached")
        return ""
      }
      const ls = Object.keys(G.branches)
        .sort()
        .map((b) => `${b === G.head.ref ? "* " : "  "}${b}${has("-v") ? " " + short(G.branches[b]) + " " + G.commits[G.branches[b]].msg : ""}`)
      if (!G.head.ref) ls.unshift(`* (HEAD detached at ${short(G.head.detached)})`)
      if (has("-a")) Object.keys(G.tracking).forEach((r) => ls.push(`  remotes/${r}`))
      return ls.join("\n")
    }
    case "switch":
    case "checkout": {
      let target = pos[0]
      const create = sub === "switch" ? opt("-c") || opt("-C") : opt("-b")
      if (sub === "checkout" && rest[0] === "--") return git(["restore", ...rest.slice(1)])
      if (create) {
        need(!G.branches[create], `fatal: a branch named '${create}' already exists`)
        const startId = pos[1] ? resolve(pos[1]) : headId()
        need(startId, "fatal: invalid reference")
        const wasDetached = !G.head.ref && G.commits[headId()].detached
        G.branches[create] = startId
        if (G.lanes[create] === undefined && !G.head.ref && G.lanes.detached !== undefined) G.lanes[create] = G.lanes.detached
        checkoutTo(startId, create)
        if (wasDetached) done("detached")
        return `Switched to a new branch '${create}'`
      }
      if (target === "-") {
        const prev = G.prevRef
        need(prev, "fatal: no previous branch")
        target = prev
      }
      need(target, "fatal: missing branch or commit argument")
      if (G.branches[target]) {
        if (target === G.head.ref) return `Already on '${target}'`
        checkoutTo(G.branches[target], target)
        return `Switched to branch '${target}'`
      }
      // origin/feature → avtomatik yerli branch
      if (G.tracking["origin/" + target]) {
        G.branches[target] = G.tracking["origin/" + target]
        G.upstream[target] = "origin/" + target
        checkoutTo(G.branches[target], target)
        return `branch '${target}' set up to track 'origin/${target}'.\nSwitched to a new branch '${target}'`
      }
      const id = resolve(target)
      need(id, sub === "switch" ? `fatal: invalid reference: ${target}` : `error: pathspec '${target}' did not match any file(s) known to git`)
      need(sub === "checkout" || has("--detach"), `fatal: a branch is expected, got commit '${target}'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.`)
      checkoutTo(id, null)
      return `Note: switching to '${target}'.\n\nYou are in 'detached HEAD' state. You can look around, make experimental\nchanges and commit them, and you can discard any commits you make in this\nstate without impacting any branches by switching back to a branch.\n\nIf you want to create a new branch to retain commits you create, you may\ndo so (now or later) by using -c with the switch command. Example:\n\n  git switch -c <new-branch-name>\n\nHEAD is now at ${short(id)} ${G.commits[id].msg}`
    }
    case "merge": {
      if (has("--abort")) {
        need(G.merging, "fatal: There is no merge to abort (MERGE_HEAD missing).")
        G.merging = null
        G.index = { ...headFiles() }
        G.wd = { ...headFiles() }
        return ""
      }
      need(!G.merging, "error: Merging is not possible because you have unmerged files.")
      need(pos[0], "fatal: No remote for the current branch.")
      const theirs = resolve(pos[0])
      need(theirs, `merge: ${pos[0]} - not something we can merge`)
      return doMerge(theirs, pos[0], has("--no-ff"), "merge")
    }
    case "rebase": {
      need(!dirtyFiles().length, "error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.")
      need(G.head.ref, "fatal: rebase detached HEAD sandbox-da dəstəklənmir")
      const onto = resolve(pos[0])
      need(onto, `fatal: invalid upstream '${pos[0]}'`)
      const base = mergeBase(headId(), onto)
      if (isAnc(headId(), onto)) {
        G.branches[G.head.ref] = onto
        G.index = { ...G.commits[onto].files }
        G.wd = { ...G.index }
        return `Successfully rebased and updated refs/heads/${G.head.ref}. (fast-forward)`
      }
      const mine = [...ancestors(headId())].filter((x) => !ancestors(base).has(x)).sort((a, b) => G.commits[a].order - G.commits[b].order)
      let tip = onto
      const out = []
      for (const id of mine) {
        const c = G.commits[id]
        if (c.parents.length > 1) continue
        const { files, conflicts } = merge3(G.commits[c.parents[0]].files, G.commits[tip].files, c.files, short(id))
        need(!conflicts.length, `CONFLICT: ${conflicts.join(", ")}\nSandbox-da rebase konflikti sadələşdirilib: əvəzinə merge istifadə et.`)
        const nid = mk(null, [tip], c.msg, files, G.head.ref, "sən")
        G.commits[nid].rebasedFrom = id
        out.push(`${short(id)} → ${short(nid)} ${c.msg}`)
        tip = nid
      }
      G.branches[G.head.ref] = tip
      G.index = { ...G.commits[tip].files }
      G.wd = { ...G.index }
      logRef(`rebase (finish): returning to refs/heads/${G.head.ref}`)
      return `Successfully rebased and updated refs/heads/${G.head.ref}.\nYeni hash-lər:\n${out.join("\n")}`
    }
    case "cherry-pick": {
      need(!dirtyFiles().length, "error: your local changes would be overwritten by cherry-pick.")
      const id = resolve(pos[0])
      need(id, "fatal: bad revision")
      const c = G.commits[id]
      const { files, conflicts } = merge3(G.commits[c.parents[0]].files, headFiles(), c.files, short(id))
      need(!conflicts.length, `error: could not apply ${short(id)}... ${c.msg}\n(konflikt: sandbox-da sadələşdirilib, git cherry-pick --abort)`)
      G.index = { ...files }
      G.wd = { ...files }
      const nid = commitNow(c.msg)
      return `[${G.head.ref || "detached HEAD"} ${short(nid)}] ${c.msg}\n(${short(id)} köçürüldü, yeni hash: ${short(nid)})`
    }
    case "stash": {
      const a = pos[0] || "push"
      if (a === "push" || a === "save") {
        const d = dirtyFiles().filter((f) => f in G.index || f in headFiles())
        need(d.length, "No local changes to save")
        G.stash.unshift({ wd: { ...G.wd }, index: { ...G.index }, on: G.head.ref || short(headId()) })
        const untracked = Object.keys(G.wd).filter((f) => !(f in G.index))
        G.index = { ...headFiles() }
        G.wd = { ...headFiles() }
        untracked.forEach((f) => (G.wd[f] = G.stash[0].wd[f]))
        return `Saved working directory and index state WIP on ${G.stash[0].on}: ${short(headId())} ${G.commits[headId()].msg}`
      }
      if (a === "list") return G.stash.map((s, i) => `stash@{${i}}: WIP on ${s.on}`).join("\n")
      if (a === "pop" || a === "apply") {
        const i = pos[1] ? +(pos[1].match(/\d+/) || [0])[0] : 0
        const s = G.stash[i]
        need(s, "No stash entries found.")
        need(!dirtyFiles().filter((f) => f in G.index).length, "error: Your local changes would be overwritten. Please commit or stash them.")
        Object.keys(s.wd).forEach((f) => (G.wd[f] = s.wd[f]))
        Object.keys(s.index).forEach((f) => (G.index[f] = s.index[f]))
        if (a === "pop") G.stash.splice(i, 1)
        return (a === "pop" ? `Dropped refs/stash@{${i}}\n` : "") + git(["status"])
      }
      if (a === "drop") {
        need(G.stash.length, "No stash entries found.")
        G.stash.shift()
        return "Dropped refs/stash@{0}"
      }
      if (a === "clear") {
        G.stash = []
        return ""
      }
      throw E(`error: unknown subcommand: ${a}`)
    }
    case "tag": {
      if (has("-d")) {
        need(G.tags[pos[0]], `error: tag '${pos[0]}' not found.`)
        delete G.tags[pos[0]]
        return `Deleted tag '${pos[0]}'`
      }
      const annotated = has("-a")
      const msg = opt("-m")
      const name = rest.find((a, i) => !a.startsWith("-") && rest[i - 1] !== "-m")
      if (!name) return Object.keys(G.tags).sort().join("\n")
      need(!G.tags[name], `fatal: tag '${name}' already exists`)
      need(!annotated || msg !== undefined, "Sandbox-da redaktor açılmır: git tag -a v1.0.0 -m \"mesaj\"")
      const target = rest.filter((a, i) => !a.startsWith("-") && rest[i - 1] !== "-m")[1]
      G.tags[name] = { id: target ? resolve(target) : headId(), annotated, msg }
      return ""
    }
    case "fetch":
      return fetchAll()
    case "pull": {
      const f = fetchAll()
      need(G.head.ref, "You are not currently on a branch.")
      const up = G.upstream[G.head.ref] || (pos[1] ? "origin/" + pos[1] : null)
      need(up && G.tracking[up], `There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\n\n    git pull origin ${G.head.ref}`)
      const m = has("--rebase") ? git(["rebase", up]) : doMerge(G.tracking[up], up, false, "pull")
      return (f ? f + "\n" : "") + m
    }
    case "push":
      return push(rest)
    case "reflog":
      return G.reflog.slice(0, 15).join("\n")
    default:
      throw E(`git: '${sub}' is not a git command. See 'git help'.`)
  }
}

function diffText(a, b) {
  const A = a.split("\n").filter(Boolean)
  const B = b.split("\n").filter(Boolean)
  const out = [`@@ -1,${A.length} +1,${B.length} @@`]
  A.forEach((l) => !B.includes(l) && out.push("-" + l))
  B.forEach((l) => (A.includes(l) ? out.push(" " + l) : out.push("+" + l)))
  return out.join("\n")
}

function checkoutTo(id, branch) {
  const H = headFiles()
  const T = G.commits[id].files
  const dirty = dirtyFiles()
  const clash = dirty.filter((f) => H[f] !== T[f] && (f in H || f in T))
  need(!clash.length, `error: Your local changes to the following files would be overwritten by checkout:\n\t${clash.join("\n\t")}\nPlease commit your changes or stash them before you switch branches.\nAborting`)
  const nw = { ...T }
  const ni = { ...T }
  dirty.forEach((f) => {
    if (f in G.wd) nw[f] = G.wd[f]
    if (f in G.index) ni[f] = G.index[f]
    else if (!(f in T)) delete ni[f]
  })
  G.prevRef = G.head.ref || G.head.detached
  G.wd = nw
  G.index = ni
  G.head = branch ? { ref: branch } : { ref: null, detached: id }
  logRef(`checkout: moving to ${branch || short(id)}`)
}

function doMerge(theirs, label, noff, via) {
  const ours = headId()
  if (isAnc(theirs, ours)) return "Already up to date."
  need(!dirtyFiles().filter((f) => f in G.index).length, "error: Your local changes to the following files would be overwritten by merge.\nPlease commit your changes or stash them before you merge.")
  if (isAnc(ours, theirs) && !noff) {
    moveHead(theirs)
    G.index = { ...G.commits[theirs].files }
    G.wd = { ...G.wd, ...G.index }
    Object.keys(G.wd).forEach((f) => !(f in G.index) && f in G.commits[ours].files && delete G.wd[f])
    logRef(`merge ${label}: Fast-forward`)
    if (via === "merge") done("ff")
    return `Updating ${short(ours)}..${short(theirs)}\nFast-forward\n ${changed(G.commits[ours].files, G.commits[theirs].files).join(", ")} | dəyişdi`
  }
  const base = mergeBase(ours, theirs)
  const { files, conflicts } = merge3(G.commits[base].files, G.commits[ours].files, G.commits[theirs].files, label)
  if (conflicts.length) {
    G.merging = { theirs, label, conflicts, resolved: [] }
    G.wd = { ...files }
    G.index = { ...G.commits[ours].files }
    Object.keys(files).forEach((f) => !conflicts.includes(f) && (G.index[f] = files[f]))
    return conflicts.map((f) => `Auto-merging ${f}\nCONFLICT (content): Merge conflict in ${f}`).join("\n") + `\nAutomatic merge failed; fix conflicts and then commit the result.\n(Sandbox: faylı gör: cat ${conflicts[0]} · düzəlt: echo "son versiya" > ${conflicts[0]} · sonra git add ${conflicts[0]} və git commit -m "...")`
  }
  G.index = { ...files }
  G.wd = { ...files }
  const id = commitNow(`Merge ${label.startsWith("origin/") ? "remote-tracking branch '" + label + "'" : "branch '" + label + "'"}`, theirs)
  done("threeway")
  return `Merge made by the 'ort' strategy.\n(yeni merge commit ${short(id)}: 2 valideyn)`
}

function fetchAll() {
  const out = []
  Object.entries(G.remote.branches).forEach(([b, id]) => {
    const old = G.tracking["origin/" + b]
    ancestors(id).forEach((x) => G.known.add(x))
    if (old !== id) out.push(`   ${old ? short(old) + ".." + short(id) : "[new branch]"}  ${b} -> origin/${b}`)
    G.tracking["origin/" + b] = id
  })
  Object.keys(G.tracking).forEach((r) => !G.remote.branches[r.slice(7)] && delete G.tracking[r])
  return out.length ? "From github.com:sen/layihe\n" + out.join("\n") : ""
}

function push(rest) {
  const pos = rest.filter((a) => !a.startsWith("-"))
  const force = rest.includes("--force") || rest.includes("-f")
  const lease = rest.includes("--force-with-lease")
  const u = rest.includes("-u") || rest.includes("--set-upstream")
  if (rest.includes("--delete")) {
    const b = pos[1]
    need(G.remote.branches[b], `error: unable to delete '${b}': remote ref does not exist`)
    delete G.remote.branches[b]
    delete G.tracking["origin/" + b]
    return `To github.com:sen/layihe.git\n - [deleted]         ${b}`
  }
  if (rest.includes("--tags")) {
    Object.entries(G.tags).forEach(([t, v]) => (G.remote.tags[t] = v))
    if (Object.values(G.tags).some((t) => t.annotated)) done("tag")
    return Object.keys(G.tags).map((t) => ` * [new tag]         ${t} -> ${t}`).join("\n") || "Everything up-to-date"
  }
  let branch
  if (pos.length >= 2) branch = pos[1]
  else {
    need(G.head.ref, "fatal: You are not currently on a branch.")
    branch = G.head.ref
    need(G.upstream[branch] || pos.length, `fatal: The current branch ${branch} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ${branch}\n`)
  }
  need(!pos[0] || pos[0] === "origin", `fatal: '${pos[0]}' does not appear to be a git repository`)
  if (G.tags[branch] && !G.branches[branch]) {
    G.remote.tags[branch] = G.tags[branch]
    if (G.tags[branch].annotated) done("tag")
    return `To github.com:sen/layihe.git\n * [new tag]         ${branch} -> ${branch}`
  }
  const local = G.branches[branch]
  need(local, `error: src refspec ${branch} does not match any`)
  const remoteTip = G.remote.branches[branch]
  if (remoteTip && !isAnc(remoteTip, local) && !force) {
    if (lease && G.tracking["origin/" + branch] === remoteTip) {
      // icazə
    } else {
      G.flags.rejected = branch
      return E_rejected(branch, lease)
    }
  }
  ancestors(local).forEach((x) => G.remote.known.add(x))
  G.remote.branches[branch] = local
  G.tracking["origin/" + branch] = local
  if (u) G.upstream[branch] = "origin/" + branch
  if (G.flags.rejected === branch && !force) {
    G.flags.rejected = null
    done("rejected")
  }
  return `To github.com:sen/layihe.git\n   ${remoteTip ? short(remoteTip) + ".." + short(local) : " * [new branch]     "}  ${branch} -> ${branch}${u ? `\nbranch '${branch}' set up to track 'origin/${branch}'.` : ""}`
}
function E_rejected(b, lease) {
  throw E(`To github.com:sen/layihe.git\n ! [rejected]        ${b} -> ${b} (${lease ? "stale info" : "fetch first"})\nerror: failed to push some refs to 'github.com:sen/layihe.git'\nhint: Updates were rejected because the remote contains work that you do\nhint: not have locally. Integrate the remote changes (e.g. 'git pull ...')\nhint: before pushing again.`)
}

function decorations(id) {
  const r = []
  if (headId() === id) r.push(G.head.ref ? `HEAD -> ${G.head.ref}` : "HEAD")
  Object.entries(G.branches).forEach(([b, x]) => x === id && b !== G.head.ref && r.push(b))
  Object.entries(G.tracking).forEach(([b, x]) => x === id && r.push(b))
  Object.entries(G.tags).forEach(([t, v]) => v.id === id && r.push("tag: " + t))
  return r
}

function teammatePush() {
  const tip = G.remote.branches.main
  const files = { ...G.commits[tip].files }
  files["docs.md"] = (files["docs.md"] || "# Sənəd\n") + "yoldaşın əlavəsi\n"
  const id = mk(null, [tip], "docs: yoldaş sənəd əlavə etdi", files, "origin", "yoldaş")
  G.remote.branches.main = id
  G.remote.known.add(id)
  return id
}

// ---------- hazır ssenarilər ----------
const PRESETS = {
  conflict() {
    fresh()
    run1(`git switch -c feature`)
    run1(`echo "# Layihə: feature versiyası" > README.md`)
    run1(`git commit -am "docs: README feature-də dəyişdi"`)
    run1(`git switch main`)
    run1(`echo "# Layihə: main versiyası" > README.md`)
    run1(`git commit -am "docs: README main-də dəyişdi"`)
    G.lines = [{ c: "dim", t: "Hazırdır: main və feature eyni README.md sətrini fərqli dəyişib. İndi: git merge feature" }]
  },
  threeway() {
    fresh()
    run1(`git switch -c feature`)
    run1(`echo "def login(): pass" >> app.py`)
    run1(`git commit -am "feat: login"`)
    run1(`git switch main`)
    run1(`echo "Quraşdırma: pip install" >> README.md`)
    run1(`git commit -am "docs: quraşdırma"`)
    G.lines = [{ c: "dim", t: "Hazırdır: main və feature fərqli faylları dəyişib. İndi: git merge feature" }]
  },
  detached() {
    fresh()
    run1(`echo "v2" >> app.py`)
    run1(`git commit -am "feat: v2"`)
    run1(`echo "v3" >> app.py`)
    run1(`git commit -am "feat: v3"`)
    G.lines = [{ c: "dim", t: `Hazırdır: 3 commit var. İndi ilk commit-ə get: git checkout ${short(Object.values(G.commits).sort((a, b) => a.order - b.order)[0].id)}` }]
  },
  rejected() {
    fresh()
    teammatePush()
    run1(`echo "print('mənim dəyişikliyim')" >> app.py`)
    run1(`git commit -am "feat: mənim dəyişikliyim"`)
    G.lines = [{ c: "dim", t: "Hazırdır: yoldaşın remote-a push etdi, səndə isə yeni commit var. İndi: git push" }]
  },
}
function run1(line) {
  try {
    exec(line)
  } catch {}
}

// ---------- shell ----------
function tokens(line) {
  const out = []
  const re = /"((?:[^"\\]|\\.)*)"|'([^']*)'|(&&|>>|>|;)|(\S+)/g
  let m
  while ((m = re.exec(line))) {
    if (m[3]) out.push({ op: m[3] })
    else out.push({ v: m[1] !== undefined ? m[1].replace(/\\"/g, '"') : m[2] !== undefined ? m[2] : m[4] })
  }
  return out
}
function exec(line) {
  const t = tokens(line)
  const groups = [[]]
  t.forEach((x) => (x.op === "&&" || x.op === ";" ? groups.push([]) : groups.at(-1).push(x)))
  const outs = []
  for (const g of groups) {
    if (!g.length) continue
    outs.push(execOne(g))
  }
  return outs.filter((x) => x !== "").join("\n")
}
function execOne(toks) {
  const words = toks.filter((x) => !x.op).map((x) => x.v)
  const cmd = words[0]
  if (cmd === "git") return git(words.slice(1))
  if (cmd === "echo") {
    const opi = toks.findIndex((x) => x.op === ">" || x.op === ">>")
    const text = toks.slice(1, opi < 0 ? undefined : opi).map((x) => x.v).join(" ").replace(/^-e /, "").replace(/\\n/g, "\n")
    if (opi < 0) return text
    const f = toks[opi + 1]?.v
    need(f, "bash: syntax error near unexpected token `newline'")
    need(!/[/\\]/.test(f), "Sandbox-da yalnız layihə qovluğundakı fayllar")
    G.wd[f] = toks[opi].op === ">>" ? (G.wd[f] || "") + text + "\n" : text + "\n"
    return ""
  }
  if (cmd === "cat") {
    need(words[1], "cat: fayl adı lazımdır")
    need(words[1] in G.wd, `cat: ${words[1]}: No such file or directory`)
    return G.wd[words[1]].replace(/\n$/, "")
  }
  if (cmd === "touch") {
    words.slice(1).forEach((f) => !(f in G.wd) && (G.wd[f] = ""))
    return ""
  }
  if (cmd === "ls") return Object.keys(G.wd).sort().join("  ")
  if (cmd === "rm") {
    words.slice(1).forEach((f) => delete G.wd[f])
    return ""
  }
  if (cmd === "clear") {
    G.lines = []
    return ""
  }
  if (cmd === "help") return git(["help"])
  if (cmd === "pwd") return "/home/student/layihe"
  throw E(`${cmd}: Git laboratoriyasında yoxdur (git, echo, cat, touch, ls, clear)`)
}

// ---------- qraf ----------
const LANE_COLORS = ["var(--G)", "var(--L6)", "var(--L4)", "var(--L5)", "var(--L2)", "var(--L1)", "var(--L3)"]
function graphSVG(fresh) {
  const ids = Object.values(G.commits)
    .filter((c) => G.known.has(c.id))
    .sort((a, b) => a.order - b.order)
  const pos = {}
  const usedLanes = [...new Set(ids.map((c) => c.lane))].sort((a, b) => a - b)
  const laneY = Object.fromEntries(usedLanes.map((l, i) => [l, 100 + i * 112]))
  ids.forEach((c, i) => (pos[c.id] = [60 + i * 96, laneY[c.lane]]))
  const W = Math.max(640, 60 + ids.length * 96 + 80)
  const H = 100 + (usedLanes.length - 1) * 112 + 70
  const col = (l) => LANE_COLORS[l % LANE_COLORS.length]
  let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Commit qrafı: ${ids.length} commit">`
  ids.forEach((c) =>
    c.parents.forEach((p) => {
      if (!pos[p]) return
      const [x1, y1] = pos[p]
      const [x2, y2] = pos[c.id]
      const d = y1 === y2 ? `M${x1} ${y1} L${x2} ${y2}` : `M${x1} ${y1} C ${x1 + 50} ${y1}, ${x2 - 50} ${y2}, ${x2} ${y2}`
      s += `<path class="edge" d="${d}" stroke="${col(y1 === y2 ? c.lane : G.commits[p].lane === c.lane ? c.lane : c.parents.indexOf(p) ? G.commits[p].lane : c.lane)}" opacity=".9"/>`
    }),
  )
  const head = headId()
  ids.forEach((c) => {
    const [x, y] = pos[c.id]
    const remoteOnly = !ancestors(head).has(c.id) && !Object.values(G.branches).some((b) => ancestors(b).has(c.id))
    s += `<g class="cm${c.id === head ? " head" : ""}${remoteOnly ? " remote-only" : ""}${fresh === c.id ? " new" : ""}"><circle cx="${x}" cy="${y}" r="15" stroke="${col(c.lane)}"/>${c.parents.length > 1 ? `<circle cx="${x}" cy="${y}" r="6" fill="${col(c.lane)}"/>` : ""}<text x="${x}" y="${y + 33}" text-anchor="middle">${short(c.id)}</text><text class="msg" x="${x}" y="${y + 49}" text-anchor="middle">${esc(c.msg.length > 16 ? c.msg.slice(0, 15) + "…" : c.msg)}</text><title>${esc(c.id + " " + c.msg + (c.by === "yoldaş" ? " (yoldaş)" : ""))}</title></g>`
    const refs = []
    if (c.id === head && !G.head.ref) refs.push(["HEAD", "headref"])
    Object.entries(G.branches).forEach(([b, x2]) => x2 === c.id && refs.push([(b === G.head.ref ? "HEAD → " : "") + b, b === G.head.ref ? "headref" : "branch", col(G.lanes[b] ?? 0)]))
    Object.entries(G.tracking).forEach(([b, x2]) => x2 === c.id && G.known.has(x2) && refs.push([b, "remote"]))
    Object.entries(G.tags).forEach(([t, v]) => v.id === c.id && refs.push([t + (G.remote.tags[t] ? " ☁" : ""), "tag"]))
    refs.forEach(([t, cls, fill], k) => {
      const w = t.length * 7.6 + 16
      const ry = y - 44 - k * 26
      s += `<g class="ref ${cls}"><rect x="${x - w / 2}" y="${ry}" width="${w}" height="22" ${cls === "branch" ? `fill="${fill}"` : ""}/><text x="${x}" y="${ry + 15}" text-anchor="middle">${esc(t)}</text></g>`
    })
  })
  s += `</svg>`
  return { s, W, H, pad: Math.max(0, ...ids.map((c) => 0)) }
}

// ---------- görünüş ----------
export function renderGitLab(main) {
  if (!G) fresh()
  const P = progress()
  P.git = P.git || {}
  main.innerHTML = `<div class="wrap">
    <header class="page-head"><h1>Git laboratoriyası</h1>
      <p>Əmr yaz, qraf dərhal dəyişir. Real git kimi cavab verir (sadələşdirilmiş). Dairə = commit, rəngli etiket = branch, qara = HEAD, qırıq xətt = origin/*, sarı = tag.</p></header>
    <div class="gl-layout">
      <div>
        <div class="gl-graph" id="glGraph"></div>
        <div class="gl-remote"><button type="button" class="btn small ghost" id="mate">Yoldaş push etdi (remote-a commit)</button><span class="note" id="remoteNote"></span></div>
        <div class="term gl-term" id="glTerm" role="log" aria-live="polite" aria-label="Git çıxışı"><pre class="out" id="glOut"></pre>
          <div class="line"><label for="glIn" class="ps1" id="glPs"></label><input id="glIn" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Git əmri yaz və Enter bas"></div></div>
        <div class="chips" style="margin-top:10px"><button type="button" class="btn small ghost" id="glReset">Sıfırla</button>
          <span style="color:var(--ink-3);font-size:.9rem;align-self:center">Fayl dəyişmək: <code>echo "mətn" >> app.py</code> · bax: <code>cat README.md</code></span></div>
      </div>
      <aside class="missions" aria-label="Tapşırıqlar"><h2 style="margin:0">Tapşırıqlar <small id="gCount" style="color:var(--ink-3);font-weight:400"></small></h2><div id="gList"></div></aside>
    </div></div>`
  const out = $("#glOut", main)
  const inp = $("#glIn", main)
  const term = $("#glTerm", main)
  let hist = []
  let hIdx = -1
  const ps = () => `student@dpe-vm:~/layihe (${G.head.ref || short(G.head.detached) + "…"}${G.merging ? "|MERGING" : ""})$ `
  const draw = (freshId) => {
    const g = graphSVG(freshId)
    const box = $("#glGraph", main)
    box.innerHTML = g.s
    box.classList.toggle("fresh", !!freshId)
    box.scrollLeft = box.scrollWidth
    const R = G.remote
    const rTip = R.branches.main
    const behind = [...ancestors(rTip)].filter((x) => !G.known.has(x)).length
    $("#remoteNote", main).innerHTML = `GitHub-da main: <code>${short(rTip)}</code>${behind ? ` · <b>sənin görmədiyin ${behind} commit var</b> (git fetch)` : ""}`
    out.innerHTML = G.lines.map((l) => `<span class="${l.c || ""}">${esc(l.t)}</span>\n`).join("")
    $("#glPs", main).textContent = ps()
    term.scrollTop = term.scrollHeight
    const done = D.gitTasks.filter((t) => P.git[t.id]).length
    $("#gCount", main).textContent = `${done}/${D.gitTasks.length}`
    const cur = D.gitTasks.findIndex((t) => !P.git[t.id])
    $("#gList", main).innerHTML = D.gitTasks
      .map(
        (t, i) => `<div class="mission ${P.git[t.id] ? "done" : ""} ${i === cur ? "cur" : ""}"><h3><span class="tick" aria-hidden="true">${P.git[t.id] ? "✓" : i + 1}</span>${esc(t.t)}</h3><p>${md(t.d)}</p><details><summary>İpucu</summary>${md(t.hint)}</details>${
          PRESETS[t.id] ? `<button type="button" class="btn small ghost" data-preset="${t.id}" style="margin-top:8px">Ssenarini hazırla</button>` : ""
        }</div>`,
      )
      .join("")
    $$("[data-preset]", main).forEach((b) =>
      b.addEventListener("click", () => {
        PRESETS[b.dataset.preset]()
        draw()
        inp.focus()
      }),
    )
  }
  if (!G.lines.length) G.lines.push({ c: "dim", t: "Repo hazırdır: main-də 1 commit, origin = GitHub. Başla: git status" })
  draw()
  const before = () => new Set(Object.keys(G.commits))
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const line = inp.value
      inp.value = ""
      G.lines.push({ c: "ok", t: ps() + line })
      if (line.trim()) hist.push(line)
      hIdx = -1
      const b = before()
      try {
        const r = exec(line)
        if (r) G.lines.push({ t: r })
      } catch (err) {
        if (!err.git) console.error(err)
        G.lines.push({ c: "err", t: err.git ? err.message : "xəta: " + err.message })
      }
      if (G.lines.length > 300) G.lines = G.lines.slice(-300)
      const nw = Object.keys(G.commits).find((k) => !b.has(k) && G.known.has(k))
      draw(nw)
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!hist.length) return
      e.preventDefault()
      if (hIdx === -1) hIdx = hist.length
      hIdx = Math.max(0, Math.min(hist.length, hIdx + (e.key === "ArrowUp" ? -1 : 1)))
      inp.value = hist[hIdx] ?? ""
    } else if (e.key === "Tab") {
      e.preventDefault()
      const subs = ["status", "add", "commit", "log", "diff", "show", "restore", "reset", "revert", "branch", "switch", "checkout", "merge", "rebase", "cherry-pick", "stash", "tag", "fetch", "pull", "push", "reflog"]
      const names = [...Object.keys(G.branches), ...Object.keys(G.wd), ...Object.keys(G.tracking)]
      const m = inp.value.match(/(\S*)$/)
      const pre = m[1]
      const pool = /^git \S*$/.test(inp.value) ? subs : names
      const c = pool.filter((x) => x.startsWith(pre))
      if (c.length === 1) inp.value = inp.value.slice(0, inp.value.length - pre.length) + c[0] + " "
    } else if (e.key.toLowerCase() === "l" && e.ctrlKey) {
      e.preventDefault()
      G.lines = []
      draw()
    }
  })
  term.addEventListener("click", () => !window.getSelection().toString() && inp.focus())
  $("#mate", main).addEventListener("click", () => {
    const id = teammatePush()
    G.lines.push({ c: "dim", t: `(Yoldaşın GitHub-a commit push etdi: ${short(id)}. Sən hələ görmürsən: git fetch və ya git pull)` })
    draw()
    inp.focus()
  })
  $("#glReset", main).addEventListener("click", () => {
    fresh()
    G.lines.push({ c: "dim", t: "Repo sıfırlandı." })
    draw()
    inp.focus()
  })
  setTimeout(() => inp.focus({ preventScroll: true }), 50)
}

export const _test = { fresh, exec: (l) => exec(l), state: () => G, preset: (k) => PRESETS[k]() }
