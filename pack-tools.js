import { presets, entryName } from "./pack-model.js";
import "./pack-tools.css";
const options = (values, h) =>
  values.map((v) => `<option>${h(v)}</option>`).join("");
export function toolbar(chapters, state, h) {
  const topics = chapters[state.packChapter].items;
  return `<div class="packBar">
 <label>Scope<select id="packScope"><option value="-1">Whole chapter</option>${topics.map((t, i) => `<option value="${i}">${h(t.title)}</option>`).join("")}${chapters.length > 1 ? '<option value="all">All chapters</option>' : ""}<option value="week">Weekly pack</option></select></label>
 <label>Preset<select id="packPreset">${options(Object.keys(presets), h)}<option>Custom</option></select></label>
 <label>Edition<select id="packEdition"><option>Teacher</option><option>Student</option></select></label>
 <button data-pack="custom">Customize</button><button data-pack="week">${state.week?.length ? "Edit week" : "Plan week"}</button><button data-pack="present">▶ Present</button><button data-pack="history">History</button>
 </div>`;
}
export function planWeek(dialog, h, chapters, state, apply) {
  const date = new Date();
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const iso = (d) =>
    [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
  const initial = state.week?.length
    ? state.week
    : Array.from({ length: 5 }, (_, i) => ({
        chapter: Math.min(state.packChapter + i, chapters.length - 1),
        topic: -1,
        date: iso(
          new Date(date.getFullYear(), date.getMonth(), date.getDate() + i),
        ),
      }));
  const dlg = dialog(
    "Weekly teaching pack",
    '<p>Choose lessons in teaching order. You can repeat a chapter with different topics.</p><div class="weekRows"></div><div class="row"><button data-add>Add lesson</button><button class="primary" data-apply>Build weekly pack</button></div><p role="status"></p>',
  );
  const rows = dlg.querySelector(".weekRows");
  const add = ({ chapter, topic, date }) => {
    const line = document.createElement("div");
    line.innerHTML = `<input aria-label="Lesson date" type="date"><select aria-label="Lesson chapter">${chapters.map((e, i) => `<option value="${i}">${h(e.ch.name)}</option>`).join("")}</select><select aria-label="Lesson topic"></select><button aria-label="Remove lesson">×</button>`;
    const [day, unit, item, remove] = line.children;
    day.value = date;
    unit.value = chapter;
    unit.onchange = () => {
      item.innerHTML =
        '<option value="-1">Whole chapter</option>' +
        chapters[unit.value].items
          .map((t, i) => `<option value="${i}">${h(t.title)}</option>`)
          .join("");
    };
    unit.onchange();
    item.value = topic;
    remove.onclick = () => line.remove();
    rows.append(line);
  };
  initial.forEach(add);
  dlg.querySelector("[data-add]").onclick = () =>
    add({
      chapter: state.packChapter,
      topic: -1,
      date: rows.lastChild?.firstChild.value || iso(date),
    });
  dlg.querySelector("[data-apply]").onclick = () => {
    const week = Array.from(rows.children, (line) => {
      const [d, c, t] = line.children;
      return { chapter: +c.value, topic: +t.value, date: d.value };
    });
    if (!week.length || week.some((e) => !e.date))
      return (dlg.querySelector("[role=status]").textContent =
        "Add at least one lesson and a date for each.");
    dlg.close();
    apply(week);
  };
}
async function resize(file) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw Error("Choose a PNG, JPEG or WebP logo.");
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 160;
  const scale = 160 / Math.max(image.width, image.height),
    w = image.width * scale,
    h = image.height * scale;
  canvas.getContext("2d").drawImage(image, (160 - w) / 2, (160 - h) / 2, w, h);
  image.close();
  return canvas.toDataURL();
}
export function customize(dialog, h, profile, source, apply) {
  const dlg = dialog(
    "Customize pack",
    `<form class="packForm">
 <label>Class duration (minutes)<input name="duration" type="number" min="20" max="180" step="5" required></label>
 <label>Teaching method<select name="method">${options(["Activity based", "Direct instruction", "Inquiry based"], h)}</select></label>
 <label>Difficulty<select name="level">${options(["Standard", "Foundation", "Advanced"], h)}</select></label>
 <label>Teacher name<input name="teacher" maxlength="80"></label>
 <label>Header<input name="heading" maxlength="90"></label>
 <label>Footer<input name="footer" maxlength="100"></label>
 <label>School logo<input type="file" accept="image/png,image/jpeg,image/webp"></label>
 ${profile.logo ? '<label><input type="checkbox" name="remove"> Remove saved logo</label>' : ""}
 <label>Digital resource for QR code<input name="link" type="url" placeholder="https://" maxlength="650"></label>
 <small>Use an HTTPS link your students can access. Leave it empty to omit the QR code.</small>
 <p role="status"></p><button class="primary">Apply to pack</button></form>`,
  );
  const form = dlg.querySelector("form");
  const initial = { duration: 40, link: source || "", ...profile };
  for (const el of form.elements)
    if (el.name && el.name !== "remove" && initial[el.name] != null)
      el.value = initial[el.name];
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(form));
      if (data.link && new URL(data.link).protocol !== "https:")
        throw Error("Use an HTTPS link.");
      data.duration = Number(data.duration);
      const file = form.querySelector("[type=file]").files[0];
      data.logo = file ? await resize(file) : data.remove ? "" : profile.logo;
      delete data.remove;
      apply(data);
      dlg.close();
    } catch (err) {
      form.querySelector("[role=status]").textContent = err.message;
    }
  };
}
export function present(dialog, h, files, done) {
  const slides = files.flatMap((f) => {
    const [content, answers] = f.body.split(/\nTeacher guide\s*\n/i);
    const keys = answers?.split(/\n(?=\d+\. )/) || [];
    return content
      .split(/\n\s*\n/)
      .map((text, i) => ({
        text,
        answer: keys[i],
        title: f.chapter + " · " + f.title,
      }));
  });
  let page = 0;
  const dlg = dialog(
    "Classroom presentation",
    '<div class="packScreen"></div><div class="row"><button data-prev>Previous</button><button data-show>Reveal answer</button><button data-next>Next</button><button data-full>Full screen</button><button data-done>Mark taught</button></div>',
  );
  dlg.classList.add("packStage");
  const find = (key) => dlg.querySelector("[data-" + key + "]");
  const draw = () => {
    const slide = slides[page];
    dlg.querySelector(".packScreen").innerHTML =
      `<small>${h(slide.title)} · ${page + 1} / ${slides.length}</small><div>${h(slide.text)}</div><strong hidden>${h(slide.answer || "")}</strong>`;
    find("prev").disabled = !page;
    find("next").disabled = page === slides.length - 1;
    find("show").hidden = !slide.answer;
    find("show").textContent = "Reveal answer";
  };
  find("prev").onclick = () => {
    if (page) {
      page--;
      draw();
    }
  };
  find("next").onclick = () => {
    if (page < slides.length - 1) {
      page++;
      draw();
    }
  };
  find("show").onclick = () => {
    const el = dlg.querySelector("strong");
    el.hidden = !el.hidden;
    find("show").textContent = el.hidden ? "Reveal answer" : "Hide answer";
  };
  find("full").onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else
      dlg
        .querySelector(".packScreen")
        .requestFullscreen?.()
        .catch(() => {});
  };
  find("done").onclick = () => {
    done();
    dlg.close();
  };
  dlg.onkeydown = (e) => {
    if (e.key === "ArrowRight") find("next").click();
    if (e.key === "ArrowLeft") find("prev").click();
  };
  draw();
}
export function historyLog(shelf, label, dialog, h) {
  const key = shelf + ":history";
  const rows = () => JSON.parse(localStorage.getItem(key) || "[]");
  function record(action) {
    localStorage.setItem(
      key,
      JSON.stringify(
        [{ action, label, at: Date.now() }, ...rows()].slice(0, 250),
      ),
    );
  }
  function show() {
    const dlg = dialog(
      "Teaching history",
      `<button class="primary" data-taught>Mark current pack taught</button><p>Recent activity on this device</p>${
        rows()
          .map(
            (row) =>
              `<div class="packLog"><strong>${h(row.action)}</strong> · ${h(new Date(row.at).toLocaleString())}<br>${h(row.label)}</div>`,
          )
          .join("") || "No activity yet."
      }`,
    );
    dlg.querySelector("[data-taught]").onclick = () => {
      record("Taught");
      dlg.close();
      show();
    };
  }
  return { record, show };
}
