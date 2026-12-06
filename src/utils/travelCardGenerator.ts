import {
  CHANDPUR_UPAZILAS,
  UpazilaId,
  VisitStatus,
  toBnDigits,
} from '../data/amarChandpurData';

export type TravelCardTheme =
  | 'emerald-delta'
  | 'sunset-meghna'
  | 'heritage-parchment';

export interface UpazilaCardSpotSummary {
  visited: number;
  wishlist: number;
  total: number;
  selectedSpotNames: string[];
}

export interface TravelCardOptions {
  travelerName: string;
  theme: TravelCardTheme;
  avatarDataUrl?: string | null;
  upazilaStatuses: Record<UpazilaId, VisitStatus>;
  visitedSpotsCount: number;
  wishlistSpotsCount: number;
  totalSpotsCount: number;
  upazilaSpotStats: Record<UpazilaId, UpazilaCardSpotSummary>;
}

interface ThemePalette {
  canvasBg: string;
  outerBorder: string;
  headerStart: string;
  headerMid: string;
  headerEnd: string;
  headerAccent: string;
  headerTitle: string;
  headerSub: string;
  cardBg: string;
  cardBorder: string;
  titleColor: string;
  textMuted: string;
  accentPrimary: string;
  accentSoft: string;
  accentBorder: string;
  visitedBg: string;
  visitedBorder: string;
  visitedText: string;
  wishlistBg: string;
  wishlistBorder: string;
  wishlistText: string;
  unvisitedBg: string;
  unvisitedBorder: string;
  unvisitedText: string;
  divider: string;
  footerBg: string;
  footerText: string;
}

const THEME_PALETTES: Record<TravelCardTheme, ThemePalette> = {
  'emerald-delta': {
    canvasBg: '#FAF8F5',
    outerBorder: '#065f46',
    headerStart: '#042f2e',
    headerMid: '#065f46',
    headerEnd: '#0f766e',
    headerAccent: '#fde68a',
    headerTitle: '#ffffff',
    headerSub: '#a7f3d0',
    cardBg: '#ffffff',
    cardBorder: '#d6d3d1',
    titleColor: '#1c1917',
    textMuted: '#44403c',
    accentPrimary: '#065f46',
    accentSoft: '#ecfdf5',
    accentBorder: '#6ee7b7',
    visitedBg: '#ecfdf5',
    visitedBorder: '#10b981',
    visitedText: '#064e3b',
    wishlistBg: '#fffbeb',
    wishlistBorder: '#f59e0b',
    wishlistText: '#92400e',
    unvisitedBg: '#f8f7f4',
    unvisitedBorder: '#e7e5e4',
    unvisitedText: '#78716c',
    divider: 'rgba(120, 113, 108, 0.16)',
    footerBg: '#042f2e',
    footerText: '#fde68a',
  },
  'sunset-meghna': {
    canvasBg: '#FFFBF5',
    outerBorder: '#9a3412',
    headerStart: '#451a03',
    headerMid: '#9a3412',
    headerEnd: '#0f766e',
    headerAccent: '#fef08a',
    headerTitle: '#ffffff',
    headerSub: '#fed7aa',
    cardBg: '#ffffff',
    cardBorder: '#fed7aa',
    titleColor: '#1c1917',
    textMuted: '#44403c',
    accentPrimary: '#b45309',
    accentSoft: '#fffbeb',
    accentBorder: '#fcd34d',
    visitedBg: '#ecfdf5',
    visitedBorder: '#10b981',
    visitedText: '#064e3b',
    wishlistBg: '#fffbeb',
    wishlistBorder: '#f59e0b',
    wishlistText: '#92400e',
    unvisitedBg: '#fafaf9',
    unvisitedBorder: '#e7e5e4',
    unvisitedText: '#78716c',
    divider: 'rgba(180, 83, 9, 0.16)',
    footerBg: '#431407',
    footerText: '#fde68a',
  },
  'heritage-parchment': {
    canvasBg: '#F4EFE6',
    outerBorder: '#57534e',
    headerStart: '#1c1917',
    headerMid: '#292524',
    headerEnd: '#064e3b',
    headerAccent: '#fbbf24',
    headerTitle: '#fafaf9',
    headerSub: '#e7e5e4',
    cardBg: '#FFFDF9',
    cardBorder: '#d6d3d1',
    titleColor: '#1c1917',
    textMuted: '#44403c',
    accentPrimary: '#1c1917',
    accentSoft: '#fef3c7',
    accentBorder: '#d97706',
    visitedBg: '#ecfdf5',
    visitedBorder: '#059669',
    visitedText: '#064e3b',
    wishlistBg: '#fffbeb',
    wishlistBorder: '#d97706',
    wishlistText: '#78350f',
    unvisitedBg: '#f5f5f4',
    unvisitedBorder: '#d6d3d1',
    unvisitedText: '#78716c',
    divider: 'rgba(87, 83, 78, 0.18)',
    footerBg: '#1c1917',
    footerText: '#fde68a',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (ctx.measureText(out + '…').width > maxWidth && out.length > 2) {
    out = out.slice(0, -1);
  }
  return `${out.trim()}…`;
}

/**
 * Renders text cleanly within maxWidth by stepping down font size slightly
 * when needed, falling back to clean ellipsis only at minFontSize.
 * Always resets ctx.font accurately BEFORE measuring so text never clips or overflows.
 */
function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  startSize: number,
  minSize: number,
  weight: string,
  fontFamily: string
) {
  let size = startSize;
  ctx.font = `${weight} ${size}px ${fontFamily}`;
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
  }
  const safeText = truncateLine(ctx, text, maxWidth);
  ctx.fillText(safeText, x, y);
}

