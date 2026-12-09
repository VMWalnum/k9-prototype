const datePicker = document.createElement("div");
datePicker.id = "date-picker";
datePicker.className = "date-picker";
datePicker.setAttribute("popover", "manual");
datePicker.setAttribute("role", "dialog");
datePicker.setAttribute("aria-modal", "false");
datePicker.innerHTML = '<div class="date-picker-caption"><button type="button" class="date-picker-nav" data-month-offset="-1" aria-label="Gå til forrige måned">←</button><span id="date-picker-month" role="status" aria-live="polite"></span><button type="button" class="date-picker-nav" data-month-offset="1" aria-label="Gå til neste måned">→</button></div><table class="date-picker-grid" role="grid" aria-labelledby="date-picker-month"><thead><tr><th scope="col" aria-label="mandag">ma</th><th scope="col" aria-label="tirsdag">ti</th><th scope="col" aria-label="onsdag">on</th><th scope="col" aria-label="torsdag">to</th><th scope="col" aria-label="fredag">fr</th><th scope="col" aria-label="lørdag">lø</th><th scope="col" aria-label="søndag">sø</th></tr></thead><tbody></tbody></table>';
document.body.append(datePicker);
let datePickerState = null;

function pickerDate(year, month, day) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setFullYear(year, month, day);
  return date;
}

