const form = document.querySelector("#classification");
const dated = document.querySelector("#dated");
const defaultDocumentDate = document.querySelector("#document-date").textContent.replace("*", "").trim();
const error = document.querySelector("#date-error");
const medicalError = document.querySelector("#medical-error");
const medicalGroup = document.querySelector("#medical-group");
const dialog = document.querySelector("#document-dialog");
const dialogHeading = document.querySelector("#dialog-heading");
const dialogContent = document.querySelector("#dialog-content");
const notice = document.querySelector("#notice");
let noticeTimer;
let documentationComplete = false;
let selectedCompletedDocument = null;
let editingCompletedDocument = false;
const completedDocuments = [
  { type: "Sykehus/spesialist.", medical: "legeerklæring", date: "12.10.2026" },
  { type: "Andre med. oppl.", medical: "andre medisinske opplysninger", date: "09.10.2026" },
  { type: "Epikrise", medical: "epikrise", date: "20.05.2026" },
  { type: "Ikke med. oppl.", medical: "ikke medisinske opplysninger", date: "18.05.2026" },
];

const medicalLabels = {
  "legeerklæring": "Ja, legeerklæring fra sykehus/spesialisthelsetjenesten",
  "andre medisinske opplysninger": "Ja, andre medisinske opplysninger",
  "epikrise": "Ja, epikrise fra sykehus/spesialisthelsetjenesten",
  "ikke medisinske opplysninger": "Dokumentet inneholder ikke medisinske opplysninger",
};

function escapeDocumentText(value) {
  return String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

const layout = document.querySelector(".layout");
const sidebar = document.querySelector("#case-sidebar");
const resizer = document.querySelector(".sidebar-resizer");
let resizeDrag = null;

function setSidebarWidth(width) {
  const maximum = Math.min(900, layout.clientWidth - 480);
  const nextWidth = Math.round(Math.max(320, Math.min(maximum, width)));
  layout.style.setProperty("--sidebar-width", `${nextWidth}px`);
  resizer.setAttribute("aria-valuemax", String(maximum));
  resizer.setAttribute("aria-valuenow", String(nextWidth));
  resizer.setAttribute("aria-valuetext", `${nextWidth} piksler`);
}

function stopResizing() {
  resizeDrag = null;
  document.body.classList.remove("is-resizing");
}

resizer.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !event.isPrimary) return;
  event.preventDefault();
  resizeDrag = { pointerId: event.pointerId, x: event.clientX, width: sidebar.getBoundingClientRect().width };
  resizer.setPointerCapture(event.pointerId);
  resizer.focus({ preventScroll: true });
  document.body.classList.add("is-resizing");
});

resizer.addEventListener("pointermove", (event) => {
  if (!resizeDrag || event.pointerId !== resizeDrag.pointerId) return;
  setSidebarWidth(resizeDrag.width + resizeDrag.x - event.clientX);
});

resizer.addEventListener("pointerup", (event) => {
  if (!resizeDrag || event.pointerId !== resizeDrag.pointerId) return;
  stopResizing();
});

resizer.addEventListener("pointercancel", (event) => {
  if (!resizeDrag || event.pointerId !== resizeDrag.pointerId) return;
  setSidebarWidth(resizeDrag.width);
  stopResizing();
});

resizer.addEventListener("lostpointercapture", stopResizing);
resizer.addEventListener("dblclick", () => setSidebarWidth(550));
resizer.addEventListener("keydown", (event) => {
  const width = sidebar.getBoundingClientRect().width;
  const step = event.shiftKey ? 50 : 10;
  if (event.key === "ArrowLeft") setSidebarWidth(width + step);
  else if (event.key === "ArrowRight") setSidebarWidth(width - step);
  else if (event.key === "Home") setSidebarWidth(320);
  else if (event.key === "End") setSidebarWidth(Infinity);
  else return;
  event.preventDefault();
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !resizeDrag) return;
  const { pointerId, width } = resizeDrag;
  setSidebarWidth(width);
  stopResizing();
  if (resizer.hasPointerCapture(pointerId)) resizer.releasePointerCapture(pointerId);
});

window.addEventListener("resize", () => setSidebarWidth(sidebar.getBoundingClientRect().width));
setSidebarWidth(sidebar.getBoundingClientRect().width);

function notify(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.hidden = false;
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 6500);
}

