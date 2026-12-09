const careForm = document.querySelector("#care-form");
const careSketch = document.querySelector("#care-sketch");
const careExampleReason = "En vurdering. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.";
const careDocuments = ["Sykehus/spesialist. 12.10.2026", "Andre med. oppl. 09.10.2026"];
const careSignatureQuestion = "Har vi fått legeerklæring signert av sykehuslege eller lege fra spesialisthelsetjenesten?";
const careReasonQuestion = "Gjør en vurdering av om det er behov for kontinuerlig tilsyn og pleie som følge av sykdommen etter";
const careLawLink = '<a href="https://lovdata.no/nav/folketrygdloven/kap9" target="_blank" rel="noopener noreferrer">§ 9-10, første ledd</a>';
const caregiversReasonQuestion = "Gjør en vurdering av om det er behov for to omsorgspersoner samtidig etter";
const caregiversLawLink = '<a href="https://lovdata.no/nav/folketrygdloven/kap9" target="_blank" rel="noopener noreferrer">§ 9-10, andre ledd</a>';
const caregiversNeedQuestion = "Er det behov for to omsorgspersoner samtidig?";
let careActivePage = "documentation";
let careSelectedId = 1;
let careNextId = 4;
let careDocumentFilter = "all";

function createCareAssessment(id, overrides = {}) {
  return {
    id, rootId: id, from: "05.10.2026", to: "18.10.2026", source: "current",
    signature: "", admission: "", documents: [], diagnoses: ["E110 - Prematur", "A23 - Blodmangel"],
    reason: "", need: "", periods: [{ from: "", to: "" }], admissionPeriods: [{ from: "", to: "" }],
    signaturePeriods: [{ from: "", to: "" }],
    caregiversReason: "", caregiversNeed: "", caregiversPeriods: [{ from: "", to: "" }],
    caregiversLocked: false, caregiversWarning: true,
    caregiversReviewer: "Hanne Jansen", caregiversReviewedOn: "02.11.2026",
    locked: false, sicknessLocked: false, combined: false, highlightSummary: false, autoAdmission: false,
    reviewer: "Hanne Jansen", reviewedOn: "02.11.2026",
    ...overrides,
  };
}

function completedCareValues() {
  return {
    signature: "Ja", admission: "Nei", documents: [0], reason: careExampleReason.replace("En vurdering. ", ""), need: "Ja",
    periods: [{ from: "05.10.2026", to: "18.10.2026" }], locked: true, sicknessLocked: true,
  };
}

function completedCaregiversValues() {
  return {
    caregiversReason: careExampleReason, caregiversNeed: "Ja",
    caregiversPeriods: [{ from: "05.10.2026", to: "18.10.2026" }],
    caregiversLocked: true, caregiversWarning: false,
  };
}

const careAssessments = [
  createCareAssessment(1),
  createCareAssessment(2, { ...completedCareValues(), ...completedCaregiversValues(), source: "previous" }),
  createCareAssessment(3, { ...autoAdmissionValues("05.10.2026", "18.10.2026"), documents: [0], source: "hospital", reviewer: "Hanne Jansen", reviewedOn: "02.11.2026" }),
];

function currentCareAssessment() {
  return careAssessments.find(assessment => assessment.id === careSelectedId);
}

function isCareNeedRejected(assessment) {
  return assessment.signature === "Ja" && assessment.locked && assessment.need === "Nei";
}

function isCareRejected(assessment) {
  return assessment.signature === "Nei" || isCareNeedRejected(assessment);
}

