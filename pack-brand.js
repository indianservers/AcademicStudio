export async function prepareBrand(profile = {}) {
  const { heading, footer, teacher, link } = profile;
  const logo = /^data:image\/png;base64,/.test(profile.logo)
    ? profile.logo
    : null;
  if (link && !/^https:\/\//i.test(link))
    throw Error("Use an HTTPS link for the class QR code.");
  const qr = link
    ? await (
        await import("qrcode")
      ).default.toDataURL(link, { width: 340, margin: 4 })
    : null;
  return { heading, footer, teacher, logo, qr, link };
}
export function markPDF(pdf, brand, start) {
  if (!brand) return;
  for (let i = start; i <= pdf.getNumberOfPages(); i++) {
    pdf.setPage(i);
    const width = pdf.internal.pageSize.getWidth(),
      height = pdf.internal.pageSize.getHeight();
    const landscape = width > height;
    const text = [brand.teacher, brand.footer].filter(Boolean).join(" · ");
    pdf.setTextColor(18, 47, 86);
    if (brand.logo)
      pdf.addImage(
        brand.logo,
        "PNG",
        landscape ? 12 : width - 62,
        landscape ? 18 : 10,
        48,
        48,
      );
    if (brand.qr) {
      const x = width - 71,
        y = height - 72;
      pdf.addImage(brand.qr, "PNG", x, y, 65, 65);
      pdf.link(x, y, 65, 65, { url: brand.link });
    }
    if (landscape && brand.heading) {
      pdf.setFontSize(9);
      pdf.text(brand.heading, 80, 12);
    }
    if (text) {
      pdf.setFontSize(8);
      pdf.text(text, width / 2, height - 7, {
        align: "center",
        maxWidth: width - 175,
      });
    }
  }
}
export async function wordBrand(brand) {
  if (!brand) return {};
  const { Header, Footer, Paragraph, ImageRun, TextRun } = await import("docx");
  const image = (url, w) =>
    new ImageRun({
      type: "png",
      data: Uint8Array.from(atob(url.split(",")[1]), (x) => x.charCodeAt(0)),
      transformation: { width: w, height: w },
    });
  const para = (label, url, w) =>
    new Paragraph({
      children: [
        ...(url ? [image(url, w)] : []),
        new TextRun({ text: "  " + label, size: 17, color: "133566" }),
      ],
    });
  return {
    ...(brand.logo || brand.heading
      ? {
          headers: {
            default: new Header({
              children: [para(brand.heading || "", brand.logo, 42)],
            }),
          },
        }
      : {}),
    ...(brand.teacher || brand.footer || brand.qr
      ? {
          footers: {
            default: new Footer({
              children: [
                para(
                  [brand.teacher, brand.footer].filter(Boolean).join(" · "),
                  brand.qr,
                  78,
                ),
              ],
            }),
          },
        }
      : {}),
  };
}
