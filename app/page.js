"use client";
import { useEffect, useState, useCallback } from "react";

const api = async (c, m = "GET", b) => (await fetch("/api/" + c, { method: m, headers: { "Content-Type": "application/json" }, body: b ? JSON.stringify(b) : undefined })).json();
const money = n => "₹" + (+n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const day = t => new Date(t).toISOString().slice(0, 10);

function printSlip(o, b, kot) {
  const w = window.open("", "_blank", "width=360,height=640"); if (!w) return;
  const rows = o.items.map(i => `<tr><td>${i.name}</td><td>x${i.qty}</td>${kot ? "" : `<td align=right>${(i.price * i.qty).toFixed(2)}</td>`}</tr>`).join("");
  w.document.write(`<body style="font:12px monospace;width:270px"><center><b style="font-size:15px">${b.name}</b><br>${kot ? "KOT" : (b.address || "") + "<br>" + (b.phone || "") + (b.gstin ? "<br>GSTIN " + b.gstin : "")}</center><hr>
  #${o.no} · ${o.type}${o.table ? " · Table " + o.table : ""}<br>${new Date(o.createdAt).toLocaleString("en-IN")}<hr><table width=100%>${rows}</table><hr>
  ${kot ? "" : `Subtotal ${o.sub.toFixed(2)}<br>Discount ${(+o.discount + o.pointsUsed).toFixed(2)}<br>GST ${o.tax.toFixed(2)}<br><b>Total ${o.total}</b> (${o.mode})<hr><center>${b.footer || ""}</center>`}</body>`);
  w.document.close(); w.print();
}

function Crud({ col, fields, rows, reload, extra }) {
  const [f, setF] = useState({});
  const add = async e => { e.preventDefault(); await api(col, "POST", f); setF({}); reload(); };
  return <div className="space-y-4">
    <form onSubmit={add} className="card p-3 flex flex-wrap gap-2 items-end">
      {fields.map(x => x.opts
        ? <select key={x.k} className="inp" value={f[x.k] || ""} onChange={e => setF({ ...f, [x.k]: e.target.value })}><option value="">{x.l}</option>{x.opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        : !x.ro && <input key={x.k} className="inp w-36" placeholder={x.l} type={x.t || "text"} step="any" required={x.req} value={f[x.k] ?? ""} onChange={e => setF({ ...f, [x.k]: x.t === "number" ? +e.target.value : e.target.value })} />)}
      <button className="btn">Add</button>
    </form>
    <div className="card overflow-x-auto"><table className="w-full text-sm">
      <thead><tr>{fields.map(x => <th key={x.k}>{x.l}</th>)}<th /></tr></thead>
      <tbody>{rows.map(r => <tr key={r.id}>{fields.map(x => <td key={x.k}>{x.fmt ? x.fmt(r) : r[x.k]}</td>)}
        <td className="text-right space-x-2">{extra?.(r)}<button className="btn2" onClick={async () => { if (confirm("Delete?")) { await api(col, "DELETE", { id: r.id }); reload(); } }}>Delete</button></td></tr>)}
        {!rows.length && <tr><td colSpan={9} className="text-navy/50">Nothing here yet. Add the first one above.</td></tr>}</tbody></table></div>
  </div>;
}

function Pos({ menu, customers, biz, reload }) {
  const [cat, setCat] = useState("All"), [q, setQ] = useState(""), [cart, setCart] = useState([]), [phone, setPhone] = useState(""),
    [type, setType] = useState("Dine-in"), [table, setTable] = useState(""), [disc, setDisc] = useState(0), [redeem, setRedeem] = useState(false), [mode, setMode] = useState("UPI"), [busy, setBusy] = useState(false);
  const cust = customers.find(c => c.phone === phone);
  const cats = ["All", ...new Set(menu.map(m => m.category))];
  const add = m => setCart(c => c.find(x => x.id === m.id) ? c.map(x => x.id === m.id ? { ...x, qty: x.qty + 1 } : x) : [...c, { id: m.id, name: m.name, price: +m.price, qty: 1, invId: m.invId, use: +m.use || 1 }]);
  const chg = (id, d) => setCart(c => c.map(x => x.id === id ? { ...x, qty: x.qty + d } : x).filter(x => x.qty > 0));
  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const pts = redeem && cust ? Math.min(cust.points || 0, sub) : 0;
  const taxable = Math.max(0, sub - disc - pts * biz.loyalty.redeemValue);
  const tax = +(taxable * biz.gst / 100).toFixed(2), total = Math.round(taxable + tax), earned = Math.floor(total / biz.loyalty.earn);
  async function save() {
    setBusy(true); let customerId = cust?.id;
    if (phone.length >= 10 && !cust) customerId = (await api("customers", "POST", { name: "Guest " + phone.slice(-4), phone, points: 0, visits: 0, spent: 0 })).id;
    const o = await api("orders", "POST", { items: cart, sub, discount: +disc, pointsUsed: pts, tax, total, mode, type, table, status: "preparing", customerId, customerName: cust?.name, customerPhone: phone, pointsEarned: customerId ? earned : 0 });
    printSlip(o, biz, true); printSlip(o, biz);
    setCart([]); setPhone(""); setDisc(0); setRedeem(false); setTable(""); setBusy(false); reload();
  }
  return <div className="grid lg:grid-cols-[1fr_380px] gap-4 h-full">
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap"><input className="inp flex-1" placeholder="Search items" value={q} onChange={e => setQ(e.target.value)} />
        {cats.map(c => <button key={c} onClick={() => setCat(c)} className={`rounded-full px-3 py-1.5 text-sm border ${cat === c ? "bg-navy text-white border-navy" : "border-ice bg-white"}`}>{c}</button>)}</div>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
        {menu.filter(m => (cat === "All" || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase())).map(m =>
          <button key={m.id} onClick={() => add(m)} className="card p-3 text-left hover:border-flame active:scale-[.98] transition">
            <div className="font-medium leading-snug">{m.name}</div><div className="text-xs text-navy/50 mt-1">{m.category}</div><div className="text-flame font-semibold mt-3">{money(m.price)}</div></button>)}
      </div></div>
    <div className="card p-4 flex flex-col gap-3 lg:sticky lg:top-4 self-start">
      <div className="flex gap-2">{["Dine-in", "Takeaway", "Delivery"].map(t => <button key={t} onClick={() => setType(t)} className={`flex-1 rounded-lg py-1.5 text-sm border ${type === t ? "bg-navy text-white border-navy" : "border-ice"}`}>{t}</button>)}</div>
      <div className="flex gap-2">{type === "Dine-in" && <input className="inp w-20" placeholder="Table" value={table} onChange={e => setTable(e.target.value)} />}
        <input className="inp flex-1" placeholder="Customer phone" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ""))} /></div>
      {cust && <div className="text-sm bg-mist rounded-lg px-3 py-2">{cust.name} · {cust.points || 0} points · {cust.visits || 0} visits</div>}
      <div className="space-y-2 max-h-64 overflow-y-auto">{cart.map(i => <div key={i.id} className="flex items-center gap-2 text-sm"><span className="flex-1">{i.name}</span>
        <button className="btn2 !px-2" onClick={() => chg(i.id, -1)}>−</button><span className="w-5 text-center">{i.qty}</span><button className="btn2 !px-2" onClick={() => chg(i.id, 1)}>+</button>
        <span className="w-16 text-right">{money(i.price * i.qty)}</span></div>)}{!cart.length && <p className="text-sm text-navy/50">Tap an item to start the bill.</p>}</div>
      <div className="flex gap-2 items-center text-sm"><label className="flex-1">Discount ₹</label><input className="inp w-24" type="number" min="0" value={disc} onChange={e => setDisc(+e.target.value)} /></div>
      {cust?.points > 0 && <label className="text-sm flex gap-2"><input type="checkbox" checked={redeem} onChange={e => setRedeem(e.target.checked)} />Redeem {Math.min(cust.points, sub)} points</label>}
      <div className="text-sm space-y-1 border-t border-ice pt-3"><div className="flex justify-between"><span>Subtotal</span>{money(sub)}</div><div className="flex justify-between"><span>GST {biz.gst}%</span>{money(tax)}</div>
        <div className="flex justify-between text-lg font-semibold"><span>Total</span>{money(total)}</div>{customerHint(cust, phone, earned)}</div>
      <div className="flex gap-2">{["Cash", "UPI", "Card"].map(m => <button key={m} onClick={() => setMode(m)} className={`flex-1 rounded-lg py-1.5 text-sm border ${mode === m ? "bg-navy text-white border-navy" : "border-ice"}`}>{m}</button>)}</div>
      <button className="btn py-3" disabled={!cart.length || busy} onClick={save}>Save bill and print KOT</button>
    </div></div>;
}
const customerHint = (c, p, e) => p.length >= 10 && <div className="text-xs text-navy/60">{c ? "" : "New customer will be added. "}Earns {e} loyalty points.</div>;