function escapeCareText(value) {
  return String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function careIcon(name, alt = "") {
  return `<img src="assets/care-${name}.svg" alt="${escapeCareText(alt)}">`;
}

function carePeriodText(assessment) {
  return `${assessment.from} - ${assessment.to}`;
}

function showPrototypePage(name) {
  careActivePage = name;
  const isDecision = name === "decision";
  const isContinued = name === "continued";
  document.querySelector("#continued-page").hidden = !isContinued;
  document.querySelector("#documentation-page").hidden = name !== "documentation";
  const isAssessment = name === "care" || name === "caregivers";
  document.querySelector("#care-page").hidden = !isAssessment;
  const isNight = ["etablert", "beredskap", "nattevak"].includes(name);
  document.querySelector("#night-page").hidden = !isNight;
  document.querySelector("#care-page").setAttribute("aria-label", name === "caregivers" ? "To omsorgspersoner" : "Tilsyn og pleie");
  careForm.setAttribute("aria-label", name === "caregivers" ? "Vurdering av to omsorgspersoner" : "Vurdering av tilsyn og pleie");
  document.querySelector("#decision-page").hidden = !isDecision;
  document.querySelector(".prototype-controls").hidden = name === "documentation";
  document.querySelector(".disease-tabs").hidden = isDecision || isContinued;
  document.querySelector("#heading").textContent = isDecision ? "Vedtak" : isContinued ? "Inngangsvilkår forts." : "Sykdom";
  for (const button of document.querySelectorAll(".disease-tabs [data-page]")) {
    if (button.dataset.page === name) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  for (const button of document.querySelectorAll("#care-step, #continued-step, #decision-step")) {
    const active = button.id === (isDecision ? "decision-step" : isContinued ? "continued-step" : "care-step");
    button.classList.toggle("current", active);
    if (active) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  }
  document.title = isContinued ? "K9: Inngangsvilkår forts." : isNight ? `K9: ${nightTitles[name]}` : isDecision ? "K9: Vedtak" : name === "caregivers" ? "K9: To omsorgspersoner" : name === "care" ? "K9: Tilsyn og pleie" : "K9: Dokumentasjon av sykdom";
  if (isDecision) careSketch.value = careAssessments.some(item => item.source === "current" && isCareNeedRejected(item)) ? "no-care-decision" : "decision";
  else if (isAssessment) renderCare();
  else if (isNight) {
    nightTab = name;
    renderNight();
  }
  closeDatePicker();
}

const careSkippedText = "Hoppet over: pleiepenger er ikke innvilget";
const careSingleSkippedText = "Hoppet over: kun én søker";
let careSingleApplicant = false;

function caregiversSkip(assessment) {
  if (isCareRejected(assessment)) return "rejected";
  if (careSingleApplicant && !assessment.caregiversActivated && !assessment.autoAdmission) return "single";
  return "";
}

function caregiversSkipText(skip) {
  return skip === "single" ? careSingleSkippedText : careSkippedText;
}

function updateDiseaseTabStatuses() {
  const current = careAssessments.filter(assessment => assessment.source === "current");
  const caregiversRelevant = current.filter(assessment => !caregiversSkip(assessment));
  const caregiversSkips = current.map(caregiversSkip);
  const status = (relevant, done, showAuto = false) => {
    if (!relevant.length) return "skipped";
    if (showAuto && relevant.every(assessment => assessment.autoAdmission)) return "auto";
    return relevant.length && relevant.every(assessment => assessment.autoAdmission || done(assessment)) ? "done" : "action";
  };
  const statuses = {
    care: status(current, assessment => assessment.locked || assessment.signature === "Nei"),
    caregivers: status(caregiversRelevant, assessment => assessment.caregiversLocked),
  };
  const icons = {
    auto: ["assets/care-skip-arc.svg", ""],
    skipped: ["assets/care-skip-arc.svg", ""],
    done: ["assets/imgCheckmark.svg", "Gjennomført"],
    action: ["assets/imgExclamationmarkTriangle.svg", "Aksjonspunkt"],
  };
  for (const [name, value] of Object.entries(statuses)) {
    const icon = document.querySelector(`[data-tab-status="${name}"]`);
    const autoText = "Automatisk godkjent: barnet er innlagt";
    icon.src = icons[value][0];
    const text = value === "auto" ? autoText : value === "skipped" ? (name === "caregivers" ? caregiversSkipText(caregiversSkips.every(skip => skip === "single") ? "single" : "rejected") : careSkippedText) : "";
    icon.alt = text || icons[value][1];
    icon.title = text;
  }
  updateNightStatus();
}

function careAutoNotice(assessment, kind) {
  const caregivers = kind === "caregivers";
  const title = caregivers ? "Automatisk godkjent: barnet er innlagt" : "Automatisk innvilget: barnet er innlagt";
  const text = caregivers
    ? "Når barnet er innlagt i helseinstitusjon, kan to omsorgspersoner få fulle pleiepenger samtidig i innleggelsesperioden. Det er ikke nødvendig med en egen vurdering."
    : "Når barnet er innlagt i helseinstitusjon, regnes vilkåret om kontinuerlig tilsyn og pleie som oppfylt. Det er ikke nødvendig med en egen vurdering for innleggelsesperioden.";
  const periodHeading = caregivers ? "Perioder innvilget for to omsorgspersoner" : "Perioder innvilget for tilsyn og pleie";
  return `<div class="care-auto">${careIcon("admission-granted", "Innleggelsesperiode over oppfylt periode")}<div><p class="care-auto-title">${title}</p><p class="care-help">${text}</p><p class="care-auto-periods"><strong>${periodHeading}</strong>${escapeCareText(carePeriodText(assessment))}</p></div></div>`;
}

for (const button of document.querySelectorAll("[data-page]")) {
  button.addEventListener("click", () => showPrototypePage(button.dataset.page));
}

const diseaseStepOrder = ["documentation", "care", "caregivers", "beredskap", "nattevak"];
const diseaseStepNames = { documentation: "Dokumentasjon av sykdom", care: "Tilsyn og pleie", caregivers: "To omsorgspersoner", beredskap: "Beredskap", nattevak: "Nattevåk" };

function updateCareProcessStep() {
  const step = document.querySelector("#care-step");
  if (step.classList.contains("rejected")) return;
  const done = diseaseStepOrder.every(name => document.querySelector(`[data-tab-status="${name}"]`)?.alt !== "Aksjonspunkt");
  step.classList.toggle("complete", done);
  step.querySelector("img").src = done ? "assets/imgCheckmark.svg" : "assets/imgExclamationmarkTriangle.svg";
}

function goToNextDiseaseStep(from, message) {
  updateDiseaseTabStatuses();
  const needsAction = name => document.querySelector(`[data-tab-status="${name}"]`)?.alt === "Aksjonspunkt";
  if (needsAction(from)) {
    notify(message);
    return false;
  }
  const index = diseaseStepOrder.indexOf(from);
  const next = [...diseaseStepOrder.slice(index + 1), ...diseaseStepOrder.slice(0, index)].find(needsAction);
  if (!next) {
    updateCareProcessStep();
    showPrototypePage("continued");
    notify(`${message} Alle vurderinger i sykdomssteget er ferdige.`);
    document.querySelector("#heading").focus({ preventScroll: true });
    return true;
  }
  showPrototypePage(next);
  notify(`${message} Gå videre til ${diseaseStepNames[next].toLocaleLowerCase("nb-NO")}.`);
  const heading = document.querySelector("#heading");
  heading.focus({ preventScroll: true });
  return true;
}

let careLayout = "separate";
let careSicknessOpen = false;

function careSicknessSummaryLine(assessment) {
  const parts = [assessment.signature ? `Legeerklæring: ${assessment.signature.toLocaleLowerCase("nb-NO")}` : "Legeerklæring ikke besvart"];
  if (assessment.signature === "Ja") {
    parts.push({ Ja: "Innlagt hele perioden", Delvis: "Innlagt deler av perioden", Nei: "Ikke innlagt" }[assessment.admission] || "Innleggelse ikke besvart");
    if (!["Ja", "Delvis"].includes(assessment.admission)) parts.push(`${assessment.documents.length} ${assessment.documents.length === 1 ? "dokument" : "dokumenter"}`);
  }
  parts.push(assessment.diagnoses.length ? `Diagnoser: ${assessment.diagnoses.map(diagnosis => diagnosis.split(" - ")[0]).join(", ")}` : "Ingen diagnoser");
  return parts.join(" · ");
}

function careHeading(title, assessment, { edit = false, period = true, editAction = title === "Sykdom i perioden" ? "edit-sickness" : "edit-care" } = {}) {
  return `<div class="care-card-heading"><div class="care-card-title"><h2>${title}</h2>${edit ? `<button type="button" class="text-button" data-care-action="${editAction}">${careIcon("summary-imgIconLeft1")}Rediger vurdering</button>` : ""}</div>${period ? `<p class="care-period-label">${careIcon("imgCalendar")}${escapeCareText(carePeriodText(assessment))}</p>` : ""}</div>`;
}

const careAdmissionLabels = { Ja: "Ja, hele perioden", Delvis: "Ja, deler av perioden", Nei: "Nei" };

function careRadios(name, legend, values, description = "", labels = {}) {
  const assessment = currentCareAssessment();
  return `<fieldset class="care-group"><legend>${legend}</legend>${description ? `<p class="care-help">${description}</p>` : ""}${values.map(value => `<label class="radio"><input id="care-${name}-${value}" type="radio" name="${name}" value="${value}" ${assessment[name] === value ? "checked" : ""}>${careIcon(assessment[name] === value ? "imgRadio" : "imgRadio1")}${labels[value] || value}</label>`).join("")}</fieldset>`;
}

function careDateFields(kind, periods, heading) {
  const context = kind === "caregiversPeriods" ? "to omsorgspersoner" : kind === "signaturePeriods" ? "legeerklæring" : kind === "periods" ? "tilsyn og pleie" : "innleggelse";
  const periodName = kind === "caregiversPeriods" ? "periode for to omsorgspersoner" : kind === "signaturePeriods" ? "dekningsperiode" : kind === "periods" ? "pleieperiode" : "innleggelsesperiode";
  return `<fieldset class="care-period-fields"><legend>${heading}</legend><div class="care-date-rows">${periods.map((period, index) => `<div class="care-date-row">${["from", "to"].map((direction, position) => `<label>${position === 0 ? "Fra" : "Til"}<span class="care-date-input"><input id="care-${kind}-${index}-${direction}" type="text" inputmode="numeric" aria-label="${position === 0 ? "Fra" : "Til"}, ${context}, periode ${index + 1}" data-period-kind="${kind}" data-period-index="${index}" data-period-direction="${direction}" value="${escapeCareText(period[direction])}"><button type="button" class="care-calendar-toggle" data-calendar-for="care-${kind}-${index}-${direction}" data-calendar-default="${currentCareAssessment().from}" aria-label="Velg ${position === 0 ? "fra-dato" : "til-dato"}, ${context}, periode ${index + 1}" aria-expanded="false">${careIcon("imgIconLeft1")}</button></span></label>`).join("")}<button type="button" class="icon-button care-remove-period" data-remove-period="${index}" data-period-kind="${kind}" aria-label="Fjern ${periodName} ${index + 1}">${careIcon("imgIconLeft2")}</button></div>`).join("")}</div><button type="button" class="text-button" data-add-period="${kind}">${careIcon("imgIconLeft3")}Legg til periode</button></fieldset>`;
}

const careDiagnosisCodes = [
  "E110 - Prematur", "A23 - Blodmangel", "C910 - Akutt lymfoblastisk leukemi", "C710 - Ondartet svulst i storehjernen",
  "D570 - Sigdcelleanemi med krise", "D610 - Konstitusjonell aplastisk anemi", "E103 - Diabetes mellitus type 1 med øyekomplikasjoner",
  "E700 - Klassisk fenylketonuri", "E840 - Cystisk fibrose med lungemanifestasjoner", "F840 - Barneautisme",
  "G400 - Lokalisasjonsrelatert idiopatisk epilepsi", "G710 - Muskeldystrofi", "G800 - Spastisk kvadriplegisk cerebral parese",
  "J450 - Overveiende allergisk astma", "K500 - Crohns sykdom i tynntarm", "M080 - Juvenil revmatoid artritt",
  "N040 - Nefrotisk syndrom", "P073 - Andre for tidlig fødte barn", "Q050 - Spina bifida cervikal med hydrocefalus",
  "Q210 - Ventrikkelseptumdefekt", "Q900 - Trisomi 21",
];
let careDiagnosisOpen = false;
let careDiagnosisActive = 0;

function careDiagnosisMatches(query) {
  const q = query.trim().toLocaleLowerCase("nb-NO");
  return careDiagnosisCodes.filter(code => !q || code.toLocaleLowerCase("nb-NO").includes(q));
}

function careDiagnosisOptions(assessment, query) {
  const matches = careDiagnosisMatches(query);
  if (!matches.length) return '<li class="care-combobox-empty">Ingen treff</li>';
  return matches.map((code, index) => {
    const selected = assessment.diagnoses.includes(code);
    return `<li role="option" id="care-diagnosis-option-${index}" class="care-combobox-option${index === careDiagnosisActive ? " active" : ""}" data-diagnosis-option="${escapeCareText(code)}" aria-selected="${selected}"><span>${escapeCareText(code)}</span>${selected ? '<img src="assets/imgCheckmark.svg" alt="">' : ""}</li>`;
  }).join("");
}

function careDiagnosisField(assessment) {
  const chips = assessment.diagnoses.map((diagnosis, index) => `<li><button type="button" class="care-chip" data-remove-diagnosis="${index}" aria-label="${escapeCareText(diagnosis)} slett">${escapeCareText(diagnosis)}${careIcon("imgXMark")}</button></li>`).join("");
  return `<div class="care-diagnoses"><label class="care-label" for="care-diagnosis-input">Hvilke diagnoser har barnet?</label><p class="care-help" id="care-diagnosis-help">Her kan du legge inn én eller flere diagnoser.</p><div class="care-combobox"><div class="care-combobox-field"><ul class="care-chips">${chips}<li class="care-combobox-input-item"><input id="care-diagnosis-input" type="text" role="combobox" autocomplete="off" aria-autocomplete="list" aria-describedby="care-diagnosis-help" aria-controls="care-diagnosis-listbox" aria-expanded="${careDiagnosisOpen}"></li></ul><button type="button" class="care-combobox-toggle" data-care-action="toggle-diagnoses" aria-label="Vis forslag" tabindex="-1">${careIcon("imgChevronDown")}</button></div><ul class="care-combobox-list" id="care-diagnosis-listbox" role="listbox" aria-label="Diagnoser" aria-multiselectable="true" ${careDiagnosisOpen ? "" : "hidden"}>${careDiagnosisOptions(assessment, "")}</ul></div></div>`;
}

function updateCareDiagnosisList(open) {
  const input = careForm.querySelector("#care-diagnosis-input");
  const list = careForm.querySelector("#care-diagnosis-listbox");
  if (!input || !list) return;
  careDiagnosisOpen = open;
  list.hidden = !open;
  input.setAttribute("aria-expanded", String(open));
  list.innerHTML = careDiagnosisOptions(currentCareAssessment(), input.value);
  const active = list.querySelector(".care-combobox-option.active");
  if (open && active) {
    input.setAttribute("aria-activedescendant", active.id);
    active.scrollIntoView({ block: "nearest" });
  } else input.removeAttribute("aria-activedescendant");
}

function toggleCareDiagnosis(code) {
  const assessment = currentCareAssessment();
  const index = assessment.diagnoses.indexOf(code);
  if (index >= 0) assessment.diagnoses.splice(index, 1); else assessment.diagnoses.push(code);
  careDiagnosisOpen = true;
  renderCare();
  careForm.querySelector("#care-diagnosis-input")?.focus({ preventScroll: true });
  updateCareDiagnosisList(true);
}

function careSicknessFields(assessment) {
  const signatureSummary = `<div><h3>${careSignatureQuestion}</h3><p>${assessment.signature}</p></div>`;
  const admissionSummary = `<div><h3>Er barnet innlagt i perioden?</h3><p>${careAdmissionLabels[assessment.admission]}</p>${assessment.admission !== "Nei" ? assessment.admissionPeriods.map(period => `<p>${escapeCareText(`${period.from} - ${period.to}`)}</p>`).join("") : ""}</div>`;
  const diagnosisSummary = `<div><h3>Barnets diagnose(r):</h3><p>${escapeCareText(assessment.diagnoses.join(", ") || "Ingen diagnoser lagt til")}</p></div>`;
  if (assessment.sicknessLocked) {
    if (assessment.autoAdmission) return `<div class="care-summary-fields care-sickness-summary">${signatureSummary}${admissionSummary}${diagnosisSummary}</div>`;
    return `<div class="care-summary-fields care-sickness-summary">${signatureSummary}${admissionSummary}<div><h3>Hvilke dokumenter er brukt i vurderingen av tilsyn og pleie?</h3>${assessment.documents.map(index => `<button type="button" class="link care-document-link" data-care-document="${index}">${careIcon("summary-imgFile")}${careDocuments[index]}</button>`).join("")}</div>${diagnosisSummary}</div>`;
  }
  let content = careRadios("signature", assessment.signature === "Ja" ? careSignatureQuestion : careSignatureQuestion.replace("?", " som dekker perioden?"), ["Ja", "Delvis", "Nei"], "Legeerklæringen må være signert");
  if (assessment.signature === "Delvis") {
    content += careDateFields("signaturePeriods", assessment.signaturePeriods, "Hvilke perioder er dekket av legeerklæringen?");
    content += '<div class="care-errors error" id="care-errors" role="alert" tabindex="-1" hidden></div><button class="button primary care-confirm" type="submit">Bekreft</button>';
  }
  if (assessment.signature !== "Ja") return content;
  content += careRadios("admission", "Er barnet innlagt i perioden?", ["Ja", "Delvis", "Nei"], "", careAdmissionLabels);
  if (assessment.admission === "Ja") content += `<div class="care-summary-fields"><div><h3>Innleggelsesperiode</h3><p>${escapeCareText(`${assessment.from} - ${assessment.to}`)}</p></div></div>`;
  if (assessment.admission === "Delvis") content += careDateFields("admissionPeriods", assessment.admissionPeriods, "Oppgi innleggelsesperioder");
  if (["Ja", "Delvis"].includes(assessment.admission)) {
    const help = assessment.admission === "Ja"
      ? "Når du bekrefter, innvilges tilsyn og pleie og to omsorgspersoner automatisk for hele perioden."
      : "Når du bekrefter, deles perioden opp. Innleggelsesperiodene innvilges automatisk, og resten av perioden vurderes etterpå.";
    return content + careDiagnosisField(assessment) + `<p class="care-help care-split-help">${help}</p><div class="care-errors error" id="care-errors" role="alert" tabindex="-1" hidden></div><button class="button primary care-confirm" type="submit">Bekreft</button>`;
  }
  content += `<fieldset class="care-document-options"><legend>Hvilke dokumenter er brukt i vurderingen av tilsyn og pleie?</legend><details class="care-filter"><summary>Filter${careIcon("imgChevron")}</summary><label>Vis dokumenter<select id="care-document-filter"><option value="all" ${careDocumentFilter === "all" ? "selected" : ""}>Alle dokumenter</option><option value="selected" ${careDocumentFilter === "selected" ? "selected" : ""}>Valgte dokumenter</option></select></label></details>${careDocuments.map((documentName, index) => `<div class="care-document-option" ${careDocumentFilter === "selected" && !assessment.documents.includes(index) ? "hidden" : ""}><input type="checkbox" id="care-document-${index}" data-care-document-check="${index}" aria-label="${documentName}" ${assessment.documents.includes(index) ? "checked" : ""}><button type="button" class="link" data-care-document="${index}">${documentName}</button></div>`).join("")}${careDocumentFilter === "selected" && !assessment.documents.length ? '<p class="care-help">Ingen dokumenter valgt.</p>' : ""}</fieldset>`;
  content += careDiagnosisField(assessment);
  return content;
}

function careAssessmentFields(assessment) {
  if (assessment.locked) {
    return `<div class="care-summary-fields"><div><h3>${careReasonQuestion} ${careLawLink}</h3><blockquote>${escapeCareText(assessment.reason)}</blockquote><p class="care-reviewed">${careIcon("summary-imgPersonPencil")}Vurdert av ${escapeCareText(assessment.reviewer)}, ${assessment.reviewedOn}</p></div><div><h3>Er det behov for tilsyn og pleie?</h3><p class="care-summary-answer">${assessment.need}</p></div>${assessment.need === "Ja" ? `<div><h3 class="care-period-subheading">Perioder innvilget for tilsyn og pleie</h3>${assessment.periods.map(period => `<p>${escapeCareText(`${period.from} - ${period.to}`)}</p>`).join("")}</div>` : ""}</div>`;
  }
  return `<div class="care-reason"><label for="care-reason">${careReasonQuestion} ${careLawLink}</label><div class="care-help" id="care-reason-help"><p>Du skal ta utgangspunkt i lovteksten og rundskrivet når du skriver vurderingen.</p><p>Vurderingen skal beskrive:</p><ul><li>Om det er årsakssammenheng mellom sykdom og pleiebehov</li><li>Om behovet er kontinuerlig og ikke situasjonsbestemt</li></ul></div><textarea id="care-reason" name="reason" aria-describedby="care-reason-help care-character-count" rows="2">${escapeCareText(assessment.reason)}</textarea>${assessment.need === "Ja" ? `<p class="care-help" id="care-character-count">${assessment.reason.length} tegn</p>` : '<span id="care-character-count" hidden></span>'}</div>${careRadios("need", "Er det behov for tilsyn og pleie?", ["Ja", "Nei"])}${assessment.need === "Ja" ? careDateFields("periods", assessment.periods, "Oppgi perioder for tilsyn og pleie") : ""}`;
}

function renderCaregivers(assessment) {
  const heading = careHeading("Vurdering av to omsorgspersoner", assessment, { edit: assessment.caregiversLocked && !isCareRejected(assessment) && !assessment.autoAdmission, editAction: "edit-caregivers" });
  if (assessment.autoAdmission) {
    careForm.innerHTML = `<section class="care-card caregivers-card">${heading}${careAutoNotice(assessment, "caregivers")}</section>`;
    careSketch.value = "admission-caregivers";
    return;
  }
  if (caregiversSkip(assessment) === "single") {
    careForm.innerHTML = `<section class="care-card caregivers-card">${heading}<div class="care-auto">${careIcon("skip-arc")}<div><p class="care-auto-title">${careSingleSkippedText}</p><p class="care-help">Bare en person har søkt om pleiepenger for barnet. Det er derfor ikke nødvendig å vurdere om det er behov for to omsorgspersoner samtidig. Du kan aktivere aksjonspunktet og gjøre vurdering hvis det er behov.</p></div></div><button type="button" class="button primary care-activate" data-care-action="activate-caregivers">Aktiver aksjonspunkt</button></section>`;
    careSketch.value = "caregivers-single";
    return;
  }
  if (isCareRejected(assessment)) {
    const reason = assessment.signature === "Nei" ? "legeerklæring mangler" : "det ikke er behov for tilsyn og pleie";
    careForm.innerHTML = `<section class="care-card caregivers-card">${heading}<div class="care-auto">${careIcon("skip-arc")}<div><p class="care-auto-title">${careSkippedText}</p><p class="care-help">To omsorgspersoner vurderes ikke for denne perioden fordi ${reason}.</p></div></div></section>`;
    careSketch.value = "skipped-caregivers";
    return;
  }
  let fields;
  if (assessment.caregiversLocked) {
    fields = `<div class="care-summary-fields"><div><h3>${caregiversReasonQuestion} ${caregiversLawLink}</h3><blockquote>${escapeCareText(assessment.caregiversReason)}</blockquote><p class="care-reviewed">${careIcon("summary-imgPersonPencil")}Vurdert av ${escapeCareText(assessment.caregiversReviewer)}, ${escapeCareText(assessment.caregiversReviewedOn)}</p></div><div><h3>${caregiversNeedQuestion}</h3><p class="care-summary-answer">${assessment.caregiversNeed}</p></div>${assessment.caregiversNeed === "Ja" ? `<div><h3 class="care-period-subheading">Perioder innvilget for to omsorgspersoner</h3>${assessment.caregiversPeriods.map(period => `<p>${escapeCareText(`${period.from} - ${period.to}`)}</p>`).join("")}</div>` : ""}</div>`;
  } else {
    fields = `<div class="care-reason caregivers-reason"><label for="care-caregivers-reason">${caregiversReasonQuestion} ${caregiversLawLink}</label><div class="care-help" id="caregivers-reason-help"><p>Du skal ta utgangspunkt i <a href="https://lovdata.no/nav/folketrygdloven/kap9" target="_blank" rel="noopener noreferrer">lovteksten</a> og <a href="https://lovdata.no/nav/rundskriv/r09-00" target="_blank" rel="noopener noreferrer">rundskrivet</a> når du skriver vurderingen.</p><p>Vurderingen skal beskrive:</p><ul><li>Om tilsyn og pleie kan ivaretas av én person alene i hele eller deler av perioden.</li></ul></div><div class="caregivers-textarea"><textarea id="care-caregivers-reason" name="caregiversReason" aria-describedby="caregivers-reason-help" rows="3">${escapeCareText(assessment.caregiversReason)}</textarea><img src="assets/care-decision-resize.svg" alt=""></div></div>${careRadios("caregiversNeed", caregiversNeedQuestion, ["Ja", "Nei"])}${assessment.caregiversNeed === "Ja" ? careDateFields("caregiversPeriods", assessment.caregiversPeriods, "Oppgi perioder for to omsorgspersoner") : ""}`;
  }
  careForm.innerHTML = `<section class="care-card caregivers-card">${heading}<div class="care-evaluation-body">${fields}</div>${!assessment.caregiversLocked ? `<div class="care-errors error" id="care-errors" role="alert" tabindex="-1" hidden></div>${assessment.caregiversNeed ? '<button class="button primary care-confirm" type="submit">Bekreft</button>' : ""}` : ""}</section>`;
  careSketch.value = assessment.caregiversNeed === "Nei" ? assessment.caregiversLocked ? "caregivers-no-complete" : "caregivers-no" : assessment.caregiversLocked ? "caregivers-complete" : assessment.caregiversNeed === "Ja" ? assessment.caregiversWarning ? "caregivers-yes" : "caregivers-filled" : "caregivers-initial";
}

function renderCare() {
  const assessment = currentCareAssessment();
  const caregivers = careActivePage === "caregivers";
  updateDiseaseTabStatuses();
  document.querySelector(".care-warning").hidden = assessment.autoAdmission || (caregivers ? assessment.caregiversLocked || !assessment.caregiversWarning || Boolean(caregiversSkip(assessment)) : assessment.signature === "Nei");
  const hasRejection = careAssessments.some(item => item.source === "current" && isCareRejected(item));
  const hasNoCareRejection = careAssessments.some(item => item.source === "current" && isCareNeedRejected(item));
  const step = document.querySelector("#care-step");
  step.classList.toggle("rejected", hasRejection);
  step.setAttribute("aria-label", hasRejection ? "Sykdom: avslått" : "Sykdom");
  step.querySelector("img").src = hasRejection ? "assets/care-missing-process.svg" : "assets/imgExclamationmarkTriangle.svg";
  updateCareProcessStep();
  const withdrawalStep = document.querySelector("#withdrawal-step");
  withdrawalStep.classList.toggle("rejected", hasNoCareRejection);
  withdrawalStep.querySelector("img").hidden = !hasNoCareRejection;
  withdrawalStep.setAttribute("aria-label", hasNoCareRejection ? "Uttak: avslått" : "Uttak");
  document.querySelector("#decision-step img").hidden = !hasNoCareRejection;
  document.querySelector("#care-warning-text").textContent = `Vurder behov for ${caregivers ? "to omsorgspersoner" : "tilsyn og pleie"} for ${carePeriodText(assessment)}`;
  document.querySelector("#care-period-list").innerHTML = careAssessments.filter(item => !(careSingleApplicant && item.source === "previous")).map(item => {
    const locked = caregivers ? item.caregiversLocked : item.locked;
    const rejected = isCareRejected(item) || (caregivers && locked && item.caregiversNeed === "Nei");
    const skip = caregivers ? caregiversSkip(item) : "";
    const skipped = Boolean(skip);
    const admissionResult = !item.locked ? "" : item.need === "Ja" ? "granted" : "not-granted";
    const admissionIcon = admissionResult ? `admission-${admissionResult}` : "imgListDetailIkoner1";
    const admissionLabel = { granted: "Innleggelsesperiode over oppfylt periode", "not-granted": "Innleggelsesperiode over ikke oppfylt periode" }[admissionResult] || "Innleggelsesperiode";
    const status = skipped ? "skip-arc" : rejected ? "missing-status" : item.autoAdmission ? admissionIcon : locked ? "imgStatusInnvilget" : "imgExclamationmarkTriangle";
    const statusLabel = skipped ? caregiversSkipText(skip) : item.signature === "Nei" ? "Avslått: manglende legeerklæring" : isCareNeedRejected(item) ? "Avslått: ikke behov for tilsyn og pleie" : rejected ? "Avslått: ikke behov for to omsorgspersoner" : item.autoAdmission ? admissionLabel : locked ? "Ferdig vurdert" : "Ikke ferdig vurdert";
    return `<button type="button" class="care-period-row" data-care-assessment="${item.id}" ${item.id === assessment.id ? 'aria-current="true"' : ""}>${careIcon(status, statusLabel)}<span>${escapeCareText(carePeriodText(item))}</span><span class="care-period-party">${careIcon(item.source === "previous" ? "imgPersonIcon" : "imgProperty1Soker", item.source === "previous" ? "Annen omsorgsperson" : "Søker")}${item.source === "current" ? careIcon("imgProperty1VurderingIDenneBehandlingen", "Vurdering i denne behandlingen") : ""}</span>${careIcon("imgNext")}</button>`;
  }).join("");
  if (caregivers) {
    renderCaregivers(assessment);
    return;
  }
  const sickness = careHeading("Sykdom i perioden", assessment, { edit: assessment.sicknessLocked && !assessment.highlightSummary }) + careSicknessFields(assessment);
  const admissionAuto = assessment.autoAdmission;
  const showAssessment = admissionAuto || (assessment.signature === "Ja" && !["Ja", "Delvis"].includes(assessment.admission));
  const evaluationBody = admissionAuto ? careAutoNotice(assessment, "care") : `<div class="care-evaluation-body">${careAssessmentFields(assessment)}</div>`;
  const confirm = !assessment.locked ? '<div class="care-errors error" id="care-errors" role="alert" tabindex="-1" hidden></div><button class="button primary care-confirm" type="submit">Bekreft</button>' : "";
  const evaluation = showAssessment ? careHeading("Vurdering av tilsyn og pleie", assessment, { edit: assessment.locked && !(assessment.combined || careLayout === "combined") && !assessment.autoAdmission, period: !(assessment.combined || careLayout === "combined") }) + evaluationBody + confirm : "";
  if (!assessment.combined && careLayout === "summary") {
    const open = !assessment.sicknessLocked || careSicknessOpen;
    const editSickness = assessment.sicknessLocked ? `<button type="button" class="text-button" data-care-action="edit-sickness">${careIcon("summary-imgIconLeft1")}Endre sykdom i perioden</button>` : "";
    const details = `<details class="care-sickness-details" ${open ? "open" : ""}><summary><span><strong>Sykdom i perioden</strong><span class="care-help">${escapeCareText(careSicknessSummaryLine(assessment))}</span></span>${careIcon("imgChevronDown")}</summary><div class="care-sickness-details-body">${careSicknessFields(assessment)}${editSickness}</div></details>`;
    const heading = careHeading("Vurdering av tilsyn og pleie", assessment, { edit: assessment.locked && !assessment.autoAdmission });
    careForm.innerHTML = `<section class="care-card care-summary-layout">${heading}${details}${showAssessment ? evaluationBody + confirm : ""}</section>`;
  } else careForm.innerHTML = assessment.combined || careLayout === "combined"
    ? `<section class="care-card care-combined">${sickness}${evaluation}</section>`
    : `<section class="care-card ${assessment.highlightSummary ? "care-summary-highlight" : ""}">${sickness}</section>${showAssessment ? `<section class="care-card">${evaluation}</section>` : ""}`;
  const rootParts = careAssessments.filter(item => item.rootId === assessment.rootId);
  const admissionSplit = rootParts.length > 1 && rootParts.some(item => item.autoAdmission) && (assessment.autoAdmission || !assessment.locked);
  careSketch.value = admissionSplit ? "admission-split" : assessment.autoAdmission ? "admission-full" : assessment.signature === "Ja" && !assessment.sicknessLocked && assessment.admission === "Ja" ? "admission-full" : assessment.signature === "Ja" && !assessment.sicknessLocked && assessment.admission === "Delvis" ? "admission-partial" : assessment.signature === "Nei" ? "missing" : assessment.signature === "Delvis" ? "partial" : assessment.need === "Nei" ? "no-care" : assessment.combined ? assessment.locked ? "combined" : "2.4" : assessment.highlightSummary ? "edit-care" : assessment.locked ? "2.5" : assessment.need === "Ja" ? "2.3" : assessment.signature === "Ja" ? "2.2" : "2.1";
}

function applyCareSketch(sketch) {
  careSicknessOpen = false;
  if (sketch.startsWith("night-")) return applyNightSketch(sketch);
  if (sketch === "documentation-complete") {
    documentationComplete = true;
    editingCompletedDocument = false;
    selectedCompletedDocument = 0;
    document.querySelector(".other-documents").open = true;
    renderDocumentationComplete();
    showPrototypePage("documentation");
    return;
  }
  careSingleApplicant = sketch === "caregivers-single";
  if (sketch.startsWith("caregivers-")) {
    const caregivers = { caregiversWarning: ["caregivers-initial", "caregivers-yes", "caregivers-single"].includes(sketch) };
    if (!["caregivers-initial", "caregivers-single"].includes(sketch)) caregivers.caregiversNeed = sketch.includes("-no") ? "Nei" : "Ja";
    if (["caregivers-filled", "caregivers-complete", "caregivers-no-complete"].includes(sketch)) Object.assign(caregivers, completedCaregiversValues(), {
      caregiversNeed: sketch === "caregivers-no-complete" ? "Nei" : "Ja",
      caregiversLocked: sketch !== "caregivers-filled",
    });
    careSelectedId = 1;
    careAssessments.splice(0, careAssessments.length, createCareAssessment(1, { ...completedCareValues(), ...caregivers }), ...careAssessments.filter(item => item.rootId !== 1));
    showPrototypePage("caregivers");
    return;
  }
  let overrides = {};
  if (sketch !== "2.1") overrides.signature = "Ja";
  if (["2.3", "2.4", "2.5", "combined", "edit-care"].includes(sketch)) Object.assign(overrides, { admission: "Nei", documents: [0], need: "Ja" });
  if (["2.4", "2.5", "combined", "edit-care"].includes(sketch)) Object.assign(overrides, { reason: careExampleReason, periods: [{ from: "05.10.2026", to: "18.10.2026" }] });
  if (["2.5", "combined"].includes(sketch)) Object.assign(overrides, { locked: true, sicknessLocked: true, reason: careExampleReason.replace("En vurdering. ", "") });
  if (["2.4", "combined"].includes(sketch)) overrides.combined = true;
  if (sketch === "edit-care") Object.assign(overrides, { sicknessLocked: true, highlightSummary: true });
  if (sketch === "partial") overrides.signature = "Delvis";
  if (["missing", "decision"].includes(sketch)) overrides.signature = "Nei";
  if (["no-care", "no-care-decision", "skipped-caregivers"].includes(sketch)) Object.assign(overrides, {
    admission: "Nei", documents: [0], need: "Nei",
  });
  if (["no-care-decision", "skipped-caregivers"].includes(sketch)) Object.assign(overrides, { reason: careExampleReason, locked: true, sicknessLocked: true });
  if (sketch.startsWith("admission-")) Object.assign(overrides, {
    admission: sketch === "admission-full" ? "Ja" : "Delvis", documents: [0],
    admissionPeriods: sketch === "admission-full" ? [{ from: "", to: "" }] : [{ from: "05.10.2026", to: "11.10.2026" }],
  });
  careSelectedId = 1;
  careAssessments.splice(0, careAssessments.length, createCareAssessment(1, overrides), ...careAssessments.filter(item => item.rootId !== 1));
  careDocumentFilter = "all";
  if (["admission-split", "admission-caregivers"].includes(sketch)) {
    splitAdmission(careAssessments[0]);
    careSelectedId = careAssessments.find(item => item.rootId === 1 && item.autoAdmission).id;
  }
  renderCare();
  showPrototypePage(["decision", "no-care-decision"].includes(sketch) ? "decision" : ["admission-caregivers", "skipped-caregivers"].includes(sketch) ? "caregivers" : "care");
}

function careDateText(date) {
  return date.toLocaleDateString("nb-NO", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function careSegments(assessment, periods) {
  const shift = (date, offset) => {
    const next = new Date(date);
    next.setDate(next.getDate() + offset);
    return next;
  };
  const inside = periods.map(period => ({ from: parsePrototypeDate(period.from), to: parsePrototypeDate(period.to) })).sort((a, b) => a.from - b.from);
  const segments = [];
  let cursor = parsePrototypeDate(assessment.from);
  for (const period of inside) {
    if (cursor < period.from) segments.push({ from: careDateText(cursor), to: careDateText(shift(period.from, -1)), inside: false });
    segments.push({ from: careDateText(period.from), to: careDateText(period.to), inside: true });
    cursor = shift(period.to, 1);
  }
  if (cursor <= parsePrototypeDate(assessment.to)) segments.push({ from: careDateText(cursor), to: assessment.to, inside: false });
  return segments;
}

function autoAdmissionValues(from, to) {
  return {
    from, to, signature: "Ja", admission: "Ja", admissionPeriods: [{ from, to }], autoAdmission: true,
    need: "Ja", periods: [{ from, to }], locked: true, sicknessLocked: true, highlightSummary: false, combined: false,
    caregiversNeed: "Ja", caregiversPeriods: [{ from, to }], caregiversLocked: true, caregiversWarning: false,
  };
}

function splitAdmission(assessment) {
  const segments = careSegments(assessment, assessment.admissionPeriods);
  if (!segments.some(segment => !segment.inside)) return false;
  const firstOutside = segments.findIndex(segment => !segment.inside);
  const shared = { rootId: assessment.rootId, source: assessment.source, documents: [...assessment.documents], diagnoses: [...assessment.diagnoses] };
  const assessments = segments.map((segment, index) => createCareAssessment(index === firstOutside ? assessment.id : careNextId++, segment.inside
    ? { ...shared, ...autoAdmissionValues(segment.from, segment.to) }
    : { ...shared, from: segment.from, to: segment.to, admission: "Nei", signature: assessment.signature }));
  careAssessments.splice(careAssessments.indexOf(assessment), 1, ...assessments);
  careSelectedId = assessment.id;
  return true;
}

function showCareError(message, fieldId) {
  const box = document.querySelector("#care-errors");
  box.textContent = message;
  box.hidden = false;
  if (fieldId) {
    const field = document.getElementById(fieldId);
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-errormessage", "care-errors");
    if (field.getClientRects().length) field.focus();
    else box.focus();
  } else box.focus();
}

function validateCarePeriods(kind, periods) {
  const assessment = currentCareAssessment();
  const parsed = [];
  if (!periods.length) {
    showCareError("Legg til minst én periode.");
    return false;
  }
  for (const [index, period] of periods.entries()) {
    const from = parsePrototypeDate(period.from);
    const to = parsePrototypeDate(period.to);
    if (!from || !to) {
      showCareError("Oppgi gyldige datoer på formen dd.mm.åååå.", `care-${kind}-${index}-${from ? "to" : "from"}`);
      return false;
    }
    if (from > to || from < parsePrototypeDate(assessment.from) || to > parsePrototypeDate(assessment.to)) {
      showCareError(`Fra-dato må være før eller lik til-dato, og perioden må være innenfor ${carePeriodText(assessment)}.`, `care-${kind}-${index}-from`);
      return false;
    }
    if (parsed.some(period => from <= period.to && to >= period.from)) {
      showCareError("Periodene kan ikke overlappe hverandre.", `care-${kind}-${index}-from`);
      return false;
    }
    parsed.push({ from, to });
  }
  return true;
}

function confirmPartialCare(assessment) {
  const dateText = date => date.toLocaleDateString("nb-NO", { day: "2-digit", month: "2-digit", year: "numeric" });
  const nextDay = (date, offset) => {
    const next = new Date(date);
    next.setDate(next.getDate() + offset);
    return next;
  };
  const covered = assessment.signaturePeriods.map(period => ({ from: parsePrototypeDate(period.from), to: parsePrototypeDate(period.to) })).sort((a, b) => a.from - b.from);
  const segments = [];
  let cursor = parsePrototypeDate(assessment.from);
  for (const period of covered) {
    if (cursor < period.from) segments.push({ from: dateText(cursor), to: dateText(nextDay(period.from, -1)), signature: "Nei" });
    segments.push({ from: dateText(period.from), to: dateText(period.to), signature: "Ja" });
    cursor = nextDay(period.to, 1);
  }
  if (cursor <= parsePrototypeDate(assessment.to)) segments.push({ from: dateText(cursor), to: assessment.to, signature: "Nei" });
  if (!segments.some(segment => segment.signature === "Nei")) {
    showCareError("Periodene dekker hele vurderingsperioden. Velg «Ja» når legeerklæringen dekker hele perioden.", "care-signature-Ja");
    return;
  }
  const firstCovered = segments.findIndex(segment => segment.signature === "Ja");
  const assessments = segments.map((segment, index) => createCareAssessment(index === firstCovered ? assessment.id : careNextId++, {
    ...segment, rootId: assessment.rootId, source: assessment.source, documents: [...assessment.documents], diagnoses: [...assessment.diagnoses],
  }));
  careAssessments.splice(careAssessments.indexOf(assessment), 1, ...assessments);
  careSelectedId = assessment.id;
  careDocumentFilter = "all";
  renderCare();
  careForm.querySelector('input[name="admission"]').focus({ preventScroll: true });
  notify("Perioden er delt opp. Vurder tilsyn og pleie for de dekkede periodene. Udekkede perioder er markert som avslått.");
}

careForm.addEventListener("submit", event => {
  event.preventDefault();
  const assessment = currentCareAssessment();
  if (careActivePage === "caregivers") {
    if (isCareRejected(assessment)) {
      notify("To omsorgspersoner vurderes ikke for en avslått tilsyns- og pleieperiode.");
      return;
    }
    if (assessment.caregiversLocked) return;
    if (!assessment.caregiversReason.trim()) return showCareError("Skriv en begrunnelse for vurderingen.", "care-caregivers-reason");
    if (!assessment.caregiversNeed) return showCareError("Svar på om det er behov for to omsorgspersoner samtidig.", "care-caregiversNeed-Ja");
    if (assessment.caregiversNeed === "Ja" && !validateCarePeriods("caregiversPeriods", assessment.caregiversPeriods)) return;
    assessment.caregiversLocked = true;
    assessment.caregiversWarning = false;
    assessment.caregiversReviewer = "Ola Normann";
    assessment.caregiversReviewedOn = new Date().toLocaleDateString("nb-NO", { day: "2-digit", month: "2-digit", year: "numeric" });
    renderCare();
    if (goToNextDiseaseStep("caregivers", "Vurderingen av to omsorgspersoner er bekreftet.")) return;
    const heading = careForm.querySelector("h2");
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
    return;
  }
  if (!assessment.signature) return showCareError("Svar på om vi har fått legeerklæring.", "care-signature-Ja");
  if (assessment.signature === "Delvis") {
    if (validateCarePeriods("signaturePeriods", assessment.signaturePeriods)) confirmPartialCare(assessment);
    return;
  }
  if (assessment.signature !== "Ja") {
    notify("Velg om vi har fått legeerklæring. Manglende legeerklæring behandles under Vedtak.");
    return;
  }
  if (!assessment.admission) return showCareError("Svar på om barnet er innlagt i perioden.", "care-admission-Ja");
  if (["Ja", "Delvis"].includes(assessment.admission)) {
    if (assessment.admission === "Delvis" && !validateCarePeriods("admissionPeriods", assessment.admissionPeriods)) return;
    if (!assessment.diagnoses.length) return showCareError("Legg til minst én diagnose.", "care-diagnosis-input");
    if (assessment.admission === "Ja") {
      Object.assign(assessment, autoAdmissionValues(assessment.from, assessment.to), { reviewer: "Ola Normann", reviewedOn: careDateText(new Date()) });
      renderCare();
      if (goToNextDiseaseStep("care", "Barnet er innlagt i hele perioden. Tilsyn og pleie og to omsorgspersoner er automatisk innvilget.")) return;
      careForm.querySelector("h2").setAttribute("tabindex", "-1");
      careForm.querySelector("h2").focus({ preventScroll: true });
      return;
    }
    if (assessment.admission === "Delvis") {
      if (!splitAdmission(assessment)) return showCareError("Innleggelsesperiodene dekker hele perioden. Velg «Ja, hele perioden».", "care-admission-Ja");
      careDocumentFilter = "all";
      renderCare();
      (careForm.querySelector("[data-care-document-check]") || careForm.querySelector("h2")).focus({ preventScroll: true });
      notify("Perioden er delt opp. Innleggelsesperiodene er automatisk innvilget. Vurder tilsyn og pleie for resten av perioden.");
      return;
    }
  }
  if (!assessment.documents.length) return showCareError("Velg minst ett dokument som er brukt i vurderingen.", "care-document-0");
  if (!assessment.reason.trim()) return showCareError("Skriv en begrunnelse for vurderingen.", "care-reason");
  if (!assessment.need) return showCareError("Svar på om det er behov for tilsyn og pleie.", "care-need-Ja");
  if (assessment.need === "Ja" && !validateCarePeriods("periods", assessment.periods)) return;
  assessment.locked = true;
  assessment.sicknessLocked = true;
  careSicknessOpen = false;
  assessment.highlightSummary = false;
  assessment.reviewer = "Ola Normann";
  assessment.reviewedOn = new Date().toLocaleDateString("nb-NO", { day: "2-digit", month: "2-digit", year: "numeric" });
  renderCare();
  if (isCareNeedRejected(assessment)) {
    showPrototypePage("decision");
    document.querySelector("#heading").focus();
    return;
  }
  if (goToNextDiseaseStep("care", "Vurderingen av tilsyn og pleie er bekreftet.")) return;
  careForm.querySelector("h2").setAttribute("tabindex", "-1");
  careForm.querySelector("h2").focus({ preventScroll: true });
});

const decisionForm = document.querySelector("#decision-form");
const decisionReason = document.querySelector("#decision-reason");
const decisionNoReason = document.querySelector("#decision-no-reason");
const decisionSuppressLetter = document.querySelector("#decision-suppress-letter");

document.querySelector("#decision-step").addEventListener("click", () => {
  if (!careAssessments.some(item => item.source === "current" && isCareRejected(item))) {
    notify("Vedtaksskissen gjelder avslag. Velg manglende legeerklæring, eller bekreft en vurdering uten behov for tilsyn og pleie, for å prøve avslagsflyten.");
    return;
  }
  showPrototypePage("decision");
  document.querySelector("#heading").focus();
});

decisionReason.addEventListener("input", () => {
  document.querySelector("#decision-counter").textContent = `${decisionReason.maxLength - decisionReason.value.length} tegn igjen`;
  document.querySelector("#decision-error").hidden = true;
  decisionReason.removeAttribute("aria-invalid");
  decisionReason.removeAttribute("aria-errormessage");
});
decisionForm.addEventListener("change", () => {
  decisionReason.disabled = decisionNoReason.checked || decisionSuppressLetter.checked;
  document.querySelector("#decision-error").hidden = true;
  decisionReason.removeAttribute("aria-invalid");
  decisionReason.removeAttribute("aria-errormessage");
});
document.querySelector("#decision-preview").addEventListener("click", () => {
  dialogHeading.textContent = "Forhåndsvisning: fiktivt brevutkast";
  dialog.querySelector(".prototype-label").hidden = false;
  const closeButton = document.querySelector("#close-dialog");
  closeButton.textContent = "Lukk";
  closeButton.removeAttribute("aria-label");
  const lines = [
    "Pleiepenger er avslått",
    document.querySelector("#decision-cause").textContent,
    decisionReason.disabled ? "Ingen fritekstbeskrivelse i brevet." : decisionReason.value || "Fritekstbeskrivelsen er ikke fylt ut.",
    `Overstyr automatisk brev: ${document.querySelector("#decision-override-letter").checked ? "Ja" : "Nei"}.`,
    `Hindre utsending av brev: ${decisionSuppressLetter.checked ? "Ja" : "Nei"}.`,
    "Dette er kun en prototypeforhåndsvisning, ikke et ferdig vedtaksbrev. Ingen opplysninger blir sendt.",
  ];
  dialogContent.replaceChildren(...lines.map(text => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    return paragraph;
  }));
  dialog.showModal();
});
decisionForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!decisionReason.disabled && !decisionReason.value.trim()) {
    const error = document.querySelector("#decision-error");
    error.textContent = "Skriv en fritekstbeskrivelse, eller velg at fritekstbeskrivelse ikke er relevant i brevet.";
    error.hidden = false;
    decisionReason.setAttribute("aria-invalid", "true");
    decisionReason.setAttribute("aria-errormessage", "decision-error");
    decisionReason.focus();
    return;
  }
  notify("Kun prototype: Sending til beslutter er simulert. Ingen opplysninger er sendt eller lagret i et saksbehandlingssystem.");
});

