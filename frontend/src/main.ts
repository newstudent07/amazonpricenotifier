import "./style.css";
import { createWatch, getWatchesByEmail, type Watch } from "./api";

const createForm = document.querySelector<HTMLFormElement>("#create-watch-form");
const createSubmitBtn = document.querySelector<HTMLButtonElement>("#create-submit-btn");
const createFeedback = document.querySelector<HTMLParagraphElement>("#create-feedback");

const priceStepper = document.querySelector<HTMLDivElement>("#price-stepper");
const priceTrigger = document.querySelector<HTMLButtonElement>("#price-trigger");
const priceControls = document.querySelector<HTMLDivElement>("#price-stepper-controls");
const priceMinusBtn = document.querySelector<HTMLButtonElement>("#price-minus");
const pricePlusBtn = document.querySelector<HTMLButtonElement>("#price-plus");
const priceInput = document.querySelector<HTMLInputElement>("#watch-target");

const lookupForm = document.querySelector<HTMLFormElement>("#lookup-form");
const lookupEmailInput = document.querySelector<HTMLInputElement>("#lookup-email");
const lookupSubmitBtn = document.querySelector<HTMLButtonElement>("#lookup-submit-btn");
const lookupFeedback = document.querySelector<HTMLParagraphElement>("#lookup-feedback");
const watchesContainer = document.querySelector<HTMLDivElement>("#watches-container");

const PRICE_STEP = 50;
const MIN_PRICE = 1;

function setStepperExpanded(expanded: boolean): void {
  if (!priceStepper || !priceTrigger || !priceControls || !priceMinusBtn || !pricePlusBtn || !priceInput) {
    return;
  }

  priceStepper.dataset.expanded = expanded ? "true" : "false";
  priceTrigger.setAttribute("aria-expanded", expanded ? "true" : "false");
  priceControls.setAttribute("aria-hidden", expanded ? "false" : "true");

  const tabValue = expanded ? "0" : "-1";
  priceMinusBtn.tabIndex = Number(tabValue);
  pricePlusBtn.tabIndex = Number(tabValue);
  priceInput.tabIndex = Number(tabValue);
  priceTrigger.tabIndex = expanded ? -1 : 0;
  priceInput.required = expanded;

  if (expanded) {
    syncMinusDisabled();
  }
}

function syncMinusDisabled(): void {
  if (!priceMinusBtn || !priceInput) return;
  const raw = priceInput.value.trim();
  if (raw === "") {
    priceMinusBtn.disabled = false;
    return;
  }
  const current = Number(raw);
  priceMinusBtn.disabled = Number.isFinite(current) && current <= MIN_PRICE;
}

function stepTargetPrice(delta: number): void {
  if (!priceInput) return;
  const raw = priceInput.value.trim();
  const current = raw === "" ? 0 : Number(raw);
  const base = Number.isFinite(current) ? current : 0;
  const next = Math.max(MIN_PRICE, base + delta);

  priceInput.value = String(next);
  syncMinusDisabled();

  const rollClass = delta >= 0 ? "is-rolling-up" : "is-rolling-down";
  priceInput.classList.remove("is-rolling-up", "is-rolling-down");
  void priceInput.offsetWidth;
  priceInput.classList.add(rollClass);
}

priceTrigger?.addEventListener("click", () => {
  setStepperExpanded(true);
  priceInput?.focus();
});

priceMinusBtn?.addEventListener("click", () => {
  stepTargetPrice(-PRICE_STEP);
});

pricePlusBtn?.addEventListener("click", () => {
  stepTargetPrice(PRICE_STEP);
});

priceInput?.addEventListener("input", () => {
  syncMinusDisabled();
});

priceInput?.addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp") {
    event.preventDefault();
    stepTargetPrice(PRICE_STEP);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    stepTargetPrice(-PRICE_STEP);
  } else if (event.key === "Escape" && priceInput.value.trim() === "") {
    setStepperExpanded(false);
    priceTrigger?.focus();
  }
});

function setFeedback(
  element: HTMLParagraphElement | null,
  message: string,
  kind: "success" | "error" | "neutral" = "neutral",
): void {
  if (!element) return;
  element.textContent = message;
  element.classList.remove("is-success", "is-error");
  if (kind === "success") element.classList.add("is-success");
  if (kind === "error") element.classList.add("is-error");
}

