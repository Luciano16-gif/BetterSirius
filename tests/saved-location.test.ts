import { afterEach, describe, expect, it } from "vitest";
import { readSavedLocation, tabStorage, writeSavedLocation } from "../src/ui/saved-location";

afterEach(() => {
  window.sessionStorage.clear();
});

describe("saved location", () => {
  it("round-trips the route, program, and period for the current tab", () => {
    const storage = tabStorage(window);
    writeSavedLocation(storage, {
      route: "period-grades",
      program: "Ingeniería Sintética",
      period: { code: "2099-1", academicYear: "2099-2100" },
    });

    expect(readSavedLocation(storage)).toEqual({
      route: "period-grades",
      program: "Ingeniería Sintética",
      period: { code: "2099-1", academicYear: "2099-2100" },
    });
  });

  it.each([
    "not json",
    JSON.stringify({ route: "registration" }),
    JSON.stringify(["home"]),
    JSON.stringify(null),
  ])("ignores an unrecognised saved value %#", (raw) => {
    window.sessionStorage.setItem("better-sirius:location", raw);

    expect(readSavedLocation(window.sessionStorage)).toBeUndefined();
  });

  it("drops malformed program and period details but keeps the route", () => {
    window.sessionStorage.setItem("better-sirius:location", JSON.stringify({
      route: "historical-grades",
      program: 42,
      period: { code: "2099-1" },
    }));

    expect(readSavedLocation(window.sessionStorage)).toEqual({ route: "historical-grades" });
  });

  it("works without storage", () => {
    writeSavedLocation(undefined, { route: "home" });

    expect(readSavedLocation(undefined)).toBeUndefined();
  });
});
