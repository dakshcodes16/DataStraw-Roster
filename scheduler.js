const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  CAL = { all: "365 days", noPH: "Holidays off", noSunPH: "Sundays and holidays off" },
  KEY = "roster-v3";
const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function seed() {
  const names =
    "Aarav Diya Vivaan Ananya Aditya Isha Arjun Meera Kabir Saanvi Rohan Nisha Karan Priya Sahil Tara Dev Riya Yash Sneha Imran Pooja Nikhil Kavya Farhan Neha Varun Anjali Manav Zoya Harsh Lata".split(
      " ",
    );
  const pods = ["Ritika", "Sameer", "Fatima", "George", "Harpreet", "Vikram"].map((l, i) => ({
    id: "P" + (i + 1),
    name: "Pod " + (i + 1),
    lead: "E" + (i + 1),
  }));
  const emps = names.map((n, i) => ({
    id: "E" + (i + 1),
    name: n,
    pod: "P" + ((i % 6) + 1),
    offs: i % 4 ? 1 : 2,
    fixed: "",
    pref: i % 3 ? "" : String(i % 7),
  }));
  const procs = [],
    add = (brand, name, cal, min, hrs, team, sunMin = "") =>
      procs.push({ id: "R" + (procs.length + 1), brand, name, cal, min, sunMin, hrs, team });
  const B =
    "Aurelia Bloomkart Cocoa&Co Dermaleaf Everfit Fablane Glowroot Hearthly Indigo Juniper Kettle Lumen Mosswear Nutriva Orchid Pawsome Quillo Roast Sunnyside Tindra".split(
      " ",
    );
  B.forEach((b, i) => {
    const t = ["E" + (i + 1)],
      c = ["all", "noPH", "noSunPH"][i % 3];
    add(b, "CS", c, 1, 3, [...t]);
    add(b, i % 2 ? "NDR" : "ACC", i % 4 ? c : "noSunPH", 1, 2, [...t]);
  });
  add("Urbanova", "CS", "all", 2, 4, ["E21", "E22", "E23"], 1);
  add("Urbanova", "ACC", "noSunPH", 1, 2, ["E23"]);
  add("Urbanova", "NDR", "noPH", 1, 2, ["E22"]);
  add("Velvetry", "CS", "all", 1, 4, ["E24", "E25"]);
  add("Velvetry", "Retention", "noSunPH", 1, 3, ["E26"]);
  add("Wildbyte", "CS", "all", 1, 4, ["E27"]);
  add("Wildbyte", "ACC", "noPH", 1, 3, ["E28"]);
  add("Xylo", "CS", "noPH", 1, 4, ["E29"]);
  add("Xylo", "NDR", "noSunPH", 1, 3, ["E30"]);
  add("Zenbrew", "CS", "all", 1, 4, ["E31", "E32"]);
  add("Zenbrew", "Retention", "noSunPH", 1, 2, ["E32"]);
  [
    [0, 9, 13],
    [1, 14, 16],
    [40, 10, 14],
  ].forEach(([i, f, t]) => procs[i] && Object.assign(procs[i], { from: f, to: t }));
  procs[4].teamOnly = "1";
  return {
    pods,
    emps,
    procs,
    hol: ["2027-01-01", "2027-01-26", "2027-08-15", "2027-10-02"],
    leaves: [{ emp: "E3", from: "2027-01-11", to: "2027-01-12", type: "Leave" }],
    ok: {},
    no: {},
    ov: {},
    plan: {},
    pubd: {},
    cap: 9,
  };
}
let db;
try {
  db = JSON.parse(localStorage.getItem(KEY));
} catch (e) {}
db = db || seed();
let tab = "plan",
  flt = "all",
  R;