careForm.addEventListener("input", event => {
  const assessment = currentCareAssessment();
  const input = event.target;
  input.removeAttribute("aria-invalid");
  input.removeAttribute("aria-errormessage");
  const errors = document.querySelector("#care-errors");
  if (errors) errors.hidden = true;
  if (input.name === "reason") {
    assessment.reason = input.value;
    const counter = document.querySelector("#care-character-count");
    counter.textContent = `${input.value.length} tegn`;
  }
  if (input.name === "caregiversReason") assessment.caregiversReason = input.value;
  if (input.dataset.periodDirection) assessment[input.dataset.periodKind][Number(input.dataset.periodIndex)][input.dataset.periodDirection] = input.value;
});

careForm.addEventListener("change", event => {
  const input = event.target;
  const assessment = currentCareAssessment();
  if (["signature", "admission", "need", "caregiversNeed"].includes(input.name)) {
    assessment[input.name] = input.value;
    if (input.name === "signature") {
      assessment.locked = false;
      assessment.sicknessLocked = false;
      assessment.combined = false;
      assessment.highlightSummary = false;
    }
    if (input.name === "caregiversNeed" && input.value === "Nei") assessment.caregiversWarning = false;
    renderCare();
    if (input.name === "signature" && input.value === "Nei") {
      showPrototypePage("decision");
      document.querySelector("#heading").focus();
      return;
    }
    document.getElementById(input.id).focus({ preventScroll: true });
  } else if (input.hasAttribute("data-care-document-check")) {
    const index = Number(input.dataset.careDocumentCheck);
    assessment.documents = input.checked ? [...assessment.documents, index] : assessment.documents.filter(document => document !== index);
    if (careDocumentFilter === "selected") renderCare();
  } else if (input.id === "care-document-filter") {
    careDocumentFilter = input.value;
    renderCare();
  }
});

