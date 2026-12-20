// Only explicitly marked rows participate. Never infer an action from button order.
const actions = {
  workspace: 'button[data-action^="workspace:"]',
  inspect: 'button[data-q^="view:"]',
  exam: 'button[data-exam^="open:"]',
  edit: 'button[data-exam^="row:"]',
  link: "button.rowLink",
};
const controls =
  "button,a,input,select,textarea,label,summary,[contenteditable],[role=button]";

function showDetails(row) {
  const dialog = document.createElement("dialog");
  dialog.className = "rowDetails";
  dialog.setAttribute("aria-label", "Row details");
  const close = document.createElement("button");
  close.textContent = "Close";
  close.type = "button";
  close.onclick = () => dialog.close();
  const heading = document.createElement("h2");
  const table = row.closest("table");
  const headers =
    table?.tHead?.rows[0] || table?.rows[0]?.querySelector("th")?.parentElement;
  heading.textContent =
    row.title ||
    table?.closest(".etile")?.querySelector("h3")?.textContent ||
    "Row details";
  const list = document.createElement("dl");
  const labels = row.dataset.labels?.split("|");
  for (const [i, cell] of Array.from(row.children).entries()) {
    if (cell.matches("button")) continue;
    const name = document.createElement("dt");
    const value = document.createElement("dd");
    const label = labels?.[i] ?? headers?.cells[i]?.innerText;
    if (label === "") continue;
    name.textContent = label || "Column " + (i + 1);
    value.textContent =
      cell.querySelector("input")?.value ?? (cell.innerText.trim() || "—");
    list.append(name, value);
  }
  dialog.append(heading, list, close);
  (row.closest("dialog[open],.mm, .ds") || document.body).append(dialog);
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
}

function activate(event) {
  const row = event.target.closest("[data-row]");
  if (!row || event.defaultPrevented || event.target.closest(controls)) return;
  if (event.type === "keydown") {
    if (
      event.target !== row ||
      event.repeat ||
      !["Enter", " "].includes(event.key)
    )
      return;
    event.preventDefault();
  } else if (
    event.button ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey ||
    window.getSelection()?.isCollapsed === false
  )
    return;
  if (row.dataset.row === "details") showDetails(row);
  else if (Object.hasOwn(actions, row.dataset.row))
    row.querySelector(actions[row.dataset.row])?.click();
}

document.addEventListener("click", activate);
document.addEventListener("keydown", activate);
