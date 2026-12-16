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

/**
 * Records `bundle` as the latest of its theme and returns the other theme's, if one of the same build was recorded: a
 * page's served bundle and one it fetched are recorded alike
 */
export async function exchangeThemeBundle(bundle: ThemeBundle) {
  const database = await openDatabase();
  try {
    const store = database.transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME);
    const [otherRecord] = await Promise.all([
      toPromise(store.get(readOppositeTheme(bundle.theme))),
      toPromise(store.put(bundle, bundle.theme))
    ]);
    const other = themeBundleSchema.safeParse(otherRecord);
    const isSameBuild = other.success && other.data.build === bundle.build;
    return isSameBuild ? other.data : undefined;
  } finally {
    database.close();
  }
}
