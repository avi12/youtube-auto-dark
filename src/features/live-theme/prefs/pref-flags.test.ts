import { describe, expect, it } from "vitest";

import { PrefFlag, readPrefFlag, writePrefFlag } from "@/features/live-theme/prefs/pref-flags";

describe("readPrefFlag", () => {
  it("reads YouTube's dark choice as f6 bit 0x400 and light as 0x80000", () => {
    const entries = new Map([["f6", "80400"]]);
    expect(
      readPrefFlag({
        entries,
        flag: PrefFlag.DARK_THEME
      })
    ).toBe(true);
    expect(
      readPrefFlag({
        entries,
        flag: PrefFlag.LIGHT_THEME
      })
    ).toBe(true);
  });

  it("ignores the recorded device theme bit 0x40000000", () => {
    expect(
      readPrefFlag({
        entries: new Map([["f6", "40000000"]]),
        flag: PrefFlag.DARK_THEME
      })
    ).toBe(false);
  });

  it("treats a malformed group as empty", () => {
    expect(
      readPrefFlag({
        entries: new Map([["f6", "zz"]]),
        flag: PrefFlag.DARK_THEME
      })
    ).toBe(false);
  });
});

describe("writePrefFlag", () => {
  const DEVICE_DARK = new Map([
    ["tz", "Asia.Jerusalem"],
    ["f6", "40000400"]
  ]);

  it("clears the device flag and keeps the group's other flags and every other entry", () => {
    expect(
      Object.fromEntries(
        writePrefFlag({
          entries: DEVICE_DARK,
          flag: PrefFlag.DEVICE_DARK_THEME,
          isSet: false
        })
      )
    ).toEqual({
      tz: "Asia.Jerusalem",
      f6: "400"
    });
  });

  it("drops a group left with no flag, as YouTube's server does, instead of writing 0", () => {
    const entries = writePrefFlag({
      entries: new Map([["f6", "40000000"]]),
      flag: PrefFlag.DEVICE_DARK_THEME,
      isSet: false
    });
    expect(entries.has("f6")).toBe(false);
  });

  it("sets a flag in a group that is absent, leaving the source untouched", () => {
    const source = new Map([["hl", "en"]]);
    const entries = writePrefFlag({
      entries: source,
      flag: PrefFlag.DEVICE_DARK_THEME,
      isSet: true
    });
    expect(entries.get("f6")).toBe("40000000");
    expect(source.has("f6")).toBe(false);
  });
});
