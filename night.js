const nightPage = document.querySelector("#night-page");
const nightKinds = {
  beredskap: { label: "Beredskap", noun: "beredskap" },
  nattevak: { label: "Nattevåk", noun: "nattevåk" },
};
const nightTitles = { etablert: "Etablert tilsyn", beredskap: "Beredskap", nattevak: "Nattevåk" };
const nightNeedLabels = { Ja: "Ja", Delvis: "Ja, i deler av perioden", Nei: "Nei" };
const nightWeeks = [
  { week: "Uke 42 - B", from: "14.10.2026", to: "16.10.2026", hours: [null, null, 3, 5, 5], party: "søker" },
  { week: "Uke 42 - A", from: "12.10.2026", to: "13.10.2026", hours: [5, 5, null, null, null], party: "søker" },
  { week: "Uke 41", from: "05.10.2026", to: "09.10.2026", hours: [2, 2, 3, null, 3], party: "søker" },
];
const nightDescriptions = {
  beredskap: [
    { party: "søker", from: "05.10.2026", to: "18.10.2026", received: "01.10.2026", text: "Barnet kan få kramper uten forvarsel. En av oss må være tilgjengelig og kunne hente barnet i barnehagen på kort varsel." },
  ],
  nattevak: [
    { party: "søker", from: "05.10.2026", to: "18.10.2026", received: "01.10.2026", text: "Barnet har pustestopp om natten og må ha oksygen. Noen må være våken og følge med hele natten." },
    { party: "annen part", from: "05.10.2026", to: "18.10.2026", received: "02.10.2026", text: "Vi bytter på å våke om natten." },
    { party: "annen part", from: "24.08.2026", to: "30.08.2026", received: "20.08.2026", text: "Barnet sover urolig og må sjekkes flere ganger hver natt.", older: true },
  ],
};
const nightReason = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";
let nightTab = "beredskap";
let nightShowOlder = false;
let nightOpenWeeks = new Set();
let nightHelpOpen = false;
let nightErrors = {};
const nightSelected = { beredskap: null, nattevak: null };
const nightState = { beredskap: {}, nattevak: {} };
const nightPrevious = {
  beredskap: [
    { id: "previous-1", from: "07.09.2026", to: "13.09.2026", source: "søker", reason: nightReason, need: "Nei", periods: [{ from: "07.09.2026", to: "13.09.2026" }], locked: true },
    { id: "previous-2", from: "24.08.2026", to: "30.08.2026", source: "søker", reason: nightReason, need: "Ja", periods: [{ from: "24.08.2026", to: "30.08.2026" }], locked: true },
  ],
  nattevak: [
    { id: "previous-1", from: "07.09.2026", to: "13.09.2026", source: "søker", reason: nightReason, need: "Nei", periods: [{ from: "07.09.2026", to: "13.09.2026" }], locked: true },
    { id: "previous-2", from: "24.08.2026", to: "30.08.2026", source: "søker", reason: nightReason, need: "Ja", periods: [{ from: "24.08.2026", to: "30.08.2026" }], locked: true },
  ],
};

function nightIcon(name, alt = "") {
  return `<img src="assets/${name}.svg" alt="${escapeCareText(alt)}">`;
}

function nightSkipReason(care) {
  if (care.autoAdmission) return "admission";
  if (isCareRejected(care)) return "rejected";
  return "";
}

function nightEntry(kind, care) {
  if (!nightState[kind][care.id]) nightState[kind][care.id] = { reason: "", need: "", periods: [{ from: "", to: "" }], locked: false };
  return nightState[kind][care.id];
}

function nightRows(kind) {
  const rows = [];
  for (const care of careAssessments.filter(item => item.source === "current")) {
    const skip = nightSkipReason(care);
    const entry = nightEntry(kind, care);
    const base = { id: String(care.id), care, entry, from: care.from, to: care.to, source: "søker", skip };
    if (!skip && entry.locked && entry.need === "Delvis") {
      for (const segment of careSegments(care, entry.periods)) rows.push({ ...base, from: segment.from, to: segment.to, status: segment.inside ? "ok" : "not" });
    } else {
      rows.push({ ...base, status: skip ? "skipped" : !entry.locked ? "pending" : entry.need === "Nei" ? "not" : "ok" });
    }
  }
  for (const previous of nightPrevious[kind]) rows.push({ id: previous.id, entry: previous, from: previous.from, to: previous.to, source: previous.source, status: previous.need === "Nei" ? "not" : "ok", previous: true });
  return rows;
}

