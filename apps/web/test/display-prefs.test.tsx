import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReducedMotion, useReducedTransparency } from "../components/DisplayPrefs";
import { PRE_PAINT_SCRIPT } from "../lib/display-prefs";

type Listener = () => void;
let osFlags: Record<string, boolean>;
let listeners: Listener[];

beforeEach(() => {
  osFlags = {};
  listeners = [];
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-transparency");
  document.documentElement.removeAttribute("data-motion");
  window.matchMedia = vi.fn((q: string) => ({
    get matches() {
      return osFlags[q] ?? false;
    },
    media: q,
    addEventListener: (_: string, l: Listener) => listeners.push(l),
    removeEventListener: (_: string, l: Listener) => {
      listeners = listeners.filter((x) => x !== l);
    },
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => vi.restoreAllMocks());

const html = () => document.documentElement;

describe.each([
  [
    "transparency",
    useReducedTransparency,
    "(prefers-reduced-transparency: reduce)",
    "bsn_reduce_transparency",
    "data-transparency",
  ],
  [
    "motion",
    useReducedMotion,
    "(prefers-reduced-motion: reduce)",
    "bsn_reduce_motion",
    "data-motion",
  ],
] as const)("reduce %s", (_name, useHook, query, key, attr) => {
  it("is off by default", () => {
    const { result } = renderHook(() => useHook());
    expect(result.current.reduced).toBe(false);
    expect(html().hasAttribute(attr)).toBe(false);
  });

  it("OS flag switches <html>", () => {
    osFlags[query] = true;
    const { result } = renderHook(() => useHook());
    expect(result.current.reduced).toBe(true);
    expect(html().getAttribute(attr)).toBe("reduced");
  });

  it("OS flag changes at runtime are followed", () => {
    const { result } = renderHook(() => useHook());
    act(() => {
      osFlags[query] = true;
      listeners.forEach((l) => l());
    });
    expect(result.current.reduced).toBe(true);
    expect(html().getAttribute(attr)).toBe("reduced");
  });

  it("user setting switches <html>, persists, and survives a reload", () => {
    const first = renderHook(() => useHook());
    act(() => first.result.current.setUser(true));
    expect(html().getAttribute(attr)).toBe("reduced");
    expect(window.localStorage.getItem(key)).toBe("1");
    first.unmount();
    html().removeAttribute(attr);
    const second = renderHook(() => useHook());
    expect(second.result.current.reduced).toBe(true);
    expect(html().getAttribute(attr)).toBe("reduced");
    act(() => second.result.current.setUser(false));
    expect(html().hasAttribute(attr)).toBe(false);
    expect(window.localStorage.getItem(key)).toBeNull();
  });

  it("pre-paint script applies the stored setting and the OS flag before React", () => {
    window.localStorage.setItem(key, "1");
    new Function(PRE_PAINT_SCRIPT)();
    expect(html().getAttribute(attr)).toBe("reduced");
    html().removeAttribute(attr);
    window.localStorage.clear();
    osFlags[query] = true;
    new Function(PRE_PAINT_SCRIPT)();
    expect(html().getAttribute(attr)).toBe("reduced");
  });
});
