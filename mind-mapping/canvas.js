import { plot } from "./plots.js";
import { index, dimensions, descendants, root, uid } from "./graph.js";
import katex from "katex";
import "katex/dist/katex.min.css";
export const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function bounds(nodes) {
  let x = Infinity,
    y = Infinity,
    r = -Infinity,
    b = -Infinity;
  for (const n of nodes) {
    const [w, h] = dimensions(n);
    x = Math.min(x, n.x - w / 2);
    y = Math.min(y, n.y - h / 2);
    r = Math.max(r, n.x + w / 2);
    b = Math.max(b, n.y + h / 2);
  }
  return { x, y, w: r - x, h: b - y };
}
export function path(a, b, style) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    m = (a.x + b.x) / 2,
    n = (a.y + b.y) / 2;
  return (
    "M" +
    [a.x, a.y] +
    (style === "straight"
      ? "L"
      : style === "orthogonal"
        ? "H" + m + "V" + b.y + "H"
        : Math.abs(dx) > Math.abs(dy)
          ? "C" + [m, a.y, m, b.y] + " "
          : "C" + [a.x, n, b.x, n] + " ") +
    (style === "orthogonal" ? b.x : [b.x, b.y])
  );
}
function content(n) {
  const d = esc(n.description);
  if (n.type === "Formula")
    return katex.renderToString(n.description || "", {
      throwOnError: false,
      trust: false,
      maxSize: 10,
      maxExpand: 200,
    });
  if (n.type === "Code") return "<pre>" + d + "</pre>";
  if (n.type === "Table" || n.type === "Comparison")
    return (
      "<table>" +
      d
        .split("\n")
        .map(
          (row) =>
            '<tr data-row="details" tabindex="0">' +
            row
              .split("|")
              .map((c) => "<td>" + c + "</td>")
              .join("") +
            "</tr>",
        )
        .join("") +
      "</table>"
    );
  if (n.type === "Question")
    return "<details><summary>Reveal answer</summary>" + d + "</details>";
  if (n.type === "Video" && /^https:\/\//i.test(n.description))
    return `<a href="${d}" target="_blank" rel="noreferrer">Watch video ↗</a>`;
  return d;
}
export function drawing(host, state, api) {
  const view = host.querySelector(".mm-view"),
    world = view.querySelector(".mm-world"),
    mini = host.querySelector(".mm-mini"),
    box = view.querySelector(".mm-box"),
    quick = view.querySelector(".mm-quick");
  let lastShown,
    lastTiny,
    camera = { x: 0, y: 0, k: 1 },
    cache,
    visible,
    area,
    drag,
    pinch,
    raf,
    space = false;
  const touches = new Map();
  const guides = ["x", "y"].map((axis) => {
    const guide = document.createElement("i");
    guide.hidden = true;
    guide.className = "mm-guide " + axis;
    view.append(guide);
    return guide;
  });
  const local = (p) => {
    const r = view.getBoundingClientRect();
    return { x: p.clientX - r.left, y: p.clientY - r.top };
  };
  const graph = (p) => ({
    x: (p.x - camera.x) / camera.k,
    y: (p.y - camera.y) / camera.k,
  });
  const refresh = () => {
    lastShown = null;
    cache = index(state.g);
    visible = descendants(state.g, [root(state.g).id], true);
    area = bounds(state.g.nodes.filter((n) => visible.has(n.id)));
  };
  function fit(ids) {
    refresh();
    const b = ids?.size
      ? bounds(state.g.nodes.filter((n) => ids.has(n.id)))
      : area;
    const k = Math.max(
      0.001,
      Math.min(
        1.35,
        (view.clientWidth - 100) / b.w,
        (view.clientHeight - 126) / b.h,
      ),
    );
    camera = {
      x: view.clientWidth / 2 - (b.x + b.w / 2) * k,
      y: view.clientHeight / 2 - (b.y + b.h / 2) * k,
      k,
    };
    paint();
  }
  function zoom(f, p = { x: view.clientWidth / 2, y: view.clientHeight / 2 }) {
    const a = graph(p),
      k = Math.min(4, Math.max(0.001, camera.k * f));
    camera = { x: p.x - a.x * k, y: p.y - a.y * k, k };
    schedule();
  }
  function schedule() {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        paint();
      });
  }
  function paint() {
    const { g, selected, recall, mode } = state,
      { x, y, k } = camera;
    world.style.transform =
      "translate(" + x + "px," + y + "px) scale(" + k + ")";
    const width = view.clientWidth,
      height = view.clientHeight;
    const near = (n) =>
      visible.has(n.id) &&
      (!state.reveal || state.reveal.has(n.id)) &&
      Math.abs(n.x * k + x - width / 2) < width / 2 + 400 * k &&
      Math.abs(n.y * k + y - height / 2) < height / 2 + 400 * k;
    const shown = g.nodes.filter(near);
    const tiny = shown.length > 350 && k < 0.35;
    if (
      !lastShown ||
      lastTiny !== tiny ||
      lastShown.length !== shown.length ||
      shown.some((n, i) => n !== lastShown[i])
    ) {
      lastShown = shown;
      lastTiny = tiny;
      let lines = "",
        cards = "";
      function line(a, b, e) {
        if (
          !a ||
          !b ||
          (!near(a) && !near(b)) ||
          !visible.has(a.id) ||
          !visible.has(b.id) ||
          (state.reveal && (!state.reveal.has(a.id) || !state.reveal.has(b.id)))
        )
          return;
        const color = e?.color || b.color || "#275bec";
        lines += `<path d="${path(a, b, e?.style)}" fill="none" stroke="${color}" stroke-width="${e ? 2 : a.parent ? 1.8 : 4}" ${e?.dashed ? 'stroke-dasharray="6 5"' : ""}/>`;
        if (e && !tiny)
          lines += `<text data-edge="${e.id}" x="${(a.x + b.x) / 2}" y="${(a.y + b.y) / 2}">${esc(e.label || e.relation)}</text>`;
      }
      for (const n of g.nodes) if (n.parent) line(cache.by.get(n.parent), n);
      for (const e of g.edges)
        line(cache.by.get(e.from), cache.by.get(e.to), e);
      for (const n of shown) {
        const [w, h] = dimensions(n),
          count = cache.children.get(n.id)?.length || 0;
        const hide = recall?.has(n.id);
        const style = `left:${n.x}px;top:${n.y}px;width:${w}px;height:${h}px;--accent:${n.color || "#275bec"};--bg:${n.background || "#ffffff"};--fontsize:${n.size || (n.parent ? 19 : 23)}px;border-style:${n.border || "solid"}`;
        const cls = `mm-node ${!n.parent ? "central" : n.type === "Subtopic" ? "leaf" : n.type === "Note" ? "sticky" : ""} ${n.shape || "Auto"} ${selected.has(n.id) ? "picked" : ""}`;
        if (tiny) {
          cards += `<i class="mm-dot" data-node="${n.id}" style="${style}"></i>`;
          continue;
        }
        cards += `<div data-node="${n.id}" class="${cls}" style="${style}" role="group" aria-label="${hide ? "Hidden concept" : esc(n.title)}">
 ${n.asset && !hide ? `<img loading="lazy" data-asset="${n.asset}" alt="${esc(n.alt || n.title)}">` : ""}
 ${hide ? "" : plot(n)}<div class="mm-copy"><strong>${hide ? "?" : esc([n.icon, n.title].filter(Boolean).join(" "))}</strong>
 ${hide ? "" : `<small>${esc(n.subtitle)}</small><div>${content(n)}</div>`}</div>
 ${count && !state.present ? `<button data-fold="${n.id}" title="Toggle branch">${n.collapsed ? "+" : "−"} ${count}</button>` : ""}
 ${n.locked ? "🔒" : ""}</div>`;
      }
      world.innerHTML = `<svg width="1" height="1">${lines}</svg>${cards}`;
      for (const img of world.querySelectorAll("img")) api.image(img);
    }
    const n = cache.by.get([...selected][0]);
    quick.hidden = !n || !near(n) || state.present || state.readonly || !!drag;
    if (!quick.hidden) {
      quick.style.left =
        Math.max(
          4,
          Math.min(
            width - quick.offsetWidth - 8,
            n.x * k + x - quick.offsetWidth / 2,
          ),
        ) + "px";
      quick.style.top =
        Math.max(
          8,
          n.y * k + y - (dimensions(n)[1] * k) / 2 - (n.parent ? 46 : 110),
        ) + "px";
    }
    host.querySelector(".mm-percent").textContent = Math.round(k * 100) + "%";
    const ctx = mini.getContext("2d"),
      b = area;
    ctx.clearRect(0, 0, mini.width, mini.height);
    const s = Math.min((mini.width - 12) / b.w, (mini.height - 12) / b.h);
    const ox = (mini.width - b.w * s) / 2 - b.x * s,
      oy = (mini.height - b.h * s) / 2 - b.y * s;
    for (const v of g.nodes)
      if (visible.has(v.id)) {
        ctx.fillStyle = v.color || "#275bec";
        ctx.fillRect(v.x * s + ox - 5, v.y * s + oy - 3, 10, 6);
      }
    ctx.strokeStyle = "#264bf2";
    ctx.strokeRect(
      (-x / k) * s + ox,
      (-y / k) * s + oy,
      (width / k) * s,
      (height / k) * s,
    );
    mini.onclick = (e) => {
      camera.x =
        width / 2 -
        (((e.offsetX * mini.width) / mini.clientWidth - ox) / s) * k;
      camera.y =
        height / 2 -
        (((e.offsetY * mini.height) / mini.clientHeight - oy) / s) * k;
      paint();
    };
  }
  const choose = (ids) => {
    lastShown = null;
    state.selected = new Set(ids);
    api.inspect();
    paint();
  };
  view.onwheel = (e) => {
    if (e.target.closest(".mm-quick")) return;
    e.preventDefault();
    if (e.ctrlKey || e.deltaMode || Math.abs(e.deltaY) >= 65)
      zoom(Math.exp(-e.deltaY * 0.002), local(e));
    else {
      camera.x -= e.deltaX;
      camera.y -= e.deltaY;
      schedule();
    }
  };
  view.oncontextmenu = (e) => {
    const id = e.target.closest("[data-node]")?.dataset.node;
    if (!id) return;
    e.preventDefault();
    choose([id]);
    api.action("menu");
  };
  view.ondblclick = (e) => {
    if(e.target.closest("[data-row]"))return;
    if (e.target.closest("img")) api.action("enlarge");
    else if (e.target.closest("[data-node]")) api.action("rename");
    else fit();
  };
  view.onpointerdown = (e) => {
    if (
      e.target.closest("button,input,a,summary,[data-edge],[data-row]") ||
      e.button === 2
    )
      return;
    view.focus({ preventScroll: true });
    const p = local(e),
      id = e.target.closest("[data-node]")?.dataset.node;
    view.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, p);
    if (touches.size === 2) {
      if (drag?.items && drag.moved) api.changed();
      pinch = distance();
      drag = null;
      return;
    }
    if (state.recall?.has(id)) {
      state.recall.delete(id);
      lastShown = null;
      paint();
      return;
    }
    if (state.tool === "connect" && id) {
      api.connect(id);
      return;
    }
    if (
      space ||
      state.tool === "pan" ||
      e.button === 1 ||
      (!id && !e.shiftKey && state.tool !== "box")
    )
      drag = { pan: { ...camera }, p };
    else if (!id) {
      drag = { rect: true, p };
    } else {
      if (e.shiftKey) {
        const set = new Set(state.selected);
        if (set.has(id)) set.delete(id);
        else set.add(id);
        choose(set);
      } else if (!state.selected.has(id)) choose([id]);
      if (state.readonly || state.present) return;
      const ids =
        state.branch || e.altKey
          ? descendants(state.g, state.selected)
          : state.selected;
      drag = {
        p,
        items: [...ids]
          .map((k) => cache.by.get(k))
          .filter((n) => n && !n.locked)
          .map((n) => [n, n.x, n.y]),
      };
    }
  };
  function distance() {
    const [a, b] = touches.values();
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  }
  view.onpointermove = (e) => {
    if (!touches.has(e.pointerId)) return;
    const p = local(e);
    touches.set(e.pointerId, p);
    if (touches.size === 2) {
      const d = distance(),
        [a, b] = touches.values();
      zoom(d / pinch, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      pinch = d;
      return;
    }
    if (!drag) return;
    const dx = p.x - drag.p.x,
      dy = p.y - drag.p.y;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    if (drag.pan) {
      camera.x = drag.pan.x + dx;
      camera.y = drag.pan.y + dy;
    } else if (drag.rect) {
      box.hidden = false;
      box.style.cssText = `left:${Math.min(p.x, drag.p.x)}px;top:${Math.min(p.y, drag.p.y)}px;width:${Math.abs(dx)}px;height:${Math.abs(dy)}px`;
    } else if (drag.items.length) {
      lastShown = null;
      if (!drag.moved) api.record();
      const snap = (v) => (state.snap ? Math.round(v / 16) * 16 : v);
      const [first, ox, oy] = drag.items[0];
      const delta = {
        x: snap(ox + dx / camera.k) - ox,
        y: snap(oy + dy / camera.k) - oy,
      };
      const moving = new Set(drag.items.map(([n]) => n.id));
      for (const [i, axis] of ["x", "y"].entries()) {
        const pos = (i ? oy : ox) + delta[axis];
        const peer = state.g.nodes.find(
          (n) =>
            visible.has(n.id) &&
            !moving.has(n.id) &&
            Math.abs(n[axis] - pos) * camera.k < 3,
        );
        guides[i].hidden = !peer;
        if (peer) {
          guides[i].style[i ? "top" : "left"] =
            peer[axis] * camera.k + camera[axis] + "px";
          if (!state.snap) delta[axis] += peer[axis] - pos;
        }
      }
      for (const [n, x, y] of drag.items) {
        n.x = x + delta.x;
        n.y = y + delta.y;
      }
    }
    drag.moved = true;
    schedule();
  };
  view.onpointerup = view.onpointercancel = (e) => {
    for (const guide of guides) guide.hidden = true;
    touches.delete(e.pointerId);
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.rect) {
      box.hidden = true;
      const a = graph(d.p),
        b = graph(local(e));
      choose(
        state.g.nodes
          .filter(
            (n) =>
              visible.has(n.id) &&
              (n.x - a.x) * (n.x - b.x) <= 0 &&
              (n.y - a.y) * (n.y - b.y) <= 0,
          )
          .map((n) => n.id),
      );
    } else if (d.items?.length && d.moved) {
      refresh();
      api.changed();
    } else if (d.pan && !d.moved) choose([]);
    paint();
  };
  view.onclick = (e) => {
    const id = e.target.closest("[data-fold]")?.dataset.fold;
    if (id) api.fold(id);
    if (e.target.dataset.edge) api.edge(e.target.dataset.edge);
  };
  return {
    fit,
    choose,
    zoom,
    space: (v) => (space = v),
    view: () => ({ ...camera }),
    render(v) {
      if (v) camera = { ...v };
      refresh();
      paint();
    },
    dispose() {
      cancelAnimationFrame(raf);
    },
  };
}