function nightKindStatus(kind) {
  const current = nightRows(kind).filter(row => !row.previous);
  if (current.some(row => row.status === "pending")) return "action";
  if (current.every(row => row.status === "skipped")) return "skipped";
  return "done";
}

function nightSkipText(skip) {
  return skip === "admission" ? "Hoppet over: barnet er innlagt" : "Hoppet over: pleiepenger er ikke innvilget";
}

function updateNightStatus() {
  for (const kind of Object.keys(nightKinds)) {
    const icon = document.querySelector(`[data-tab-status="${kind}"]`);
    if (!icon) continue;
    const status = nightKindStatus(kind);
    const skips = careAssessments.filter(item => item.source === "current").map(nightSkipReason);
    const text = status === "skipped" ? nightSkipText(skips.every(skip => skip === "admission") ? "admission" : "rejected") : "";
    icon.src = status === "action" ? "assets/imgExclamationmarkTriangle.svg" : status === "skipped" ? "assets/care-skip-arc.svg" : "assets/imgCheckmark.svg";
    icon.alt = text || (status === "action" ? "Aksjonspunkt" : "Gjennomført");
    icon.title = text;
  }
}

function nightPartyIcon(party) {
  return party === "søker" ? nightIcon("care-imgProperty1Soker", "Søker") : nightIcon("care-imgPersonIcon", "Annen part");
}