function pickerDateText(date) {
  return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getFullYear()).padStart(4, "0")}`;
}

function closeDatePicker() {
  if (!datePickerState) return;
  datePicker.hidePopover();
}

function positionDatePicker() {
  if (!datePickerState) return;
  const { input } = datePickerState;
  if (!input.isConnected || !input.getClientRects().length) {
    closeDatePicker();
    return;
  }
  const anchor = input.parentElement.getBoundingClientRect();
  const width = datePicker.offsetWidth;
  const height = datePicker.offsetHeight;
  const left = Math.max(8, Math.min(anchor.left, window.innerWidth - width - 8));
  const below = anchor.bottom + 8;
  const top = below + height <= window.innerHeight - 8 ? below : Math.max(8, anchor.top - height - 8);
  datePicker.style.left = `${left}px`;
  datePicker.style.top = `${top}px`;
}

const datePickerResize = new ResizeObserver(positionDatePicker);

datePicker.addEventListener("beforetoggle", event => {
  if (event.newState !== "closed" || !datePickerState) return;
  datePickerState.toggle.setAttribute("aria-expanded", "false");
  datePickerState = null;
  datePickerResize.disconnect();
});

function renderDatePicker(focusDay = false) {
  const { focusedDate, selected, toggle } = datePickerState;
  const year = focusedDate.getFullYear();
  const month = focusedDate.getMonth();
  const firstWeekday = (pickerDate(year, month, 1).getDay() + 6) % 7;
  const days = pickerDate(year, month + 1, 0).getDate();
  const today = pickerDateText(new Date());
  const max = toggle.dataset.calendarMax === "today" ? pickerDate(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) : null;
  datePicker.querySelector('[data-month-offset="1"]').disabled = max && pickerDate(year, month + 1, 1) > max;
  document.querySelector("#date-picker-month").textContent = focusedDate.toLocaleDateString("nb-NO", { month: "long", year: "numeric" });
  const rows = [];
  for (let start = 0; start < firstWeekday + days; start += 7) {
    const cells = [];
    for (let offset = 0; offset < 7; offset++) {
      const day = start + offset - firstWeekday + 1;
      if (day < 1 || day > days) {
        cells.push('<td role="gridcell"></td>');
        continue;
      }
      const date = pickerDate(year, month, day);
      const value = pickerDateText(date);
      const disabled = max && date > max;
      const label = date.toLocaleDateString("nb-NO", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      cells.push(`<td role="gridcell" aria-selected="${value === selected}"><button type="button" class="date-picker-day" data-picker-date="${value}" tabindex="${day === focusedDate.getDate() && !disabled ? 0 : -1}" aria-label="${label}" aria-pressed="${value === selected}" ${value === today ? 'aria-current="date"' : ""} ${disabled ? "disabled" : ""}><span>${day}</span></button></td>`);
    }
    rows.push(`<tr>${cells.join("")}</tr>`);
  }
  datePicker.querySelector("tbody").innerHTML = rows.join("");
  positionDatePicker();
  if (focusDay) (datePicker.querySelector('[tabindex="0"]') || datePicker.querySelector(".date-picker-day:not(:disabled)")).focus({ preventScroll: true });
}

function openDatePicker(toggle) {
  const input = document.getElementById(toggle.dataset.calendarFor);
  if (!input || input.disabled || input.readOnly) return;
  const sameToggle = datePickerState?.toggle === toggle;
  closeDatePicker();
  if (sameToggle) return;
  const selected = parsePrototypeDate(input.value);
  let initial = selected || parsePrototypeDate(toggle.dataset.calendarDefault || "") || new Date();
  if (toggle.dataset.calendarMax === "today") {
    const today = new Date();
    if (initial > today) initial = today;
  }
  const parent = input.closest("dialog") || document.body;
  parent.append(datePicker);
  datePickerState = { input, toggle, selected: selected ? pickerDateText(selected) : "", focusedDate: initial };
  datePicker.setAttribute("aria-label", toggle.getAttribute("aria-label"));
  toggle.setAttribute("aria-expanded", "true");
  renderDatePicker();
  datePicker.showPopover();
  positionDatePicker();
  datePickerResize.observe(input);
  datePickerResize.observe(document.querySelector("main"));
  if (parent instanceof HTMLDialogElement) datePickerResize.observe(parent);
  (datePicker.querySelector('[tabindex="0"]') || datePicker.querySelector(".date-picker-day:not(:disabled)")).focus({ preventScroll: true });
}

function movePickerMonth(offset) {
  const date = datePickerState.focusedDate;
  const next = pickerDate(date.getFullYear(), date.getMonth() + offset, 1);
  const max = datePickerState.toggle.dataset.calendarMax === "today" ? pickerDate(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) : null;
  if (max && next > max) return;
  next.setDate(Math.min(date.getDate(), pickerDate(next.getFullYear(), next.getMonth() + 1, 0).getDate()));
  datePickerState.focusedDate = next;
}

document.addEventListener("click", event => {
  const toggle = event.target.closest("[data-calendar-for]");
  if (toggle) openDatePicker(toggle);
  else if (datePickerState && !datePicker.contains(event.target)) closeDatePicker();
});

datePicker.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || !datePickerState) return;
  if (button.dataset.monthOffset) {
    if (button.disabled) return;
    movePickerMonth(Number(button.dataset.monthOffset));
    renderDatePicker();
    return;
  }
  if (button.dataset.pickerDate) {
    if (button.disabled) return;
    const { input } = datePickerState;
    input.value = button.dataset.pickerDate;
    closeDatePicker();
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    input.focus({ preventScroll: true });
  }
});

document.addEventListener("keydown", event => {
  if (event.altKey && event.key === "ArrowDown" && event.target instanceof HTMLInputElement) {
    const toggle = [...document.querySelectorAll("[data-calendar-for]")].find(button => button.dataset.calendarFor === event.target.id);
    if (toggle) {
      event.preventDefault();
      openDatePicker(toggle);
    }
    return;
  }
  if (!datePickerState) return;
  if (event.key === "Tab" && datePicker.contains(event.target)) {
    const buttons = [...datePicker.querySelectorAll("button")].filter(button => button.tabIndex >= 0);
    if (event.target === (event.shiftKey ? buttons[0] : buttons.at(-1))) {
      const { toggle } = datePickerState;
      closeDatePicker();
      toggle.focus({ preventScroll: true });
    }
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    const { toggle } = datePickerState;
    closeDatePicker();
    toggle.focus({ preventScroll: true });
    return;
  }
  const day = event.target.closest("[data-picker-date]");
  if (!day) return;
  const date = parsePrototypeDate(day.dataset.pickerDate);
  const weekday = (date.getDay() + 6) % 7;
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday };
  if (Object.hasOwn(offsets, event.key)) {
    date.setDate(date.getDate() + offsets[event.key]);
    const max = datePickerState.toggle.dataset.calendarMax === "today" ? new Date() : null;
    if (max && date > max) return;
    datePickerState.focusedDate = date;
  } else if (event.key === "PageUp" || event.key === "PageDown") {
    movePickerMonth((event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1));
  } else return;
  event.preventDefault();
  renderDatePicker(true);
});

document.addEventListener("focusin", event => {
  if (datePickerState && !datePicker.contains(event.target) && event.target !== datePickerState.toggle && event.target !== datePickerState.input) closeDatePicker();
});
document.addEventListener("close", event => {
  if (event.target instanceof HTMLDialogElement && event.target.contains(datePicker)) closeDatePicker();
}, true);
document.addEventListener("scroll", positionDatePicker, true);
window.addEventListener("resize", positionDatePicker);