/**
 * Wraps text into at most maxLines using the CURRENTLY ACTIVE ctx.font.
 * Appends an ellipsis properly whenever any trailing words were omitted.
 */
function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = '';
  let truncatedEarly = false;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      if (lines.length === maxLines) {
        truncatedEarly = true;
        break;
      }
      current = word;
    } else {
      current = candidate;
    }
  }

  if (!truncatedEarly && current && lines.length < maxLines) {
    lines.push(current);
  }

  if (lines.length > 0 && truncatedEarly) {
    const lastIdx = lines.length - 1;
    const base = lines[lastIdx].replace(/[\s·]+$/g, '');
    lines[lastIdx] = truncateLine(ctx, `${base}…`, maxWidth);
  } else if (lines.length === maxLines) {
    lines[maxLines - 1] = truncateLine(ctx, lines[maxLines - 1], maxWidth);
  }

  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Generates a crisp, spacious 4:5 (1200 x 1500 px) Bengali travel card
 * titled "ঘুরে দেখা আমার চাঁদপুর" with zero overlapping or hidden text.
 */
export async function generateTravelCardPng(
  options: TravelCardOptions
): Promise<string> {
  const FONT = "'Nikosh', 'Noto Sans Bengali', sans-serif";

  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load("400 24px 'Nikosh'"),
        document.fonts.load("700 44px 'Nikosh'"),
        document.fonts.ready,
      ]);
    } catch {
      // continue cleanly
    }
  }

  const palette =
    THEME_PALETTES[options.theme] || THEME_PALETTES['emerald-delta'];

  // Strict 4:5 portrait dimensions
  const W = 1200;
  const H = 1500;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const visitedCount = CHANDPUR_UPAZILAS.filter(
    (u) => options.upazilaStatuses[u.id] === 'visited'
  ).length;
  const wishlistCount = CHANDPUR_UPAZILAS.filter(
    (u) => options.upazilaStatuses[u.id] === 'wishlist'
  ).length;
  const pct = Math.round((visitedCount / CHANDPUR_UPAZILAS.length) * 100);

  // 1. Clean Editorial Background & Subtle Double Frame
  ctx.fillStyle = palette.canvasBg;
  ctx.fillRect(0, 0, W, H);

  const bgGlowTop = ctx.createRadialGradient(W * 0.86, 150, 30, W * 0.86, 150, 620);
  bgGlowTop.addColorStop(0, 'rgba(16, 185, 129, 0.08)');
  bgGlowTop.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = bgGlowTop;
  ctx.fillRect(0, 0, W, H);

  const bgGlowBottom = ctx.createRadialGradient(W * 0.14, H - 140, 20, W * 0.14, H - 140, 520);
  bgGlowBottom.addColorStop(0, 'rgba(245, 158, 11, 0.06)');
  bgGlowBottom.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = bgGlowBottom;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = palette.outerBorder;
  ctx.lineWidth = 3.5;
  drawRoundedRect(ctx, 22, 22, W - 44, H - 44, 30);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(217, 119, 6, 0.28)';
  ctx.lineWidth = 1.25;
  drawRoundedRect(ctx, 31, 31, W - 62, H - 62, 24);
  ctx.stroke();

  // 2. Smart Header Banner (y: 42 to 228, height 186)
  const hGrad = ctx.createLinearGradient(42, 42, W - 42, 228);
  hGrad.addColorStop(0, palette.headerStart);
  hGrad.addColorStop(0.55, palette.headerMid);
  hGrad.addColorStop(1, palette.headerEnd);
  ctx.fillStyle = hGrad;
  drawRoundedRect(ctx, 42, 42, W - 84, 186, 24);
  ctx.fill();

  ctx.strokeStyle = 'rgba(253, 230, 138, 0.28)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 50, 50, W - 100, 170, 18);
  ctx.stroke();

  // Left Header Copy (safely bounded within x: 80 .. 850, maxWidth: 770)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = palette.headerAccent;
  drawFittedText(ctx, 'ফ্রেম অব চাঁদপুর', 80, 94, 760, 25, 20, 'bold', FONT);

  ctx.fillStyle = palette.headerTitle;
  drawFittedText(ctx, 'ঘুরে দেখা আমার চাঁদপুর', 80, 156, 760, 56, 40, 'bold', FONT);

  const issueDate = new Date().toLocaleDateString('bn-BD', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  ctx.fillStyle = palette.headerSub;
  drawFittedText(
    ctx,
    `চাঁদপুর জেলার ৮ উপজেলা  •  ${issueDate}`,
    80,
    201,
    760,
    23,
    18,
    'normal',
    FONT
  );

  // Top-Right Metric Badge (x: 874 .. 1118)
  drawRoundedRect(ctx, 874, 63, 244, 144, 20);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.65)';
  ctx.lineWidth = 1.75;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.headerAccent;
  drawFittedText(ctx, 'ভ্রমণ সম্পন্ন', 996, 100, 220, 23, 18, 'bold', FONT);

  ctx.fillStyle = '#ffffff';
  drawFittedText(ctx, `${toBnDigits(visitedCount)} / ৮`, 996, 158, 220, 56, 42, 'bold', FONT);

  ctx.fillStyle = palette.headerSub;
  drawFittedText(ctx, `${toBnDigits(pct)}% সম্পন্ন`, 996, 193, 220, 22, 17, 'bold', FONT);
  ctx.textAlign = 'left';

  // 3. Clean Traveler Card (y: 246 to 444, height 198) - NO ঠিকানা, NO ভ্রমণ পদবি
  ctx.save();
  ctx.shadowColor = 'rgba(28, 25, 23, 0.06)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = palette.cardBg;
  drawRoundedRect(ctx, 42, 246, W - 84, 198, 22);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1.75;
  drawRoundedRect(ctx, 42, 246, W - 84, 198, 22);
  ctx.stroke();

  // Avatar (x: 68 .. 218, y: 270 .. 420)
  const avX = 68;
  const avY = 270;
  const avSize = 150;
  ctx.save();
  drawRoundedRect(ctx, avX, avY, avSize, avSize, 22);
  ctx.clip();

  let hasPhoto = false;
  if (options.avatarDataUrl) {
    const img = await loadImage(options.avatarDataUrl);
    if (img) {
      const scale = Math.max(avSize / img.width, avSize / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(
        img,
        avX + (avSize - dw) / 2,
        avY + (avSize - dh) / 2,
        dw,
        dh
      );
      hasPhoto = true;
    }
  }
  if (!hasPhoto) {
    ctx.fillStyle = palette.accentSoft;
    ctx.fillRect(avX, avY, avSize, avSize);
    ctx.fillStyle = palette.accentPrimary;
    ctx.font = `bold 66px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const initial = (options.travelerName.trim() || 'চ').charAt(0);
    ctx.fillText(initial, avX + avSize / 2, avY + avSize / 2 + 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();

  ctx.strokeStyle = palette.visitedBorder;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, avX, avY, avSize, avSize, 22);
  ctx.stroke();

  // Middle Traveler Identity & Progress (safely bounded within x: 244 .. 864, maxWidth: 620)
  const infoX = 244;
  const infoMaxW = 620;
  const displayName = options.travelerName.trim() || 'চাঁদপুরের ভ্রমণপ্রেমী';

  ctx.fillStyle = palette.accentPrimary;
  drawFittedText(ctx, 'ভ্রমণকারী', infoX, 297, infoMaxW, 22, 18, 'bold', FONT);

  ctx.fillStyle = palette.titleColor;
  drawFittedText(ctx, displayName, infoX, 353, infoMaxW, 50, 34, 'bold', FONT);

  ctx.fillStyle = palette.textMuted;
  drawFittedText(
    ctx,
    `ভ্রমণ অগ্রগতি: ৮ উপজেলার মধ্যে ${toBnDigits(visitedCount)}টি সম্পন্ন`,
    infoX,
    391,
    infoMaxW,
    22,
    18,
    'bold',
    FONT
  );

  // Clean Gradient Progress Bar
  const barX = infoX;
  const barY = 407;
  const barW = infoMaxW;
  const barH = 16;
  ctx.fillStyle = '#e7e5e4';
  drawRoundedRect(ctx, barX, barY, barW, barH, 8);
  ctx.fill();

  if (visitedCount > 0) {
    const fillW = Math.max(24, (barW * visitedCount) / CHANDPUR_UPAZILAS.length);
    const barGrad = ctx.createLinearGradient(barX, barY, barX + fillW, barY);
    barGrad.addColorStop(0, '#059669');
    barGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = barGrad;
    drawRoundedRect(ctx, barX, barY, fillW, barH, 8);
    ctx.fill();
  }

  // Right Spot Stat Card (x: 888 .. 1134, w: 246)
  drawRoundedRect(ctx, 888, 270, 246, 150, 20);
  ctx.fillStyle = palette.accentSoft;
  ctx.fill();
  ctx.strokeStyle = palette.accentBorder;
  ctx.lineWidth = 1.75;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.accentPrimary;
  drawFittedText(ctx, 'দর্শনীয় স্থান', 1011, 309, 220, 24, 19, 'bold', FONT);

  drawFittedText(
    ctx,
    `${toBnDigits(options.visitedSpotsCount)} / ${toBnDigits(options.totalSpotsCount)}`,
    1011,
    364,
    220,
    48,
    34,
    'bold',
    FONT
  );

  drawFittedText(
    ctx,
    `যেতে চাই: ${toBnDigits(wishlistCount)} উপজেলা`,
    1011,
    402,
    220,
    21,
    17,
    'bold',
    FONT
  );
  ctx.textAlign = 'left';

  // 4. Section Title Bar (y: 486)
  ctx.fillStyle = palette.titleColor;
  drawFittedText(ctx, 'উপজেলা ও দর্শনীয় স্থান', 46, 487, 540, 34, 26, 'bold', FONT);

  ctx.fillStyle = palette.textMuted;
  ctx.textAlign = 'right';
  drawFittedText(
    ctx,
    `ভ্রমণ করেছি ${toBnDigits(visitedCount)}টি  •  যেতে চাই ${toBnDigits(wishlistCount)}টি`,
    W - 46,
    487,
    560,
    23,
    18,
    'bold',
    FONT
  );
  ctx.textAlign = 'left';

  // 5. Spacious 8-Upazila Grid (2 cols x 4 rows, y: 508 .. 1344)
  const gridX = 42;
  const gridY = 508;
  const gapX = 22;
  const gapY = 16;
  const colW = (W - 84 - gapX) / 2; // 547px
  const rowH = 197;

  CHANDPUR_UPAZILAS.forEach((upazila, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = gridX + col * (colW + gapX);
    const y = gridY + row * (rowH + gapY);

    const status = options.upazilaStatuses[upazila.id] || 'unvisited';
    const isVisited = status === 'visited';
    const isWishlist = status === 'wishlist';

    const spotStat = options.upazilaSpotStats[upazila.id] || {
      visited: 0,
      wishlist: 0,
      total: upazila.spots.length,
      selectedSpotNames: [],
    };

    ctx.save();
    ctx.shadowColor = 'rgba(28, 25, 23, 0.045)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = isVisited
      ? palette.visitedBg
      : isWishlist
      ? palette.wishlistBg
      : palette.unvisitedBg;
    drawRoundedRect(ctx, x, y, colW, rowH, 18);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = isVisited
      ? palette.visitedBorder
      : isWishlist
      ? palette.wishlistBorder
      : palette.unvisitedBorder;
    ctx.lineWidth = isVisited || isWishlist ? 2.25 : 1.5;
    drawRoundedRect(ctx, x, y, colW, rowH, 18);
    ctx.stroke();

    // Clip card internals so zero text can ever bleed outside card bounds
    ctx.save();
    drawRoundedRect(ctx, x, y, colW, rowH, 18);
    ctx.clip();

    // Left status accent stripe
    ctx.fillStyle = isVisited
      ? '#059669'
      : isWishlist
      ? '#d97706'
      : '#d6d3d1';
    drawRoundedRect(ctx, x + 9, y + 18, 6, rowH - 36, 3);
    ctx.fill();

    // Top-right Status Badge Pill (width: 146, x: x + colW - 162 .. x + colW - 16)
    const pillW = 146;
    const pillH = 38;
    const pillX = x + colW - pillW - 16;
    const pillY = y + 16;

    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 11);
    ctx.fillStyle = isVisited
      ? '#059669'
      : isWishlist
      ? '#d97706'
      : '#e7e5e4';
    ctx.fill();

    ctx.fillStyle = isVisited || isWishlist ? '#ffffff' : '#57534e';
    ctx.textAlign = 'center';
    drawFittedText(
      ctx,
      isVisited ? '✓ ভ্রমণ করেছি' : isWishlist ? '★ যেতে চাই' : 'বাকি আছে',
      pillX + pillW / 2,
      pillY + 26,
      pillW - 14,
      19,
      15,
      'bold',
      FONT
    );
    ctx.textAlign = 'left';

    // Upazila Number & Name (safely bounded strictly before pillX with 14px gap)
    const titleMaxW = pillX - (x + 26) - 14;
    ctx.fillStyle = isVisited
      ? palette.visitedText
      : isWishlist
      ? palette.wishlistText
      : palette.titleColor;
    drawFittedText(
      ctx,
      `${toBnDigits(upazila.order)}. ${upazila.nameBn}`,
      x + 26,
      y + 47,
      titleMaxW,
      33,
      23,
      'bold',
      FONT
    );

    // Selected Tourist Spots inside this Upazila (SET FONT FIRST before wrapLines!)
    const bodyMaxW = colW - 50;
    const selectedNames = spotStat.selectedSpotNames || [];
    if (selectedNames.length > 0) {
      ctx.font = `bold 23px ${FONT}`;
      ctx.fillStyle = isVisited
        ? '#065f46'
        : isWishlist
        ? '#92400e'
        : '#292524';
      const joined = selectedNames.join(' · ');
      const lines = wrapLines(ctx, joined, bodyMaxW, 2);
      if (lines[0]) ctx.fillText(lines[0], x + 26, y + 92);
      if (lines[1]) ctx.fillText(lines[1], x + 26, y + 124);
    } else {
      ctx.fillStyle = '#57534e';
      drawFittedText(
        ctx,
        upazila.riverOrIdentityBn,
        x + 26,
        y + 98,
        bodyMaxW,
        22,
        18,
        'normal',
        FONT
      );
    }

    // Subtle hairline separator above spot count footer
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 26, y + 144);
    ctx.lineTo(x + colW - 20, y + 144);
    ctx.stroke();

    // Spot count inside box
    ctx.fillStyle = palette.textMuted;
    drawFittedText(
      ctx,
      `দেখা: ${toBnDigits(spotStat.visited)} / ${toBnDigits(spotStat.total)}টি দর্শনীয় স্থান`,
      x + 26,
      y + 175,
      bodyMaxW,
      21,
      17,
      'bold',
      FONT
    );

    ctx.restore();
  });

  // 6. Crisp Footer Banner (y: 1364 to 1460)
  const ftY = 1364;
  const ftH = 96;
  ctx.fillStyle = palette.footerBg;
  drawRoundedRect(ctx, 42, ftY, W - 84, ftH, 20);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.footerText;
  drawFittedText(ctx, 'ঘুরে দেখা আমার চাঁদপুর', W / 2, ftY + 42, W - 120, 34, 26, 'bold', FONT);

  ctx.fillStyle = '#d1fae5';
  drawFittedText(
    ctx,
    'চাঁদপুর জেলার ৮-টি উপজেলায় আমার ভ্রমন । Frame of Chandpur',
    W / 2,
    ftY + 79,
    W - 120,
    24,
    18,
    'bold',
    FONT
  );
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png', 1.0);
}
