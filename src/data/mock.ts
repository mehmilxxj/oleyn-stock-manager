// Temporary placeholder data for the interface. Replace with real queries when the
// backend is connected; pages should keep reading through these shapes.

export type Category =
  | "rice" | "oil" | "flour" | "sugar" | "lentils" | "spices" | "beverages" | "household";
export type Unit = "bag" | "jar" | "bottle" | "pack" | "case";

export type Product = {
  id: string; sku: string; name: string; nameBn: string; category: Category; unit: Unit;
  stock: number; reorderLevel: number; cost: number; price: number;
};

export const products: Product[] = [
  { id: "p1", sku: "RIC-001", name: "Miniket Rice 50kg", nameBn: "মিনিকেট চাল ৫০ কেজি", category: "rice", unit: "bag", stock: 84, reorderLevel: 30, cost: 3150, price: 3320 },
  { id: "p2", sku: "RIC-002", name: "Nazirshail Rice 50kg", nameBn: "নাজিরশাইল চাল ৫০ কেজি", category: "rice", unit: "bag", stock: 22, reorderLevel: 25, cost: 3600, price: 3790 },
  { id: "p3", sku: "OIL-001", name: "Soybean Oil 5L", nameBn: "সয়াবিন তেল ৫ লিটার", category: "oil", unit: "jar", stock: 140, reorderLevel: 60, cost: 790, price: 835 },
  { id: "p4", sku: "OIL-002", name: "Mustard Oil 1L", nameBn: "সরিষার তেল ১ লিটার", category: "oil", unit: "bottle", stock: 0, reorderLevel: 40, cost: 265, price: 290 },
  { id: "p5", sku: "FLR-001", name: "Atta 2kg", nameBn: "আটা ২ কেজি", category: "flour", unit: "pack", stock: 210, reorderLevel: 80, cost: 108, price: 120 },
  { id: "p6", sku: "FLR-002", name: "Maida 2kg", nameBn: "ময়দা ২ কেজি", category: "flour", unit: "pack", stock: 64, reorderLevel: 60, cost: 124, price: 138 },
  { id: "p7", sku: "SUG-001", name: "Sugar 50kg", nameBn: "চিনি ৫০ কেজি", category: "sugar", unit: "bag", stock: 18, reorderLevel: 20, cost: 6150, price: 6400 },
  { id: "p8", sku: "DAL-001", name: "Masoor Dal 25kg", nameBn: "মসুর ডাল ২৫ কেজি", category: "lentils", unit: "bag", stock: 46, reorderLevel: 15, cost: 2900, price: 3080 },
  { id: "p9", sku: "SPC-001", name: "Turmeric Powder 500g", nameBn: "হলুদ গুঁড়া ৫০০ গ্রাম", category: "spices", unit: "pack", stock: 320, reorderLevel: 100, cost: 148, price: 170 },
  { id: "p10", sku: "SPC-002", name: "Chilli Powder 500g", nameBn: "মরিচ গুঁড়া ৫০০ গ্রাম", category: "spices", unit: "pack", stock: 75, reorderLevel: 100, cost: 185, price: 210 },
  { id: "p11", sku: "BEV-001", name: "Tea 400g", nameBn: "চা পাতা ৪০০ গ্রাম", category: "beverages", unit: "pack", stock: 190, reorderLevel: 50, cost: 205, price: 228 },
  { id: "p12", sku: "HSE-001", name: "Laundry Soap (48 pcs)", nameBn: "কাপড় কাচা সাবান (৪৮ পিস)", category: "household", unit: "case", stock: 33, reorderLevel: 12, cost: 1010, price: 1100 },
];

export type StockStatus = "ok" | "low" | "out";
export const stockStatus = (p: Pick<Product, "stock" | "reorderLevel">): StockStatus =>
  p.stock <= 0 ? "out" : p.stock <= p.reorderLevel ? "low" : "ok";

export type Customer = {
  id: string; shop: string; shopBn: string; owner: string; ownerBn: string;
  area: string; areaBn: string; phone: string; due: number; creditLimit: number; lastPayment: string;
};

