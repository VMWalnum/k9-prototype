const docboxParams = new URLSearchParams(location.search);
if (docboxParams.get("variant") === "docbox") {
  const digital = ["only", "mixed"].includes(docboxParams.get("digital")) ? docboxParams.get("digital") : "";
  document.body.classList.add("docbox-variant");
  const tabs = document.querySelector(".disease-tabs");
  const documentationPage = document.querySelector("#documentation-page");
  const documentationTabStatus = document.querySelector('[data-tab-status="documentation"]');
  document.querySelector('.disease-tabs [data-page="documentation"]').hidden = true;

  const digitalDocumentIndex = careDocuments.length;
  const digitalCertificates = [
    {
      received: "12.10.2026", examined: "11.10.2026", signed: "12.10.2026",
      doctor: "Kari Lege, overlege", hpr: "1234567", institution: "Oslo universitetssykehus, Barneklinikken",
      level: "Sykehus/spesialisthelsetjenesten", from: "05.10.2026", to: "18.10.2026",
      diagnoses: ["E110 - Prematur", "A23 - Blodmangel"], admissions: [], usedIn: "",
      description: "Barnet er født for tidlig og har blodmangel som krever tett oppfølging. Barnet trenger tilsyn hele døgnet, hjelp til ernæring via sonde og observasjon av pust og hudfarge. Foreldrene må være til stede ved alle måltider og om natten.",
    },
    {
      received: "03.06.2026", examined: "02.06.2026", signed: "03.06.2026",
      doctor: "Per Spesialist, overlege", hpr: "7654321", institution: "Oslo universitetssykehus, Nyfødtintensiv",
      level: "Sykehus/spesialisthelsetjenesten", from: "01.06.2026", to: "30.09.2026",
      diagnoses: ["E110 - Prematur"], admissions: [{ from: "01.06.2026", to: "14.06.2026" }], usedIn: "Revurdering 10.06.2026",
      description: "Barnet ble innlagt etter for tidlig fødsel og skrives ut med behov for oppfølging hjemme. Trenger tett tilsyn de første månedene.",
    },
    {
      received: "15.01.2026", examined: "14.01.2026", signed: "15.01.2026",
      doctor: "Anne Allmenn, fastlege", hpr: "1122334", institution: "Sentrum legesenter",
      level: "Fastlege", from: "01.01.2026", to: "31.05.2026",
      diagnoses: ["E110 - Prematur"], admissions: [], usedIn: "Førstegangsbehandling 20.01.2026",
      description: "Mor er gravid og barnet ventes født for tidlig. Erklæringen gjelder forventet oppfølging etter fødsel.",
    },
  ];
  const manualCertificates = [
    { id: "manual-1", manual: true, medical: "legeerklæring", received: "05.12.2025", classifiedAs: "Sykehus/spesialist.", classifiedBy: "Hanne Jansen", classifiedOn: "08.12.2025", usedIn: "Førstegangsbehandling 20.01.2026" },
    { id: "manual-2", manual: true, medical: "andre medisinske opplysninger", received: "10.11.2025", classifiedAs: "Andre med. oppl.", classifiedBy: "Hanne Jansen", classifiedOn: "12.11.2025", usedIn: "Førstegangsbehandling 20.01.2026" },
  ];
  const allCertificates = [...digitalCertificates, ...manualCertificates];
  const digitalCertificate = digitalCertificates[0];
  const digitalDocumentIndexes = digitalCertificates.map((_, index) => digitalDocumentIndex + index);

  const box = document.createElement("details");
  box.className = "docbox";
  box.id = "docbox";
  box.innerHTML = '<summary><span class="docbox-title"><img class="docbox-status" alt=""><strong>Dokumentasjon av sykdom</strong><small>§ 9-16</small></span><span class="docbox-meta"></span><img class="docbox-chevron" src="assets/care-imgChevronDown.svg" alt=""></summary><div class="docbox-body"></div>';
  tabs.before(box);
  const body = box.querySelector(".docbox-body");

  const list = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  const usedTag = c => c.usedIn ? `<span class="digital-tag edited-tag">Brukt i ${escapeCareText(c.usedIn)}</span>` : '<span class="digital-tag">Ny</span>';
  const chevron = '<img class="digital-certificate-chevron" src="assets/care-imgChevronDown.svg" alt="">';
  const typeLabels = { "legeerklæring": "Sykehus/spesialist.", "andre medisinske opplysninger": "Andre med. oppl.", "epikrise": "Epikrise", "ikke medisinske opplysninger": "Ikke med. oppl." };
  let editingManual = "";
  let openItem = "";
  let manualError = "";
  let manualDraft = null;
  const newClassifiedBy = { name: "Ola Normann", date: "07.12.2026" };
  const manualEditForm = item => { const c = { ...item, ...(manualDraft || {}) }; return `<div class="manual-edit" data-manual-form="${c.id}"><fieldset class="care-group"><legend>Inneholder dokumentet medisinske opplysninger?</legend>${Object.entries(medicalLabels).map(([value, label]) => `<label class="radio"><input type="radio" name="manual-medical-${c.id}" value="${value}" ${c.medical === value ? "checked" : ""}><img src="assets/${c.medical === value ? "imgRadio" : "imgRadio1"}.svg" alt="">${label}</label>`).join("")}</fieldset><div class="date-field"><label for="manual-date-${c.id}">Hvilken dato er dokumentet datert?</label><div class="date-input"><input id="manual-date-${c.id}" type="text" inputmode="numeric" autocomplete="off" value="${c.received}" ${manualError ? `aria-invalid="true" aria-describedby="manual-date-error-${c.id}"` : ""}><button type="button" data-calendar-for="manual-date-${c.id}" data-calendar-max="today" aria-label="Åpne datovelger" aria-haspopup="dialog" aria-expanded="false"><img src="assets/imgIconLeft2.svg" alt=""></button></div>${manualError ? `<p class="error" id="manual-date-error-${c.id}" role="alert">${manualError}</p>` : ""}</div><div class="manual-edit-actions"><button type="button" class="button primary" data-manual-save="${c.id}">Bekreft</button><button type="button" class="button secondary" data-manual-cancel>Avbryt</button></div></div>`; };
  const manualHtml = (c, open) => `<details class="digital-certificate manual-certificate" data-item="${c.id}" ${open || openItem === c.id ? "open" : ""}><summary><span class="digital-certificate-summary"><strong>${escapeCareText(c.classifiedAs)} ${c.received}</strong><span class="care-help">Manuelt klassifisert dokument</span>${usedTag(c)}</span>${chevron}</summary>${editingManual === c.id ? manualEditForm(c) : `<div class="manual-certificate-actions"><button type="button" class="text-button" data-manual-edit="${c.id}"><img src="assets/care-summary-imgIconLeft1.svg" alt="">Endre klassifisering</button></div><dl class="digital-certificate-grid">${list("Klassifisert som", escapeCareText(c.classifiedAs))}${list("Datert", c.received)}${list("Klassifisert av", `${escapeCareText(c.classifiedBy)}, ${c.classifiedOn}`)}</dl><p class="care-help manual-certificate-note">Dokumentet kom inn på papir eller som skannet fil. Opplysningene finnes bare i dokumentet.</p><button type="button" class="button secondary manual-certificate-open" data-docbox-open-document><img src="assets/imgIconLeft1.svg" alt="">Åpne dokument</button>`}</details>`;
  const digitalHtml = (c, open) => `<details class="digital-certificate" ${open ? "open" : ""}><summary><span class="digital-certificate-summary"><strong>Legeerklæring ${c.received}</strong><span>${c.from} - ${c.to}</span><span class="care-help">${escapeCareText(c.level)}</span><span class="care-help">Digital</span>${usedTag(c)}</span>${chevron}</summary><dl class="digital-certificate-grid">${list("Signert av", `${escapeCareText(c.doctor)}<br>HPR-nr. ${c.hpr}<br>${escapeCareText(c.institution)}<br><span class="care-help">${escapeCareText(c.level)}</span>`)}${list("Dato", `Undersøkt ${c.examined}<br>Signert ${c.signed}`)}${list("Periode erklæringen gjelder", `${c.from} - ${c.to}`)}${list("Diagnoser", c.diagnoses.map(escapeCareText).join("<br>"))}${list("Innleggelse", c.admissions.length ? c.admissions.map(p => `${p.from} - ${p.to}`).join("<br>") : "Ingen innleggelse oppgitt")}</dl><div class="digital-certificate-description"><h3>Legens beskrivelse av tilsyns- og pleiebehov</h3><p>${escapeCareText(c.description)}</p></div></details>`;
  const pendingHtml = () => `<details class="digital-certificate pending-document" open><summary><span class="digital-certificate-summary"><img src="assets/imgExclamationmarkTriangle.svg" alt="Aksjonspunkt" class="pending-document-icon"><strong>Ikke klassifisert dokument 14.10.2026*</strong><span class="care-help">Mottatt på papir eller som skannet fil</span><span class="digital-tag">Ny</span></span>${chevron}</summary><div class="pending-document-form"></div></details>`;
  const classificationForm = document.querySelector("#classification");
  const classificationHome = classificationForm.parentElement;

  const newDocs = digital && docboxParams.get("newdocs") === "box";
  let newDocChecked = false;
  const newCertificate = {
    received: "20.11.2026", examined: "19.11.2026", signed: "20.11.2026",
    doctor: "Kari Lege, overlege", hpr: "1234567", institution: "Oslo universitetssykehus, Barneklinikken",
    level: "Sykehus/spesialisthelsetjenesten", from: "19.10.2026", to: "15.11.2026",
    diagnoses: ["E110 - Prematur", "A23 - Blodmangel", "J45 - Astma"], admissions: [{ from: "02.11.2026", to: "06.11.2026" }], usedIn: "",
    description: "Barnet har fått astma i tillegg og var innlagt en uke i november. Behovet for tilsyn hele døgnet er uendret.",
    changes: ["Ny diagnose: J45 - Astma", "Innleggelse: 02.11.2026 - 06.11.2026", "Ny periode: 19.10.2026 - 15.11.2026"],
  };
  const newCertificateHtml = () => {
    const c = newCertificate;
    const status = newDocChecked ? '<span class="digital-tag">Kontrollert</span>' : '<span class="digital-tag pending-tag">Ikke kontrollert</span>';
    const icon = newDocChecked ? "" : '<img src="assets/imgExclamationmarkTriangle.svg" alt="Aksjonspunkt" class="pending-document-icon">';
    const check = newDocChecked ? "" : '<div class="new-certificate-check"><p class="new-documents-label">Vurder om nytt dokument fører til endringer i eksisterende vurderinger.</p><button type="button" class="button primary small" data-new-certificate-done>Eventuelle endringer er registrert</button></div>';
    return `<details class="digital-certificate new-certificate" ${newDocChecked ? "" : "open"}><summary><span class="digital-certificate-summary">${icon}<strong>Legeerklæring ${c.received}</strong><span>${c.from} - ${c.to}</span><span class="care-help">${escapeCareText(c.level)}</span><span class="care-help">Digital</span>${status}</span>${chevron}</summary><div class="new-certificate-changes"><p><strong>Endret fra forrige legeerklæring (${digitalCertificate.received}):</strong></p><ul>${c.changes.map(change => `<li>${escapeCareText(change)}</li>`).join("")}</ul></div><dl class="digital-certificate-grid">${list("Signert av", `${escapeCareText(c.doctor)}<br>HPR-nr. ${c.hpr}<br>${escapeCareText(c.institution)}<br><span class="care-help">${escapeCareText(c.level)}</span>`)}${list("Dato", `Undersøkt ${c.examined}<br>Signert ${c.signed}`)}${list("Periode erklæringen gjelder", `${c.from} - ${c.to}`)}${list("Diagnoser", c.diagnoses.map(escapeCareText).join("<br>"))}${list("Innleggelse", c.admissions.map(p => `${p.from} - ${p.to}`).join("<br>"))}</dl><div class="digital-certificate-description"><h3>Legens beskrivelse av tilsyns- og pleiebehov</h3><p>${escapeCareText(c.description)}</p></div>${check}</details>`;
  };
  const renderDocList = () => {
    if (!digital) return;
    classificationHome.append(classificationForm);
    const pending = digital === "mixed" && !documentationComplete;
    const newlyClassified = digital === "mixed" && documentationComplete && completedDocuments[0]
      ? [{ id: "new", manual: true, medical: completedDocuments[0].medical, received: completedDocuments[0].date, classifiedAs: completedDocuments[0].type, classifiedBy: newClassifiedBy.name, classifiedOn: newClassifiedBy.date, usedIn: "" }]
      : [];
    const manual = [...newlyClassified, ...manualCertificates];
    const items = [...(newDocs ? [newCertificateHtml()] : []), ...(pending ? [pendingHtml()] : []), ...newlyClassified.map(c => manualHtml(c, false)), ...digitalCertificates.map((c, index) => digitalHtml(c, openItem || newDocs ? false : !pending && index === 0)), ...manualCertificates.map(c => manualHtml(c, false))];
    body.querySelector(".digital-certificates")?.remove();
    body.insertAdjacentHTML("afterbegin", `<section class="digital-certificates" aria-labelledby="digital-certificates-heading"><div class="digital-certificate-heading"><h2 id="digital-certificates-heading">Legeerklæringer og dokumenter</h2>${pending ? '<span class="digital-tag pending-tag">Må klassifiseres: 1</span>' : ""}<span class="digital-tag">Digitale: ${digitalCertificates.length + (newDocs ? 1 : 0)}</span><span class="digital-tag edited-tag">Manuelle: ${manual.length}</span></div>${items.join("")}</section>`);
    if (pending) {
      classificationForm.hidden = false;
      body.querySelector(".pending-document-form").append(classificationForm);
    }
  };

  if (digital) {
    for (const certificate of allCertificates) careDocuments.push(certificate.manual ? `${certificate.classifiedAs} ${certificate.received}` : `Digital legeerklæring ${certificate.received}`);
    if (newDocs) {
      Object.assign(careAssessments[0], completedCareValues());
      digitalCertificates[0].usedIn = "denne behandlingen";
    }
    if (!docboxParams.get("case")) {
      Object.assign(careAssessments[0], { admission: "Nei", signature: "Ja", documents: [digitalDocumentIndex], diagnoses: [...digitalCertificate.diagnoses], sicknessLocked: true });
    }
    documentationPage.hidden = true;
    renderDocList();
  } else {
    body.append(documentationPage);
  }
  body.addEventListener("click", event => {
    if (event.target.closest("[data-docbox-open-document]")) showDocument();
    if (event.target.closest("[data-new-certificate-done]")) {
      newDocChecked = true;
      box.open = false;
      renderDocList();
      updateDocbox();
      notify("Eventuelle endringer er registrert.");
      box.querySelector("summary").focus();
    }
    const edit = event.target.closest("[data-manual-edit]");
    if (edit) {
      editingManual = openItem = edit.dataset.manualEdit;
      manualError = "";
      manualDraft = null;
      renderDocList();
      body.querySelector(`[data-manual-form="${editingManual}"] input[type="radio"]:checked`)?.focus();
    }
    if (event.target.closest("[data-manual-cancel]")) {
      const id = editingManual;
      editingManual = manualError = "";
      manualDraft = null;
      renderDocList();
      body.querySelector(`[data-manual-edit="${id}"]`)?.focus();
    }
    const save = event.target.closest("[data-manual-save]");
    if (save) {
      const id = save.dataset.manualSave;
      const formEl = body.querySelector(`[data-manual-form="${id}"]`);
      const medical = formEl.querySelector("input[type=radio]:checked")?.value;
      const dateValue = formEl.querySelector(`#manual-date-${id}`).value.trim();
      const date = parsePrototypeDate(dateValue);
      manualError = !dateValue ? "Du må oppgi en verdi" : !date ? "Oppgi en gyldig dato på formen dd.mm.åååå." : date > new Date() ? "Datoen kan ikke settes senere enn dagens dato" : "";
      if (manualError) {
        manualDraft = { medical, received: dateValue };
        renderDocList();
        body.querySelector(`#manual-date-${id}`)?.focus();
        return;
      }
      if (id === "new") {
        Object.assign(completedDocuments[0], { medical, type: typeLabels[medical], date: dateValue });
      } else {
        const item = manualCertificates.find(entry => entry.id === id);
        Object.assign(item, { medical, classifiedAs: typeLabels[medical], received: dateValue, classifiedBy: "Ola Normann", classifiedOn: "07.12.2026" });
        careDocuments[digitalDocumentIndex + digitalCertificates.length + manualCertificates.indexOf(item)] = `${item.classifiedAs} ${item.received}`;
      }
      editingManual = "";
      manualDraft = null;
      renderDocList();
      notify("Klassifiseringen er endret.");
      body.querySelector(`[data-manual-edit="${id}"]`)?.focus();
    }
  });
  body.addEventListener("change", event => {
    const radio = event.target.closest(".manual-edit input[type=radio]");
    if (!radio) return;
    for (const input of radio.closest("fieldset").querySelectorAll("input[type=radio]")) input.nextElementSibling.src = `assets/${input.checked ? "imgRadio" : "imgRadio1"}.svg`;
  });
  box.open = digital === "only" || !documentationComplete;

  const markDigitalAnswers = () => {
    if (!digital || careActivePage !== "care") return;
    const assessment = currentCareAssessment();
    if (assessment.source !== "current") return;
    const sicknessCard = [...careForm.querySelectorAll(".care-card")].find(card => card.querySelector("h2")?.textContent === "Sykdom i perioden");
    const editButton = sicknessCard?.querySelector('[data-care-action="edit-sickness"]');
    if (editButton) editButton.lastChild.textContent = "Rediger sykdom";
    if (sicknessCard && digitalEditing && !assessment.sicknessLocked && assessment.signature === "Ja" && !["Ja", "Delvis"].includes(assessment.admission)) {
      sicknessCard.insertAdjacentHTML("beforeend", '<button type="button" class="button primary care-confirm" data-docbox-action="save-sickness">Bekreft</button>');
    }
    const fromCertificate = '<span class="digital-tag">Fra legeerklæringen</span>';
    const edited = '<span class="digital-tag edited-tag"><img src="assets/care-summary-imgPersonPencil.svg" alt="">Redigert</span>';
    const sameSet = (a, b) => a.length === b.length && a.every(value => b.includes(value));
    const fields = [
      ["Er barnet innlagt", assessment.admission === "Nei"],
      ["Har vi fått legeerklæring", assessment.signature === "Ja"],
      ["Hvilke dokumenter", sameSet(assessment.documents, [digitalDocumentIndex])],
      ["Barnets diagnose", sameSet(assessment.diagnoses, digitalCertificate.diagnoses)],
      ["Hvilke diagnoser", sameSet(assessment.diagnoses, digitalCertificate.diagnoses)],
    ];
    const labels = [...careForm.querySelectorAll("legend, .care-sickness-summary h3, .care-diagnoses .care-label")];
    for (const [text, same] of fields) {
      const label = labels.find(element => element.textContent.startsWith(text));
      if (label) label.insertAdjacentHTML("beforeend", same ? fromCertificate : edited);
    }
    for (const index of digitalDocumentIndexes) {
      careForm.querySelector(`.care-sickness-summary [data-care-document="${index}"]`)?.replaceWith(Object.assign(document.createElement("p"), { textContent: careDocuments[index] }));
      careForm.querySelector(`#care-document-${index}`)?.parentElement.querySelector("[data-care-document]")?.replaceWith(Object.assign(document.createElement("span"), { textContent: careDocuments[index] }));
    }
    if (digital === "only") {
      for (let index = 0; index < digitalDocumentIndex; index++) {
        const paper = careForm.querySelector(`#care-document-${index}`)?.parentElement;
        if (paper) paper.hidden = true;
      }
    }
  };

  let digitalEditing = false;
  careForm.addEventListener("click", event => {
    if (!digital) return;
    if (event.target.closest('[data-care-action="edit-sickness"]')) digitalEditing = true;
    if (event.target.closest('[data-docbox-action="save-sickness"]')) {
      digitalEditing = false;
      currentCareAssessment().sicknessLocked = true;
      renderCare();
      notify("Sykdom i perioden er lagret.");
      careForm.querySelector('[data-care-action="edit-sickness"]')?.focus();
    }
  }, true);

  const baseRenderCare = renderCare;
  renderCare = function () {
    baseRenderCare();
    markDigitalAnswers();
  };

  const updateDocbox = () => {
    const status = box.querySelector(".docbox-status");
    const done = (digital === "only" || documentationComplete) && !(newDocs && !newDocChecked);
    status.src = done ? "assets/imgCheckmark.svg" : "assets/imgExclamationmarkTriangle.svg";
    status.alt = done ? "Gjennomført" : "Aksjonspunkt";
    const count = completedDocuments.length;
    const c = digitalCertificate;
    const digitalTags = digital ? [c.level === "Sykehus/spesialisthelsetjenesten" ? "Spesialisthelsetjenesten" : c.level, c.admissions.length ? `Innlagt ${c.admissions.map(p => `${p.from} - ${p.to}`).join(", ")}` : "Ingen innleggelse", `Dekker ${c.from} - ${c.to}`] : [];
    const documentText = digital === "only" ? "" : documentationComplete
      ? (digital ? "Alle dokumenter er klassifisert" : `Ferdig klassifisert: ${count} ${count === 1 ? "dokument" : "dokumenter"}`)
      : "1 dokument må klassifiseres";
    const newDocText = newDocs && !newDocChecked ? "Nytt dokument må kontrolleres" : "";
    box.querySelector(".docbox-meta").innerHTML = `${newDocText ? `<span>${newDocText}</span>` : ""}${documentText ? `<span>${documentText}</span>` : ""}${digitalTags.map(text => `<span class="digital-tag">${escapeCareText(text)}</span>`).join("")}`;
    if (digital === "only") {
      documentationTabStatus.src = "assets/imgCheckmark.svg";
      documentationTabStatus.alt = "Gjennomført";
    }
  };

  let wasComplete = documentationComplete;
  const baseRenderDocumentationComplete = renderDocumentationComplete;
  renderDocumentationComplete = function () {
    baseRenderDocumentationComplete();
    if (documentationComplete && !wasComplete) box.open = false;
    wasComplete = documentationComplete;
    renderDocList();
    updateDocbox();
  };

  const baseShowPrototypePage = showPrototypePage;
  showPrototypePage = function (name) {
    if (name === "documentation") {
      box.open = true;
      name = careActivePage && careActivePage !== "documentation" ? careActivePage : "care";
    }
    baseShowPrototypePage(name);
    documentationPage.hidden = Boolean(digital);
    box.hidden = name === "decision" || name === "continued";
    updateDocbox();
  };

  showPrototypePage(careActivePage === "documentation" ? "care" : careActivePage);
}
