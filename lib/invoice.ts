import { ORDER_STATUS_META, type OrderStatus } from "@/lib/orders";
import { STORE } from "@/lib/store";

/**
 * Downloadable order invoice (Day 14).
 *
 * The PDF is generated here with no extra dependency: a minimal,
 * text-only PDF 1.4 document built from the order's live database row
 * (the same data the tracking page shows), so an invoice can never
 * disagree with the order it belongs to. Amounts are written as
 * "Rs." because the built-in Helvetica font cannot encode the rupee
 * sign; every value still comes from the order, nothing is hardcoded.
 */

export interface InvoiceItem {
  productName: string;
  quantity: number;
  priceInPaise: number;
}

export interface InvoiceOrder {
  id: number;
  status: OrderStatus;
  totalInPaise: number;
  couponCode: string | null;
  discountInPaise: number;
  giftWrap: boolean;
  giftWrapFeeInPaise: number;
  giftMessage: string | null;
  paymentMethod: string;
  paymentStatus: string;
  shippingName: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPincode: string;
  createdAt: Date | string;
  items: InvoiceItem[];
}

/** Stable invoice number derived from the order itself, e.g. SS-20261220-0007. */
export function invoiceNumber(order: Pick<InvoiceOrder, "id" | "createdAt">): string {
  const placed = new Date(order.createdAt);
  const yyyymmdd = [
    placed.getFullYear(),
    String(placed.getMonth() + 1).padStart(2, "0"),
    String(placed.getDate()).padStart(2, "0"),
  ].join("");
  return `SS-${yyyymmdd}-${String(order.id).padStart(4, "0")}`;
}

export function invoiceFileName(order: Pick<InvoiceOrder, "id" | "createdAt">): string {
  return `${STORE.name}-invoice-${invoiceNumber(order)}.pdf`;
}

const inrNumber = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Paise -> "Rs. 1,234.00" (PDF-safe spelling of the INR amount). */
function pdfINR(priceInPaise: number): string {
  return `Rs. ${inrNumber.format(priceInPaise / 100)}`;
}