const save = () => {
  globalThis.cloudSave?.();
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (e) {}
};
const M = () => document.getElementById("month").value;
const days = () => {
  const [y, m] = M().split("-").map(Number);
  return Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => {
    const d = M() + "-" + String(i + 1).padStart(2, "0");
    return { d, n: i + 1, w: new Date(y, m - 1, i + 1).getDay(), h: db.hol.includes(d) };
  });
};
const runs = (p, x) => p.cal === "all" || (!x.h && (p.cal === "noPH" || x.w !== 0));
const need = (p, x) => {
  const a = (p.dates || "")
    .split(",")
    .map((v) => v.trim().split("="))
    .find((v) => v[0] === x.d);
  return a ? +a[1] || 0 : weekNeed(p, x);
};
const weekNeed = (p, x) =>
  p.day != null && p.day !== "" && +p.day === x.w
    ? +p.dayMin
    : (x.w === 0 || x.h) && p.sunMin !== ""
      ? +p.sunMin
      : +p.min;
const clash = (a, b) => {
  if (![a.from, a.to, b.from, b.to].every((v) => v != null && v !== "")) return false;
  const h = (p) => {
    const f = +p.from,
      t = +p.to > f ? +p.to : +p.to + 24;
    return Array.from({ length: t - f }, (_, i) => (f + i) % 24);
  };
  const B = h(b);
  return h(a).some((v) => B.includes(v));
};
const mine = (e) => db.procs.filter((p) => p.team.includes(e.id));

/* Choose each person's weekly offs: avoid days when teammates are off, spread load, honour preference */
function generate(keep) {
  const off = keep ? { ...db.plan[M()] } : {},
    count = Array(7).fill(0),
    size = (e) => mine(e).reduce((s, p) => s + +p.hrs, 0);
  Object.values(off)
    .flat()
    .forEach((w) => count[w]++);
  [...db.emps]
    .filter((e) => !off[e.id])
    .sort((a, b) => size(b) - size(a))
    .forEach((e) => {
      const ps = mine(e),
        chosen = [];
      if (e.fixed !== "") chosen.push(+e.fixed);
      if (ps.length && ps.every((p) => p.cal === "noSunPH") && !chosen.includes(0)) chosen.push(0);
      while (chosen.length < e.offs) {
        const score = (w) =>
          count[w] * 3 +
          ps.reduce(
            (s, p) =>
              s + (p.cal !== "noSunPH" || w ? p.team.filter((t) => off[t]?.includes(w)).length * 20 : -10),
            0,
          ) -
          (e.pref === String(w) ? 8 : 0) +
          (chosen.length && [1, 6].includes((w - chosen[0] + 7) % 7) ? -2 : 0);
        chosen.push(
          [0, 1, 2, 3, 4, 5, 6].filter((w) => !chosen.includes(w)).sort((a, b) => score(a) - score(b))[0],
        );
      }
      off[e.id] = chosen;
      chosen.forEach((w) => count[w]++);
    });
  db.plan[M()] = off;
  if (!keep) {
    save();
    draw();
  }
}