careForm.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const assessment = currentCareAssessment();
  if (button.hasAttribute("data-care-document")) showDocument();
  if (button.dataset.addPeriod) {
    assessment[button.dataset.addPeriod].push({ from: "", to: "" });
    const index = assessment[button.dataset.addPeriod].length - 1;
    renderCare();
    document.getElementById(`care-${button.dataset.addPeriod}-${index}-from`).focus({ preventScroll: true });
  }
  if (button.hasAttribute("data-remove-period")) {
    assessment[button.dataset.periodKind].splice(Number(button.dataset.removePeriod), 1);
    renderCare();
    careForm.querySelector(`[data-add-period="${button.dataset.periodKind}"]`).focus({ preventScroll: true });
  }
  if (button.hasAttribute("data-remove-diagnosis")) {
    assessment.diagnoses.splice(Number(button.dataset.removeDiagnosis), 1);
    renderCare();
    careForm.querySelector("#care-diagnosis-input")?.focus({ preventScroll: true });
  }
  if (button.dataset.careAction === "toggle-diagnoses") {
    updateCareDiagnosisList(!careDiagnosisOpen);
    careForm.querySelector("#care-diagnosis-input")?.focus({ preventScroll: true });
  }
  if (["edit-sickness", "edit-care"].includes(button.dataset.careAction)) {
    if (assessment.autoAdmission) Object.assign(assessment, {
      autoAdmission: false, need: "", periods: [{ from: "", to: "" }],
      caregiversNeed: "", caregiversPeriods: [{ from: "", to: "" }], caregiversLocked: false, caregiversWarning: true,
    });
    assessment.locked = false;
    assessment.sicknessLocked = button.dataset.careAction === "edit-care";
    assessment.highlightSummary = assessment.sicknessLocked;
    renderCare();
    careForm.querySelector(button.dataset.careAction === "edit-care" ? "#care-reason" : 'input[name="admission"]:checked, input[name="admission"]')?.focus({ preventScroll: true });
  }
  if (button.dataset.careAction === "activate-caregivers") {
    Object.assign(assessment, { caregiversActivated: true, caregiversWarning: true });
    renderCare();
    document.querySelector("#care-caregivers-reason").focus({ preventScroll: true });
    notify("Aksjonspunktet for to omsorgspersoner er aktivert.");
  }
  if (button.dataset.careAction === "edit-caregivers") {
    assessment.caregiversLocked = false;
    assessment.caregiversWarning = false;
    renderCare();
    document.querySelector("#care-caregivers-reason").focus({ preventScroll: true });
  }
});

