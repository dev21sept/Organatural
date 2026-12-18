// Pushes a confirmed order to Shipmozo for shipping — just the push, so it shows up as a new
// order in the Shipmozo panel. Courier assignment is done manually from there, by choice (not
// auto-assigned here).
// Spec: "API Setup Guide.pdf" (Shipmozo API Integration Guide).
const shipmozo = require('../config/shipmozoClient');
const { Order, OrderItem, Product } = require('../models');

const DEFAULT_WEIGHT_GRAMS = 300; // used only when a product has no weight on file
const DEFAULT_DIMENSIONS_CM = { length: 20, width: 15, height: 10 };

function toShipmozoOrderId(orderNumber) {
  return String(orderNumber).replace(/[^a-zA-Z0-9]/g, '').slice(0, 20);
}

function todayIST() {
  // IST = UTC+5:30
  const d = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

async function buildPushOrderPayload(order) {
  const items = await OrderItem.findAll({ where: { orderId: order.id } });
  const productIds = items.map((i) => i.productId).filter(Boolean);
  const products = await Product.findAll({ where: { id: productIds } });
  const byId = new Map(products.map((p) => [p.id, p]));

  let totalWeight = 0;
  const product_detail = items.map((item) => {
    const product = item.productId ? byId.get(item.productId) : null;
    const weight = Number(product?.weight) || DEFAULT_WEIGHT_GRAMS;
    totalWeight += weight * item.quantity;
    return {
      name: item.title,
      sku_number: product?.sku || undefined,
      quantity: item.quantity,
      unit_price: Number(item.price),
      product_category: 'Other',
    };
  });

  const isCod = order.paymentMethod === 'cod';

  return {
    order_id: toShipmozoOrderId(order.orderNumber),
    order_date: todayIST(),
    consignee_name: order.customerName,
    consignee_phone: Number(String(order.customerPhone || '').replace(/\D/g, '').slice(-10)),
    consignee_email: order.customerEmail !== 'no-email@organatural.in' ? order.customerEmail : undefined,
    consignee_address_line_one: order.shippingLine1 || order.shippingAddress,
    consignee_address_line_two: order.shippingLine2 || undefined,
    consignee_pin_code: Number(order.shippingPincode),
    consignee_city: order.shippingCity,
    consignee_state: order.shippingState,
    product_detail,
    payment_type: isCod ? 'COD' : 'PREPAID',
    cod_amount: isCod ? String(order.totalAmount) : undefined,
    weight: Math.max(1, Math.round(totalWeight)),
    length: DEFAULT_DIMENSIONS_CM.length,
    width: DEFAULT_DIMENSIONS_CM.width,
    height: DEFAULT_DIMENSIONS_CM.height,
    warehouse_id: process.env.SHIPMOZO_WAREHOUSE_ID,
    type_of_package: 'SPS',
  };
}

// Main entry point: just pushes the order to Shipmozo so it appears as a new order there.
// Courier assignment is left to be done manually from the Shipmozo panel, on purpose.
// Safe to call more than once for the same order — Shipmozo treats a repeat Push Order as
// success ("Order is already scheduled"), and we also skip if we've already recorded a push.
async function pushOrderToShipmozo(orderId) {
  const order = await Order.findByPk(orderId);
  if (!order) return;
  if (order.shipmozoStatus === 'pushed' || order.shipmozoStatus === 'assigned') return;

  if (!order.shippingPincode) {
    await order.update({ shipmozoStatus: 'failed', shipmozoError: 'Missing structured shipping pincode/city/state' });
    return;
  }
  if (!process.env.SHIPMOZO_WAREHOUSE_ID) {
    await order.update({ shipmozoStatus: 'failed', shipmozoError: 'SHIPMOZO_WAREHOUSE_ID not configured' });
    return;
  }

  try {
    const payload = await buildPushOrderPayload(order);
    const pushResult = await shipmozo.post('/push-order', payload);
    const shipmozoOrderId = pushResult.order_id;

    await order.update({ shipmozoStatus: 'pushed', shipmozoOrderId, shipmozoError: null });
  } catch (err) {
    console.error(`[shipmozo] push failed for order ${order.orderNumber}:`, err.message);
    await order.update({ shipmozoStatus: 'failed', shipmozoError: err.message }).catch(() => {});
  }
}

module.exports = { pushOrderToShipmozo, buildPushOrderPayload };