function Kot({ orders, reload }) {
  const cols = [["preparing", "Preparing", "ready", "Mark ready"], ["ready", "Ready to serve", "served", "Mark served"]];
  return <div className="grid md:grid-cols-2 gap-4">{cols.map(([s, t, next, btn]) => <div key={s}><h3 className="font-semibold mb-2">{t}</h3><div className="space-y-3">
    {orders.filter(o => o.status === s).reverse().map(o => <div key={o.id} className="card p-3 border-l-4 border-l-flame"><div className="flex justify-between text-sm"><b>#{o.no} · {o.type}{o.table ? " · T" + o.table : ""}</b><span className="text-navy/50">{new Date(o.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span></div>
      <ul className="text-sm my-2">{o.items.map(i => <li key={i.id}>{i.qty} × {i.name}</li>)}</ul>
      <div className="flex gap-2"><button className="btn" onClick={async () => { await api("orders", "PUT", { id: o.id, status: next }); reload(); }}>{btn}</button><button className="btn2" onClick={() => window.__biz && printSlip(o, window.__biz, true)}>Reprint KOT</button></div></div>)}
    {!orders.some(o => o.status === s) && <p className="text-sm text-navy/50">No orders.</p>}</div></div>)}</div>;
}

function Dashboard({ orders, inventory, customers }) {
  const today = orders.filter(o => day(o.createdAt) === day(Date.now())), sum = a => a.reduce((s, o) => s + o.total, 0);
  const days = [...Array(7)].map((_, i) => { const d = day(Date.now() - (6 - i) * 864e5); return [d.slice(5), sum(orders.filter(o => day(o.createdAt) === d))]; });
  const max = Math.max(1, ...days.map(d => d[1])), items = {};
  orders.forEach(o => o.items.forEach(i => items[i.name] = (items[i.name] || 0) + i.qty));
  const top = Object.entries(items).sort((a, b) => b[1] - a[1]).slice(0, 5), low = inventory.filter(i => i.qty <= i.min);
  return <div className="space-y-4"><div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
    {[["Today's sales", money(sum(today))], ["Orders today", today.length], ["Average bill", money(today.length ? sum(today) / today.length : 0)], ["Customers", customers.length]].map(([l, v]) => <div key={l} className="card p-4"><div className="text-sm text-navy/60">{l}</div><div className="text-2xl font-semibold mt-1">{v}</div></div>)}</div>
    <div className="grid lg:grid-cols-3 gap-4"><div className="card p-4 lg:col-span-2"><h3 className="font-semibold mb-4">Sales, last 7 days</h3><div className="flex items-end gap-3 h-44">
      {days.map(([d, v]) => <div key={d} className="flex-1 flex flex-col items-center justify-end h-full gap-1"><span className="text-xs">{v ? Math.round(v) : ""}</span><div className="w-full bg-flame rounded-t" style={{ height: v / max * 100 + "%" }} /><span className="text-xs text-navy/50">{d}</span></div>)}</div></div>
      <div className="space-y-4"><div className="card p-4"><h3 className="font-semibold mb-2">Best sellers</h3>{top.map(([n, q]) => <div key={n} className="flex justify-between text-sm py-1"><span>{n}</span><b>{q}</b></div>)}{!top.length && <p className="text-sm text-navy/50">No sales yet.</p>}</div>
        <div className="card p-4"><h3 className="font-semibold mb-2">Low stock</h3>{low.map(i => <div key={i.id} className="flex justify-between text-sm py-1"><span>{i.name}</span><b className="text-flame">{+i.qty.toFixed(2)} {i.unit}</b></div>)}{!low.length && <p className="text-sm text-navy/50">All stocked up.</p>}</div></div></div></div>;
}