careForm.addEventListener("keydown", event => {
  if (event.target.id !== "care-diagnosis-input") return;
  const options = [...careForm.querySelectorAll("#care-diagnosis-listbox .care-combobox-option")];
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (!careDiagnosisOpen) careDiagnosisActive = 0;
    else if (options.length) careDiagnosisActive = (careDiagnosisActive + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
    updateCareDiagnosisList(true);
  } else if (event.key === "Enter") {
    event.preventDefault();
    const option = options[careDiagnosisActive];
    if (careDiagnosisOpen && option) toggleCareDiagnosis(option.dataset.diagnosisOption);
  } else if (event.key === "Escape") {
    updateCareDiagnosisList(false);
  } else if (event.key === "Backspace" && !event.target.value) {
    const assessment = currentCareAssessment();
    if (!assessment.diagnoses.length) return;
    assessment.diagnoses.pop();
    renderCare();
    careForm.querySelector("#care-diagnosis-input")?.focus({ preventScroll: true });
  }
});

careForm.addEventListener("input", event => {
  if (event.target.id !== "care-diagnosis-input") return;
  careDiagnosisActive = 0;
  updateCareDiagnosisList(true);
});

careForm.addEventListener("mousedown", event => {
  const option = event.target.closest("[data-diagnosis-option]");
  if (!option) return;
  event.preventDefault();
  toggleCareDiagnosis(option.dataset.diagnosisOption);
});

