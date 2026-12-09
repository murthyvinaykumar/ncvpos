import { db, seed } from "@/lib/db";
const COLS = ["menu","customers","inventory","staff","orders","settings"];
const bad = () => Response.json({ error: "Unknown collection" }, { status: 404 });
async function ctx(params) {
  const { col } = await params;
  if (!COLS.includes(col)) return {};
  const d = await db(); await seed(d);
  return { col, d, c: d.collection(col) };
}
export async function GET(_, { params }) {
  try {
    const { c } = await ctx(params); if (!c) return bad();
    return Response.json(await c.find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(1500).toArray());
  } catch (e) { return Response.json({ error: e.message }, { status: 500 }); }
}
export async function POST(req, { params }) {
  try {
    const { col, d, c } = await ctx(params); if (!c) return bad();
    const b = await req.json();
    const doc = { ...b, id: crypto.randomUUID(), createdAt: Date.now() };
    if (col === "orders") {
      doc.no = 1001 + (await c.countDocuments());
      for (const i of doc.items) if (i.invId) await d.collection("inventory").updateOne({ id: i.invId }, { $inc: { qty: -(i.use || 1) * i.qty } });
      if (doc.customerId) await d.collection("customers").updateOne({ id: doc.customerId },
        { $inc: { points: (doc.pointsEarned || 0) - (doc.pointsUsed || 0), visits: 1, spent: doc.total } });
    }
    if (col === "staff") { doc.token = crypto.randomUUID().slice(0, 8); doc.status = "invited"; }
    await c.insertOne(doc); delete doc._id;
    return Response.json(doc);
  } catch (e) { return Response.json({ error: e.message }, { status: 500 }); }
}
export async function PUT(req, { params }) {
  const { c } = await ctx(params); if (!c) return bad();
  const { id, ...rest } = await req.json();
  await c.updateOne({ id }, { $set: rest }, { upsert: id === "biz" });
  return Response.json({ ok: true });
}
export async function DELETE(req, { params }) {
  const { c } = await ctx(params); if (!c) return bad();
  const { id } = await req.json(); await c.deleteOne({ id });
  return Response.json({ ok: true });
}
