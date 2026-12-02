const PDFDocument = require('pdfkit');

function formatMoney(n) {
  return `Rs. ${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function generateInvoiceBuffer(order) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(22).fillColor('#2f5233').text('OrgaNatural', { continued: false });
    doc.fontSize(10).fillColor('#555').text('Natural, honest products made with care');
    doc.moveDown(1.5);

    doc.fontSize(16).fillColor('#000').text('Invoice', { align: 'right' });
    doc.fontSize(10).fillColor('#555')
      .text(`Order #: ${order.orderNumber}`, { align: 'right' })
      .text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, { align: 'right' })
      .text(`Payment: ${order.paymentMethod.toUpperCase()} (${order.paymentStatus})`, { align: 'right' });

    doc.moveDown(1.5);
    doc.fontSize(12).fillColor('#000').text('Bill To:', { underline: true });
    doc.fontSize(10).fillColor('#333')
      .text(order.customerName)
      .text(order.customerEmail)
      .text(order.customerPhone || '')
      .text(order.shippingAddress);

    doc.moveDown(1.5);

    const tableTop = doc.y;
    doc.fontSize(10).fillColor('#000');
    doc.text('Item', 50, tableTop, { width: 220, bold: true });
    doc.text('Qty', 280, tableTop, { width: 60 });
    doc.text('Price', 350, tableTop, { width: 80 });
    doc.text('Total', 440, tableTop, { width: 80 });
    doc.moveTo(50, tableTop + 16).lineTo(520, tableTop + 16).strokeColor('#ccc').stroke();

    let y = tableTop + 24;
    (order.items || []).forEach((item) => {
      doc.fontSize(10).fillColor('#333');
      doc.text(item.title, 50, y, { width: 220 });
      doc.text(String(item.quantity), 280, y, { width: 60 });
      doc.text(formatMoney(item.price), 350, y, { width: 80 });
      doc.text(formatMoney(item.price * item.quantity), 440, y, { width: 80 });
      y += 20;
    });

    doc.moveTo(50, y + 4).lineTo(520, y + 4).strokeColor('#ccc').stroke();
    y += 16;

    doc.fontSize(10).fillColor('#333');
    doc.text('Subtotal', 350, y, { width: 80 });
    doc.text(formatMoney(order.subtotal), 440, y, { width: 80 });
    y += 18;
    doc.text('Shipping', 350, y, { width: 80 });
    doc.text(formatMoney(order.shippingFee), 440, y, { width: 80 });
    y += 18;
    if (Number(order.discount) > 0) {
      doc.text('Discount', 350, y, { width: 80 });
      doc.text(`- ${formatMoney(order.discount)}`, 440, y, { width: 80 });
      y += 18;
    }

    doc.fontSize(12).fillColor('#000').font('Helvetica-Bold');
    doc.text('Total', 350, y, { width: 80 });
    doc.text(formatMoney(order.totalAmount), 440, y, { width: 80 });
    doc.font('Helvetica');

    doc.moveDown(3);
    doc.fontSize(9).fillColor('#888').text('Thank you for shopping with OrgaNatural!', 50, doc.y, { align: 'center', width: 470 });

    doc.end();
  });
}

module.exports = { generateInvoiceBuffer };
