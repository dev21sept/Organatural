// Imports historical orders from a Shopify "orders_export" CSV into the local database,
// so they show up in Orders admin / dashboard stats like any other order.
// Safe to run again: orders are matched by orderNumber and replaced (items re-created).
//
//   npm run import:orders
//
const fs = require('fs');
const path = require('path');
require('dotenv').config();
const sequelize = require('../config/db');
const { Order, OrderItem, Product } = require('../models');

const CSV_PATH = path.join(__dirname, 'data', 'orders_export_1.csv');

// --- Minimal RFC4180 CSV parser (handles quoted fields, embedded commas/newlines, "" escapes) ---
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let i = 0;
  const len = text.length;

  while (i < len) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false; i++; continue;
      }
      field += c; i++; continue;
    }
    if (c === '"') { inQuotes = true; i++; continue; }
    if (c === ',') { row.push(field); field = ''; i++; continue; }
    if (c === '\r') { i++; continue; }
    if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue; }
    field += c; i++;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function toRecords(rows) {
  const header = rows[0];
  const records = [];
  for (let r = 1; r < rows.length; r++) {
    if (rows[r].length === 1 && rows[r][0] === '') continue; // trailing blank line
    const rec = {};
    header.forEach((h, idx) => { rec[h] = rows[r][idx] !== undefined ? rows[r][idx] : ''; });
    records.push(rec);
  }
  return records;
}

function num(v, fallback = 0) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
}

function mapPaymentStatus(financialStatus) {
  switch ((financialStatus || '').toLowerCase()) {
    case 'paid': return 'paid';
    case 'partially_paid': return 'paid';
    case 'refunded': return 'refunded';
    case 'partially_refunded': return 'refunded';
    case 'voided': return 'failed';
    case 'pending': default: return 'pending';
  }
}

function mapPaymentMethod(paymentMethodField) {
  const v = (paymentMethodField || '').toLowerCase();
  if (v.includes('cash on delivery') || v.includes('cod')) return 'cod';
  return 'online';
}

function mapStatus(fulfillmentStatus, cancelledAt) {
  if (cancelledAt && cancelledAt.trim()) return 'cancelled';
  switch ((fulfillmentStatus || '').toLowerCase()) {
    case 'fulfilled': return 'delivered';
    case 'partial': return 'processing';
    case 'unfulfilled': default: return 'pending';
  }
}

function parseShopifyDate(v) {
  if (!v) return new Date();
  const d = new Date(v.replace(' ', 'T').replace(' +', '+'));
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function buildAddress(rec) {
  const parts = [
    rec['Shipping Name'],
    rec['Shipping Street'],
    [rec['Shipping City'], rec['Shipping Province'], rec['Shipping Zip']].filter(Boolean).join(', '),
    rec['Shipping Country'],
    rec['Shipping Phone'] ? `Phone: ${rec['Shipping Phone']}` : '',
  ].filter((p) => p && p.trim());
  return parts.join('\n') || 'N/A';
}

function extractRazorpayTxnId(noteAttributes) {
  if (!noteAttributes) return null;
  const match = noteAttributes.match(/Razorpay_txn_id:\s*(\S+)/i);
  return match ? match[1] : null;
}

// "Date Bite (No Added Sugar) - 400g" -> { base: "Date Bite (No Added Sugar)", variant: "400g" }
function splitLineitemTitle(name) {
  const idx = name.lastIndexOf(' - ');
  if (idx === -1) return { base: name.trim(), variant: null };
  return { base: name.slice(0, idx).trim(), variant: name.slice(idx + 3).trim() };
}

async function run() {
  await sequelize.authenticate();

  const csvText = fs.readFileSync(CSV_PATH, 'utf8');
  const records = toRecords(parseCsv(csvText));

  // Group rows by order Name, carrying forward header-level fields from the first row of each order.
  const orders = new Map();
  for (const rec of records) {
    const name = rec['Name'];
    if (!name) continue;
    if (!orders.has(name)) orders.set(name, { header: rec, items: [] });
    const group = orders.get(name);
    if (rec['Lineitem name']) {
      group.items.push({
        name: rec['Lineitem name'],
        qty: parseInt(rec['Lineitem quantity'], 10) || 1,
        price: num(rec['Lineitem price']),
        sku: rec['Lineitem sku'] || null,
      });
    }
  }

  // Preload products for title matching.
  const products = await Product.findAll();
  const byTitle = new Map(products.map((p) => [p.title.toLowerCase().trim(), p]));

  let created = 0;
  let updated = 0;
  let skippedNoItems = 0;

  for (const [orderNumber, group] of orders) {
    const rec = group.header;
    if (!group.items.length) { skippedNoItems++; continue; }

    const customerName = rec['Billing Name'] || rec['Shipping Name'] || 'Guest';
    const customerEmail = rec['Email'] && rec['Email'].trim() ? rec['Email'].trim() : 'no-email@organatural.in';
    const customerPhone = rec['Phone'] || rec['Billing Phone'] || rec['Shipping Phone'] || null;

    const fields = {
      customerId: null,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress: buildAddress(rec),
      subtotal: num(rec['Subtotal']),
      shippingFee: num(rec['Shipping']),
      discount: num(rec['Discount Amount']),
      couponCode: rec['Discount Code'] && rec['Discount Code'].trim() ? rec['Discount Code'].trim() : null,
      totalAmount: num(rec['Total']),
      paymentMethod: mapPaymentMethod(rec['Payment Method']),
      paymentStatus: mapPaymentStatus(rec['Financial Status']),
      status: mapStatus(rec['Fulfillment Status'], rec['Cancelled at']),
      razorpayOrderId: extractRazorpayTxnId(rec['Note Attributes']),
    };

    let order = await Order.findOne({ where: { orderNumber } });
    if (order) {
      await order.update(fields);
      await OrderItem.destroy({ where: { orderId: order.id } });
      updated++;
    } else {
      order = await Order.create({ orderNumber, ...fields });
      created++;
    }

    // Backdate createdAt to match the original order date (bulk UPDATE bypasses timestamps hook).
    await sequelize.query('UPDATE orders SET createdAt = ? WHERE id = ?', {
      replacements: [parseShopifyDate(rec['Created at']), order.id],
    });

    const itemRows = group.items.map((item) => {
      const { base, variant } = splitLineitemTitle(item.name);
      const product = byTitle.get(base.toLowerCase());
      return {
        orderId: order.id,
        productId: product ? product.id : null,
        title: item.name,
        variant,
        image: null,
        price: item.price,
        quantity: item.qty,
      };
    });
    await OrderItem.bulkCreate(itemRows);
  }

  console.log(`Done. ${created} orders created, ${updated} updated, ${skippedNoItems} skipped (no line items). Total distinct orders in file: ${orders.size}.`);
  process.exit(0);
}

run().catch((err) => {
  console.error('Order import failed:', err);
  process.exit(1);
});
