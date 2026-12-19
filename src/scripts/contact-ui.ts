/**
 * Brief builder UI. Demo mode never sends or stores anything.
 * Live mode POSTs JSON to the configured endpoint and reports "sent" only on a 2xx response.
 */
import {
  buildBriefText,
  briefFileName,
  briefPayload,
  validateBrief,
  type BriefErrors,
  type BriefField,
  type BriefInput,
  type BriefLabels,
} from './brief';

interface ClientData {
  lang: string;
  mode: 'demo' | 'live';
  endpoint: string;
  serviceIds: string[];
  errors: Record<string, string>;
  brief: BriefLabels & { fileName: string };
  methods: Record<string, string>;
  placeholders: Record<string, string>;
  services: Record<string, string>;
  ui: Record<'copied' | 'copyFailed' | 'sending' | 'sent' | 'sendFailed' | 'submit', string>;
}

const FIELDS: BriefField[] = ['name', 'method', 'contact', 'service', 'description', 'budget', 'deadline'];
const SEND_TIMEOUT_MS = 15000;

function readData(): ClientData | null {
  const el = document.getElementById('brief-data');
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as ClientData;
  } catch {
    return null;
  }
}

function init(): void {
  const data = readData();
  const form = document.querySelector<HTMLFormElement>('[data-brief-form]');
  const formWrap = document.querySelector<HTMLElement>('[data-brief-form-wrap]');
  const result = document.querySelector<HTMLElement>('[data-brief-result]');
  const preview = document.querySelector<HTMLElement>('[data-brief-preview]');
  const status = document.querySelector<HTMLElement>('[data-brief-status]');
  const summaryError = document.querySelector<HTMLElement>('[data-brief-errors]');
  const submitBtn = document.querySelector<HTMLButtonElement>('[data-brief-submit]');
  const submitLabel = document.querySelector<HTMLElement>('[data-submit-label]');
  const resultTitle = document.querySelector<HTMLElement>('[data-brief-title]');
  const demoNote = document.querySelector<HTMLElement>('[data-brief-demo]');
  if (!data || !form || !formWrap || !result || !preview || !status || !summaryError || !submitBtn) return;
  // The button ships disabled so the form can never submit without this script (no data in the URL).
  submitBtn.disabled = false;

  const control = (name: string) =>
    form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
  const methodEl = control('method') as HTMLSelectElement | null;
  const contactEl = control('contact') as HTMLInputElement | null;

  let attempted = false;
  let currentText = '';
  let currentDate = new Date();

  const read = (): BriefInput => ({
    name: control('name')?.value ?? '',
    method: control('method')?.value ?? '',
    contact: control('contact')?.value ?? '',
    service: control('service')?.value ?? '',
    description: control('description')?.value ?? '',
    budget: control('budget')?.value ?? '',
    deadline: control('deadline')?.value ?? '',
  });

  const setStatus = (text: string, tone: 'ok' | 'error' = 'ok') => {
    status.textContent = text;
    status.dataset.tone = tone;
  };

  const showErrors = (errors: BriefErrors, onlyField?: BriefField) => {
    for (const field of FIELDS) {
      if (onlyField && field !== onlyField) continue;
      const el = control(field);
      const msgEl = form.querySelector<HTMLElement>(`[data-error-for="${field}"]`);
      const code = errors[field];
      if (code) {
        el?.setAttribute('aria-invalid', 'true');
        if (msgEl) msgEl.textContent = data.errors[code] ?? '';
      } else {
        el?.removeAttribute('aria-invalid');
        if (msgEl) msgEl.textContent = '';
      }
    }
  };

  /* Contact field adapts to the chosen method. */
  const syncContactField = () => {
    if (!methodEl || !contactEl) return;
    const m = methodEl.value;
    contactEl.placeholder = data.placeholders[m] ?? '';
    const type = m === 'email' ? 'email' : m === 'phone' || m === 'whatsapp' ? 'tel' : 'text';
    contactEl.type = type;
    contactEl.inputMode = type === 'email' ? 'email' : type === 'tel' ? 'tel' : 'text';
    contactEl.autocomplete = type === 'email' ? 'email' : type === 'tel' ? 'tel' : 'off';
  };
  methodEl?.addEventListener('change', () => {
    syncContactField();
    if (attempted) showErrors(validateBrief(read(), data.serviceIds), 'contact');
  });
  syncContactField();

  /* Live re-validation after the first submit attempt. */
  form.addEventListener('input', (e) => {
    if (!attempted) return;
    const name = (e.target as HTMLInputElement).name as BriefField;
    if (FIELDS.includes(name)) showErrors(validateBrief(read(), data.serviceIds), name);
  });
  form.addEventListener('change', (e) => {
    const name = (e.target as HTMLInputElement).name as BriefField;
    if (attempted && FIELDS.includes(name)) showErrors(validateBrief(read(), data.serviceIds), name);
  });

  const showResult = () => {
    preview.textContent = currentText;
    formWrap.hidden = true;
    result.hidden = false;
    resultTitle?.focus();
  };

  const showForm = () => {
    result.hidden = true;
    formWrap.hidden = false;
    setStatus('');
    control('name')?.focus();
  };

  const setSending = (sending: boolean) => {
    submitBtn.disabled = sending;
    submitBtn.setAttribute('aria-busy', String(sending));
    if (submitLabel) submitLabel.textContent = sending ? data.ui.sending : data.ui.submit;
  };

  const send = async (input: BriefInput): Promise<boolean> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
    try {
      const payload = { ...briefPayload(input, data.lang), _gotcha: control('website')?.value ?? '' };
      const res = await fetch(data.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      window.clearTimeout(timer);
    }
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    attempted = true;
    const input = read();
    const errors = validateBrief(input, data.serviceIds);
    showErrors(errors);
    const firstInvalid = FIELDS.find((f) => errors[f]);
    if (firstInvalid) {
      summaryError.textContent = data.errors.summary ?? '';
      control(firstInvalid)?.focus();
      return;
    }
    summaryError.textContent = '';

    currentDate = new Date();
    currentText = buildBriefText(input, {
      labels: data.brief,
      methodLabel: data.methods[input.method] ?? input.method,
      serviceLabel: data.services[input.service] ?? input.service,
      date: currentDate,
    });

    if (data.mode === 'live' && data.endpoint) {
      setSending(true);
      const ok = await send(input);
      setSending(false);
      showResult();
      if (demoNote) demoNote.hidden = true;
      setStatus(ok ? data.ui.sent : data.ui.sendFailed, ok ? 'ok' : 'error');
      return;
    }

    // Demo: nothing leaves the browser.
    showResult();
  });

  /* Copy */
  const copyBrief = async () => {
    if (!currentText) return;
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(currentText);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) ok = legacyCopy(preview);
    setStatus(ok ? data.ui.copied : data.ui.copyFailed, ok ? 'ok' : 'error');
  };
  document.querySelector('[data-brief-copy]')?.addEventListener('click', copyBrief);
  // Sending to Telegram: the brief is copied first, so it only needs to be pasted into the chat.
  document.querySelector('[data-brief-telegram]')?.addEventListener('click', () => void copyBrief());

  /* Download .txt (UTF-8 with BOM so Windows Notepad shows Cyrillic and Uzbek letters correctly) */
  document.querySelector('[data-brief-download]')?.addEventListener('click', () => {
    if (!currentText) return;
    const blob = new Blob(['\uFEFF' + currentText.replace(/\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = briefFileName(data.brief.fileName, currentDate);
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  });

  document.querySelector('[data-brief-edit]')?.addEventListener('click', showForm);

  document.querySelector('[data-brief-reset]')?.addEventListener('click', () => {
    form.reset();
    attempted = false;
    currentText = '';
    preview.textContent = '';
    showErrors({});
    summaryError.textContent = '';
    syncContactField();
    showForm();
  });

  /* A service CTA elsewhere on the page selected a service while the result is open: go back to the form. */
  control('service')?.addEventListener('change', () => {
    if (!result.hidden) {
      result.hidden = true;
      formWrap.hidden = false;
      setStatus('');
    }
  });
}

function legacyCopy(node: HTMLElement): boolean {
  try {
    const range = document.createRange();
    range.selectNodeContents(node);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    const ok = document.execCommand('copy');
    sel?.removeAllRanges();
    return ok;
  } catch {
    return false;
  }
}

init();
