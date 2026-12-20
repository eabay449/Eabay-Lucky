import { jsPDF } from 'jspdf';
import type { AppLanguage } from './i18n';
import { translateToAmharic } from './i18n';
import { formatZAR } from './seedData';

export type PaymentMethodId = 'instant_eft' | 'card' | 'mobile_wallet';

export interface TicketSlip {
  reference: string;
  competitionId: string;
  competitionTitle: string;
  businessId: string;
  businessName: string;
  businessWhatsapp: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  selectedNumbers: number[];
  ticketPrice: number;
  totalAmount: number;
  paymentMethod: PaymentMethodId;
  drawDate: string;
  paidAtIso: string;
  syncedToFirestore: boolean;
}

const SLIPS_STORAGE_KEY = 'eabay_lucky_ticket_slips';

export function generateTicketReference(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 89999);
  return `EL-${year}-${rand}`;
}

export function getPaymentMethodLabel(method: PaymentMethodId, lang: AppLanguage): string {
  if (lang === 'am') {
    switch (method) {
      case 'instant_eft':
        return 'ፈጣን የባንክ ዝውውር (EFT)';
      case 'card':
        return 'የባንክ ካርድ (Debit / Credit)';
      case 'mobile_wallet':
        return 'ሞባይል ዋሌት / SnapScan';
    }
  }
  switch (method) {
    case 'instant_eft':
      return 'Instant EFT / Bank Transfer';
    case 'card':
      return 'Debit / Credit Card';
    case 'mobile_wallet':
      return 'Mobile Wallet / SnapScan';
  }
}

