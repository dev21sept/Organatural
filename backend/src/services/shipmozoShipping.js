// Pushes a confirmed order to Shipmozo for shipping, and gets it assigned to a courier —
// fully automatic, no admin action needed.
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

// Main entry point: push the order, then try to get it assigned to a courier automatically.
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

    // Try the one-call path first (requires an Auto Assign rule set in the Shipmozo panel).
    try {
      const assigned = await shipmozo.post('/auto-assign-order', { order_id: shipmozoOrderId });
      await order.update({
        shipmozoStatus: 'assigned',
        shipmozoAwbNumber: assigned.awb_number,
        shipmozoCourier: assigned.courier_company,
      });
      return;
    } catch (autoAssignErr) {
      // No auto-assign rule configured (or no courier available that way) — fall back to
      // rate-calculator + manual assign so the order still gets shipped automatically.
      console.warn(`[shipmozo] auto-assign failed for order ${order.orderNumber}, falling back to rate-calculator:`, autoAssignErr.message);
    }

    const rates = await shipmozo.post('/rate-calculator', {
      pickup_pincode: Number(process.env.SHIPMOZO_PICKUP_PINCODE || 453331),
      delivery_pincode: Number(order.shippingPincode),
      payment_type: payload.payment_type,
      shipment_type: 'FORWARD',
      order_amount: Number(order.totalAmount),
      type_of_package: 'SPS',
      rov_type: 'ROV_OWNER',
      cod_amount: payload.cod_amount,
      weight: payload.weight,
      dimensions: [{ no_of_box: '1', length: String(payload.length), width: String(payload.width), height: String(payload.height) }],
    });

    if (!Array.isArray(rates) || !rates.length) {
      await order.update({ shipmozoError: 'No courier serviceable for this pincode' });
      return;
    }

    const cheapest = rates.slice().sort((a, b) => Number(a.total_charges) - Number(b.total_charges))[0];
    const assigned = await shipmozo.post('/assign-courier', { order_id: shipmozoOrderId, courier_id: Number(cheapest.id) });

    await order.update({
      shipmozoStatus: 'assigned',
      shipmozoAwbNumber: assigned.awb_number,
      shipmozoCourier: cheapest.name,
    });

    if (cheapest.pickups_automatically_scheduled === 'NO') {
      await shipmozo.post('/schedule-pickup', { order_id: shipmozoOrderId }).catch((e) => {
        console.warn(`[shipmozo] schedule-pickup failed for order ${order.orderNumber}:`, e.message);
      });
    }
  } catch (err) {
    console.error(`[shipmozo] push failed for order ${order.orderNumber}:`, err.message);
    await order.update({ shipmozoStatus: 'failed', shipmozoError: err.message }).catch(() => {});
  }
}

module.exports = { pushOrderToShipmozo, buildPushOrderPayload };