function renderEstablished() {
  const rows = nightWeeks.map((week, index) => {
    const open = nightOpenWeeks.has(index);
    const reported = week.hours.filter(hours => hours !== null);
    const average = reported.length ? reported.reduce((sum, hours) => sum + hours, 0) / reported.length : 0;
    const percent = Math.round(average / 7.5 * 100);
    const main = `<tr class="${open ? "open" : ""}"><td class="night-expand-cell"><button type="button" class="night-expand" data-night-week="${index}" aria-expanded="${open}" aria-label="${open ? "Vis mindre" : "Vis mer"}">${nightIcon("care-imgChevronDown")}</button></td><td>${week.week}</td><td>${week.from} - ${week.to}</td><td>${percent}%</td><td>${nightPartyIcon(week.party)}</td></tr>`;
    if (!open) return main;
    const days = ["Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag"];
    return `${main}<tr class="night-expanded"><td colspan="5"><div class="night-hours"><div class="night-hours-heading"><strong>Innrapportert timer tilsyn</strong><button type="button" class="night-help" data-night-help aria-expanded="${nightHelpOpen}" aria-label="Hva er innrapportert timer tilsyn?">${nightIcon("night-question")}</button></div>${nightHelpOpen ? '<p class="night-help-text">Timer barnet er i etablert tilsyn, for eksempel i barnehage eller skole, slik søker og annen part har oppgitt.</p>' : ""}<div class="night-days">${week.hours.map((hours, day) => `<div><p>${days[day]}</p>${hours === null ? '<span class="night-day-box empty"><span class="visually-hidden">Ingen opplysninger</span></span>' : `<span class="night-day-box">${nightPartyIcon(week.party)}${hours}</span>`}</div>`).join("")}<p class="night-average">= ${average.toLocaleString("nb-NO", { maximumFractionDigits: 1 })} t per dag (${percent}%)</p></div><div class="night-legend"><span>${nightPartyIcon("søker")}= søker</span><span>${nightPartyIcon("annen part")}= annen part</span></div></div></td></tr>`;
  }).join("");
  return `<table class="night-table"><thead><tr><th><span class="visually-hidden">Vis mer</span></th><th>Uke</th><th>Periode</th><th>% tilsyn i periode</th><th>Part</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function nightDescriptionsHtml(kind) {
  const list = nightDescriptions[kind].filter(item => nightShowOlder || !item.older);
  const hasOlder = nightDescriptions[kind].some(item => item.older);
  return `<div class="night-descriptions">${list.map(item => `<div class="night-description"><p class="night-description-heading">${nightPartyIcon(item.party)}<strong>Beskrivelse fra ${item.party} for perioden ${item.from} - ${item.to} (mottatt ${item.received}):</strong></p><p>${escapeCareText(item.text)}</p></div>`).join("")}${hasOlder && !nightShowOlder ? `<button type="button" class="button secondary night-older" data-night-older>${nightIcon("care-imgIconLeft3")}Vis tidligere beskrivelser</button>` : ""}</div><hr class="night-divider">`;
}

function nightFieldError(name) {
  return nightErrors[name] ? `<p class="night-error" id="night-${name}-error">${nightIcon("night-error")}${nightErrors[name]}</p>` : "";
}

function renderNightCard(kind, row) {
  const { noun } = nightKinds[kind];
  const title = `Vurdering av ${noun}`;
  if (row.skip) {
    const text = row.skip === "admission"
      ? `Barnet er innlagt i helseinstitusjon i perioden. Det er ikke nødvendig å vurdere ${noun}.`
      : `Pleiepenger er ikke innvilget for perioden. Det er ikke nødvendig å vurdere ${noun}.`;
    return `<section class="care-card night-card"><div class="care-card-heading"><div class="care-card-title"><h2>${title}</h2></div><p class="care-period-label">${nightIcon("care-imgCalendar")}${row.from} - ${row.to}</p></div><div class="care-auto">${nightIcon("care-skip-arc")}<div><p class="care-auto-title">${nightSkipText(row.skip)}</p><p class="care-help">${text}</p></div></div></section>`;
  }
  const entry = row.entry;
  if (entry.locked) {
    const edit = row.previous ? "" : `<button type="button" class="text-button" data-night-action="edit">${nightIcon("care-summary-imgIconLeft1")}Rediger vurdering</button>`;
    return `<section class="care-card night-card"><div class="care-card-title"><h2>${title}</h2>${edit}</div>${nightDescriptionsHtml(kind)}<div class="care-summary-fields"><div><h3>Vurdering av om det er behov for ${noun}</h3><blockquote>${escapeCareText(entry.reason)}</blockquote></div><div><h3>Er det behov for ${noun}?</h3><p>${nightNeedLabels[entry.need]}</p></div><div><h3>Perioder vurdert</h3>${(entry.need === "Delvis" ? entry.periods : [{ from: row.from, to: row.to }]).map(period => `<p>${period.from} - ${period.to}</p>`).join("")}</div></div></section>`;
  }
  const periodFields = entry.need === "Delvis"
    ? `<fieldset class="care-period-fields"><legend>I hvilke perioder er det behov for ${noun}?</legend><div class="care-date-rows">${entry.periods.map((period, index) => `<div class="care-date-row">${["from", "to"].map((direction, position) => `<label>${position ? "Til" : "Fra"}<span class="care-date-input"><input id="night-period-${index}-${direction}" type="text" inputmode="numeric" data-night-period="${index}" data-night-direction="${direction}" value="${escapeCareText(period[direction])}" aria-label="${position ? "Til" : "Fra"}, periode ${index + 1}"><button type="button" class="care-calendar-toggle" data-calendar-for="night-period-${index}-${direction}" data-calendar-default="${row.from}" aria-label="Åpne datovelger, ${position ? "til" : "fra"}, periode ${index + 1}" aria-expanded="false">${nightIcon("care-imgIconLeft1")}</button></span></label>`).join("")}${entry.periods.length > 1 ? `<button type="button" class="icon-button care-remove-period" data-night-remove="${index}" aria-label="Fjern periode ${index + 1}">${nightIcon("care-imgIconLeft2")}</button>` : ""}</div>`).join("")}</div>${nightFieldError("periods")}<button type="button" class="text-button" data-night-action="add-period">${nightIcon("care-imgIconLeft3")}Legg til periode</button></fieldset>`
    : "";
  return `<form class="care-card night-card" id="night-form" novalidate aria-label="${title}"><div class="care-card-title"><h2>${title}</h2></div>${nightDescriptionsHtml(kind)}<div class="care-reason"><label for="night-reason">Gjør en vurdering av om det er behov for ${noun} etter § 9-11, tredje ledd.</label><textarea id="night-reason" name="reason" rows="2" ${nightErrors.reason ? 'aria-invalid="true" aria-describedby="night-reason-error"' : ""}>${escapeCareText(entry.reason)}</textarea>${nightFieldError("reason")}</div><fieldset class="care-group" ${nightErrors.need ? 'aria-describedby="night-need-error"' : ""}><legend>Er det behov for ${noun}?</legend>${Object.entries(nightNeedLabels).map(([value, label]) => `<label class="radio"><input id="night-need-${value}" type="radio" name="need" value="${value}" ${entry.need === value ? "checked" : ""}>${nightIcon(entry.need === value ? "care-imgRadio" : "care-imgRadio1")}${label}</label>`).join("")}${nightFieldError("need")}</fieldset>${periodFields}<div class="night-actions"><button class="button primary" type="submit">Bekreft og fortsett</button><button class="button secondary" type="button" data-night-action="cancel">Avbryt</button></div></form>`;
}

function renderAssessmentPanel(kind) {
  const rows = nightRows(kind);
  if (!rows.some(row => row.id === nightSelected[kind])) nightSelected[kind] = (rows.find(row => row.status === "pending") || rows[0]).id;
  const selectedRows = rows.filter(row => row.id === nightSelected[kind]);
  const pending = rows.filter(row => row.status === "pending");
  const warning = pending.length ? `<div class="care-warning" role="status">${nightIcon("care-imgExclamationmarkTriangle")}<span>Vurder behov for ${nightKinds[kind].noun} i perioden ${pending.map(row => `${row.from} - ${row.to}`).join(", ")}.</span></div>` : "";
  const statusIcon = row => row.status === "pending" ? nightIcon("care-imgExclamationmarkTriangle", "Perioden må vurderes") : row.status === "skipped" ? nightIcon("care-skip-arc", nightSkipText(row.skip)) : row.status === "not" ? nightIcon("care-missing-status", "Vilkåret er ikke oppfylt") : nightIcon("care-imgStatusInnvilget", "Vilkåret er oppfylt");
  const list = rows.map(row => `<button type="button" class="care-period-row" data-night-row="${row.id}" ${row.id === nightSelected[kind] ? 'aria-current="true"' : ""}>${statusIcon(row)}<span>${row.from} - ${row.to}</span><span class="care-period-party">${nightPartyIcon(row.source)}</span>${nightIcon("care-imgNext")}</button>`).join("");
  return `${warning}<div class="care-layout"><section class="care-periods" aria-labelledby="night-periods-heading"><div class="care-periods-heading"><h2 id="night-periods-heading">Alle perioder</h2></div><div class="care-period-columns" aria-hidden="true"><span>Status</span><span>Periode</span><span>Kilde</span></div><div>${list}</div></section>${renderNightCard(kind, selectedRows[0])}</div>`;
}

function renderNight() {
  if (!nightPage) return;
  const panel = nightTab === "etablert" ? renderEstablished() : renderAssessmentPanel(nightTab);
  nightPage.innerHTML = `<div class="night-infostripe">${nightIcon("night-child")}<p>Etablert tilsyn og vurdering av beredskap og nattevåk gjelder barnet og er felles for alle parter.</p></div>${panel}`;
  nightPage.setAttribute("aria-label", nightTitles[nightTab]);
  updateNightStatus();
  const sketch = nightTab === "etablert" ? "night-established" : nightRows(nightTab).some(row => row.skip === "admission") ? "night-admission" : nightRows(nightTab).some(row => row.skip === "rejected") ? "night-rejected" : nightTab === "nattevak" ? "night-nattevak" : "night-beredskap";
  if ([...careSketch.options].some(option => option.value === sketch)) careSketch.value = sketch;
}

function currentNightRow() {
  return nightRows(nightTab).find(row => row.id === nightSelected[nightTab]);
}

function validateNight(entry, row) {
  nightErrors = {};
  if (!entry.reason.trim()) nightErrors.reason = "Du må oppgi en verdi";
  if (!entry.need) nightErrors.need = "Du må oppgi en verdi";
  if (entry.need === "Delvis") {
    const start = parsePrototypeDate(row.care.from);
    const end = parsePrototypeDate(row.care.to);
    for (const period of entry.periods) {
      const from = parsePrototypeDate(period.from);
      const to = parsePrototypeDate(period.to);
      if (!from || !to) { nightErrors.periods = "Oppgi en gyldig dato på formen dd.mm.åååå."; break; }
      if (from > to || from < start || to > end) { nightErrors.periods = `Periodene må være innenfor ${row.care.from} - ${row.care.to}.`; break; }
    }
  }
  return !Object.keys(nightErrors).length;
}

nightPage?.addEventListener("click", event => {
  const target = event.target.closest("button");
  if (!target) return;
  if (target.dataset.nightWeek) {
    const index = Number(target.dataset.nightWeek);
    if (nightOpenWeeks.has(index)) nightOpenWeeks.delete(index);
    else nightOpenWeeks.add(index);
    renderNight();
    nightPage.querySelector(`[data-night-week="${index}"]`).focus();
    return;
  }
  if (target.hasAttribute("data-night-help")) {
    nightHelpOpen = !nightHelpOpen;
    renderNight();
    nightPage.querySelector("[data-night-help]").focus();
    return;
  }
  if (target.dataset.nightRow) {
    nightSelected[nightTab] = target.dataset.nightRow;
    nightErrors = {};
    renderNight();
    nightPage.querySelector(`[data-night-row="${target.dataset.nightRow}"]`).focus();
    return;
  }
  if (target.hasAttribute("data-night-older")) {
    nightShowOlder = true;
    renderNight();
    return;
  }
  const row = currentNightRow();
  if (!row || row.previous) return;
  const entry = row.entry;
  if (target.dataset.nightRemove) {
    entry.periods.splice(Number(target.dataset.nightRemove), 1);
    renderNight();
    return;
  }
  const action = target.dataset.nightAction;
  if (action === "add-period") {
    entry.periods.push({ from: "", to: "" });
    renderNight();
    nightPage.querySelector(`#night-period-${entry.periods.length - 1}-from`).focus();
  }
  if (action === "edit") {
    entry.locked = false;
    entry.snapshot = { reason: entry.reason, need: entry.need, periods: entry.periods.map(period => ({ ...period })) };
    renderNight();
    nightPage.querySelector("#night-reason").focus();
  }
  if (action === "cancel") {
    if (entry.snapshot) Object.assign(entry, entry.snapshot, { locked: true, snapshot: null });
    else Object.assign(entry, { reason: "", need: "", periods: [{ from: "", to: "" }] });
    nightErrors = {};
    renderNight();
  }
});