function showDocument() {
  dialogHeading.textContent = "Dokument åpnes i ny fane";
  dialogContent.replaceChildren();
  dialog.querySelector(".prototype-label").hidden = true;
  const closeButton = document.querySelector("#close-dialog");
  closeButton.replaceChildren();
  const closeIcon = document.createElement("img");
  closeIcon.src = "assets/care-imgXMark.svg";
  closeIcon.alt = "";
  closeButton.append(closeIcon);
  closeButton.setAttribute("aria-label", "Lukk");
  dialog.showModal();
}

function syncRadios() {
  for (const input of form.querySelectorAll('input[type="radio"]')) {
    input.nextElementSibling.src = input.checked ? "assets/imgRadio.svg" : "assets/imgRadio1.svg";
  }
}

function renderDocumentationComplete() {
  const complete = documentationComplete;
  const hasSelection = Number.isInteger(selectedCompletedDocument);
  document.querySelector(".document-card").classList.toggle("is-complete", complete);
  document.querySelector(".documents-empty").hidden = !complete;
  const otherDocuments = document.querySelector(".other-documents");
  otherDocuments.classList.add("completed");
  document.querySelector("#pending-document-row").classList.toggle("is-selected", !hasSelection);
  const summary = document.querySelector("#classification-summary");
  document.querySelector("#classification").hidden = (complete && !editingCompletedDocument) || (hasSelection && !editingCompletedDocument);
  summary.hidden = !hasSelection || editingCompletedDocument;
  document.querySelector("#other-documents-content").innerHTML = `<table class="completed-document-table"><thead><tr><th>Status</th><th><button type="button" class="text-button" data-sort-documents>Type<img src="assets/care-imgChevron.svg" alt=""></button></th><th>Datert</th><th>Part</th><th><span class="sr-only">Åpne</span></th></tr></thead><tbody>${completedDocuments.map((document, index) => `<tr class="${index === selectedCompletedDocument ? "is-selected" : ""}"><td><img src="assets/care-imgStatusInnvilget.svg" alt="Klassifisert"></td><td>${escapeDocumentText(document.type).replace("/", "/<wbr>")}</td><td>${escapeDocumentText(document.date)}</td><td><img src="assets/imgPeopleFilled.svg" alt="Søker"></td><td><button type="button" class="icon-button document-row-open" data-completed-document="${index}" aria-label="Åpne ${escapeDocumentText(document.type)}, datert ${escapeDocumentText(document.date)}" ${index === selectedCompletedDocument ? 'aria-current="true"' : ""}><img src="assets/imgNext.svg" alt=""></button></td></tr>`).join("")}</tbody></table>`;
  if (!hasSelection) return;
  const selected = completedDocuments[selectedCompletedDocument];
  summary.innerHTML = `<div class="classification-summary-heading"><h2>Om dokumentet</h2><button type="button" class="text-button" data-edit-classification>Endre dokument</button></div><button type="button" class="button secondary" data-open-classified-document><img src="assets/imgIconLeft1.svg" alt="">Åpne dokument</button><div class="classification-summary-value"><h3>Inneholder dokumentet medisinske opplysninger?</h3><p>${escapeDocumentText(medicalLabels[selected.medical])}</p></div><div class="classification-summary-value"><h3>Når er dokumentet datert?</h3><p>${escapeDocumentText(selected.date)}</p></div>`;
  if (complete) {
    document.querySelector('[data-tab-status="documentation"]').src = "assets/imgCheckmark.svg";
    document.querySelector('[data-tab-status="documentation"]').alt = "Gjennomført";
  }
}

function completeDocumentation(type, date) {
  const medical = new FormData(form).get("medical");
  if (editingCompletedDocument) {
    completedDocuments[selectedCompletedDocument] = { type, medical, date };
  } else {
    documentationComplete = true;
    completedDocuments.unshift({ type, medical, date });
    selectedCompletedDocument = 0;
    document.querySelector(".other-documents").open = true;
  }
  editingCompletedDocument = false;
  renderDocumentationComplete();
}

function parsePrototypeDate(value) {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const date = new Date(`${match[3]}-${match[2]}-${match[1]}T12:00:00`);
  return !Number.isNaN(date.getTime()) && date.getDate() === Number(match[1]) && date.getMonth() + 1 === Number(match[2]) && date.getFullYear() === Number(match[3]) ? date : null;
}

