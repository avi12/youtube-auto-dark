import { readOppositeTheme } from "@/lib/theme/theme";
import { type ThemeBundle, themeBundleSchema } from "@/lib/theme/theme-bundle";

/** The extension's own IndexedDB, which needs no permission; one record per theme, keyed by the theme */
const DATABASE_NAME = "theme-bundles";
const DATABASE_VERSION = 1;
const STORE_NAME = "bundles";

function toPromise<Result>(request: IDBRequest<Result>) {
  return new Promise<Result>((resolve, reject) => {
    request.addEventListener("success", () => {
      resolve(request.result);
    });
    request.addEventListener("error", () => {
      reject(request.error ?? new Error(`${STORE_NAME} request failed`));
    });
  });
}

function openDatabase() {
  const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
  request.addEventListener("upgradeneeded", () => {
    request.result.createObjectStore(STORE_NAME);
  });
  return toPromise(request);
}

/** Runs `use` in a transaction of the store, closing the database after */
async function withStore<Result>(use: (store: IDBObjectStore) => Promise<Result>) {
  const database = await openDatabase();
  try {
    return await use(database.transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME));
  } finally {
    database.close();
  }
}

/** Records the latest bundle of its theme, replacing the one before */
export async function recordThemeBundle(bundle: ThemeBundle) {
  await withStore(async store => toPromise(store.put(bundle, bundle.theme)));
}

/** Records the bundle a page was served and returns the other theme's, if one of the same build was recorded */
export async function exchangeThemeBundle(servedBundle: ThemeBundle) {
  return withStore(async store => {
    const [otherRecord] = await Promise.all([
      toPromise(store.get(readOppositeTheme(servedBundle.theme))),
      toPromise(store.put(servedBundle, servedBundle.theme))
    ]);
    const other = themeBundleSchema.safeParse(otherRecord);
    const isSameBuild = other.success && other.data.build === servedBundle.build;
    return isSameBuild ? other.data : undefined;
  });
}