/** Keep only printable ASCII so string length always equals byte length. */
function pdfSafe(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[^\x20-\x7e]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdfText(text: string): string {
  return pdfSafe(text).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

/** Rough Helvetica advance widths (em fractions) for right-alignment. */
const CHAR_WIDTH: Record<string, number> = {
  " ": 0.278, ".": 0.278, ",": 0.278, ":": 0.278, "-": 0.333, "/": 0.278,
  i: 0.278, j: 0.278, l: 0.278, f: 0.278, t: 0.278, r: 0.333, s: 0.5,
  m: 0.833, w: 0.722, M: 0.833, W: 0.944, R: 0.722,
};
function textWidth(text: string, size: number): number {
  let width = 0;
  for (const char of pdfSafe(text)) {
    width += (CHAR_WIDTH[char] ?? (char >= "0" && char <= "9" ? 0.556 : 0.556)) * size;
  }
  return width;
}

function wrapText(text: string, size: number, maxWidth: number): string[] {
  const words = pdfSafe(text).split(" ").filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && textWidth(candidate, size) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : [""];
}

const PAGE_WIDTH = 595; // A4 points
const PAGE_HEIGHT = 842;
const MARGIN = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

type Colour = readonly [number, number, number];
const INK: Colour = [0.06, 0.09, 0.16];
const MUTED: Colour = [0.39, 0.45, 0.55];
const ACCENT: Colour = [0.31, 0.27, 0.9];
const GREEN: Colour = [0.02, 0.47, 0.34];
const RED: Colour = [0.73, 0.11, 0.11];

interface DrawOptions {
  size?: number;
  bold?: boolean;
  colour?: Colour;
  align?: "left" | "right";
}

/** Accumulates content streams page by page, flowing items downwards. */
class PdfBuilder {
  pages: string[] = [];
  private stream = "";
  y = PAGE_HEIGHT - MARGIN;

  constructor() {
    this.newPage(false);
  }

  newPage(continued: boolean) {
    if (this.stream) this.pages.push(this.stream);
    this.stream = "";
    this.y = PAGE_HEIGHT - MARGIN;
    if (continued) {
      this.text("Invoice (continued)", MARGIN, { size: 11, bold: true, colour: MUTED });
      this.y -= 22;
    }
  }

  /** Start a fresh page when less than `needed` points remain. */
  ensureSpace(needed: number) {
    if (this.y - needed < MARGIN + 24) this.newPage(true);
  }

  text(text: string, x: number, options: DrawOptions = {}) {
    const { size = 10.5, bold = false, colour = INK, align = "left" } = options;
    const drawX = align === "right" ? x - textWidth(text, size) : x;
    this.stream +=
      `BT /${bold ? "F2" : "F1"} ${size} Tf ${colour.join(" ")} rg ` +
      `${drawX.toFixed(1)} ${this.y.toFixed(1)} Td (${escapePdfText(text)}) Tj ET\n`;
  }

  line(colour: Colour = [0.89, 0.91, 0.94]) {
    this.stream +=
      `${colour.join(" ")} RG 0.7 w ${MARGIN} ${this.y.toFixed(1)} m ` +
      `${PAGE_WIDTH - MARGIN} ${this.y.toFixed(1)} l S\n`;
  }

  finish(): string[] {
    if (this.stream) this.pages.push(this.stream);
    this.stream = "";
    return this.pages;
  }
}

function assemblePdf(pages: string[]): Uint8Array {
  // Objects: 1 catalog, 2 page tree, 3 Helvetica, 4 Helvetica-Bold,
  // then a page + content object pair per page.
  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pages
      .map((_, i) => `${5 + i * 2} 0 R`)
      .join(" ")}] /Count ${pages.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  ];
  pages.forEach((stream, i) => {
    const contentId = 6 + i * 2;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
        `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
  });

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf +=
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n` +
    `startxref\n${xrefStart}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i += 1) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return bytes;
}

export function buildInvoicePdf(order: InvoiceOrder): Uint8Array {
  const doc = new PdfBuilder();
  const right = PAGE_WIDTH - MARGIN;
  const placed = new Date(order.createdAt);
  const subtotalInPaise = order.items.reduce(
    (sum, item) => sum + item.priceInPaise * item.quantity,
    0
  );
  const cancelled = order.status === "cancelled";
  const amountDue =
    !cancelled && order.paymentMethod === "cod" && order.paymentStatus !== "paid";

  // Header: store branding left, INVOICE right.
  doc.text(STORE.name, MARGIN, { size: 22, bold: true, colour: ACCENT });
  doc.text("INVOICE", right, { size: 22, bold: true, align: "right" });
  doc.y -= 16;
  doc.text(STORE.tagline, MARGIN, { size: 9.5, colour: MUTED });
  doc.text(`Invoice no: ${invoiceNumber(order)}`, right, {
    size: 9.5,
    colour: MUTED,
    align: "right",
  });
  doc.y -= 14;
  doc.text(
    `Order #${order.id}  |  Placed ${placed.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })}  |  Status: ${ORDER_STATUS_META[order.status].label}`,
    right,
    { size: 9.5, colour: MUTED, align: "right" }
  );
  doc.y -= 12;
  doc.line(ACCENT);
  doc.y -= 26;

  if (cancelled) {
    doc.text("This order was cancelled - this invoice is for your records only.", MARGIN, {
      size: 10.5,
      bold: true,
      colour: RED,
    });
    doc.y -= 24;
  }

  // Billed/delivered-to and payment blocks.
  const blockTop = doc.y;
  doc.text("Billed & delivered to", MARGIN, { size: 9, bold: true, colour: MUTED });
  doc.y -= 15;
  doc.text(order.shippingName, MARGIN, { bold: true });
  for (const line of wrapText(order.shippingAddress, 10.5, 250)) {
    doc.y -= 14;
    doc.text(line, MARGIN);
  }
  doc.y -= 14;
  doc.text(`${order.shippingCity} - ${order.shippingPincode}`, MARGIN);
  const addressBottom = doc.y;

  doc.y = blockTop;
  doc.text("Payment", right, { size: 9, bold: true, colour: MUTED, align: "right" });
  doc.y -= 15;
  doc.text(
    order.paymentMethod === "cod" ? "Cash on delivery" : order.paymentMethod.toUpperCase(),
    right,
    { bold: true, align: "right" }
  );
  doc.y -= 14;
  doc.text(`Payment status: ${order.paymentStatus}`, right, {
    colour: MUTED,
    align: "right",
  });
  if (amountDue) {
    doc.y -= 14;
    doc.text(`Amount due on delivery: ${pdfINR(order.totalInPaise)}`, right, {
      bold: true,
      colour: GREEN,
      align: "right",
    });
  }
  doc.y = Math.min(addressBottom, doc.y) - 28;

  // Items table.
  const qtyX = MARGIN + 300;
  const unitX = MARGIN + 395;
  const drawTableHeader = () => {
    doc.text("Item", MARGIN, { size: 9, bold: true, colour: MUTED });
    doc.text("Qty", qtyX, { size: 9, bold: true, colour: MUTED, align: "right" });
    doc.text("Unit price", unitX, { size: 9, bold: true, colour: MUTED, align: "right" });
    doc.text("Amount", right, { size: 9, bold: true, colour: MUTED, align: "right" });
    doc.y -= 8;
    doc.line();
    doc.y -= 18;
  };
  drawTableHeader();

  for (const item of order.items) {
    const nameLines = wrapText(item.productName, 10.5, 280);
    doc.ensureSpace(nameLines.length * 14 + 16);
    if (doc.y > PAGE_HEIGHT - MARGIN - 60) drawTableHeader();
    nameLines.forEach((line, index) => {
      if (index > 0) doc.y -= 14;
      doc.text(line, MARGIN);
    });
    // Numbers sit on the first line of the (possibly wrapped) name.
    doc.y += (nameLines.length - 1) * 14;
    doc.text(String(item.quantity), qtyX, { align: "right" });
    doc.text(pdfINR(item.priceInPaise), unitX, { align: "right" });
    doc.text(pdfINR(item.priceInPaise * item.quantity), right, { align: "right" });
    doc.y -= (nameLines.length - 1) * 14 + 20;
  }

  // Totals.
  doc.ensureSpace(110);
  doc.y -= 2;
  doc.line();
  doc.y -= 20;
  const totalRow = (label: string, value: string, options: DrawOptions = {}) => {
    doc.text(label, unitX, { ...options, align: "right" });
    doc.text(value, right, { ...options, align: "right" });
    doc.y -= 17;
  };
  totalRow("Subtotal", pdfINR(subtotalInPaise), { colour: MUTED });
  if (order.discountInPaise > 0) {
    totalRow(
      order.couponCode ? `Coupon ${order.couponCode} saved` : "Discount",
      `- ${pdfINR(order.discountInPaise)}`,
      { colour: GREEN }
    );
  }
  if (order.giftWrapFeeInPaise > 0) {
    totalRow("Gift wrapping", pdfINR(order.giftWrapFeeInPaise), {
      colour: MUTED,
    });
  }
  doc.y -= 2;
  totalRow("Total", pdfINR(order.totalInPaise), { size: 12.5, bold: true });
  if (amountDue) {
    totalRow("Amount due on delivery", pdfINR(order.totalInPaise), {
      bold: true,
      colour: GREEN,
    });
  }

  if (order.giftWrap || order.giftMessage) {
    doc.ensureSpace(70);
    doc.y -= 18;
    doc.line();
    doc.y -= 18;
    doc.text(
      order.giftWrap ? "Gift wrapping: yes" : "Gift message included",
      MARGIN,
      { size: 10, bold: true }
    );
    if (order.giftMessage) {
      for (const line of wrapText(`"${order.giftMessage}"`, 10, 460)) {
        doc.y -= 14;
        doc.text(line, MARGIN, { size: 10, colour: MUTED });
      }
    }
  }

  doc.y -= 18;
  doc.line();
  doc.y -= 18;
  doc.text(
    `Thank you for shopping with ${STORE.name}. This is a computer-generated invoice for order #${order.id};`,
    MARGIN,
    { size: 9, colour: MUTED }
  );
  doc.y -= 13;
  doc.text("no signature is required. Prices are in Indian rupees (INR).", MARGIN, {
    size: 9,
    colour: MUTED,
  });

  return assemblePdf(doc.finish());
}
