// A tiny PDF writer: one JPEG picture per page, each page the picture's size. Enough for LinkedIn
// document posts (carousels), which turn every PDF page into a slide.

const enc = new TextEncoder();

/** pages: [{ jpeg: Uint8Array, width, height }] (width/height in pixels) → Blob (application/pdf) */
export function jpegPdf(pages, { title = 'Hueloop layout' } = {}) {
  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = (data) => {
    const bytes = typeof data === 'string' ? enc.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };
  const obj = (n, body) => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
    body();
    push('\nendobj\n');
  };
  const esc = (s) => String(s).replace(/[\\()]/g, (c) => `\\${c}`);

  push('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  const n = pages.length;
  // 1: catalog, 2: pages, 3: info, then per page: page, content, image.
  const pageObj = (i) => 4 + i * 3;
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => push(`<< /Type /Pages /Count ${n} /Kids [${pages.map((_, i) => `${pageObj(i)} 0 R`).join(' ')}] >>`));
  obj(3, () => push(`<< /Title (${esc(title)}) /Producer (Hueloop) >>`));
  pages.forEach((p, i) => {
    const po = pageObj(i);
    // Pages are measured in points; 1 px = 0.75 pt keeps a 1080 px page at 810 pt.
    const w = +(p.width * 0.75).toFixed(2);
    const hh = +(p.height * 0.75).toFixed(2);
    obj(po, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${hh}] /Resources << /XObject << /Im${i} ${po + 2} 0 R >> >> /Contents ${po + 1} 0 R >>`));
    const content = `q ${w} 0 0 ${hh} 0 0 cm /Im${i} Do Q`;
    obj(po + 1, () => {
      push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    });
    obj(po + 2, () => {
      push(`<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
      push(p.jpeg);
      push('\nendstream');
    });
  });
  const count = 4 + n * 3;
  const xref = length;
  let table = `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (let i = 1; i < count; i++) table += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  push(table);
  push(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}