function Reports({ orders }) {
  const [from, setFrom] = useState(day(Date.now() - 6 * 864e5)), [to, setTo] = useState(day(Date.now()));
  const r = orders.filter(o => day(o.createdAt) >= from && day(o.createdAt) <= to), by = {}, items = {};
  r.forEach(o => { by[o.mode] = (by[o.mode] || 0) + o.total; o.items.forEach(i => { items[i.name] = items[i.name] || [0, 0]; items[i.name][0] += i.qty; items[i.name][1] += i.qty * i.price; }); });
  const csv = () => { const t = "Bill,Date,Type,Mode,Subtotal,Discount,GST,Total\n" + r.map(o => [o.no, day(o.createdAt), o.type, o.mode, o.sub, +o.discount + o.pointsUsed, o.tax, o.total].join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t])); a.download = `tyndal-sales-${from}-${to}.csv`; a.click(); };
  return <div className="space-y-4"><div className="flex gap-2 items-center flex-wrap"><input type="date" className="inp" value={from} onChange={e => setFrom(e.target.value)} /><input type="date" className="inp" value={to} onChange={e => setTo(e.target.value)} /><button className="btn" onClick={csv}>Download CSV</button></div>
    <div className="grid md:grid-cols-3 gap-3"><div className="card p-4"><div className="text-sm text-navy/60">Sales</div><div className="text-2xl font-semibold">{money(r.reduce((s, o) => s + o.total, 0))}</div></div>
      <div className="card p-4"><div className="text-sm text-navy/60">GST collected</div><div className="text-2xl font-semibold">{money(r.reduce((s, o) => s + o.tax, 0))}</div></div>
      <div className="card p-4">{Object.entries(by).map(([k, v]) => <div key={k} className="flex justify-between text-sm"><span>{k}</span><b>{money(v)}</b></div>)}{!r.length && <span className="text-sm text-navy/50">No orders in this range.</span>}</div></div>
    <div className="card overflow-x-auto"><table className="w-full text-sm"><thead><tr><th>Item</th><th>Qty</th><th>Revenue</th></tr></thead><tbody>{Object.entries(items).sort((a, b) => b[1][1] - a[1][1]).map(([n, [q, v]]) => <tr key={n}><td>{n}</td><td>{q}</td><td>{money(v)}</td></tr>)}</tbody></table></div></div>;
}

