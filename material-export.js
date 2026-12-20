export async function exportMaterial(format, title, body, subtitle) {
  const name = title.replace(/[\\/:*?"<>|]/g, "-").slice(0, 140);
  if (format === "print") {
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;width:0;height:0;border:0";
    document.body.append(frame);
    const doc = frame.contentDocument;
    doc.title = name;
    const heading = doc.createElement("h1");
    heading.textContent = title;
    doc.body.append(heading);
    doc.body.style.cssText =
      "font:12pt/1.55 Arial;white-space:pre-wrap;overflow-wrap:anywhere";
    for (const line of body.split("\n")) {
      const p = doc.createElement("div");
      if (line === "Teacher guide") p.style.breakBefore = "page";
      p.textContent = line || " ";
      doc.body.append(p);
    }
    frame.contentWindow.onafterprint = () => frame.remove();
    frame.contentWindow.print();
    return;
  }
  const { pdf, office } = await import("./teaching-pack-export.js");
  const [kind, ...parts] = title.split(" · ");
  const chapter = parts.join(" · ");
  const doc = { title: kind, body };
  const blob =
    format === "pdf"
      ? await pdf([doc], {}, chapter, subtitle)
      : await office(doc, format.toUpperCase(), {}, chapter, subtitle);
  const a = document.createElement("a");
  a.download = name + "." + format;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
