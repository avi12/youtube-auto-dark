import { type PrefEntries } from "@/features/live-theme/prefs/pref-flags";

const PREF_COOKIE_PREFIX = "PREF=";
const COOKIE_SEPARATOR = "; ";
const ENTRY_SEPARATOR = "&";
const KEY_VALUE_SEPARATOR = "=";
/** An upper bound on the scoped cookie's life, should the page close before it is removed */
const PATH_PREF_LIFETIME_SECONDS = 60;

/** YouTube's PREF `parse`: the whole value is URI-decoded, then split into `key=value` pairs, empty values skipped */
export function parsePrefValue(value: string) {
  const entries = new Map<string, string>();
  for (const pair of decodeURIComponent(value).split(ENTRY_SEPARATOR)) {
    const [key, entryValue] = pair.split(KEY_VALUE_SEPARATOR);
    if (key && entryValue) {
      entries.set(key, entryValue);
    }
  }
  return entries;
}

/** The PREF cookie as the page sees it, unparsed */
export function readPrefCookie() {
  const prefCookie = document.cookie.split(COOKIE_SEPARATOR).find(cookie => cookie.startsWith(PREF_COOKIE_PREFIX));
  return prefCookie?.slice(PREF_COOKIE_PREFIX.length) ?? "";
}

export function readPrefEntries() {
  return parsePrefValue(readPrefCookie());
}

/**
 * Runs `request` with a PREF cookie of `entries` scoped to `path`, then removes it. A cookie of a longer path is sent
 * before the site's own, and the server reads the first PREF it gets; no other path ever sees this one. The request
 * resolves once the response's headers are in, so the cookie lasts no longer than that
 */
export async function withPathPref<Result>({
  entries,
  path,
  request
}: {
  entries: PrefEntries;
  path: string;
  request: () => Promise<Result>;
}) {
  const value = [...entries].map(entry => entry.join(KEY_VALUE_SEPARATOR)).join(ENTRY_SEPARATOR);
  const scope = `path=${path}; secure`;
  document.cookie = `${PREF_COOKIE_PREFIX}${value}; ${scope}; max-age=${PATH_PREF_LIFETIME_SECONDS}`;
  try {
    return await request();
  } finally {
    document.cookie = `${PREF_COOKIE_PREFIX}; ${scope}; max-age=0`;
  }
}