function Settings({ biz, reload }) {
  const [b, setB] = useState(biz), set = (k, v) => setB({ ...b, [k]: v });
  const L = (l, k, t = "text") => <label className="text-sm block">{l}<input className="inp w-full mt-1" type={t} value={b[k] ?? ""} onChange={e => set(k, t === "number" ? +e.target.value : e.target.value)} /></label>;
  return <div className="card p-5 max-w-xl space-y-3"><img src={b.logo} alt="" className="h-16 rounded-lg" />{L("Business name", "name")}{L("Tagline", "tagline")}{L("Address", "address")}{L("Phone", "phone")}{L("GSTIN", "gstin")}{L("GST %", "gst", "number")}{L("Bill footer", "footer")}
    <div className="grid grid-cols-2 gap-3"><label className="text-sm">Earn 1 point per ₹<input className="inp w-full mt-1" type="number" value={b.loyalty.earn} onChange={e => set("loyalty", { ...b.loyalty, earn: +e.target.value })} /></label>
      <label className="text-sm">1 point worth ₹<input className="inp w-full mt-1" type="number" value={b.loyalty.redeemValue} onChange={e => set("loyalty", { ...b.loyalty, redeemValue: +e.target.value })} /></label></div>
    <button className="btn" onClick={async () => { await api("settings", "PUT", b); reload(); }}>Save details</button></div>;
}

