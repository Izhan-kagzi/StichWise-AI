// Client-side PDF report using pdf-lib. Runs in the browser, nothing is uploaded.
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { fmtM } from "./calc.js";
import { reportTitle } from "./report.js";

// The built-in PDF fonts only cover Latin text, so map a few symbols and drop the rest.
function san(t) {
  return String(t == null ? "" : t)
    .replace(/[″“”]/g, '"').replace(/[’‘]/g, "'")
    .replace(/[–—]/g, "-").replace(/…/g, "...").replace(/×/g, "x")
    .replace(/[^\x20-\x7E -ÿ]/g, "?");
}

const INK = rgb(0.95, 0.93, 0.89), MUTED = rgb(0.72, 0.68, 0.6), LINE = rgb(0.3, 0.29, 0.26), BLUE = rgb(0.53, 0.66, 1), SOFT = rgb(0.15, 0.17, 0.24), BRASS = rgb(0.85, 0.8, 0.7), BG = rgb(0.118, 0.118, 0.11), ACCENT = rgb(0.184, 0.42, 1);

export async function reportToPdfBytes(rep) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 44, CW = W - 2 * M;
  let page, y;

  function newPage() {
    page = pdf.addPage([W, H]);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: BG });
    page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: ACCENT });
    y = H - M - 6;
  }
  function need(h) { if (y - h < M + 28) newPage(); }
  function text(t, x, size, f, color) { page.drawText(san(t), { x, y, size, font: f || font, color: color || INK }); }
  function wrap(t, size, f, width) {
    const words = san(t).split(/\s+/), lines = [];
    let cur = "";
    words.forEach((w) => {
      const next = cur ? cur + " " + w : w;
      if (f.widthOfTextAtSize(next, size) > width && cur) { lines.push(cur); cur = w; } else cur = next;
    });
    if (cur) lines.push(cur);
    return lines;
  }
  function para(t, size, color, f, indent) {
    const lines = wrap(t, size, f || font, CW - (indent || 0));
    lines.forEach((ln) => { need(size + 4); y -= size + 3; page.drawText(ln, { x: M + (indent || 0), y, size, font: f || font, color: color || INK }); });
  }
  function rule() { y -= 8; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: LINE }); y -= 6; }

  newPage();
  y -= 22; text("StitchWise AI", M, 20, bold, INK);
  y -= 16; text("Fabric estimate report", M, 11, font, MUTED);
  const d = new Date(rep.createdAt);
  const when = isNaN(d) ? "" : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  if (when) page.drawText(san(when), { x: W - M - font.widthOfTextAtSize(san(when), 9), y, size: 9, font, color: MUTED });
  rule();
  y -= 4;
  text(reportTitle(rep), M, 15, bold, INK);
  if (rep.fit) { y -= 14; text("Fit: " + rep.fit + "  |  Units: " + (rep.unit === "cm" ? "centimetres" : "inches"), M, 10, font, MUTED); }
  y -= 8;

  // clearly an estimate
  need(46);
  page.drawRectangle({ x: M, y: y - 36, width: CW, height: 36, color: rgb(0.2, 0.19, 0.17) });
  page.drawText("ESTIMATE ONLY", { x: M + 10, y: y - 14, size: 9, font: bold, color: BRASS });
  const st = wrap(rep.status, 8.5, font, CW - 20)[0] || "";
  page.drawText(st, { x: M + 10, y: y - 27, size: 8.5, font, color: INK });
  y -= 44;

  rep.items.forEach((it) => {
    need(120);
    y -= 12; text(it.title.toUpperCase(), M, 13, bold, BLUE);
    const desc = it.options.concat([it.fabric + ", " + it.width + '" wide']).concat(it.extras.length ? ["Extras: " + it.extras.join(", ")] : []).join("  |  ");
    para(desc, 9.5, MUTED);
    y -= 22;
    text("Measurements", M, 10, bold, INK); y -= 2;
    const colW = CW / 3;
    let col = 0;
    it.measurements.forEach((m) => {
      if (col === 0) { need(26); y -= 24; }
      const x = M + col * colW;
      page.drawText(san(m[0]), { x, y: y + 11, size: 8, font, color: MUTED });
      page.drawText(san(m[1]), { x, y, size: 10.5, font: bold, color: INK });
      col = (col + 1) % 3;
    });
    y -= 26;
    text("Fabric breakdown", M, 10, bold, INK); y -= 2;
    const rows = [
      ["Estimated base consumption", fmtM(it.estimate) + " m"],
      ["Design allowance", "+" + fmtM(it.design) + " m"],
      ["Pattern-matching allowance", "+" + fmtM(it.pattern) + " m"],
      ["Lining consumption", "+" + fmtM(it.lining) + " m"],
      ["Cutting contingency", "+" + fmtM(it.contingency) + " m"],
    ];
    rows.forEach((r) => {
      need(18); y -= 17;
      page.drawText(san(r[0]), { x: M + 4, y, size: 10, font, color: INK });
      page.drawText(san(r[1]), { x: W - M - 4 - font.widthOfTextAtSize(san(r[1]), 10), y, size: 10, font, color: INK });
      page.drawLine({ start: { x: M, y: y - 5 }, end: { x: W - M, y: y - 5 }, thickness: 0.4, color: LINE });
    });
    need(30); y -= 8;
    page.drawRectangle({ x: M, y: y - 22, width: CW, height: 26, color: SOFT });
    page.drawText("Recommended purchase", { x: M + 8, y: y - 14, size: 11, font: bold, color: BLUE });
    const pv = fmtM(it.purchase) + " m";
    page.drawText(pv, { x: W - M - 8 - bold.widthOfTextAtSize(pv, 13), y: y - 15, size: 13, font: bold, color: BLUE });
    y -= 30;
    para("Method: " + it.method + ".", 9, MUTED);
    it.warnings.forEach((w) => para("Note: " + w, 8.5, MUTED));
    y -= 6;
  });

  if (rep.totals) {
    need(70); rule();
    text("Shopping list", M, 12, bold, INK);
    rep.items.forEach((it) => {
      need(18); y -= 17;
      page.drawText(san(it.title + " (" + it.fabric + ", " + it.width + '")'), { x: M + 4, y, size: 10, font, color: INK });
      const v = fmtM(it.purchase) + " m";
      page.drawText(v, { x: W - M - 4 - font.widthOfTextAtSize(v, 10), y, size: 10, font, color: INK });
    });
    need(30); y -= 22;
    page.drawText("Total estimated consumption", { x: M + 4, y, size: 10, font: bold, color: INK });
    const t1 = fmtM(rep.totals.estimate) + " m";
    page.drawText(t1, { x: W - M - 4 - bold.widthOfTextAtSize(t1, 10), y, size: 10, font: bold, color: INK });
    y -= 17;
    page.drawText("Total recommended purchase", { x: M + 4, y, size: 11, font: bold, color: BLUE });
    const t2 = fmtM(rep.totals.purchase) + " m";
    page.drawText(t2, { x: W - M - 4 - bold.widthOfTextAtSize(t2, 12), y, size: 12, font: bold, color: BLUE });
    y -= 8;
    para("Each garment uses its own cloth, so these are separate purchases.", 8.5, MUTED);
  }

  need(70); rule();
  para(rep.disclaimer, 8.5, MUTED);
  para("Prototype model v" + rep.modelVersion + ", trained on simulated cutting data and provisional tailor charts; not yet verified on real tailoring records.", 8.5, MUTED);

  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    p.drawText(san("StitchWise AI  |  Estimate only  |  Page " + (i + 1) + " of " + pages.length), { x: M, y: 24, size: 8, font, color: MUTED });
  });
  return pdf.save();
}

export function downloadBytes(bytes, filename, type = "application/pdf") {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function pdfFileName(rep) {
  const base = reportTitle(rep).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "estimate";
  return "stitchwise-" + base + ".pdf";
}

// One PDF holding every report in a collection, each starting on its own page.
export async function collectionToPdfBytes(reports) {
  const out = await PDFDocument.create();
  for (const rep of reports) {
    const src = await PDFDocument.load(await reportToPdfBytes(rep));
    (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
  }
  return out.save();
}