/* Roster is derived from the weekly-off plan + leave + manual edits, so changes never need a rebuild */
function build() {
  const off = db.plan[M()],
    D = days(),
    cell = {},
    cov = {},
    issues = [],
    covers = {},
    streak = {};
  D.forEach((x) => {
    const load = {};
    db.emps.forEach((e) => {
      const k = e.id + "|" + x.d,
        l = db.leaves.find((v) => v.emp === e.id && v.from <= x.d && v.to >= x.d),
        ps = mine(e);
      let s = off[e.id]?.includes(x.w) ? "O" : x.h && !ps.some((p) => runs(p, x)) ? "H" : "W";
      if (db.ov[k]) s = db.ov[k];
      if (l) {
        if (db.ov[k] === "W")
          issues.push({ lv: "bad", x, t: `${e.name} is set to work but is on ${l.type.toLowerCase()}.` });
        s = l.type === "Comp-off" ? "C" : "L";
      }
      cell[k] = { s, for: [] };
      load[e.id] = s === "W" ? ps.filter((p) => runs(p, x)).reduce((a, p) => a + +p.hrs, 0) : 0;
    });
    db.procs
      .filter((p) => runs(p, x))
      .forEach((p) => {
        const n = need(p, x),
          here = p.team.filter((t) => cell[t + "|" + x.d]?.s === "W"),
          label = `${p.brand} ${p.name}`;
        const manual = db.ov[p.id + "|" + x.d];
        if (manual && cell[manual + "|" + x.d]?.s === "W" && !here.includes(manual)) {
          here.push(manual);
          load[manual] += +p.hrs;
          cell[manual + "|" + x.d].for.push(label);
        }
        const pods = p.team.map((t) => db.emps.find((e) => e.id === t)?.pod);
        const rank = (e) =>
          (pods.includes(e.pod) ? 0 : 100) +
          (mine(e).some((q) => q.name === p.name) ? 0 : 50) +
          load[e.id] * 3 +
          (covers[e.id] || 0);
        while (here.length < n) {
          const b = db.emps
            .filter(
              (e) =>
                cell[e.id + "|" + x.d].s === "W" &&
                !p.teamOnly &&
                !db.no[p.id + "|" + e.id] &&
                !here.includes(e.id) &&
                !mine(e).some((q) => runs(q, x) && clash(q, p)) &&
                load[e.id] + +p.hrs <= db.cap,
            )
            .sort((a, b) => rank(a) - rank(b))[0];
          if (b) {
            here.push(b.id);
            load[b.id] += +p.hrs;
            covers[b.id] = (covers[b.id] || 0) + 1;
            cell[b.id + "|" + x.d].for.push(label);
            const key = p.id + "|" + b.id;
            issues.push({ lv: db.ok[key] ? "info" : "cover", key, x, t: `${b.name} covers ${label}.` });
            continue;
          }
          const t = p.team.find((t) => cell[t + "|" + x.d]?.s === "O" && !db.ov[t + "|" + x.d]);
          if (!t) break;
          const e = db.emps.find((e) => e.id === t);
          cell[t + "|" + x.d].s = "W";
          here.push(t);
          load[t] = mine(e)
            .filter((q) => runs(q, x))
            .reduce((a, q) => a + +q.hrs, 0);
          issues.push({
            lv: "warn",
            x,
            t: `${e.name} recalled from weekly off for ${label}: no relief had capacity. Comp-off owed.`,
          });
        }
        cov[p.id + "|" + x.d] = { have: here.length, n, who: here };
        if (here.length < n) {
          const fix = db.emps
            .filter((e) => !here.includes(e.id) && !["L", "C"].includes(cell[e.id + "|" + x.d].s))
            .sort((a, b) => rank(a) - rank(b))
            .slice(0, 3);
          issues.push({
            lv: "bad",
            x,
            p,
            fix,
            t: `${label} has ${here.length} of ${n} required. Team is off or on leave and ${p.teamOnly ? "this process does not allow outside cover" : "no relief fits within " + db.cap + "h"}.`,
          });
        }
      });
    db.emps.forEach((e) => {
      const c = cell[e.id + "|" + x.d];
      c.load = load[e.id];
      if (load[e.id] > db.cap)
        issues.push({
          lv: "warn",
          x,
          t: `${e.name} has ${load[e.id]}h of work, above the ${db.cap}h limit.`,
        });
      const t = c.s === "W" ? mine(e).filter((q) => runs(q, x)) : [];
      if (t.some((a, i) => t.slice(i + 1).some((b) => clash(a, b))))
        issues.push({
          lv: "bad",
          x,
          t: `${e.name} has two processes with overlapping fixed hours. Change the hours or the assignment.`,
        });
      streak[e.id] = c.s === "W" ? (streak[e.id] || 0) + 1 : 0;
      if (streak[e.id] === 7) issues.push({ lv: "warn", x, t: `${e.name} works more than 6 days in a row.` });
    });
  });
  db.emps.forEach((e) => {
    if (e.pref !== "" && !off[e.id]?.includes(+e.pref))
      issues.push({ lv: "info", t: `${e.name}: preferred ${WD[e.pref]} off was not given.` });
  });
  return { D, cell, cov, issues };
}
