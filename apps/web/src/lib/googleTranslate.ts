declare global {
  interface Window {
    __nagpur360GoogleTranslateInit?: () => void;
    google?: typeof google & {
      translate?: {
        TranslateElement: {
          new (
            options: {
              pageLanguage: string;
              includedLanguages?: string;
              autoDisplay?: boolean;
              layout?: number;
            },
            elementId: string
          ): unknown;
          InlineLayout?: { SIMPLE: number; HORIZONTAL: number; VERTICAL: number };
        };
      };
    };
  }
}

const SCRIPT_ID = 'nagpur360-google-translate-script';
const CONTAINER_ID = 'google_translate_element';
const STORAGE_KEY = 'nagpur360_gt_lang';

let domGuardInstalled = false;
let lastIncludedKey = '';
let pendingCodes: string[] = [];
let scriptLoaded = false;
let scriptFailed = false;
const readyListeners = new Set<(ready: boolean) => void>();

/**
 * Google Translate mutates text nodes inside React-managed DOM by wrapping them in <font> elements.
 * Guard removeChild/insertBefore so SPA navigation while translated never throws NotFoundError.
 */
export function installGoogleTranslateDomGuard(): void {
  if (domGuardInstalled || typeof Node === 'undefined') return;
  domGuardInstalled = true;

  const origRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(child: T): T {
    if (child && child.parentNode !== this) {
      return child;
    }
    return origRemoveChild.call(this, child) as T;
  };

  const origInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(newNode: T, referenceNode: Node | null): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      return newNode;
    }
    return origInsertBefore.call(this, newNode, referenceNode) as T;
  };
}

export function getActiveGoogleLang(): string {
  try {
    const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
    if (match) {
      const decoded = decodeURIComponent(match[1]);
      const parts = decoded.split('/').filter(Boolean);
      const target = parts[parts.length - 1];
      if (target) return target;
    }
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved || 'en';
  } catch {
    return 'en';
  }
}

export function setGoogleLangCookie(code: string): void {
  const clean = (code || 'en').trim();
  const host = window.location.hostname;
  const hostParts = host.split('.');
  const domains: Array<string | null> = [null];
  if (host && host !== 'localhost' && !/^\d+(\.\d+){3}$/.test(host)) {
    domains.push(host, `.${host}`);
    if (hostParts.length > 2) {
      domains.push(`.${hostParts.slice(-2).join('.')}`);
    }
  }

  if (clean === 'en') {
    const expire = 'expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax';
    for (const d of domains) {
      document.cookie = d ? `googtrans=; ${expire}; domain=${d}` : `googtrans=; ${expire}`;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage restrictions
    }
    return;
  }

  const value = `/en/${clean}`;
  const attrs = 'path=/; max-age=31536000; SameSite=Lax';
  for (const d of domains) {
    document.cookie = d ? `googtrans=${value}; ${attrs}; domain=${d}` : `googtrans=${value}; ${attrs}`;
  }
  try {
    localStorage.setItem(STORAGE_KEY, clean);
  } catch {
    // ignore storage restrictions
  }
}

function mountWidget(codes: string[]): void {
  const host = document.getElementById(CONTAINER_ID);
  const TranslateElement = window.google?.translate?.TranslateElement;
  if (!host || !TranslateElement) return;

  const unique = Array.from(new Set(['en', ...codes.map((c) => c.trim()).filter(Boolean)]));
  const key = unique.join(',');
  if (key === lastIncludedKey && host.querySelector('.goog-te-combo')) {
    readyListeners.forEach((fn) => fn(true));
    return;
  }

  lastIncludedKey = key;
  host.innerHTML = '';
  new TranslateElement(
    {
      pageLanguage: 'en',
      includedLanguages: key,
      autoDisplay: false,
    },
    CONTAINER_ID
  );
  readyListeners.forEach((fn) => fn(true));

  // If a non-English language is already active (cookie), re-apply it once the combo renders
  const current = getActiveGoogleLang();
  if (current !== 'en' && unique.includes(current)) {
    triggerCombo(current, 0);
  }
}

function triggerCombo(code: string, attempt: number): boolean {
  const combo = document.querySelector<HTMLSelectElement>(`#${CONTAINER_ID} select.goog-te-combo`);
  if (!combo) {
    if (attempt < 25) {
      window.setTimeout(() => triggerCombo(code, attempt + 1), 200);
    }
    return false;
  }
  const hasOption = Array.from(combo.options).some((opt) => opt.value === code);
  if (!hasOption && code !== 'en') {
    return false;
  }
  combo.value = code === 'en' ? '' : code;
  combo.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

export function initGoogleTranslateWidget(codes: string[], onReadyChange?: (ready: boolean) => void): () => void {
  pendingCodes = codes;
  if (onReadyChange) {
    readyListeners.add(onReadyChange);
    if (scriptLoaded && window.google?.translate?.TranslateElement) {
      onReadyChange(true);
    } else if (scriptFailed) {
      onReadyChange(false);
    }
  }

  if (window.google?.translate?.TranslateElement) {
    scriptLoaded = true;
    mountWidget(codes);
  } else {
    window.__nagpur360GoogleTranslateInit = () => {
      scriptLoaded = true;
      scriptFailed = false;
      mountWidget(pendingCodes);
    };

    if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.src = 'https://translate.google.com/translate_a/element.js?cb=__nagpur360GoogleTranslateInit';
      script.async = true;
      script.onerror = () => {
        scriptFailed = true;
        readyListeners.forEach((fn) => fn(false));
      };
      document.head.appendChild(script);
    }
  }

  return () => {
    if (onReadyChange) readyListeners.delete(onReadyChange);
  };
}

export function applyGoogleTranslateLanguage(code: string): void {
  const target = (code || 'en').trim();
  const prev = getActiveGoogleLang();
  const isDomTranslated =
    document.documentElement.classList.contains('translated-ltr') ||
    document.documentElement.classList.contains('translated-rtl');

  setGoogleLangCookie(target);
  document.documentElement.lang = target;

  if (target === 'en') {
    if (isDomTranslated || prev !== 'en') {
      // Reload restores clean, unwrapped React text nodes with zero stale Google Translate <font> tags
      window.location.reload();
    }
    return;
  }

  const applied = triggerCombo(target, 0);
  if (!applied && scriptLoaded) {
    // Fallback if combo list was updated without an immediate matching option
    window.location.reload();
  }
}
