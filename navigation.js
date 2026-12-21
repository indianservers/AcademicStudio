import {
  metadata,
  subjectPath,
  pagePath,
  shortId,
  signature,
  subjects,
  tabs,
  slug,
} from "./routes.js";

export const courseId = (x) =>
  shortId(JSON.stringify([signature(x), x.institution, x.section, x.term]));
export function readRoute(directory, cloud, selection) {
  const url = new URL(selection || location.href, location.origin);
  let path;
  try {
    path = decodeURI(url.pathname).replace(/\/*$/, "/");
  } catch {
    return;
  }
  const params = url.searchParams;
  const { id } = metadata(path);
  if (path !== "/" && !id && !subjects.has(path)) return;
  if ([22, 23].includes(id) && cloud.user && cloud.role !== "Owner") return;
  let target;
  if (subjects.has(path)) {
    const entry = subjects.get(path);
    target = directory.courses.find(
      (x) => x === entry || (!x.catalogue && subjectPath(x) === path),
    );
    if (!target) return;
  }
  if (params.has("course")) {
    target = directory.courses.find(
      (x) => !x.catalogue && courseId(x) === params.get("course"),
    );
    if (!target || (subjects.has(path) && subjectPath(target) !== path)) return;
  }
  const mode = params.get("view");
  return {
    page: id || 0,
    target,
    params,
    mode:
      mode === "review" && cloud.publisher
        ? "review"
        : mode === "admin" &&
            (!cloud.user || cloud.role === "Owner" || cloud.publisher)
          ? "admin"
          : "teacher",
  };
}

function itemKey(items, i, label) {
  const name = slug(label(items[i]));
  const ordinal = items
    .slice(0, i)
    .filter((item) => slug(label(item)) === name).length;
  return ordinal ? name + "~" + ordinal : name;
}
const chapterName = (e) => e.ch.name,
  topicName = (t) => t.title;
export function restoreSelection(state, entries) {
  const params = state.route;
  if (!params) return;
  delete state.route;
  const chapter = Math.max(
    0,
    entries.findIndex(
      (_, i) => itemKey(entries, i, chapterName) === params.get("chapter"),
    ),
  );
  const items = entries[chapter]?.items || [];
  const topic = items.findIndex(
    (_, i) => itemKey(items, i, topicName) === params.get("topic"),
  );
  Object.assign(state, {
    chapter,
    topic: Math.max(0, topic),
    study: params.get("study"),
    whole: params.has("chapter") && topic < 0,
    folded: false,
    tab: Math.max(0, tabs.indexOf(params.get("tab"))),
    packChapter: chapter,
    packTopic: topic,
    week: null,
    entireSubject: params.get("pack") === "subject",
  });
}

export function address(page, course, state, workspace) {
  if (page) return pagePath(page);
  const path = subjectPath(course) || "/";
  const params = new URLSearchParams();
  if (path === "/") params.set("course", courseId(course));
  const pack = workspace.mode === "teacher" && !workspace.allResources;
  if (workspace.mode !== "teacher") params.set("view", workspace.mode);
  if (workspace.mode === "admin" && state.tab)
    params.set("tab", tabs[state.tab]);
  if (pack) params.set("pack", state.entireSubject ? "subject" : "chapter");
  if(!pack && workspace.mode==="teacher" && state.study==="subject-map"){
    params.set("study","subject-map");
    return encodeURI(path)+"?"+params;
  }
  const { entries } = state.library;
  const i = pack ? state.packChapter : state.chapter;
  const j = pack ? state.packTopic : state.whole ? -1 : state.topic;
  if (entries[i] && !(pack && state.entireSubject)) {
    params.set("chapter", itemKey(entries, i, chapterName));
    if (!pack && workspace.mode === "teacher" && state.study)
      params.set("study", state.study);
    if (entries[i].items[j])
      params.set("topic", itemKey(entries[i].items, j, topicName));
  }
  return encodeURI(path) + (params.size ? "?" + params : "");
}

export function updateHead(url) {
  const path = decodeURI(url.split("?")[0]);
  const { title, description, index } = metadata(path);
  document.title = title + " | Academic Studio";
  const canonical = new URL(path, location.origin).href;
  const link =
    document.querySelector("link[rel=canonical]") ||
    document.createElement("link");
  link.rel = "canonical";
  link.href = canonical;
  document.head.append(link);
  for (const [key, value] of Object.entries({
    description,
    robots:
      index && !/[?&](view|course)=/.test(url)
        ? "index,follow"
        : "noindex,follow",
    "og:title": document.title,
    "og:description": description,
    "og:url": canonical,
    "og:type": "website",
    "twitter:card": "summary",
  })) {
    const attr = key.startsWith("og:") ? "property" : "name";
    const meta =
      document.querySelector(`meta[${attr}="${key}"]`) ||
      document.createElement("meta");
    meta.setAttribute(attr, key);
    meta.content = value;
    document.head.append(meta);
  }
}
export async function copyLink(button, url) {
  const href = new URL(url, location.origin).href;
  try {
    await navigator.clipboard.writeText(href);
  } catch {
    window.prompt("Copy this page link", href);
    return;
  }
  const message = document.createElement("div");
  message.className = "copyStatus";
  message.role = "status";
  message.textContent = "Link copied";
  button.setAttribute("aria-label", "Link copied");
  document.body.append(message);
  setTimeout(() => {
    message.remove();
    button.setAttribute("aria-label", "Copy page link");
  }, 2000);
}
