import { MongoClient } from "mongodb";
let p = global._mongo;
export async function db() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
  if (!p) p = global._mongo = new MongoClient(process.env.MONGODB_URI).connect();
  return (await p).db(process.env.MONGODB_DB || "tyndal");
}
const id = () => crypto.randomUUID();
export async function seed(d) {
  if (await d.collection("settings").findOne({ id: "biz" })) return;
  await d.collection("settings").insertOne({ id: "biz", name: "Tyndal Coffee", tagline: "Speciality Coffee", logo: "/tyndal-logo.jpeg",
    address: "Bengaluru, Karnataka", phone: "", gstin: "", gst: 5, loyalty: { earn: 100, redeemValue: 1 }, footer: "Thank you! Visit again." });
  const inv = [["Coffee beans","kg",8,2],["Milk","L",30,10],["Cold brew bottles","pcs",40,12],["Florentine bread","pcs",30,10],["Chicken","kg",6,2],["Cheese slices","pcs",60,20]]
    .map(([name,unit,qty,min]) => ({ id: id(), name, unit, qty, min, createdAt: Date.now() }));
  await d.collection("inventory").insertMany(inv);
  const I = n => inv.find(x => x.name === n).id;
  const m = [["Cold Brew","Cold Brew",180,"Cold brew bottles",1],["Cold Brew Tonic","Cold Brew",220,"Cold brew bottles",1],
    ["Espresso","Espresso",120,"Coffee beans",0.018],["Americano","Espresso",140,"Coffee beans",0.018],["Cappuccino","Espresso",170,"Milk",0.15],
    ["Latte","Espresso",180,"Milk",0.2],["V60 Pour Over","Slow Bar",230,"Coffee beans",0.02],["Aeropress","Slow Bar",230,"Coffee beans",0.02],
    ["Chicken Florentine Sandwich","Florentine Sandwiches",280,"Florentine bread",1],["Veg Cheese Florentine","Florentine Sandwiches",240,"Florentine bread",1],
    ["Paneer Tikka Florentine","Florentine Sandwiches",260,"Florentine bread",1]]
    .map(([name,category,price,i,use]) => ({ id: id(), name, category, price, invId: I(i), use, createdAt: Date.now() }));
  await d.collection("menu").insertMany(m);
}
