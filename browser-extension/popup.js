const button = document.getElementById("import");
const status = document.getElementById("status");

button.addEventListener("click", async () => {
  button.disabled = true;
  status.textContent = "Extraction en cours...";
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^https:\/\/(?:[^/]+\.)?(linkedin\.com|welcometothejungle\.com|indeed\.com)\//i.test(tab.url || "")) {
      throw new Error("Ouvrez une offre LinkedIn, Welcome to the Jungle ou Indeed.");
    }
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const selectors = [
          ".jobs-description-content__text", ".jobs-box__html-content",
          "[data-testid='jobsearch-JobComponent-description']", "#jobDescriptionText",
          "[data-testid='job-description']", "main"
        ];
        const node = selectors.map((selector) => document.querySelector(selector)).find(Boolean);
        return { url: location.href, title: document.title, content: (node?.innerText || document.body.innerText).trim().slice(0, 30000) };
      },
    });
    if (!result?.content || result.content.length < 100) throw new Error("Description introuvable sur cette page.");
    await navigator.clipboard.writeText(`CAREEROS_JOB:${JSON.stringify(result)}`);
    await chrome.tabs.create({ url: "http://127.0.0.1:3000/offers" });
    status.textContent = "Offre copiée. Dans CareerOS, cliquez sur Importer depuis l'extension.";
  } catch (error) {
    status.textContent = error.message || "Import impossible.";
  } finally {
    button.disabled = false;
  }
});