nightPage?.addEventListener("input", event => {
  const row = currentNightRow();
  if (!row || row.previous) return;
  const input = event.target;
  if (input.id === "night-reason") row.entry.reason = input.value;
  if (input.dataset.nightPeriod) row.entry.periods[Number(input.dataset.nightPeriod)][input.dataset.nightDirection] = input.value;
});

nightPage?.addEventListener("change", event => {
  const row = currentNightRow();
  if (!row || event.target.name !== "need") return;
  row.entry.need = event.target.value;
  if (row.entry.need === "Delvis" && !row.entry.periods.some(period => period.from || period.to)) row.entry.periods = [{ from: row.care.from, to: row.care.to }];
  delete nightErrors.need;
  renderNight();
  nightPage.querySelector(`#night-need-${row.entry.need}`).focus();
});

nightPage?.addEventListener("submit", event => {
  event.preventDefault();
  const row = currentNightRow();
  const entry = row.entry;
  if (!validateNight(entry, row)) {
    renderNight();
    nightPage.querySelector(nightErrors.reason ? "#night-reason" : nightErrors.need ? "#night-need-Ja" : "#night-period-0-from").focus();
    return;
  }
  Object.assign(entry, { locked: true, snapshot: null });
  nightErrors = {};
  renderNight();
  const next = nightRows(nightTab).find(item => item.status === "pending");
  if (next) {
    nightSelected[nightTab] = next.id;
    renderNight();
    notify(`Vurderingen av ${nightKinds[nightTab].noun} er bekreftet.`);
    return;
  }
  goToNextDiseaseStep(nightTab, `Vurderingen av ${nightKinds[nightTab].noun} er bekreftet.`);
});

function applyNightSketch(sketch) {
  careAssessments.splice(0, careAssessments.length, createCareAssessment(1, completedCareValues()), ...careAssessments.filter(item => item.rootId !== 1));
  careSelectedId = 1;
  careSingleApplicant = false;
  const first = careAssessments[0];
  nightState.beredskap = {};
  nightState.nattevak = {};
  if (sketch === "night-admission") Object.assign(first, autoAdmissionValues(first.from, first.to), { documents: [0] });
  if (sketch === "night-rejected") Object.assign(first, { signature: "Ja", admission: "Nei", documents: [0], need: "Nei", reason: careExampleReason, locked: true, sicknessLocked: true });
  nightTab = sketch === "night-established" ? "etablert" : sketch === "night-nattevak" ? "nattevak" : "beredskap";
  nightSelected.beredskap = null;
  nightSelected.nattevak = null;
  nightErrors = {};
  renderCare();
  showPrototypePage(nightTab);
}