document.addEventListener("click", event => {
  if (careDiagnosisOpen && !event.target.closest(".care-combobox")) updateCareDiagnosisList(false);
});


document.querySelector("#care-period-list").addEventListener("click", event => {
  const row = event.target.closest("[data-care-assessment]");
  if (!row) return;
  careSelectedId = Number(row.dataset.careAssessment);
  careDocumentFilter = "all";
  renderCare();
});
careSketch.addEventListener("change", event => applyCareSketch(event.target.value));

const newCareDialog = document.querySelector("#new-care-dialog");
document.querySelector("#new-care-assessment").addEventListener("click", () => {
  document.querySelector("#new-care-heading").textContent = careActivePage === "caregivers" ? "Ny vurdering av to omsorgspersoner" : "Ny vurdering av tilsyn og pleie";
  document.querySelector("#new-care-error").hidden = true;
  newCareDialog.showModal();
});
document.querySelector("#close-new-care").addEventListener("click", () => newCareDialog.close());
document.querySelector("#new-care-form").addEventListener("submit", event => {
  event.preventDefault();
  const from = document.querySelector("#new-care-from").value.trim();
  const to = document.querySelector("#new-care-to").value.trim();
  if (!parsePrototypeDate(from) || !parsePrototypeDate(to) || parsePrototypeDate(from) > parsePrototypeDate(to)) {
    const error = document.querySelector("#new-care-error");
    error.textContent = "Oppgi en gyldig fra- og til-dato på formen dd.mm.åååå. Fra-dato må være før eller lik til-dato.";
    error.hidden = false;
    document.querySelector("#new-care-from").focus();
    return;
  }
  const assessment = createCareAssessment(careNextId++, { from, to });
  careAssessments.push(assessment);
  careSelectedId = assessment.id;
  careDocumentFilter = "all";
  renderCare();
  newCareDialog.close();
  document.querySelector(careActivePage === "caregivers" ? "#care-caregivers-reason" : "#care-signature-Ja").focus({ preventScroll: true });
});

renderCare();

const careLayoutSelect = document.querySelector("#care-layout");
careLayoutSelect.addEventListener("change", event => {
  careLayout = event.target.value;
  careSicknessOpen = false;
  renderCare();
});
careForm.addEventListener("toggle", event => {
  if (event.target.classList?.contains("care-sickness-details") && currentCareAssessment().sicknessLocked) careSicknessOpen = event.target.open;
}, true);
const initialLayout = new URLSearchParams(location.search).get("layout");
if (["combined", "summary"].includes(initialLayout)) careLayoutSelect.value = careLayout = initialLayout;
const initialCase = new URLSearchParams(location.search).get("case");
if (initialCase && [...careSketch.options].some(option => option.value === initialCase)) {
  careSketch.value = initialCase;
  applyCareSketch(initialCase);
}
