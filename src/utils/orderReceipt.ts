import { CustomDeliveryCharges, StoreOrder, StoreOrderStatus, StoreProduct } from '../types';

export interface DeliveryChargeOption {
  key: keyof CustomDeliveryCharges;
  label: string;
  chargeText: string;
  fee: number;
}

export const DELIVERY_CHARGE_FIELDS: {
  key: keyof CustomDeliveryCharges;
  label: string;
  placeholder: string;
}[] = [
  {
    key: 'courier',
    label: 'কুরিয়ার ডেলিভারি চার্জ',
    placeholder: 'যেমন: ১২০ টাকা বা 120 (ফাঁকা রাখলে দেখাবে না)',
  },
  {
    key: 'home',
    label: 'হোম ডেলিভারি চার্জ',
    placeholder: 'যেমন: ৬০ টাকা বা 60 (ফাঁকা রাখলে দেখাবে না)',
  },
  {
    key: 'chandpurUpazilas',
    label: 'চাঁদপুর জেলার সকল উপজেলার জন্য চার্জ',
    placeholder: 'যেমন: ৮০ টাকা বা 80 (ফাঁকা রাখলে দেখাবে না)',
  },
  {
    key: 'outsideChandpurCourier',
    label: 'চাঁদপুর জেলার বাহিরে কুরিয়ার ডেলিভারি চার্জ',
    placeholder: 'যেমন: ১৫০ টাকা বা 150 (ফাঁকা রাখলে দেখাবে না)',
  },
];

const BN_DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function toAsciiDigits(text: string): string {
  return text.replace(/[০-৯]/g, (ch) => BN_DIGIT_MAP[ch] ?? ch);
}

export function parseChargeAmount(raw?: string): number {
  if (!raw) return 0;
  const normalized = toAsciiDigits(raw).replace(/,/g, '');
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) return 0;
  const parsed = parseFloat(match[0]);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function getAvailableDeliveryOptions(product: StoreProduct): DeliveryChargeOption[] {
  const custom = product.customDeliveryCharges;
  if (!custom) return [];

  const options: DeliveryChargeOption[] = [];
  for (const field of DELIVERY_CHARGE_FIELDS) {
    const rawVal = custom[field.key];
    if (rawVal !== undefined && rawVal.trim() !== '') {
      options.push({
        key: field.key,
        label: field.label,
        chargeText: rawVal.trim(),
        fee: parseChargeAmount(rawVal),
      });
    }
  }
  return options;
}

export function getOrderStatusMeta(status: StoreOrderStatus): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case 'confirmed':
      return {
        label: 'কনফার্মড',
        badgeClass: 'bg-sky-100 text-sky-900 border-sky-200',
      };
    case 'delivered':
      return {
        label: 'ডেলিভারড',
        badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
      };
    case 'cancelled':
      return {
        label: 'বাতিল',
        badgeClass: 'bg-rose-100 text-rose-900 border-rose-200',
      };
    case 'pending':
    default:
      return {
        label: 'পেন্ডিং',
        badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
      };
  }
}

