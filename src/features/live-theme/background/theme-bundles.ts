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
 * Records the bundle a page was served and returns the other theme's, if one of the same build was recorded: the latest
 * page served in each theme replaces the previous record
 */
export async function exchangeThemeBundle(servedBundle: ThemeBundle) {
  const database = await openDatabase();
  try {
    const store = database.transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME);
    const [otherRecord] = await Promise.all([
      toPromise(store.get(readOppositeTheme(servedBundle.theme))),
      toPromise(store.put(servedBundle, servedBundle.theme))
    ]);
    const other = themeBundleSchema.safeParse(otherRecord);
    const isSameBuild = other.success && other.data.build === servedBundle.build;
    return isSameBuild ? other.data : undefined;
  } finally {
    database.close();
  }
}
