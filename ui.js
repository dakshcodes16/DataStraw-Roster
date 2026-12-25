const opt = (list, sel) =>
  list
    .map(
      ([v, t]) =>
        `<option value="${esc(v)}"${String(v) === String(sel) ? " selected" : ""}>${esc(t)}</option>`,
    )
    .join("");
const table = (head, rows) =>
  `<div class="x"><table><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${rows.join("")}</table></div>`;
const snapshot = () => Object.fromEntries(Object.entries(R.cell).map(([k, c]) => [k, c.s + c.for.join()]));
const $ = (i) => document.getElementById(i),
  emp = (i) => db.emps.find((e) => e.id === i),
  nm = (i) => esc(emp(i)?.name);
const day = (d) => +d.slice(8) + " " + new Date(M() + "-01T12:00").toLocaleString("en", { month: "short" });
const list = (s) =>
  s
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
let sub = "person",
  on = "",
  sb = "",
  se = "";
function cards(issues, lv) {
  const g = {};
  issues
    .filter((i) => i.lv === lv)
    .forEach((i) => (g[i.t] = g[i.t] || { ...i, dates: [] }).dates.push(i.x?.d));
  return Object.values(g)
    .map((q) => {
      const d = q.dates.filter(Boolean);
      return `<div class="card ${lv}"><b>${esc(q.t)}</b>${d.length ? `<div>${d.length} day(s): ${d.map(day).join(", ")}</div>` : ""}${q.fix?.length ? "<div>Fix by assigning: " + q.fix.map((e) => `<button data-fix="${q.p.id}" data-emp="${e.id}" data-dates="${d}">${esc(e.name)}</button>`).join(" ") + "</div>" : q.lv === "bad" ? "<div>Add a person to this brand in Team and rules, or change the leave.</div>" : ""}${q.lv === "cover" ? `<div><button data-ok="${q.key}">Approve</button> <button data-no="${q.key}">Suggest someone else</button></div>` : ""}</div>`;
    })
    .join("");
}
function impact() {
  const l = db.leaves.at(-1);
  if (!l) return "";
  const rows = db.procs
    .filter((p) => p.team.includes(l.emp))
    .map((p) => {
      const ds = R.D.filter((x) => x.d >= l.from && x.d <= l.to && R.cov[p.id + "|" + x.d]);
      if (!ds.length) return "";
      const short = ds.filter((x) => R.cov[p.id + "|" + x.d].have < R.cov[p.id + "|" + x.d].n),
        who = new Set(ds.flatMap((x) => R.cov[p.id + "|" + x.d].who.filter((i) => i !== l.emp)));
      return `<li>${esc(p.brand + " " + p.name)}: ${short.length ? "<mark>short on " + short.map((x) => day(x.d)).join(", ") + "</mark>" : "covered by " + [...who].map(nm).join(", ")}</li>`;
    })
    .join("");
  return rows ? `<p>Effect of the latest leave (${nm(l.emp)}):</p><ul>${rows}</ul>` : "";
}
function draw() {
  if (!db.plan[M()]) return generate();
  db.pods.forEach((p) => {
    const m = db.emps.filter((e) => e.pod === p.id);
    if (!m.some((e) => e.id === p.lead)) p.lead = m[0]?.id || "";
  });
  if (db.emps.some((e) => !db.plan[M()][e.id])) generate(true);
  R = build();
  const { D, cell, cov, issues } = R;
  const gaps = new Set(issues.filter((i) => i.lv === "bad").map((i) => i.t)).size,
    pubd = db.pubd[M()],
    now = snapshot();
  const pending = new Set(issues.filter((i) => i.lv === "cover").map((i) => i.key)).size;
  const changed = pubd ? Object.keys(now).filter((k) => now[k] !== pubd[k]).length : 0;
  $("status").innerHTML =
    `<span class="pill ${gaps ? "bad" : "W"}">${gaps ? gaps + " problem(s) to fix" : "All required coverage met"}</span> <span class="pill">${pending} cover suggestion(s) to approve</span> <span class="pill">${pubd ? (changed ? "Published, " + changed + " changes since" : "Published") : "Not published"}</span>`;
  $("tabs").innerHTML = [
    ["plan", "Plan the month"],
    ["view", "See the schedule"],
    ["setup", "Team and rules"],
  ]
    .map(([k, t]) => `<button class="${k === tab ? "on" : ""}" data-tab="${k}">${t}</button>`)
    .join("");
  let h = "";
  if (tab === "plan") {
    h = `<section><h2>1. Add leave or absence</h2><div class="bar"><select id="le">${opt(db.emps.map((e) => [e.id, e.name]))}</select> from <input type="date" id="lf" value="${M()}-11"> to <input type="date" id="lt" value="${M()}-13"><select id="ly">${opt(
      [
        ["Leave", "Planned leave"],
        ["Comp-off", "Comp-off"],
        ["Unavailable", "Unavailable"],
      ],
    )}</select><button class="go" id="addl">Add</button></div>${db.leaves.map((l, i) => `<span class="pill">${nm(l.emp)}, ${l.from} to ${l.to}, ${l.type} <button data-dl="${i}" aria-label="Remove">×</button></span> `).join("")}${impact()}</section>
  <section><h2>2. Fix problems</h2>${cards(issues, "bad") || "<p>Nothing to fix.</p>"}<h2>Cover waiting for your approval (${pending})</h2>${pending ? '<button class="go" id="all">Approve all</button>' : ""}${cards(issues, "cover")}<details><summary>Warnings to review</summary>${cards(issues, "warn") || "<p>None.</p>"}</details><details><summary>Automatic cover and missed preferences</summary>${cards(issues, "info") || "<p>None.</p>"}</details></section>
  <section><h2>3. Publish</h2><p>${gaps || pending ? "Fix problems and approve cover first." : "The roster is ready."}</p><button class="go" id="pub"${gaps || pending ? " disabled" : ""}>Publish roster</button> <button id="gen">Re-plan weekly offs (clears manual edits)</button></section>`;
  }
  if (tab === "view") {
    const brands = [...new Set(db.procs.map((p) => p.brand))],
      [type, val] = flt.split(":");
    const filters = [
      ["all", "Whole company"],
      ...db.pods.map((p) => [
        "pod:" + p.id,
        `${p.name} (lead ${emp(p.lead)?.name || "none"}, ${db.emps.filter((e) => e.pod === p.id).length} people)`,
      ]),
      ...brands.map((b) => ["brand:" + b, "Brand: " + b]),
      ...[...new Set(db.procs.map((p) => p.name))].map((n) => ["proc:" + n, "Process: " + n]),
      ...db.emps.map((e) => ["emp:" + e.id, "Employee: " + e.name]),
    ];
    const match = (p) =>
      type === "brand"
        ? p.brand === val
        : type === "proc"
          ? p.name === val
          : type === "pod"
            ? p.team.some((t) => emp(t)?.pod === val)
            : type === "emp"
              ? p.team.includes(val)
              : true;
    const emps = db.emps.filter((e) =>
      type === "pod" ? e.pod === val : type === "emp" ? e.id === val : type === "all" || mine(e).some(match),
    );
    const dh = D.map((x) => `${x.n}<br>${WD[x.w]}${x.h ? "*" : ""}`),
      x = D.find((d) => d.d === on) || D[0];
    h = `<div class="bar">${[
      ["person", "By person"],
      ["brand", "By brand"],
      ["day", "One day"],
    ]
      .map(([k, t]) => `<button class="${k === sub ? "on" : ""}" data-sub="${k}">${t}</button>`)
      .join(
        "",
      )}<select id="flt">${opt(filters, flt)}</select>${sub === "day" ? `<input type="date" id="on" value="${x.d}">` : ""}</div>`;
    if (sub === "person") {
      h +=
        "<p>✓ working, ✓+ also covering, • edited. Click a day to change it.</p>" +
        table(
          ["Employee", ...dh, "Days"],
          emps.map(
            (e) =>
              `<tr><td title="${esc(
                mine(e)
                  .map((p) => p.brand + " " + p.name)
                  .join(", "),
              )}">${esc(e.name)}${db.pods.some((p) => p.lead === e.id) ? " (lead)" : ""}</td>${D.map((d) => {
                const k = e.id + "|" + d.d,
                  c = cell[k];
                return `<td data-cell="${k}" class="${c.load > db.cap ? "warn" : c.s}" title="${c.load}h ${esc(c.for.join(", "))}">${{ W: "✓", O: "Off", H: "Hol", L: "Leave", C: "Comp" }[c.s]}${c.for.length ? "+" : ""}${db.ov[k] ? "•" : ""}</td>`;
              }).join("")}<td>${D.filter((d) => cell[e.id + "|" + d.d].s === "W").length}</td></tr>`,
          ),
        );
      if (type === "emp" && emps[0])
        h += `<p>${["W", "O", "H", "L", "C"].map((k, i) => ["Working", "Weekly off", "Holiday", "Leave", "Comp-off"][i] + ": " + D.filter((d) => cell[val + "|" + d.d].s === k).length).join(", ")}</p>`;
      h +=
        '<p><button id="csv">Show CSV</button></p><textarea id="out" rows="6" cols="40" hidden></textarea>';
    }
    if (sub === "brand")
      h +=
        "<p>Staff present / needed. A dash means closed.</p>" +
        table(
          ["Brand and process", ...dh],
          db.procs.filter(match).map(
            (p) =>
              `<tr><td>${esc(p.brand + " " + p.name)}<br><small>${p.team.map(nm).join(", ")}</small></td>${D.map(
                (d) => {
                  const c = cov[p.id + "|" + d.d];
                  return c
                    ? `<td class="${c.have < c.n ? "bad" : "W"}" title="${c.who.map(nm).join(", ")}">${c.have}/${c.n}</td>`
                    : '<td class="O">-</td>';
                },
              ).join("")}</tr>`,
          ),
        );
    if (sub === "day")
      h += table(
        ["Brand", "Process", "Working", "Status"],
        db.procs.filter(match).map((p) => {
          const c = cov[p.id + "|" + x.d];
          return `<tr><td>${esc(p.brand)}</td><td>${esc(p.name)}</td><td>${c ? c.who.map(nm).join(", ") : ""}</td><td class="${!c ? "O" : c.have < c.n ? "bad" : "W"}">${!c ? "Closed" : c.have < c.n ? "Short by " + (c.n - c.have) : "Covered"}</td></tr>`;
        }),
      );
  }
  if (tab === "setup") {
    const brands = [...new Set(db.procs.map((p) => p.brand))];
    if (!brands.includes(sb)) sb = brands[0];
    if (!emp(se)) se = db.emps[0]?.id;
    const inp = (c, i, f, v, s = 5) => `<input size="${s}" data-e="${c}|${i}|${f}" value="${esc(v)}">`,
      sel = (c, i, f, v, o) => `<select data-e="${c}|${i}|${f}">${opt(o, v)}</select>`,
      lab = (t, c) => `<label>${t}${c}</label>`,
      w = [["", "None"], ...WD.map((d, n) => [n, d])];
    const i = db.emps.findIndex((e) => e.id === se),
      e = db.emps[i];
    h = `<section><h2>Brands and processes</h2><div class="bar"><select id="sb">${opt(
      brands.map((b) => [b, b]),
      sb,
    )}</select><button data-add="brand">New brand</button><button data-add="proc">Add process</button></div>${db.procs
      .map((p, i) =>
        p.brand !== sb
          ? ""
          : `<div class="card">${lab("Brand", inp("procs", i, "brand", p.brand, 10))}${lab("Process", inp("procs", i, "name", p.name, 8))}${lab("Open", sel("procs", i, "cal", p.cal, Object.entries(CAL)))}${lab("People needed", inp("procs", i, "min", p.min))}${lab("Sunday/holiday need", inp("procs", i, "sunMin", p.sunMin))}${lab("Busy weekday", sel("procs", i, "day", p.day ?? "", w))}${lab("Busy day need", inp("procs", i, "dayMin", p.dayMin ?? 1))}${lab(
              "Outside cover",
              sel("procs", i, "teamOnly", p.teamOnly || "", [
                ["", "Allowed"],
                ["1", "Assigned people only"],
              ]),
            )}${lab("Date needs (2027-01-20=3, …)", inp("procs", i, "dates", p.dates || "", 22))}${lab("Hours each", inp("procs", i, "hrs", p.hrs))}${lab("Fixed start hour", inp("procs", i, "from", p.from ?? ""))}${lab("Fixed end hour", inp("procs", i, "to", p.to ?? ""))}<div>Assigned: ${p.team.map((t) => `<button data-rm="${i}|${t}">${nm(t)} ×</button>`).join(" ")} <select data-at="${i}">${opt([["", "Add person"], ...db.emps.filter((e) => !p.team.includes(e.id)).map((e) => [e.id, e.name])])}</select> <button data-del="procs|${i}">Delete process</button></div></div>`,
      )
      .join("")}</section>
  <section><h2>People</h2><div class="bar"><select id="se">${opt(
    db.emps.map((e) => [e.id, e.name]),
    se,
  )}</select><button data-add="emps">New person</button></div>${
    e
      ? `<div class="card">${lab("Name", inp("emps", i, "name", e.name, 12))}${lab(
          "Pod",
          sel(
            "emps",
            i,
            "pod",
            e.pod,
            db.pods.map((p) => [p.id, p.name]),
          ),
        )}${lab(
          "Offs a week",
          sel("emps", i, "offs", e.offs, [
            [1],
            [2],
          ]),
        )}${lab("Fixed off", sel("emps", i, "fixed", e.fixed, w))}${lab("Preferred off", sel("emps", i, "pref", e.pref, w))}<button data-del="emps|${i}">Delete person</button></div>`
      : ""
  }<p>Weekly offs update automatically for this person.</p></section>
  <details><summary>Pods, holidays and limits</summary>${db.pods
    .map(
      (p, i) =>
        `<div class="bar">${inp("pods", i, "name", p.name, 10)} lead ${sel(
          "pods",
          i,
          "lead",
          p.lead,
          db.emps.filter((e) => e.pod === p.id).map((e) => [e.id, e.name]),
        )} ${db.emps.filter((e) => e.pod === p.id).length} people<button data-del="pods|${i}">Delete</button></div>`,
    )
    .join(
      "",
    )}<button data-add="pods">Add pod</button><p>Public holidays <input size="40" id="hol" value="${db.hol.join(", ")}"></p><p>Daily hour limit <input size="3" id="cap" value="${db.cap}"></p><button id="reset">Reset sample data</button></details>`;
  }
  $("view").innerHTML = h;
}
document.onclick = (ev) => {
  const t = ev.target.closest("button,td[data-cell]");
  if (!t) return;
  const d = t.dataset,
    id = t.id;
  if (d.tab) tab = d.tab;
  else if (d.sub) sub = d.sub;
  else if (d.cell) {
    const v = db.ov[d.cell];
    if (!v) db.ov[d.cell] = "O";
    else if (v === "O") db.ov[d.cell] = "W";
    else delete db.ov[d.cell];
  } else if (d.fix)
    list(d.dates).forEach((x) => {
      const k = d.emp + "|" + x,
        s = R.cell[k].s;
      if (s === "L" || s === "C") return;
      db.ov[d.fix + "|" + x] = d.emp;
      if (s !== "W") db.ov[k] = "W";
    });
  else if (d.ok) db.ok[d.ok] = 1;
  else if (d.no) db.no[d.no] = 1;
  else if (id === "all")
    R.issues.forEach((i) => {
      if (i.lv === "cover") db.ok[i.key] = 1;
    });
  else if (d.dl) db.leaves.splice(d.dl, 1);
  else if (d.rm) {
    const [i, e] = d.rm.split("|");
    db.procs[i].team = db.procs[i].team.filter((q) => q !== e);
  } else if (d.del) {
    const [c, i] = d.del.split("|"),
      [x] = c === "pods" && db.emps.some((e) => e.pod === db.pods[i].id) ? [] : db[c].splice(i, 1);
    if (!x) {
      t.textContent = "Move its people first";
      return;
    }
    if (c === "emps") db.leaves = db.leaves.filter((l) => l.emp !== x.id);
    if (c === "emps") db.procs.forEach((p) => (p.team = p.team.filter((q) => q !== x.id)));
  } else if (d.add) {
    const n = Date.now().toString(36),
      a = d.add;
    if (a === "emps") {
      se = "E" + n;
      db.emps.push({ id: se, name: "New person", pod: db.pods[0]?.id, offs: 1, fixed: "", pref: "" });
    } else if (a === "pods") db.pods.push({ id: "P" + n, name: "New pod", lead: "" });
    else {
      if (a === "brand") sb = "New brand " + n;
      db.procs.push({ id: "R" + n, brand: sb, name: "CS", cal: "all", min: 1, sunMin: "", hrs: 2, team: [] });
    }
  } else if (id === "addl") {
    const g = (i) => $(i).value;
    if (!g("lf") || g("lt") < g("lf")) return;
    db.leaves.push({ emp: g("le"), from: g("lf"), to: g("lt"), type: g("ly") });
  } else if (id === "gen") {
    Object.keys(db.ov).forEach((k) => k.includes("|" + M()) && delete db.ov[k]);
    return generate();
  } else if (id === "pub") db.pubd[M()] = snapshot();
  else if (id === "reset") db = seed();
  else if (id === "csv") {
    const o = $("out");
    o.hidden = false;
    o.value = [
      "Employee," + R.D.map((x) => x.d),
      ...db.emps.map((e) => e.name + "," + R.D.map((x) => R.cell[e.id + "|" + x.d].s)),
    ].join("\n");
    o.select();
    return;
  } else return;
  save();
  draw();
};
document.onchange = (ev) => {
  const t = ev.target,
    v = t.value;
  if (t.id === "flt") flt = v;
  else if (t.id === "on") on = v;
  else if (t.id === "sb") sb = v;
  else if (t.id === "se") se = v;
  else if (t.dataset.at) {
    if (v) db.procs[t.dataset.at].team.push(v);
  } else if (t.dataset.e) {
    const [c, i, f] = t.dataset.e.split("|");
    db[c][i][f] = ["offs", "min", "hrs", "dayMin"].includes(f) ? Math.max(0, +v || 0) : v;
    if (f === "brand") sb = v;
    if (c === "emps" && ["offs", "fixed", "pref"].includes(f))
      Object.values(db.plan).forEach((m) => delete m[db.emps[i].id]);
  } else if (t.id === "hol") db.hol = list(v);
  else if (t.id === "cap") db.cap = +v || 9;
  else if (t.id !== "month") return;
  save();
  draw();
};
draw();