export const customers: Customer[] = [
  { id: "c1", shop: "Rahim Store", shopBn: "রহিম স্টোর", owner: "Abdur Rahim", ownerBn: "আব্দুর রহিম", area: "Mirpur-10", areaBn: "মিরপুর-১০", phone: "01711-234567", due: 48500, creditLimit: 100000, lastPayment: "2026-11-26" },
  { id: "c2", shop: "Bismillah Traders", shopBn: "বিসমিল্লাহ ট্রেডার্স", owner: "Kamal Hossain", ownerBn: "কামাল হোসেন", area: "Uttara", areaBn: "উত্তরা", phone: "01819-456123", due: 126000, creditLimit: 120000, lastPayment: "2026-10-29" },
  { id: "c3", shop: "Ma Enterprise", shopBn: "মা এন্টারপ্রাইজ", owner: "Shahana Akter", ownerBn: "শাহানা আক্তার", area: "Savar", areaBn: "সাভার", phone: "01912-778899", due: 0, creditLimit: 50000, lastPayment: "2026-11-28" },
  { id: "c4", shop: "Karim General Store", shopBn: "করিম জেনারেল স্টোর", owner: "Abdul Karim", ownerBn: "আব্দুল করিম", area: "Gazipur", areaBn: "গাজীপুর", phone: "01611-902345", due: 22300, creditLimit: 60000, lastPayment: "2026-11-20" },
  { id: "c5", shop: "Notun Bazar Store", shopBn: "নতুন বাজার স্টোর", owner: "Jashim Uddin", ownerBn: "জসিম উদ্দিন", area: "Badda", areaBn: "বাড্ডা", phone: "01715-663201", due: 74800, creditLimit: 80000, lastPayment: "2026-11-05" },
  { id: "c6", shop: "Sumon Departmental", shopBn: "সুমন ডিপার্টমেন্টাল", owner: "Sumon Mia", ownerBn: "সুমন মিয়া", area: "Mohammadpur", areaBn: "মোহাম্মদপুর", phone: "01534-118822", due: 0, creditLimit: 75000, lastPayment: "2026-11-29" },
  { id: "c7", shop: "Al-Amin Store", shopBn: "আল-আমিন স্টোর", owner: "Al-Amin", ownerBn: "আল-আমিন", area: "Keraniganj", areaBn: "কেরানীগঞ্জ", phone: "01818-340075", due: 15600, creditLimit: 40000, lastPayment: "2026-11-18" },
  { id: "c8", shop: "Bhai Bhai Traders", shopBn: "ভাই ভাই ট্রেডার্স", owner: "Rafiqul Islam", ownerBn: "রফিকুল ইসলাম", area: "Narayanganj", areaBn: "নারায়ণগঞ্জ", phone: "01730-554410", due: 91200, creditLimit: 90000, lastPayment: "2026-10-12" },
];

export type CustomerStatus = "clear" | "due" | "over";
export const customerStatus = (c: Pick<Customer, "due" | "creditLimit">): CustomerStatus =>
  c.due <= 0 ? "clear" : c.due > c.creditLimit ? "over" : "due";

export type PaymentStatus = "paid" | "partial" | "due";
export const paymentStatus = (total: number, paid: number): PaymentStatus =>
  paid >= total ? "paid" : paid > 0 ? "partial" : "due";

export type Invoice = { id: string; no: string; date: string; customerId: string; items: number; total: number; paid: number };

export const invoices: Invoice[] = [
  { id: "i1", no: "INV-1048", date: "2026-11-30", customerId: "c1", items: 4, total: 38400, paid: 20000 },
  { id: "i2", no: "INV-1047", date: "2026-11-30", customerId: "c6", items: 3, total: 21750, paid: 21750 },
  { id: "i3", no: "INV-1046", date: "2026-11-30", customerId: "c4", items: 2, total: 12300, paid: 0 },
  { id: "i4", no: "INV-1045", date: "2026-11-29", customerId: "c3", items: 5, total: 46200, paid: 46200 },
  { id: "i5", no: "INV-1044", date: "2026-11-29", customerId: "c5", items: 6, total: 58900, paid: 30000 },
  { id: "i6", no: "INV-1043", date: "2026-11-28", customerId: "c2", items: 8, total: 84500, paid: 0 },
  { id: "i7", no: "INV-1042", date: "2026-11-28", customerId: "c7", items: 2, total: 15600, paid: 0 },
  { id: "i8", no: "INV-1041", date: "2026-11-27", customerId: "c6", items: 4, total: 33250, paid: 33250 },
  { id: "i9", no: "INV-1040", date: "2026-11-26", customerId: "c8", items: 7, total: 71200, paid: 40000 },
  { id: "i10", no: "INV-1039", date: "2026-11-26", customerId: "c1", items: 3, total: 28500, paid: 28500 },
];

export type Purchase = { id: string; no: string; date: string; supplier: string; supplierBn: string; items: number; total: number; paid: number };

export const purchases: Purchase[] = [
  { id: "u1", no: "PUR-0212", date: "2026-11-29", supplier: "Rashid Rice Mill", supplierBn: "রশিদ রাইস মিল", items: 2, total: 315000, paid: 315000 },
  { id: "u2", no: "PUR-0211", date: "2026-11-27", supplier: "City Group", supplierBn: "সিটি গ্রুপ", items: 3, total: 186400, paid: 100000 },
  { id: "u3", no: "PUR-0210", date: "2026-11-25", supplier: "Meghna Group", supplierBn: "মেঘনা গ্রুপ", items: 4, total: 242800, paid: 242800 },
  { id: "u4", no: "PUR-0209", date: "2026-11-22", supplier: "Square Food", supplierBn: "স্কয়ার ফুড", items: 2, total: 74600, paid: 0 },
  { id: "u5", no: "PUR-0208", date: "2026-11-19", supplier: "Bashundhara Food", supplierBn: "বসুন্ধরা ফুড", items: 3, total: 128500, paid: 128500 },
  { id: "u6", no: "PUR-0207", date: "2026-11-15", supplier: "ACI Limited", supplierBn: "এসিআই লিমিটেড", items: 1, total: 50500, paid: 25000 },
];