form.addEventListener("input", () => {
  error.hidden = true;
  dated.removeAttribute("aria-invalid");
  if (new FormData(form).get("medical")) {
    medicalError.hidden = true;
    medicalGroup.removeAttribute("aria-invalid");
  }
  syncRadios();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const medical = new FormData(form).get("medical");
  const documentDate = parsePrototypeDate(dated.value);
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  medicalError.hidden = Boolean(medical);
  medicalError.textContent = medical ? "" : "Du må oppgi en verdi";
  if (medical) medicalGroup.removeAttribute("aria-invalid");
  else medicalGroup.setAttribute("aria-invalid", "true");
  const dateMessage = !dated.value.trim() ? "Du må oppgi en verdi" : !documentDate ? "Oppgi en gyldig dato på formen dd.mm.åååå." : documentDate > today ? "Datoen kan ikke settes senere enn dagens dato" : "";
  error.textContent = dateMessage;
  error.hidden = !dateMessage;
  if (dateMessage) dated.setAttribute("aria-invalid", "true");
  else dated.removeAttribute("aria-invalid");
  if (!medical) {
    form.querySelector('input[name="medical"]').focus();
    return;
  }
  if (dateMessage) {
    dated.focus();
    return;
  }
  const type = medical;
  const typeLabel = type === "legeerklæring" ? "Sykehus/spesialist." : type === "andre medisinske opplysninger" ? "Andre med. oppl." : type === "epikrise" ? "Epikrise" : "Ikke med. oppl.";
  const editingExisting = editingCompletedDocument;
  completeDocumentation(typeLabel, dated.value.trim());
  if (editingExisting) setClassificationValues(pendingDraft.medical, pendingDraft.date);
  if (!editingExisting) goToNextDiseaseStep("documentation", "Dokumentet er klassifisert.");
});

document.querySelector("#open-document").addEventListener("click", () => showDocument());
document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
let pendingDraft = { medical: "", date: defaultDocumentDate };
dated.value = defaultDocumentDate;

function setClassificationValues(medical, date) {
  for (const input of form.querySelectorAll('input[name="medical"]')) input.checked = input.value === medical;
  dated.value = date;
  error.hidden = true;
  medicalError.hidden = true;
  dated.removeAttribute("aria-invalid");
  medicalGroup.removeAttribute("aria-invalid");
  syncRadios();
}

document.querySelector("#pending-document-row").addEventListener("click", () => {
  if (editingCompletedDocument) setClassificationValues(pendingDraft.medical, pendingDraft.date);
  selectedCompletedDocument = null;
  editingCompletedDocument = false;
  renderDocumentationComplete();
  dated.focus();
});
for (const button of document.querySelectorAll(".document-link")) {
  button.addEventListener("click", () => showDocument());
}
document.querySelector("#other-documents-content").addEventListener("click", event => {
  const documentRow = event.target.closest("tr");
  const documentButton = documentRow?.querySelector("[data-completed-document]");
  if (documentButton) {
    if (editingCompletedDocument) setClassificationValues(pendingDraft.medical, pendingDraft.date);
    selectedCompletedDocument = Number(documentButton.dataset.completedDocument);
    editingCompletedDocument = false;
    renderDocumentationComplete();
    return;
  }
  const sortButton = event.target.closest("[data-sort-documents]");
  if (!sortButton) return;
  completedDocuments.sort((a, b) => a.type.localeCompare(b.type, "nb"));
  renderDocumentationComplete();
});
document.querySelector("#classification-summary").addEventListener("click", event => {
  if (event.target.closest("[data-open-classified-document]")) showDocument();
  if (!event.target.closest("[data-edit-classification]")) return;
  const selected = completedDocuments[selectedCompletedDocument];
  if (!editingCompletedDocument) pendingDraft = { medical: new FormData(form).get("medical") || "", date: dated.value };
  editingCompletedDocument = true;
  setClassificationValues(selected.medical, selected.date);
  const radio = form.querySelector(`input[name="medical"][value="${selected.medical}"]`);
  renderDocumentationComplete();
  radio.focus({ preventScroll: true });
});

renderDocumentationComplete();
for (const button of document.querySelectorAll("[data-placeholder]")) {
  button.addEventListener("click", () => notify(`${button.dataset.placeholder} er ikke med i prototypen ennå.`));
}
document.querySelector("#document-filter").addEventListener("change", (event) => {
  for (const row of document.querySelectorAll("[data-direction]")) {
    row.hidden = event.target.value !== "all" && row.dataset.direction !== event.target.value;
  }
});
document.querySelector("#copy").addEventListener("click", async () => {
  if (!navigator.clipboard) {
    notify("Utklippstavlen er ikke tilgjengelig her. Testnummeret er 12100034566.");
    return;
  }
  try {
    await navigator.clipboard.writeText("12100034566");
    notify("Fiktivt fødselsnummer kopiert.");
  } catch (error) {
    console.error("Kunne ikke kopiere testnummeret:", error);
    notify("Kunne ikke kopiere. Nettleseren tillater ikke tilgang til utklippstavlen.");
  }
});
