const newDocsMode = new URLSearchParams(location.search).get("newdocs");
if (newDocsMode === "k9" && new URLSearchParams(location.search).get("variant") !== "docbox") {
  Object.assign(careAssessments[0], completedCareValues());
  documentationComplete = true;
  selectedCompletedDocument = 0;
  renderDocumentationComplete();
  const block = document.createElement("section");
  block.className = "new-documents";
  block.setAttribute("aria-labelledby", "new-documents-label");
  block.innerHTML = '<p class="new-documents-label" id="new-documents-label">Vurder om nytt dokument fører til endringer i eksisterende vurderinger.</p><p>Nytt dokument:<button type="button" class="link new-documents-link" data-new-document><img src="assets/care-summary-imgFile.svg" alt="">Legeerklæring (datert 20.11.2026)</button></p><button type="button" class="button primary small" data-new-documents-done>Eventuelle endringer er registrert</button>';
  document.querySelector(".disease-tabs").before(block);
  let handled = false;
  block.addEventListener("click", event => {
    if (event.target.closest("[data-new-document]")) showDocument();
    if (event.target.closest("[data-new-documents-done]")) {
      handled = true;
      block.hidden = true;
      notify("Eventuelle endringer er registrert.");
      document.querySelector("#heading").focus({ preventScroll: true });
    }
  });
  const baseShow = showPrototypePage;
  showPrototypePage = function (name) {
    baseShow(name);
    block.hidden = handled || ["documentation", "decision", "continued"].includes(name);
  };
  showPrototypePage("care");
}