export type MovementType = "in" | "out" | "adjust";
export type Movement = { id: string; date: string; productId: string; type: MovementType; qty: number; balance: number; ref: string; by: string; byBn: string };

export const movements: Movement[] = [
  { id: "m1", date: "2026-11-30", productId: "p1", type: "out", qty: -12, balance: 84, ref: "INV-1048", by: "Sabbir", byBn: "সাব্বির" },
  { id: "m2", date: "2026-11-30", productId: "p2", type: "out", qty: -12, balance: 22, ref: "INV-1048", by: "Sabbir", byBn: "সাব্বির" },
  { id: "m3", date: "2026-11-30", productId: "p3", type: "out", qty: -20, balance: 140, ref: "INV-1047", by: "Sabbir", byBn: "সাব্বির" },
  { id: "m4", date: "2026-11-30", productId: "p5", type: "out", qty: -30, balance: 210, ref: "INV-1046", by: "Nadia", byBn: "নাদিয়া" },
  { id: "m5", date: "2026-11-29", productId: "p1", type: "in", qty: 60, balance: 96, ref: "PUR-0212", by: "Mehmil", byBn: "মেহমিল" },
  { id: "m6", date: "2026-11-29", productId: "p2", type: "in", qty: 20, balance: 34, ref: "PUR-0212", by: "Mehmil", byBn: "মেহমিল" },
  { id: "m7", date: "2026-11-29", productId: "p7", type: "out", qty: -6, balance: 18, ref: "INV-1044", by: "Nadia", byBn: "নাদিয়া" },
  { id: "m8", date: "2026-11-28", productId: "p4", type: "out", qty: -15, balance: 0, ref: "INV-1043", by: "Sabbir", byBn: "সাব্বির" },
  { id: "m9", date: "2026-11-28", productId: "p10", type: "adjust", qty: -5, balance: 75, ref: "damaged", by: "Mehmil", byBn: "মেহমিল" },
  { id: "m10", date: "2026-11-27", productId: "p3", type: "in", qty: 80, balance: 160, ref: "PUR-0211", by: "Mehmil", byBn: "মেহমিল" },
  { id: "m11", date: "2026-11-27", productId: "p11", type: "out", qty: -24, balance: 190, ref: "INV-1041", by: "Nadia", byBn: "নাদিয়া" },
];

export const TODAY = "2026-11-30";

export const salesLast7Days = [
  { date: "2026-11-24", total: 54200 },
  { date: "2026-11-25", total: 61800 },
  { date: "2026-11-26", total: 99700 },
  { date: "2026-11-27", total: 33250 },
  { date: "2026-11-28", total: 100100 },
  { date: "2026-11-29", total: 105100 },
  { date: "2026-11-30", total: 72450 },
];

export const monthly = [
  { month: "Jun", monthBn: "জুন", sales: 1420000, purchases: 1180000 },
  { month: "Jul", monthBn: "জুলাই", sales: 1385000, purchases: 1120000 },
  { month: "Aug", monthBn: "আগস্ট", sales: 1610000, purchases: 1340000 },
  { month: "Sep", monthBn: "সেপ্টে", sales: 1540000, purchases: 1290000 },
  { month: "Oct", monthBn: "অক্টো", sales: 1725000, purchases: 1410000 },
  { month: "Nov", monthBn: "নভে", sales: 1890000, purchases: 1520000 },
];

export const topProducts = [
  { productId: "p1", revenue: 412000 },
  { productId: "p3", revenue: 298000 },
  { productId: "p7", revenue: 256000 },
  { productId: "p8", revenue: 187000 },
  { productId: "p5", revenue: 96000 },
];

export const duesAgeing = { days0: 162300, days30: 126000, days60: 90100 };

export const business = {
  name: "Khan Traders", nameBn: "খান ট্রেডার্স",
  owner: "Mehmil Khan", ownerBn: "মেহমিল খান",
  phone: "01700-000000",
  address: "Moulvibazar, Chawkbazar, Dhaka", addressBn: "মৌলভীবাজার, চকবাজার, ঢাকা",
};

export const team = [
  { id: "t1", name: "Mehmil Khan", nameBn: "মেহমিল খান", role: "owner" as const, phone: "01700-000000" },
  { id: "t2", name: "Sabbir Ahmed", nameBn: "সাব্বির আহমেদ", role: "salesperson" as const, phone: "01700-000001" },
  { id: "t3", name: "Nadia Islam", nameBn: "নাদিয়া ইসলাম", role: "salesperson" as const, phone: "01700-000002" },
];

export const productById = (id: string) => products.find((p) => p.id === id);
export const customerById = (id: string) => customers.find((c) => c.id === id);
