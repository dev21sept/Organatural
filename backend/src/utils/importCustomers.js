// Imports customer leads (name, email, phone — no password, no website account) from a
// Shopify "customers_export" CSV, so they show up in Admin > Customers for reference/marketing,
// and links them to any already-imported orders that match by email or phone.
// Safe to run again: leads are matched by email and updated in place.
//
//   npm run import:customers
//
const fs = require('fs');
const path = require('path');
require('dotenv').config();
const { Op } = require('sequelize');
const sequelize = require('../config/db');
const { Customer, Order } = require('../models');

const CSV_PATH = path.join(__dirname, 'data', 'customers_export.csv');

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
    if (rows[r].length === 1 && rows[r][0] === '') continue;
    const rec = {};
    header.forEach((h, idx) => { rec[h] = rows[r][idx] !== undefined ? rows[r][idx] : ''; });
    records.push(rec);
  }
  return records;
}

// Shopify export prefixes IDs/phone numbers with a leading "'" so Excel keeps them as text.
function clean(v) {
  return (v || '').replace(/^'/, '').trim();
}

function normalizePhone(v) {
  const digits = clean(v).replace(/[^\d]/g, '');
  return digits || null;
}

async function run() {
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });

  const csvText = fs.readFileSync(CSV_PATH, 'utf8');
  const records = toRecords(parseCsv(csvText));

  let created = 0;
  let updated = 0;
  let skippedAccounts = 0;

  for (const rec of records) {
    const shopifyId = clean(rec['Customer ID']);
    const firstName = clean(rec['First Name']) || 'Customer';
    const lastName = clean(rec['Last Name']) || null;
    const phone = normalizePhone(rec['Phone']) || normalizePhone(rec['Default Address Phone']);
    const rawEmail = clean(rec['Email']);
    const email = rawEmail || `lead-${shopifyId || phone || Date.now()}@no-email.organatural.in`;

    let customer = await Customer.findOne({ where: { email } });
    if (customer) {
      if (customer.source !== 'import') { skippedAccounts++; continue; } // real website account, don't touch
      await customer.update({ firstName, lastName, phone: phone || customer.phone });
      updated++;
    } else {
      customer = await Customer.create({
        firstName, lastName, email, phone, password: null, status: 'active', source: 'import',
      });
      created++;
    }
  }

  // Link previously-imported orders to these leads by email, falling back to phone.
  const leads = await Customer.findAll({ where: { source: 'import' } });
  const byEmail = new Map(leads.map((c) => [c.email.toLowerCase(), c]));
  const byPhone = new Map(leads.filter((c) => c.phone).map((c) => [c.phone, c]));

  const orphanOrders = await Order.findAll({ where: { customerId: null } });
  let linked = 0;
  for (const order of orphanOrders) {
    let match = null;
    if (order.customerEmail && order.customerEmail !== 'no-email@organatural.in') {
      match = byEmail.get(order.customerEmail.toLowerCase());
    }
    if (!match && order.customerPhone) {
      match = byPhone.get((order.customerPhone || '').replace(/[^\d]/g, ''));
    }
    if (match) {
      await order.update({ customerId: match.id });
      linked++;
    }
  }

  console.log(`Done. ${created} leads created, ${updated} updated, ${skippedAccounts} skipped (already a real account). ${linked} existing orders linked to a lead.`);
  process.exit(0);
}

run().catch((err) => {
  console.error('Customer import failed:', err);
  process.exit(1);
});
