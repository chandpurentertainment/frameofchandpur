import { QuizQuestion, QuizSubmission } from '../types';
import { CHANDPUR_QUIZ_QUESTIONS, QUIZ_OPTION_LABELS, formatTimeBn, toBnDigits } from '../data/quizData';

export interface GenerateCardOptions {
  submission: QuizSubmission;
  hideMobile: boolean;
  questions?: QuizQuestion[];
}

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

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const testLine = currentLine ? `${currentLine} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = words[i];
      if (lines.length === maxLines) {
        break;
      }
    } else {
      currentLine = testLine;
    }
  }

  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine);
  }

  // If truncated and still had remaining text, append ellipsis on last line
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(last + '...').width > maxWidth && last.length > 3) {
      last = last.slice(0, -1);
    }
    const reconstructed = lines.join(' ');
    if (reconstructed.length < text.length) {
      lines[maxLines - 1] = `${last.trim()}...`;
    }
  }

  return lines;
}

function truncateSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (ctx.measureText(trimmed + '...').width > maxWidth && trimmed.length > 2) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed.trim()}...`;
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
 * Generates a high-resolution 4:5 (1400 x 1750 px) JPG data URL
 * containing participant profile, optional hidden mobile number,
 * all 20 Q&As (showing correct answers for any wrong/unanswered items),
 * and a thank-you footer section.
 */