function formatPrice(value: number | null | undefined, currency = "INR"): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "Not checked yet";
  }
  return `${currency} ${value.toFixed(2)}`;
}

function renderWatches(watches: Watch[]): void {
  if (!watchesContainer) return;
  watchesContainer.innerHTML = "";

  if (watches.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No watches found for this email.";
    watchesContainer.appendChild(empty);
    return;
  }

  for (const watch of watches) {
    const item = document.createElement("article");
    item.className = watch.status === "notified" ? "watch-item is-notified" : "watch-item";

    const top = document.createElement("div");
    top.className = "watch-top";

    const title = document.createElement("h3");
    title.className = "watch-title";
    title.textContent = watch.title || "Untitled product";

    const status = watch.status || "watching";
    const badge = document.createElement("span");
    badge.className = `badge badge-${status}`;
    badge.textContent = status;

    top.append(title, badge);

    const urlLink = document.createElement("a");
    urlLink.className = "watch-url";
    urlLink.href = watch.product_url || "#";
    urlLink.target = "_blank";
    urlLink.rel = "noopener noreferrer";
    urlLink.textContent = watch.product_url || "No URL";

    const meta = document.createElement("div");
    meta.className = "watch-meta";

    const currency = watch.currency || "INR";
    const lastPrice = document.createElement("span");
    lastPrice.textContent = `Last price: ${formatPrice(watch.last_price, currency)}`;

    const targetPrice = document.createElement("span");
    targetPrice.textContent = `Target: ${formatPrice(watch.target_price, currency)}`;

    meta.append(lastPrice, targetPrice);
    item.append(top, urlLink, meta);

    if (watch.last_error) {
      const errorText = document.createElement("p");
      errorText.className = "watch-error";
      errorText.textContent = `Last error: ${watch.last_error}`;
      item.appendChild(errorText);
    }

    watchesContainer.appendChild(item);
  }
}

async function loadWatches(email: string): Promise<void> {
  if (!lookupSubmitBtn) return;
  lookupSubmitBtn.disabled = true;
  setFeedback(lookupFeedback, "Loading watches...");

  try {
    const watches = await getWatchesByEmail(email);
    setFeedback(lookupFeedback, "");
    renderWatches(watches);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load watches.";
    setFeedback(lookupFeedback, message, "error");
  } finally {
    lookupSubmitBtn.disabled = false;
  }
}

createForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!createForm || !createSubmitBtn) return;

  const formData = new FormData(createForm);
  const email = String(formData.get("email") ?? "").trim();
  const productUrl = String(formData.get("product_url") ?? "").trim();
  const rawTarget = String(formData.get("target_price") ?? "").trim();
  const targetPrice = Number(rawTarget);

  if (rawTarget === "" || !Number.isFinite(targetPrice) || targetPrice < MIN_PRICE) {
    setStepperExpanded(true);
    priceInput?.focus();
    setFeedback(createFeedback, "Please enter a target price of at least ₹1.", "error");
    return;
  }

  if (!email || !productUrl) {
    setFeedback(createFeedback, "Please enter a valid email and product URL.", "error");
    return;
  }

  createSubmitBtn.disabled = true;
  createSubmitBtn.classList.remove("btn-success");
  createSubmitBtn.classList.add("btn-loading");
  createSubmitBtn.textContent = "Saving...";
  setFeedback(createFeedback, "Saving watch...");

  try {
    await createWatch({
      email,
      product_url: productUrl,
      target_price: targetPrice,
    });
    setFeedback(createFeedback, "Watch created!", "success");
    createForm.reset();
    setStepperExpanded(false);

    createSubmitBtn.classList.remove("btn-loading");
    createSubmitBtn.classList.add("btn-success");
    createSubmitBtn.textContent = "Watching \u2713";
    window.setTimeout(() => {
      createSubmitBtn.classList.remove("btn-success");
      createSubmitBtn.textContent = "Start Watching";
    }, 1100);

    if (lookupEmailInput) {
      lookupEmailInput.value = email;
    }
    await loadWatches(email);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create watch.";
    setFeedback(createFeedback, message, "error");
    createSubmitBtn.classList.remove("btn-loading");
    createSubmitBtn.textContent = "Start Watching";
  } finally {
    createSubmitBtn.disabled = false;
  }
});

lookupForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = lookupEmailInput?.value.trim() ?? "";
  if (!email) return;
  await loadWatches(email);
});
