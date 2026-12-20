import { offerings, sourceById } from "./data.js";
const types = ["Prerequisite", "Subtopic", "Related"];
export function relationships(
  panel,
  active,
  { db, cloud, h, save, paint, icon, state, topics, topicById, byTopic },
) {
  const { s, linked } = active;
  const write = cloud.role !== "Viewer";
  const links = (db.topicLinks || []).filter(
    (l) => l.from === s.id || l.to === s.id,
  );
  const neighbors = new Map();
  for (const l of links)
    neighbors.set(l.from === s.id ? l.to : l.from, {
      ...l,
      inbound: l.to === s.id,
    });
  const candidates = [...new Set(linked.flatMap((x) => x.topics))].filter(
    (id) => id !== s.id && !neighbors.has(id),
  );
  const nodes = [
    ...neighbors,
    ...candidates
      .slice(0, Math.max(0, 4 - neighbors.size))
      .map((id) => [id, { type: "Shared subject" }]),
  ];
  const sources = linked
    .flatMap((x) => offerings.get(x.id))
    .filter((m) => m.topics.includes(s.id));
  const right =
    panel.innerHTML + (s.description ? "<p>" + h(s.description) + "</p>" : "");
  panel.innerHTML = `<div class="relMain"><div class="row"><b>${icon("Network")} Relationships</b><div class="row"><button data-list>List</button>${write ? "<button data-link>＋ Add link</button>" : ""}</div></div>
 <div class="relCanvas"><div class="relZoom"><button aria-label="Zoom out">−</button><button>Fit</button><button aria-label="Zoom in">＋</button></div>
 <div class="relMap"><div class="relCore">${h(s.name)}${s.id === "binary-trees" ? '<i class="binaryArt" role="img" aria-label="Binary tree with seven nodes"></i>' : icon("Network")}<small>${linked.length} linked subjects</small></div>
 ${nodes
   .slice(0, 4)
   .map(
     ([id, l], i) =>
       `<button data-focus="${id}" class="relNode n${i} type${types.indexOf(l.type)}">${id === "trees" ? '<i class="treeArt"></i>' : icon("BookOpen")}${h(topicById.get(id))}</button>${wire(i, l)}`,
   )
   .join("")}</div></div>
 <div class="relList" hidden>${nodes.map(([id, l]) => `<div class="row"><button data-focus="${id}">${h(topicById.get(id))}</button>${l.inbound ? "Incoming" : l.from ? "Outgoing" : ""} ${l.type}${write && l.from ? '<button data-remove="' + id + '">Remove</button>' : ""}</div>`).join("") || "No relationships"}</div>
 <small>Blue · prerequisite　　 Teal · subtopic　　 Gold · related　　 Grey · shared subject</small></div>
 <div class="relRight"><b>Topic details</b>${right}
 ${sources
   .slice(0, 3)
   .map(
     (m) =>
       `<p><a target="_blank" rel="noopener" href="${h(sourceById.get(m.source).url)}#page=${m.detail || m.page}">${h(m.university + " " + m.regulation)} · p. ${m.detail || m.page} ↗</a></p>`,
   )
   .join("")}
 ${write ? '<div class="aiBox"><b>✧ AI suggestion</b><p role="status"></p><button data-ai>Suggest link</button></div>' : ""}</div>`;
  const q = (sel) => panel.querySelector(sel);
  const left = panel.parentElement.querySelector("#smList");
  if (left.children.length < 3 && nodes.length) {
    left.insertAdjacentHTML(
      "beforeend",
      '<details open class="topicContext"><summary>Connected topics</summary>' +
        nodes
          .slice(0, 12)
          .map(
            ([id]) =>
              '<button class="smSubject" data-focus="' +
              id +
              '">' +
              icon("FileText") +
              h(topicById.get(id)) +
              "</button>",
          )
          .join("") +
        "</details>",
    );
  }
  let zoom = 1;
  panel.querySelectorAll(".relZoom button").forEach(
    (b, i) =>
      (b.onclick = () => {
        zoom = i === 1 ? 1 : Math.max(0.5, Math.min(2, zoom + i * 0.2 - 0.2));
        q(".relMap").style.zoom = zoom;
      }),
  );
  q("[data-list]").onclick = (e) => {
    const list = q(".relList");
    list.hidden = !list.hidden;
    q(".relCanvas").hidden = !list.hidden;
    e.currentTarget.textContent = list.hidden ? "List" : "Graph";
  };
  paint();
  if (!write) return;
  function commit(next) {
    db.topicLinks = next;
    state.focus = s.id;
    save();
  }
  panel
    .querySelectorAll("[data-remove]")
    .forEach(
      (b) =>
        (b.onclick = () =>
          commit(
            db.topicLinks.filter(
              (l) =>
                !(
                  [l.from, l.to].includes(s.id) &&
                  [l.from, l.to].includes(b.dataset.remove)
                ),
            ),
          )),
    );
  function review(id = "", type = "Related", reason = "") {
    const dialog = document.createElement("dialog");
    dialog.innerHTML = `<form><h2>Link to ${h(s.name)}</h2><p>${h(reason)}</p>
 <label>Topic<select required name="id">${topics
   .filter((t) => t.id !== s.id && !neighbors.has(t.id))
   .map(
     (t) =>
       `<option value="${t.id}" ${id === t.id ? "selected" : ""}>${h(t.name)}</option>`,
   )
   .join("")}</select></label>
 <label>Relationship to ${h(s.name)}<select name="type">${types.map((t) => "<option " + (type === t ? "selected" : "") + ">" + t + "</option>").join("")}</select></label>
 <button class="primary">Save link</button><button type="button">Cancel</button></form>`;
    document.body.append(dialog);
    dialog.onclose = () => dialog.remove();
    dialog.querySelector("[type=button]").onclick = () => dialog.close();
    dialog.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const data = new FormData(e.target),
        from = data.get("id"),
        kind = data.get("type");
      if (
        !byTopic.has(from) ||
        from === s.id ||
        neighbors.has(from) ||
        !types.includes(kind)
      )
        return;
      dialog.close();
      commit([...(db.topicLinks || []), { from, to: s.id, type: kind }]);
    };
    dialog.showModal();
  }
  q("[data-link]").onclick = () => review();
  const ai = q("[data-ai]"),
    status = q(".aiBox p");
  ai.onclick = async () => {
    ai.disabled = true;
    try {
      if (!cloud.user) throw Error("Sign in with an AI-enabled account.");
      if (!candidates.length)
        throw Error("No other topics in linked subjects.");
      status.textContent = "Checking relationships…";
      const options = candidates.slice(0, 80);
      const res = await fetch("/api/draft", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + (await cloud.token()),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bank: false,
          phase3: "relationship",
          target: s.name,
          options: options.map((id) => [id, topicById.get(id)]),
        }),
      });
      const result = await res.json();
      if (!res.ok) throw Error(result.error || "AI unavailable");
      const { id, type, reason } = result.data;
      if (!options.includes(id) || !types.includes(type))
        throw Error("No suitable suggestion.");
      if (!ai.isConnected) return;
      status.textContent = reason;
      ai.textContent = "Review →";
      ai.onclick = () => review(id, type, reason);
    } catch (e) {
      status.textContent = e.message;
    } finally {
      ai.disabled = false;
    }
  };
}

function wire(i, l) {
  const y = i < 2 ? 82 : 18,
    color =
      ["#184ce2", "#008777", "#ce851b"][types.indexOf(l.type)] || "#8997b0";
  const start = i % 2 ? 100 : 0,
    end = 100 - start;
  const path = l.inbound
    ? `M${start} 50 C50 50 50 ${y} ${end} ${y}`
    : `M${end} ${y} C50 ${y} 50 50 ${start} 50`;
  return `<div class="relWire w${i}" style="color:${color}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="tip${i}" markerWidth="5" markerHeight="5" refX="5" refY="2.5" orient="auto"><path fill="${color}" d="M0 0L5 2.5L0 5Z"/></marker></defs><path d="${path}" stroke="${color}" stroke-width="2" fill="none" ${l.from ? 'marker-end="url(#tip' + i + ')"' : 'stroke-dasharray="4 2"'}/></svg><b>${types.includes(l.type) ? l.type : "Shared subject"}</b></div>`;
}