export function saveTicketSlip(slip: TicketSlip): void {
  try {
    const existing = loadTicketSlips();
    const next = [slip, ...existing.filter((item) => item.reference !== slip.reference)].slice(0, 60);
    window.localStorage.setItem(SLIPS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function loadTicketSlips(): TicketSlip[] {
  try {
    const raw = window.localStorage.getItem(SLIPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as TicketSlip[]) : [];
  } catch {
    return [];
  }
}

export function buildWhatsAppTicketUrl(slip: TicketSlip, lang: AppLanguage): string {
  const digits = (slip.businessWhatsapp || '+27825550142').replace(/\D/g, '') || '27825550142';
  const paidDate = new Date(slip.paidAtIso).toLocaleString(lang === 'am' ? 'en-ZA' : 'en-ZA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const methodLabel = getPaymentMethodLabel(slip.paymentMethod, lang);
  const prizeTitle = lang === 'am' ? translateToAmharic(slip.competitionTitle) : slip.competitionTitle;
  const bizName = lang === 'am' ? translateToAmharic(slip.businessName) : slip.businessName;

  const message =
    lang === 'am'
      ? [
          `ኢቤይ ላኪ — የክፍያ ማረጋገጫ ደረሰኝ`,
          `——————————————`,
          `መለያ ቁጥር: ${slip.reference}`,
          `ሁኔታ: ተከፍሏል እና ተረጋግጧል`,
          `ሽልማት: ${prizeTitle}`,
          `ንግድ: ${bizName}`,
          `ዕድለኛ ቁጥሮች: ${slip.selectedNumbers.join(', ')}`,
          `ጠቅላላ ክፍያ: ${formatZAR(slip.totalAmount)}`,
          `የክፍያ ዘዴ: ${methodLabel}`,
          `የዕጣ ቀን: ${slip.drawDate}`,
          `ደንበኛ: ${slip.customerName}`,
          `ስልክ: ${slip.customerPhone}`,
          `ቀን: ${paidDate}`,
          `——————————————`,
          `እባክዎ የመረጥኳቸው ዕድለኛ ቁጥሮች መመዝገባቸውን ያረጋግጡልኝ።`,
        ].join('\n')
      : [
          `EABAY LUCKY — Payment & Ticket Confirmation`,
          `——————————————`,
          `Reference: ${slip.reference}`,
          `Status: PAID & CONFIRMED`,
          `Prize: ${slip.competitionTitle}`,
          `Business: ${slip.businessName}`,
          `Lucky Numbers: ${slip.selectedNumbers.join(', ')}`,
          `Total Paid: ${formatZAR(slip.totalAmount)}`,
          `Payment Method: ${methodLabel}`,
          `Draw Date: ${slip.drawDate}`,
          `Customer: ${slip.customerName}`,
          `Phone: ${slip.customerPhone}`,
          `Issued: ${paidDate}`,
          `——————————————`,
          `Please confirm my lucky number reservation for the upcoming draw.`,
        ].join('\n');

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a high-resolution, print-ready A4 PDF receipt rendered via HTML5 Canvas
 * so both English Latin text and Amharic Fidel script render cleanly with zero font loss.
 */
export function downloadTicketPdf(slip: TicketSlip, lang: AppLanguage): void {
  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isAm = lang === 'am';
  const fontStack = '"DM Sans", "Noto Sans Ethiopic", system-ui, sans-serif';
  const displayStack = '"Outfit", "Noto Sans Ethiopic", system-ui, sans-serif';
  const monoStack = '"IBM Plex Mono", "Noto Sans Ethiopic", monospace';

  // Soft pearl background
  ctx.fillStyle = '#F5F6F8';
  ctx.fillRect(0, 0, width, height);

  // Main white receipt card
  const cardX = 80;
  const cardY = 80;
  const cardW = width - 160;
  const cardH = height - 160;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = '#E5E8EE';
  ctx.lineWidth = 2;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  // Refined sapphire top bar
  ctx.fillStyle = '#1F4E79';
  ctx.fillRect(cardX, cardY, cardW, 18);

  const padX = cardX + 80;
  const innerW = cardW - 160;
  let y = cardY + 100;

  // Brand mark
  ctx.fillStyle = '#17202E';
  ctx.font = `700 44px ${displayStack}`;
  ctx.fillText(isAm ? 'ኢቤይ ላኪ' : 'EABAY LUCKY', padX, y);

  ctx.fillStyle = '#1D6F52';
  ctx.font = `600 22px ${fontStack}`;
  const statusLabel = isAm ? 'ተከፍሏል · ተረጋግጧል' : 'PAID · CONFIRMED';
  const statusW = ctx.measureText(statusLabel).width;
  ctx.fillText(statusLabel, padX + innerW - statusW, y - 6);

  y += 38;
  ctx.fillStyle = '#647082';
  ctx.font = `400 22px ${fontStack}`;
  ctx.fillText(
    isAm ? 'ይፋዊ የደንበኛ የዕጣ ምዝገባና የክፍያ ደረሰኝ' : 'Official Customer Entry Slip & Payment Receipt',
    padX,
    y,
  );

  // Hairline divider
  y += 42;
  ctx.strokeStyle = '#E5E8EE';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(padX + innerW, y);
  ctx.stroke();

  // Reference & Issued Date row
  y += 62;
  ctx.fillStyle = '#647082';
  ctx.font = `500 18px ${fontStack}`;
  ctx.fillText(isAm ? 'የደረሰኝ መለያ ቁጥር' : 'TICKET REFERENCE', padX, y);
  ctx.fillText(isAm ? 'የተሰጠበት ቀን' : 'ISSUED AT', padX + innerW / 2, y);

  y += 36;
  ctx.fillStyle = '#17202E';
  ctx.font = `600 28px ${monoStack}`;
  ctx.fillText(slip.reference, padX, y);

  const issuedStr = new Date(slip.paidAtIso).toLocaleString('en-ZA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  ctx.font = `500 24px ${fontStack}`;
  ctx.fillText(issuedStr, padX + innerW / 2, y);

  // Prize highlight box
  y += 64;
  ctx.fillStyle = '#EEF3F8';
  ctx.fillRect(padX, y, innerW, 180);
  ctx.fillStyle = '#1F4E79';
  ctx.font = `600 18px ${fontStack}`;
  ctx.fillText(isAm ? 'የተመረጠው ውድድር እና ሽልማት' : 'COMPETITION & PRIZE', padX + 36, y + 48);

  const prizeTitle = isAm ? translateToAmharic(slip.competitionTitle) : slip.competitionTitle;
  ctx.fillStyle = '#17202E';
  ctx.font = `700 32px ${displayStack}`;
  const titleLines = wrapCanvasText(ctx, prizeTitle, innerW - 72).slice(0, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, padX + 36, y + 96 + i * 40);
  });

  const bizName = isAm ? translateToAmharic(slip.businessName) : slip.businessName;
  ctx.fillStyle = '#647082';
  ctx.font = `400 22px ${fontStack}`;
  ctx.fillText(`${bizName}  ·  ${isAm ? 'የዕጣ ቀን' : 'Draw Date'}: ${slip.drawDate}`, padX + 36, y + 158);

  // Lucky numbers grid
  y += 245;
  ctx.fillStyle = '#647082';
  ctx.font = `600 18px ${fontStack}`;
  ctx.fillText(
    isAm
      ? `የተመረጡ ዕድለኛ ቁጥሮች (${slip.selectedNumbers.length})`
      : `SELECTED LUCKY NUMBERS (${slip.selectedNumbers.length})`,
    padX,
    y,
  );

  y += 28;
  const chipW = 104;
  const chipH = 56;
  const gap = 16;
  const cols = Math.floor((innerW + gap) / (chipW + gap));
  slip.selectedNumbers.forEach((num, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = padX + col * (chipW + gap);
    const cy = y + row * (chipH + gap);
    ctx.fillStyle = '#1F4E79';
    ctx.fillRect(cx, cy, chipW, chipH);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 24px ${monoStack}`;
    const label = `#${num}`;
    const tw = ctx.measureText(label).width;
    ctx.fillText(label, cx + (chipW - tw) / 2, cy + 36);
  });
  const rowsUsed = Math.max(1, Math.ceil(slip.selectedNumbers.length / cols));
  y += rowsUsed * (chipH + gap) + 46;

  // Details divider
  ctx.strokeStyle = '#E5E8EE';
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(padX + innerW, y);
  ctx.stroke();

  const drawRow = (label: string, value: string, bold = false, accentColor?: string) => {
    y += 58;
    ctx.fillStyle = '#647082';
    ctx.font = `400 23px ${fontStack}`;
    ctx.fillText(label, padX, y);

    ctx.fillStyle = accentColor || '#17202E';
    ctx.font = `${bold ? '700' : '500'} 24px ${bold ? displayStack : fontStack}`;
    const valW = ctx.measureText(value).width;
    ctx.fillText(value, padX + innerW - valW, y);
  };

  drawRow(isAm ? 'የደንበኛ ስም' : 'Customer Name', slip.customerName);
  drawRow(isAm ? 'ስልክ ቁጥር' : 'Phone Number', slip.customerPhone || '—');
  if (slip.customerEmail) {
    drawRow(isAm ? 'ኢሜይል' : 'Email Address', slip.customerEmail);
  }
  drawRow(isAm ? 'የክፍያ ዘዴ' : 'Payment Method', getPaymentMethodLabel(slip.paymentMethod, lang));
  drawRow(
    isAm ? 'ዋጋ በአንድ ቁጥር' : 'Unit Ticket Price',
    `${formatZAR(slip.ticketPrice)} × ${slip.selectedNumbers.length}`,
  );

  y += 30;
  ctx.strokeStyle = '#E5E8EE';
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(padX + innerW, y);
  ctx.stroke();

  drawRow(isAm ? 'ጠቅላላ የተከፈለ' : 'Total Amount Paid', formatZAR(slip.totalAmount), true, '#1F4E79');

  // Footer note
  const footY = cardY + cardH - 130;
  ctx.strokeStyle = '#E5E8EE';
  ctx.beginPath();
  ctx.moveTo(padX, footY);
  ctx.lineTo(padX + innerW, footY);
  ctx.stroke();

  ctx.fillStyle = '#647082';
  ctx.font = `400 19px ${fontStack}`;
  const foot1 = isAm
    ? 'ይህንን ዲጂታል ደረሰኝ ለማረጋገጫ ያስቀምጡ። በWhatsApp መላክም ይችላሉ።'
    : 'Keep this digital receipt for draw verification. You may also share it with the business on WhatsApp.';
  ctx.fillText(foot1, padX, footY + 46);

  ctx.fillStyle = '#9A7B4F';
  ctx.font = `500 18px ${fontStack}`;
  ctx.fillText(
    isAm
      ? `የተሰራው በኢቤይ ላኪ · ${slip.reference}`
      : `Issued by EABAY LUCKY · ${slip.reference}`,
    padX,
    footY + 84,
  );

  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  pdf.addImage(imgData, 'PNG', 0, 0, 210, 297);
  pdf.save(`EABAY-LUCKY-${slip.reference}.pdf`);
}
