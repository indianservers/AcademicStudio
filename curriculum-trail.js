import "./curriculum-trail.css";

function choose(select) {
  const dialog = document.createElement("dialog");
  dialog.className = "coursePicker";
  dialog.setAttribute("aria-labelledby","pickerTitle");
  dialog.innerHTML = '<header><strong id="pickerTitle"></strong><button aria-label="Close">×</button></header><input type="search" aria-label="Filter choices" placeholder="Filter choices"><div></div>';
  dialog.querySelector("strong").textContent = "Choose " + select.getAttribute("aria-label").toLowerCase();
  dialog.querySelector("button").onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  const list = dialog.querySelector("div");
  const input = dialog.querySelector("input");
  input.hidden = select.options.length < 8;
  input.oninput = () => {
    list.replaceChildren();
    for (const option of select.options) {
      if (!option.textContent.toLowerCase().includes(input.value.trim().toLowerCase())) continue;
      const button = document.createElement("button");
      button.textContent = option.textContent;
      button.setAttribute("aria-pressed",String(option.selected));
      button.onclick = () => {
        dialog.close();
        if (!option.selected) {
          select.selectedIndex = option.index;
          select.dispatchEvent(new Event("change"));
        }
      };
      list.append(button);
    }
    if (!list.childElementCount) list.textContent = "No matches";
  };
  input.oninput();
  document.body.append(dialog);
  dialog.showModal();
  (input.hidden ? list.querySelector('[aria-pressed=true]') : input)?.focus();
}

export function bindTrail(root,path) {
  const nav = root.querySelector(".courseTrail");
  if (!nav || !path) return;
  const selects = root.querySelectorAll("[data-course-step]");
  const marker = root.querySelector("[data-trail-steps]");
  path.forEach(({value,label},i) => {
    if (value === "Not specified") return;
    const button = document.createElement("button");
    button.textContent = label === "Semester" && /^\d+$/.test(value) ? "Semester "+value : value;
    button.title = "Change " + label.toLowerCase();
    button.onclick = () => choose(selects[i]);
    marker.before(button);
  });
  marker.remove();
  const subject = nav.querySelector("[data-trail-subject]");
  subject.title = "Change subject";
  subject.onclick = () => choose(selects[path.length]);
  nav.lastElementChild.setAttribute("aria-current","page");
  nav.querySelector("[data-trail-home]")?.addEventListener("click",()=>root.querySelector("[data-library-home]").click());
  const browse = root.querySelector(".browseChapters");
  if (browse) browse.onclick = () => {
    const open = browse.closest(".cxPanel").classList.toggle("browsing");
    browse.setAttribute("aria-expanded",String(open));
    browse.textContent = open ? "Hide chapters" : "Browse chapters";
  };
}