export function formatOrderDateBn(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    return new Intl.DateTimeFormat('bn-BD', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return isoString;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const testLine = `${current} ${words[i]}`;
    if (ctx.measureText(testLine).width <= maxWidth) {
      current = testLine;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

/**
 * Generates a crisp PNG receipt directly via Canvas and triggers immediate file download
 * (Works cleanly inside sandboxed iframes without window.open or popups)
 */
export function downloadOrderReceiptPng(order: StoreOrder): void {
  const width = 900;
  const padding = 56;
  const innerWidth = width - padding * 2;

  // Pre-measure wrapped lines for address and note
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) return;

  mCtx.font = '500 22px "Noto Sans Bengali", "Nikosh", system-ui, sans-serif';
  const addressLines = wrapCanvasText(mCtx, order.customerAddress || 'প্রদান করা হয়নি', innerWidth - 180);
  const noteLines = order.customerNote
    ? wrapCanvasText(mCtx, order.customerNote, innerWidth - 180)
    : [];
  const productLines = wrapCanvasText(mCtx, order.productTitleBn, innerWidth - 260);
  const deliveryLines = wrapCanvasText(
    mCtx,
    `${order.deliveryOptionLabel}${order.deliveryChargeText ? ` (${order.deliveryChargeText})` : ''}`,
    innerWidth - 240
  );

  const extraCustomerHeight = Math.max(0, addressLines.length - 1) * 30 + (noteLines.length > 0 ? noteLines.length * 30 + 14 : 0);
  const extraProductHeight = Math.max(0, productLines.length - 1) * 30 + Math.max(0, deliveryLines.length - 1) * 28;
  const totalHeight = 1040 + extraCustomerHeight + extraProductHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, width, totalHeight);

  // Outer card border
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#D6D3D1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(24, 24, width - 48, totalHeight - 48, 24);
  ctx.fill();
  ctx.stroke();

  // Header Banner
  const grad = ctx.createLinearGradient(24, 24, width - 24, 200);
  grad.addColorStop(0, '#064E3B');
  grad.addColorStop(1, '#0F766E');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(24, 24, width - 48, 172, [24, 24, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#FCD34D';
  ctx.font = '700 20px "Noto Sans Bengali", system-ui, sans-serif';
  ctx.fillText('FRAME STORE • OFFICIAL ORDER RECEIPT', padding, 76);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 38px "Noto Sans Bengali", "Nikosh", system-ui, sans-serif';
  ctx.fillText('ফ্রেম অব চাঁদপুর', padding, 128);

  ctx.fillStyle = '#D1FAE5';
  ctx.font = '500 21px "Noto Sans Bengali", system-ui, sans-serif';
  ctx.fillText('অর্ডার রিসিট ও মূল্য বিবরণী (Cash on Delivery)', padding, 166);

  // Order Ref & Date Box
  let y = 236;
  ctx.fillStyle = '#F5F5F4';
  ctx.beginPath();
  ctx.roundRect(padding, y, innerWidth, 92, 16);
  ctx.fill();

  ctx.fillStyle = '#57534E';
  ctx.font = '600 18px "Noto Sans Bengali", system-ui, sans-serif';
  ctx.fillText('অর্ডার রেফারেন্স', padding + 22, y + 34);
  ctx.fillText('অর্ডারের তারিখ ও সময়', padding + 390, y + 34);

  ctx.fillStyle = '#065F46';
  ctx.font = '800 26px monospace';
  ctx.fillText(order.orderReference, padding + 22, y + 70);

  ctx.fillStyle = '#1C1917';
  ctx.font = '600 21px "Noto Sans Bengali", system-ui, sans-serif';
  ctx.fillText(formatOrderDateBn(order.createdAt), padding + 390, y + 70);

  // Customer Section
  y += 126;
  ctx.fillStyle = '#064E3B';
  ctx.font = '700 23px "Noto Sans Bengali", system-ui, sans-serif';
  ctx.fillText('ক্রেতার তথ্য (Customer Details)', padding, y);

  y += 16;
  ctx.strokeStyle = '#E7E5E4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padding, y);
  ctx.lineTo(width - padding, y);
  ctx.stroke();

  y += 38;
  const drawInfoRow = (label: string, lines: string[]) => {
    ctx.fillStyle = '#57534E';
    ctx.font = '600 21px "Noto Sans Bengali", system-ui, sans-serif';
    ctx.fillText(label, padding, y);

    ctx.fillStyle = '#1C1917';
    ctx.font = '600 22px "Noto Sans Bengali", system-ui, sans-serif';
    lines.forEach((line, idx) => {
      ctx.fillText(line, padding + 170, y + idx * 30);
    });
    y += Math.max(1, lines.length) * 30 + 10;
  };

  drawInfoRow('নাম:', [order.customerName]);
  drawInfoRow('মোবাইল:', [order.customerPhone]);
  drawInfoRow('ঠিকানা:', addressLines);
  if (noteLines.length > 0) {
    drawInfoRow('বিশেষ নোট:', noteLines);
  }

  // Order Items & Pricing Section
  y += 22;
  ctx.fillStyle = '#064E3B';
  ctx.font = '700 23px "Noto Sans Bengali", system-ui, sans-serif';
  ctx.fillText('পণ্য ও বিলের হিসাব (Order Summary)', padding, y);

  y += 16;
  ctx.strokeStyle = '#E7E5E4';
  ctx.beginPath();
  ctx.moveTo(padding, y);
  ctx.lineTo(width - padding, y);
  ctx.stroke();

  y += 38;
  const drawBillRow = (leftLines: string[], rightText: string, highlight = false) => {
    ctx.fillStyle = highlight ? '#065F46' : '#292524';
    ctx.font = `${highlight ? '700' : '600'} 21px "Noto Sans Bengali", system-ui, sans-serif`;
    leftLines.forEach((line, idx) => {
      ctx.fillText(line, padding, y + idx * 28);
    });

    ctx.textAlign = 'right';
    ctx.font = `700 22px "Noto Sans Bengali", system-ui, sans-serif`;
    ctx.fillText(rightText, width - padding, y);
    ctx.textAlign = 'left';

    y += Math.max(1, leftLines.length) * 28 + 16;
  };

  drawBillRow(productLines, `৳ ${order.unitPrice} / ${order.unit}`);
  drawBillRow([`পরিমাণ: ${order.quantity} ${order.unit}`], `৳ ${order.itemsTotal}`);
  drawBillRow([`প্যাকেজিং: ${order.packagingName || 'সাধারণ'}`], `৳ ${order.packagingCost}`);
  drawBillRow(deliveryLines, `৳ ${order.deliveryCost}`);

  if (order.savings > 0) {
    drawBillRow(['অফারে মোট সাশ্রয়'], `- ৳ ${order.savings}`, true);
  }

  // Grand Total Banner
  y += 12;
  ctx.fillStyle = '#064E3B';
  ctx.beginPath();
  ctx.roundRect(padding, y, innerWidth, 88, 16);
  ctx.fill();

  ctx.fillStyle = '#FCD34D';
  ctx.font = '700 18px "Noto Sans Bengali", system-ui, sans-serif';
  ctx.fillText('সর্বমোট প্রদেয় বিল (ক্যাশ অন ডেলিভারি)', padding + 24, y + 34);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px "Noto Sans Bengali", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`৳ ${order.grandTotal}`, width - padding - 24, y + 58);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#A7F3D0';
  ctx.font = '500 19px "Noto Sans Bengali", system-ui, sans-serif';
  ctx.fillText(`স্ট্যাটাস: ${getOrderStatusMeta(order.status).label}`, padding + 24, y + 66);

  // Footer note
  const footerY = totalHeight - 66;
  ctx.fillStyle = '#78716C';
  ctx.font = '500 18px "Noto Sans Bengali", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'ফ্রেম অব চাঁদপুর — চাঁদপুরের খাঁটি পণ্যের বিশ্বস্ত ঠিকানা • ধন্যবাদ!',
    width / 2,
    footerY
  );
  ctx.textAlign = 'left';

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `receipt-${order.orderReference}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function printViaHiddenIframe(htmlContent: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(htmlContent);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1500);
    }
  };

  setTimeout(triggerPrint, 250);
}

export function printOrderReceipt(order: StoreOrder): void {
  const statusMeta = getOrderStatusMeta(order.status);
  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <title>অর্ডার রিসিট - ${escapeHtml(order.orderReference)}</title>
  <style>
    * { box-sizing: border-box; font-family: "Noto Sans Bengali", "Nikosh", system-ui, -apple-system, sans-serif; }
    body { margin: 0; padding: 24px; color: #1c1917; background: #fff; }
    .receipt { max-width: 680px; margin: 0 auto; border: 1.5px solid #d6d3d1; border-radius: 14px; overflow: hidden; }
    .header { background: #064e3b; color: #fff; padding: 22px 26px; display: flex; justify-content: space-between; align-items: center; }
    .header h1 { margin: 4px 0 0; font-size: 24px; }
    .header .sub { font-size: 12px; color: #fcd34d; letter-spacing: 0.08em; font-weight: 700; }
    .meta { display: flex; justify-content: space-between; gap: 16px; background: #f5f5f4; padding: 14px 26px; border-bottom: 1px solid #e7e5e4; font-size: 13px; }
    .section { padding: 18px 26px; border-bottom: 1px solid #e7e5e4; }
    .section h2 { margin: 0 0 10px; font-size: 15px; color: #064e3b; border-bottom: 1px dashed #d6d3d1; padding-bottom: 6px; }
    .row { display: flex; justify-content: space-between; gap: 16px; padding: 5px 0; font-size: 14px; }
    .label { color: #57534e; font-weight: 600; min-width: 130px; }
    .val { font-weight: 600; text-align: right; }
    .val-left { font-weight: 600; flex: 1; }
    .total-box { background: #064e3b; color: #fff; padding: 16px 26px; display: flex; justify-content: space-between; align-items: center; }
    .total-box .amount { font-size: 24px; font-weight: 800; color: #fcd34d; }
    .footer { text-align: center; padding: 14px; font-size: 12px; color: #78716c; }
    @media print {
      body { padding: 0; }
      .receipt { border-color: #a8a29e; }
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="header">
      <div>
        <div class="sub">FRAME STORE • OFFICIAL RECEIPT</div>
        <h1>ফ্রেম অব চাঁদপুর</h1>
      </div>
      <div style="text-align:right">
        <div style="font-size:12px; opacity:0.85;">অর্ডার রেফারেন্স</div>
        <div style="font-size:18px; font-weight:800; font-family:monospace;">${escapeHtml(order.orderReference)}</div>
      </div>
    </div>

    <div class="meta">
      <div><strong>তারিখ:</strong> ${escapeHtml(formatOrderDateBn(order.createdAt))}</div>
      <div><strong>স্ট্যাটাস:</strong> ${escapeHtml(statusMeta.label)}</div>
    </div>

    <div class="section">
      <h2>ক্রেতার তথ্য</h2>
      <div class="row"><span class="label">নাম:</span><span class="val-left">${escapeHtml(order.customerName)}</span></div>
      <div class="row"><span class="label">মোবাইল নম্বর:</span><span class="val-left">${escapeHtml(order.customerPhone)}</span></div>
      <div class="row"><span class="label">ডেলিভারি ঠিকানা:</span><span class="val-left">${escapeHtml(order.customerAddress)}</span></div>
      ${order.customerNote ? `<div class="row"><span class="label">বিশেষ নোট:</span><span class="val-left">${escapeHtml(order.customerNote)}</span></div>` : ''}
    </div>

    <div class="section" style="border-bottom:none;">
      <h2>পণ্য ও মূল্য বিবরণী</h2>
      <div class="row"><span>${escapeHtml(order.productTitleBn)}</span><span class="val">৳ ${order.unitPrice} / ${escapeHtml(order.unit)}</span></div>
      <div class="row"><span>পরিমাণ: ${order.quantity} ${escapeHtml(order.unit)}</span><span class="val">৳ ${order.itemsTotal}</span></div>
      <div class="row"><span>প্যাকেজিং: ${escapeHtml(order.packagingName || 'সাধারণ')}</span><span class="val">৳ ${order.packagingCost}</span></div>
      <div class="row"><span>ডেলিভারি: ${escapeHtml(order.deliveryOptionLabel)}${order.deliveryChargeText ? ` (${escapeHtml(order.deliveryChargeText)})` : ''}</span><span class="val">৳ ${order.deliveryCost}</span></div>
      ${order.savings > 0 ? `<div class="row" style="color:#047857;"><span>অফারে সাশ্রয়</span><span class="val">- ৳ ${order.savings}</span></div>` : ''}
    </div>

    <div class="total-box">
      <div>
        <div style="font-size:12px; opacity:0.85;">পেমেন্ট মাধ্যম: ক্যাশ অন ডেলিভারি</div>
        <div style="font-size:16px; font-weight:700;">সর্বমোট প্রদেয় বিল</div>
      </div>
      <div class="amount">৳ ${order.grandTotal}</div>
    </div>

    <div class="footer">
      ফ্রেম অব চাঁদপুর • চাঁদপুরের খাঁটি পণ্যের অফিসিয়াল স্টোর • ধন্যবাদ!
    </div>
  </div>
</body>
</html>`;

  printViaHiddenIframe(html);
}

export function printOrdersReport(
  orders: StoreOrder[],
  filterTitle: string,
  summary: {
    totalOrders: number;
    totalQuantity: number;
    totalDeliveryAndPackaging: number;
    totalRevenue: number;
  }
): void {
  const rowsHtml = orders
    .map((o, idx) => {
      const st = getOrderStatusMeta(o.status).label;
      return `<tr>
        <td>${idx + 1}</td>
        <td style="font-family:monospace;font-weight:700;">${escapeHtml(o.orderReference)}</td>
        <td>${escapeHtml(formatOrderDateBn(o.createdAt))}</td>
        <td><strong>${escapeHtml(o.customerName)}</strong><br/><small>${escapeHtml(o.customerPhone)}</small><br/><small>${escapeHtml(o.customerAddress)}</small></td>
        <td>${escapeHtml(o.productTitleBn)} (${o.quantity} ${escapeHtml(o.unit)})</td>
        <td>${escapeHtml(o.deliveryOptionLabel)}<br/><small>৳ ${o.deliveryCost}</small></td>
        <td>${escapeHtml(st)}</td>
        <td style="text-align:right;font-weight:700;">৳ ${o.grandTotal}</td>
      </tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <title>বিক্রয় ও অর্ডার রিপোর্ট - ফ্রেম অব চাঁদপুর</title>
  <style>
    * { box-sizing: border-box; font-family: "Noto Sans Bengali", "Nikosh", system-ui, sans-serif; }
    body { margin: 0; padding: 20px; color: #1c1917; font-size: 12px; }
    .top { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #064e3b; padding-bottom: 12px; margin-bottom: 16px; }
    .top h1 { margin: 0; font-size: 20px; color: #064e3b; }
    .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
    .card { border: 1px solid #d6d3d1; border-radius: 8px; padding: 10px 12px; background: #fafaf9; }
    .card .lbl { font-size: 11px; color: #57534e; }
    .card .val { font-size: 18px; font-weight: 800; color: #064e3b; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #d6d3d1; padding: 7px 8px; text-align: left; vertical-align: top; }
    th { background: #064e3b; color: #fff; font-size: 11px; }
    tr:nth-child(even) { background: #fafaf9; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="top">
    <div>
      <h1>ফ্রেম অব চাঁদপুর • Frame Store অর্ডার রিপোর্ট</h1>
      <div style="margin-top:4px; color:#57534e;">ফিল্টার: <strong>${escapeHtml(filterTitle)}</strong></div>
    </div>
    <div style="text-align:right; color:#57534e;">
      প্রিন্ট তারিখ: ${escapeHtml(formatOrderDateBn(new Date().toISOString()))}
    </div>
  </div>

  <div class="cards">
    <div class="card"><div class="lbl">মোট অর্ডার</div><div class="val">${summary.totalOrders} টি</div></div>
    <div class="card"><div class="lbl">মোট পণ্যের পরিমাণ</div><div class="val">${summary.totalQuantity} ইউনিট</div></div>
    <div class="card"><div class="lbl">প্যাকেজিং ও ডেলিভারি</div><div class="val">৳ ${summary.totalDeliveryAndPackaging}</div></div>
    <div class="card"><div class="lbl">সর্বমোট অর্ডার মূল্য</div><div class="val">৳ ${summary.totalRevenue}</div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>অর্ডার আইডি</th>
        <th>তারিখ ও সময়</th>
        <th>ক্রেতার তথ্য</th>
        <th>পণ্য ও পরিমাণ</th>
        <th>ডেলিভারি</th>
        <th>স্ট্যাটাস</th>
        <th style="text-align:right;">মোট বিল</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="8" style="text-align:center;padding:18px;">কোনো অর্ডার পাওয়া যায়নি</td></tr>'}
    </tbody>
  </table>
</body>
</html>`;

  printViaHiddenIframe(html);
}

export function downloadOrdersCsvReport(orders: StoreOrder[], filenameBase: string): void {
  const headers = [
    'অর্ডার রেফারেন্স',
    'তারিখ',
    'ক্রেতার নাম',
    'মোবাইল নম্বর',
    'ঠিকানা',
    'পণ্য',
    'একক মূল্য',
    'পরিমাণ',
    'একক',
    'প্যাকেজিং',
    'প্যাকেজিং খরচ',
    'ডেলিভারি ধরন',
    'ডেলিভারি চার্জ',
    'সাশ্রয়',
    'সর্বমোট বিল',
    'স্ট্যাটাস',
    'নোট',
  ];

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = orders.map((o) =>
    [
      o.orderReference,
      formatOrderDateBn(o.createdAt),
      o.customerName,
      o.customerPhone,
      o.customerAddress,
      o.productTitleBn,
      o.unitPrice,
      o.quantity,
      o.unit,
      o.packagingName,
      o.packagingCost,
      o.deliveryOptionLabel,
      o.deliveryCost,
      o.savings,
      o.grandTotal,
      getOrderStatusMeta(o.status).label,
      o.customerNote || '',
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenameBase}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
