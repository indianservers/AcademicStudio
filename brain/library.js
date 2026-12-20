import { summary, cache } from "./sources.js";
import "./library.css";
const status = (s) =>
  s.approved
    ? "Approved"
    : s.status === "completed" || !s.status
      ? "Review"
      : s.status;
export function renderLibrary(
  root,
  {
    course,
    cloud,
    esc,
    select,
    refresh,
    upload,
    initial,
    chunkOrdinal,
    administrative = false,
  },
) {
  const files = course.sources || [];
  const stats = summary(files);
  const button = (name, cmd, style = "") =>
    '<button class="' +
    style +
    '" data-lib="' +
    cmd +
    '">' +
    esc(name) +
    "</button>";
  const write = cloud.role !== "Viewer";
  root.innerHTML =
    '<div class="row"><div><h1>Academic Source Library</h1><p>' +
    esc(course.subject) +
    " · " +
    esc(course.grade) +
    " · " +
    (cloud.user ? "Shared workspace" : "This browser") +
    "</p></div>" +
    (write ? button("Add source", "upload", "primary") : "") +
    '</div><div class="libStats">' +
    Object.entries(stats)
      .slice(0, administrative ? undefined : 3)
      .map(
        ([key, n], i) =>
          '<div class="tint t' +
          (i % 4) +
          '"><div>' +
          [
            "Sources",
            "Awaiting review",
            "Approved",
            "Text chunks",
            "Processing",
          ][i] +
          "<strong>" +
          n +
          "</strong></div></div>",
      )
      .join("") +
    '</div><div class="libGrid"><section class="card"><h2>Sources</h2><input type="search" placeholder="Filter title, author or type" aria-label="Filter sources"><div class="libFiles"></div></section><section class="card libPreview"></section><section class="card libInfo"></section></div>';
  const find = (sel) => root.querySelector(sel);
  let serial = 0,
    selected = -1,
    evidence = null,
    tab = "pages",
    n = 0;
  function listing() {
    const q = find("input").value.trim().toLowerCase();
    find(".libFiles").innerHTML =
      files
        .map((s, i) =>
          [s.name, s.author, s.kind, s.filename]
            .join(" ")
            .toLowerCase()
            .includes(q)
            ? '<button class="' +
              (selected === i ? "active" : "") +
              '" data-lib="file-' +
              i +
              '"><b>' +
              esc(s.name) +
              "</b><small>" +
              esc(s.kind || "Curriculum") +
              " · " +
              esc(status(s)) +
              "</small></button>"
            : "",
        )
        .join("") || "<p>No matching sources</p>";
  }
  function show() {
    const s = files[selected],
      items = evidence[tab],
      t = items[n];
    const label =
      tab === "pages"
        ? t?.page
          ? "Page " + t.page
          : "Unpaginated text"
        : (t?.section || "Text") +
          " · " +
          (t?.kind || "") +
          (t?.pageStart ? " · p. " + t.pageStart : "");
    find(".libPreview").innerHTML =
      "<h2>" +
      esc(s.name) +
      '</h2><div class="tabs">' +
      button("Extracted text", "pages", tab === "pages" ? "active" : "") +
      button(
        (administrative ? "Chunks (" : "Passages (") +
          evidence.chunks.length +
          ")",
        "chunks",
        tab === "chunks" ? "active" : "",
      ) +
      '</div><div class="row"><b>' +
      esc(label) +
      '</b><div class="flex">' +
      (n ? button("Previous", "prev") : "") +
      (items.length ? n + 1 : 0) +
      " / " +
      items.length +
      (n + 1 < items.length ? button("Next", "next") : "") +
      "</div></div><article>" +
      esc(
        t?.text ||
          "No extracted text for this page. Review the original document.",
      ) +
      "</article>" +
      (tab === "chunks" && t
        ? "<small>" +
          esc(t.tokenCount) +
          " estimated tokens · chunk verification " +
          esc(t.verificationStatus) +
          "<br>SHA-256 · " +
          esc(t.hash) +
          "</small>"
        : "");
  }
  async function open(i) {
    const request = ++serial;
    selected = i;
    tab = "pages";
    n = 0;
    evidence = null;
    listing();
    const s = files[i],
      preview = find(".libPreview"),
      info = find(".libInfo");
    if (!s) {
      preview.textContent =
        "Add an authorized document to inspect its text and sections.";
      info.textContent = "Select a source to see its origin and review status.";
      return;
    }
    const metadata = [
      ["Type", s.kind],
      ["Author", s.author],
      ["Publisher", s.publisher],
      ["Edition", s.edition],
      ["Year", s.year],
      ["Language", s.language],
      ["PDF pages", /\.pdf$/i.test(s.filename) ? s.pageCount : null],
      ["Pages without extracted text", s.emptyPages?.join(", ")],
      [
        "Access",
        s.owner === "local"
          ? "Local browser"
          : s.owner
            ? "Workspace members"
            : "",
      ],
      ["Usage rights", s.authorization],
      ["Curriculum", s.scope],
      ["Original file", s.filename],
      ["Version", s.version],
      ["Uploaded", s.createdAt],
      ["Uploader", s.createdBy],
      ["Verified by", s.verifiedBy],
      ["Approved on", s.verifiedAt],
      ["SHA-256", s.hash],
    ];
    const finished = !s.status || s.status === "completed";
    const topics =
      s.kind && s.kind !== "Syllabus"
        ? s.linkedTopics || []
        : s.units.flatMap((u) => u.topics.split(","));
    info.innerHTML =
      '<h2>Source details</h2><div class="flex">' +
      esc(status(s)) +
      (finished
        ? button(
            s.kind && s.kind !== "Syllabus" ? "Topic links" : "Curriculum",
            "review",
            "primary",
          )
        : "") +
      "</div><details open><summary>Linked topics</summary>" +
      esc(topics.join(" · ") || "No links yet") +
      "</details>" +
      (administrative && s.logs?.length
        ? "<details><summary>Processing log</summary>" +
          s.logs
            .map((l) => "<p>" + esc(l.at) + " · " + esc(l.message) + "</p>")
            .join("") +
          "</details>"
        : "") +
      metadata
        .filter(
          ([k, v]) =>
            v &&
            (administrative ||
              ![
                "SHA-256",
                "Pages without extracted text",
                "Version",
                "Uploader",
              ].includes(k)),
        )
        .map(
          ([k, v]) => "<div><small>" + k + "</small><br>" + esc(v) + "</div>",
        )
        .join("");
    if (!finished && !administrative) {
      preview.innerHTML =
        "<p>This document is not ready for review. Check with your workspace administrator.</p>" +
        button("Refresh", "refresh");
      return;
    }
    if (!finished) {
      preview.innerHTML =
        "<h2>Processing job</h2><div>" +
        esc(status(s)) +
        " · " +
        Number(s.progress || 0) +
        '%</div><progress max="100" value="' +
        Number(s.progress || 0) +
        '"></progress><p>' +
        esc(s.error || "Refresh to retrieve the latest Firebase job status.") +
        '</p><div class="tabs">' +
        button("Refresh", "refresh") +
        (write
          ? ["failed", "cancelled"].includes(s.status)
            ? button("Retry", "retry")
            : button("Cancel job", "cancel")
          : "") +
        "</div>" +
        (s.logs || [])
          .map((l) => "<p>" + esc(l.at) + " · " + esc(l.message) + "</p>")
          .join("");
      return;
    }
    if (!s.hash) {
      preview.innerHTML =
        "<h2>Curriculum outline</h2><p>This record has no original text or page references.</p>" +
        s.units
          .map(
            (u) =>
              "<div><b>" +
              esc(u.name) +
              "</b><p>" +
              esc(u.topics) +
              "</p></div>",
          )
          .join("");
      return;
    }
    preview.textContent = "Loading evidence…";
    try {
      if (s.owner !== (cloud.owner || "local"))
        throw Error("The evidence belongs to a different workspace.");
      const data = cloud.user
        ? {
            pages: await cloud.results(s.id, "pages"),
            chunks: await cloud.results(s.id, "chunks"),
          }
        : await cache(s.id);
      if (request !== serial) return;
      if (!data?.pages.length)
        throw Error("No evidence is available in this workspace.");
      evidence = data;
      if (data.chunks[chunkOrdinal]) {
        tab = "chunks";
        n = chunkOrdinal;
        chunkOrdinal = undefined;
      }
      show();
    } catch (e) {
      preview.textContent = e.message;
    }
  }
  find("input").oninput = listing;
  root.onclick = async (e) => {
    const b = e.target.closest("[data-lib]");
    if (!b) return;
    const action = b.dataset.lib;
    if (action.startsWith("file-")) return open(Number(action.slice(5)));
    if (action === "upload") return upload();
    if (action === "review") return select(selected);
    if (["refresh", "cancel", "retry"].includes(action)) {
      b.disabled = true;
      try {
        await refresh(selected, action);
      } catch (err) {
        alert(err.message);
      } finally {
        b.disabled = false;
      }
      return;
    }
    if (action === "next") n++;
    else if (action === "prev") n--;
    else {
      tab = action;
      n = 0;
    }
    show();
  };
  open(files[initial] ? initial : 0);
}