const TABS = ["Billing", "KOT", "Dashboard", "Menu", "Inventory", "Customers", "Reports", "Staff", "Settings"];
export default function App() {
  const [tab, setTab] = useState("Billing"), [d, setD] = useState(null), [err, setErr] = useState(""), [open, setOpen] = useState(true);
  useEffect(() => { const v = localStorage.getItem("sidebarOpen"); setOpen(window.innerWidth < 768 ? false : v !== "0"); }, []);
  const toggle = () => setOpen(o => { if (window.innerWidth >= 768) localStorage.setItem("sidebarOpen", o ? "0" : "1"); return !o; });
  const load = useCallback(async () => {
    try { const [menu, customers, inventory, staff, orders, s] = await Promise.all(["menu", "customers", "inventory", "staff", "orders", "settings"].map(c => api(c)));
      if (s.error) throw new Error(s.error); window.__biz = s[0]; setD({ menu, customers, inventory, staff, orders, biz: s[0] }); } catch (e) { setErr(e.message); } }, []);
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);
  if (err) return <div className="p-8 max-w-lg"><h1 className="font-semibold text-lg">Can't reach the database</h1><p className="mt-2 text-sm">{err}. Add MONGODB_URI to .env.local (or Vercel environment variables) and reload.</p></div>;
  if (!d) return <div className="p-8">Loading…</div>;
  const { menu, customers, inventory, staff, orders, biz } = d, pending = orders.filter(o => o.status !== "served").length;
  return <div className="min-h-screen md:flex">
    {open && <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
    <aside className={`bg-navy text-white fixed inset-y-0 left-0 z-50 w-56 overflow-hidden shrink-0 transition-all duration-300 md:sticky md:top-0 md:h-screen md:z-auto ${open ? "translate-x-0 md:w-56" : "-translate-x-full md:translate-x-0 md:w-0"}`}>
      <div className="w-56 h-full flex flex-col overflow-y-auto">
        <img src={biz.logo} alt={biz.name} className="w-full object-cover" />
        <nav className="flex flex-col gap-1 p-3">{TABS.map(t => <button key={t} onClick={() => { setTab(t); if (window.innerWidth < 768) setOpen(false); }} className={`text-left rounded-lg px-3 py-2 text-sm whitespace-nowrap ${tab === t ? "bg-flame text-white" : "text-ice hover:bg-white/10"}`}>{t}{t === "KOT" && pending > 0 && <span className="ml-2 bg-white text-navy rounded-full px-1.5 text-xs">{pending}</span>}</button>)}</nav>
      </div></aside>
    <main className="flex-1 p-4 md:p-6 min-w-0"><div className="flex items-center gap-3 mb-4">
      <button onClick={toggle} aria-label={open ? "Collapse sidebar" : "Expand sidebar"} aria-expanded={open} className="btn2 !p-2 shrink-0"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg></button>
      <h1 className="text-xl font-semibold">{tab}</h1></div>
      {tab === "Billing" && <Pos menu={menu} customers={customers} biz={biz} reload={load} />}
      {tab === "KOT" && <Kot orders={orders} reload={load} />}
      {tab === "Dashboard" && <Dashboard orders={orders} inventory={inventory} customers={customers} />}
      {tab === "Menu" && <Crud col="menu" rows={menu} reload={load} fields={[{ k: "name", l: "Item name", req: 1 }, { k: "category", l: "Category", req: 1 }, { k: "price", l: "Price", t: "number", req: 1, fmt: r => money(r.price) }, { k: "invId", l: "Uses stock of", opts: inventory.map(i => [i.id, i.name]), fmt: r => inventory.find(i => i.id === r.invId)?.name || "-" }, { k: "use", l: "Qty used", t: "number" }]} />}
      {tab === "Inventory" && <Crud col="inventory" rows={inventory} reload={load} fields={[{ k: "name", l: "Ingredient", req: 1 }, { k: "unit", l: "Unit (kg, L, pcs)" }, { k: "qty", l: "In stock", t: "number", fmt: r => <b className={r.qty <= r.min ? "text-flame" : ""}>{+r.qty.toFixed(2)}</b> }, { k: "min", l: "Alert below", t: "number" }]}
        extra={r => <button className="btn2" onClick={async () => { const n = +prompt("Add stock to " + r.name + " (" + r.unit + ")"); if (n) { await api("inventory", "PUT", { id: r.id, qty: r.qty + n }); load(); } }}>+ Stock</button>} />}
      {tab === "Customers" && <Crud col="customers" rows={customers} reload={load} fields={[{ k: "name", l: "Name", req: 1 }, { k: "phone", l: "Phone", req: 1 }, { k: "points", l: "Points", ro: 1, fmt: r => r.points || 0 }, { k: "visits", l: "Visits", ro: 1, fmt: r => r.visits || 0 }, { k: "spent", l: "Total spent", ro: 1, fmt: r => money(r.spent) }]} />}
      {tab === "Reports" && <Reports orders={orders} />}
      {tab === "Staff" && <Crud col="staff" rows={staff} reload={load} fields={[{ k: "name", l: "Name", req: 1 }, { k: "email", l: "Email", t: "email", req: 1 }, { k: "role", l: "Role", opts: [["Manager", "Manager"], ["Cashier", "Cashier"], ["Barista", "Barista"]] }, { k: "status", l: "Status", ro: 1 }]}
        extra={r => <button className="btn2" onClick={() => { navigator.clipboard.writeText(`${location.origin}/invite/${r.token}`); alert("Invite link copied"); }}>Copy invite link</button>} />}
      {tab === "Settings" && <Settings biz={biz} reload={load} />}
    </main></div>;
}