export async function generateQuizCardJpg({
  submission,
  hideMobile,
  questions,
}: GenerateCardOptions): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load("normal 20px 'Nikosh'"),
        document.fonts.load("bold 32px 'Nikosh'"),
        document.fonts.ready,
      ]);
    } catch {
      // ignore
    }
  }

  const activeQuestions =
    submission.questionsSnapshot && submission.questionsSnapshot.length > 0
      ? submission.questionsSnapshot
      : questions && questions.length > 0
      ? questions
      : CHANDPUR_QUIZ_QUESTIONS;

  const W = 1400;
  const H = 1750; // Exact 4:5 ratio (1400 / 1750 = 0.8)
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const FONT_FAMILY = "'Nikosh', sans-serif";

  // 1. Warm Editorial Background (#FAF8F5)
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, W, H);

  // Outer Decorative Border
  ctx.strokeStyle = '#d6d3d1';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 20, 20, W - 40, H - 40, 32);
  ctx.stroke();

  // 2. Top Brand Header Banner (y: 34 to 174)
  const headerGrad = ctx.createLinearGradient(36, 34, W - 36, 174);
  headerGrad.addColorStop(0, '#064e3b');
  headerGrad.addColorStop(0.55, '#0f766e');
  headerGrad.addColorStop(1, '#064e3b');
  ctx.fillStyle = headerGrad;
  drawRoundedRect(ctx, 36, 34, W - 72, 138, 26);
  ctx.fill();

  // Subtle decorative circles inside header
  ctx.save();
  drawRoundedRect(ctx, 36, 34, W - 72, 138, 26);
  ctx.clip();
  ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
  ctx.beginPath();
  ctx.arc(W - 110, 60, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.arc(140, 165, 95, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Header Left Text
  ctx.fillStyle = '#fde68a';
  ctx.font = `bold 20px ${FONT_FAMILY}`;
  ctx.fillText('ফ্রেম অব চাঁদপুর • FRAME OF CHANDPUR', 72, 78);

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 38px ${FONT_FAMILY}`;
  ctx.fillText('চাঁদপুর বিষয়ক কুইজ — উত্তরপত্র কার্ড', 72, 128);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = `500 18px ${FONT_FAMILY}`;
  const dateStr = new Date(submission.submittedAt).toLocaleDateString('bn-BD', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  ctx.fillText(`জমার তারিখ: ${dateStr}  •  ব্যয়িত সময়: ${formatTimeBn(submission.timeTakenSeconds)}`, 72, 156);

  // Header Right Score Pill
  drawRoundedRect(ctx, W - 310, 56, 240, 94, 20);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.font = `bold 18px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.fillText('মোট প্রাপ্ত নম্বর', W - 190, 88);

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 42px ${FONT_FAMILY}`;
  ctx.fillText(`${toBnDigits(submission.score)} / ${toBnDigits(submission.totalQuestions)}`, W - 190, 134);
  ctx.textAlign = 'left';

  // 3. Participant Profile Box (y: 188 to 356)
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, 36, 188, W - 72, 168, 22);
  ctx.fill();
  ctx.strokeStyle = '#e7e5e4';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Avatar Photo (left inside profile box)
  const avatarX = 60;
  const avatarY = 208;
  const avatarSize = 128;

  ctx.save();
  drawRoundedRect(ctx, avatarX, avatarY, avatarSize, avatarSize, 20);
  ctx.clip();
  let photoDrawn = false;
  if (submission.photoUrl) {
    const img = await loadImage(submission.photoUrl);
    if (img) {
      // Cover crop
      const scale = Math.max(avatarSize / img.width, avatarSize / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(
        img,
        avatarX + (avatarSize - dw) / 2,
        avatarY + (avatarSize - dh) / 2,
        dw,
        dh
      );
      photoDrawn = true;
    }
  }
  if (!photoDrawn) {
    ctx.fillStyle = '#d1fae5';
    ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
    ctx.fillStyle = '#065f46';
    ctx.font = `bold 46px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const initial = submission.fullName.trim().charAt(0) || 'চ';
    ctx.fillText(initial, avatarX + avatarSize / 2, avatarY + avatarSize / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();

  // Avatar border
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, avatarX, avatarY, avatarSize, avatarSize, 20);
  ctx.stroke();

  // Participant Details
  const infoX = 212;
  ctx.fillStyle = '#0f766e';
  ctx.font = `bold 18px ${FONT_FAMILY}`;
  ctx.fillText('অংশগ্রহণকারীর পরিচিতি', infoX, 222);

  ctx.fillStyle = '#1c1917';
  ctx.font = `bold 34px ${FONT_FAMILY}`;
  ctx.fillText(truncateSingleLine(ctx, submission.fullName, 640), infoX, 264);

  ctx.fillStyle = '#44403c';
  ctx.font = `600 22px ${FONT_FAMILY}`;
  ctx.fillText(`পেশা: ${submission.profession}`, infoX, 300);

  const mobileText = hideMobile
    ? 'মোবাইল: ••••••••••• (গোপন রাখা হয়েছে)'
    : `মোবাইল: ${submission.mobile}`;
  const emailText = submission.email ? `  |  ই-মেইল: ${submission.email}` : '';
  ctx.fillStyle = hideMobile ? '#6b7280' : '#292524';
  ctx.font = `500 20px ${FONT_FAMILY}`;
  ctx.fillText(truncateSingleLine(ctx, `${mobileText}${emailText}`, 760), infoX, 336);

  // Right Side Summary Stats in Profile Box
  const correctCount = submission.score;
  const wrongCount = submission.totalQuestions - submission.score;

  // Correct Pill
  drawRoundedRect(ctx, W - 356, 212, 145, 118, 16);
  ctx.fillStyle = '#ecfdf5';
  ctx.fill();
  ctx.strokeStyle = '#a7f3d0';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#047857';
  ctx.font = `bold 40px ${FONT_FAMILY}`;
  ctx.fillText(toBnDigits(correctCount), W - 283, 272);
  ctx.font = `bold 19px ${FONT_FAMILY}`;
  ctx.fillText('সঠিক উত্তর', W - 283, 308);

  // Wrong Pill
  drawRoundedRect(ctx, W - 198, 212, 145, 118, 16);
  ctx.fillStyle = '#fff1f2';
  ctx.fill();
  ctx.strokeStyle = '#fecdd3';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#be123c';
  ctx.font = `bold 40px ${FONT_FAMILY}`;
  ctx.fillText(toBnDigits(wrongCount), W - 125, 272);
  ctx.font = `bold 19px ${FONT_FAMILY}`;
  ctx.fillText('ভুল / অনুত্তরিত', W - 125, 308);
  ctx.textAlign = 'left';

  // 4. Section Title for Questions (y: 382)
  ctx.fillStyle = '#1c1917';
  ctx.font = `bold 23px ${FONT_FAMILY}`;
  ctx.fillText(`${toBnDigits(activeQuestions.length)}টি প্রশ্নের উত্তরপত্র ও সংশোধনী বিবরণ`, 40, 392);

  ctx.fillStyle = '#57534e';
  ctx.font = `500 17px ${FONT_FAMILY}`;
  ctx.textAlign = 'right';
  ctx.fillText('সবুজ: সঠিক উত্তর  |  লাল: ভুল উত্তর (নিচে সঠিক উত্তর উল্লেখিত)', W - 40, 392);
  ctx.textAlign = 'left';

  // 5. Dynamic Question Cards Grid (2 columns) -> y: 410 to 1542
  const gridTop = 410;
  const availableGridH = 1132;
  const colGap = 18;
  const rowGap = 10;
  const rowsPerCol = Math.max(1, Math.ceil(activeQuestions.length / 2));
  const cardW = (W - 72 - colGap) / 2;
  const cardH = Math.min(130, Math.floor((availableGridH - (rowsPerCol - 1) * rowGap) / rowsPerCol));

  activeQuestions.forEach((q, idx) => {
    const col = idx < rowsPerCol ? 0 : 1;
    const row = idx < rowsPerCol ? idx : idx - rowsPerCol;

    const x = 36 + col * (cardW + colGap);
    const y = gridTop + row * (cardH + rowGap);

    const userAnsIdx = submission.answers[q.id];
    const isAnswered = userAnsIdx !== undefined && userAnsIdx !== null;
    const isCorrect = isAnswered && userAnsIdx === q.correctIndex;

    // Card Background & Left Accent Stripe
    ctx.fillStyle = isCorrect ? '#f0fdf4' : '#fff1f2';
    drawRoundedRect(ctx, x, y, cardW, cardH, 14);
    ctx.fill();

    ctx.strokeStyle = isCorrect ? '#bbf7d0' : '#fecdd3';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left status stripe
    ctx.save();
    drawRoundedRect(ctx, x, y, cardW, cardH, 14);
    ctx.clip();
    ctx.fillStyle = isCorrect ? '#059669' : '#e11d48';
    ctx.fillRect(x, y, 7, cardH);
    ctx.restore();

    // Question Text (max 2 lines)
    ctx.fillStyle = '#1c1917';
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    const qPrefix = `${toBnDigits(idx + 1)}. ${q.question}`;
    const qLines = wrapTextLines(ctx, qPrefix, cardW - 34, 2);

    ctx.fillText(qLines[0] || '', x + 18, y + 24);
    if (qLines[1]) {
      ctx.fillText(qLines[1], x + 18, y + 46);
    }

    const ansY = qLines[1] ? y + 72 : y + 58;

    if (isCorrect) {
      const correctLabel = `${QUIZ_OPTION_LABELS[q.correctIndex]}) ${q.options[q.correctIndex]}`;
      ctx.fillStyle = '#065f46';
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      ctx.fillText(
        truncateSingleLine(ctx, `✓ সঠিক উত্তর: ${correctLabel}`, cardW - 36),
        x + 18,
        ansY + 6
      );
    } else {
      const userLabel = isAnswered
        ? `${QUIZ_OPTION_LABELS[userAnsIdx]}) ${q.options[userAnsIdx]}`
        : 'উত্তর দেওয়া হয়নি';
      const rightLabel = `${QUIZ_OPTION_LABELS[q.correctIndex]}) ${q.options[q.correctIndex]}`;

      ctx.fillStyle = '#be123c';
      ctx.font = `600 16px ${FONT_FAMILY}`;
      ctx.fillText(
        truncateSingleLine(ctx, `✗ আপনার উত্তর: ${userLabel}`, cardW - 36),
        x + 18,
        ansY - 2
      );

      ctx.fillStyle = '#047857';
      ctx.font = `bold 16.5px ${FONT_FAMILY}`;
      ctx.fillText(
        truncateSingleLine(ctx, `✓ সঠিক উত্তর হতো: ${rightLabel}`, cardW - 36),
        x + 18,
        ansY + 21
      );
    }
  });

  // 6. Thank You Footer Section (y: 1558 to 1712)
  const tyY = 1558;
  const tyH = 152;
  const tyGrad = ctx.createLinearGradient(36, tyY, W - 36, tyY + tyH);
  tyGrad.addColorStop(0, '#fffbeb');
  tyGrad.addColorStop(0.5, '#fef3c7');
  tyGrad.addColorStop(1, '#ecfdf5');
  ctx.fillStyle = tyGrad;
  drawRoundedRect(ctx, 36, tyY, W - 72, tyH, 22);
  ctx.fill();

  ctx.strokeStyle = '#fcd34d';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#92400e';
  ctx.font = `bold 28px ${FONT_FAMILY}`;
  ctx.fillText('কুইজে অংশগ্রহণের জন্য আন্তরিক ধন্যবাদ!', W / 2, tyY + 46);

  ctx.fillStyle = '#1c1917';
  ctx.font = `500 20px ${FONT_FAMILY}`;
  ctx.fillText(
    'ফ্রেম অব চাঁদপুর আয়োজিত চাঁদপুর বিষয়ক কুইজে অংশগ্রহণ করার জন্য আপনাকে অসংখ্য ধন্যবাদ।',
    W / 2,
    tyY + 86
  );

  ctx.fillStyle = '#065f46';
  ctx.font = `bold 19px ${FONT_FAMILY}`;
  ctx.fillText(
    'সঠিক উত্তরদাতাদের মোবাইল নম্বর অথবা ই-মেইলের মাধ্যমে আকর্ষণীয় গিফট বিষয়ে জানিয়ে দেওয়া হবে।',
    W / 2,
    tyY + 120
  );
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/jpeg', 0.94);
}
