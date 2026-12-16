import { z } from "@/lib/zod";

/** The PREF cookie bits YouTube's app reads to pick a theme (`getFlag` in its base module) */
export enum PrefFlag {
  DARK_THEME = 165,
  LIGHT_THEME = 174,
  /** What `ytd-app.onDeviceThemeChanged` records: the device showed dark. With neither choice above set, the server renders the theme it names */
  DEVICE_DARK_THEME = 185
}

/** A flag group's PREF key, `f1`, `f2`, ... */
type FlagGroupKey = `f${number}`;
/** Parsed PREF entries; flag groups sit beside other keys such as `hl` */
export type PrefEntries = ReadonlyMap<string, string>;

const FLAGS_PER_GROUP = 31;
const HEX_RADIX = 16;
/** A flag group: hex digits, read as a number, and 0 - no flag set - when absent or malformed */
const flagGroupSchema = z
  .string()
  .regex(/^[\dA-Fa-f]+$/)
  .transform(hex => Number.parseInt(hex, HEX_RADIX))
  .catch(0);

/** Each `fN` entry holds 31 flags as hex, flag `n` at bit `n % 31` of group `floor(n / 31) + 1` */
function locateFlag(flag: PrefFlag) {
  const groupKey: FlagGroupKey = `f${Math.floor(flag / FLAGS_PER_GROUP) + 1}`;
  return {
    groupKey,
    bit: 1 << (flag % FLAGS_PER_GROUP)
  };
}

export function readPrefFlag({ entries, flag }: { entries: PrefEntries; flag: PrefFlag }) {
  const { groupKey, bit } = locateFlag(flag);
  return (flagGroupSchema.parse(entries.get(groupKey)) & bit) !== 0;
}

/**
 * A copy of `entries` with `flag` set to `isSet`, in the form YouTube's server keeps: a group with no flag left is
 * dropped, not written as `0`. A value in any other form is one the server rewrites, answering with a `Set-Cookie`
 */
export function writePrefFlag({ entries, flag, isSet }: { entries: PrefEntries; flag: PrefFlag; isSet: boolean }) {
  const { groupKey, bit } = locateFlag(flag);
  const group = flagGroupSchema.parse(entries.get(groupKey));
  const nextGroup = isSet ? group | bit : group & ~bit;
  const nextEntries = new Map(entries);
  if (nextGroup === 0) {
    nextEntries.delete(groupKey);
  } else {
    nextEntries.set(groupKey, nextGroup.toString(HEX_RADIX));
  }

  return nextEntries;
}
