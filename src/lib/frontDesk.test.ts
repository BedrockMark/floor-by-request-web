import { describe, expect, it } from "vitest";
import { lookupCode } from "./frontDesk";

describe("Front Desk preview", () => {
  it("accepts a pasted code or a direct link with whitespace and lower case", () => {
    const preview = lookupCode(" f06\n");
    expect(preview.code).toBe("F06");
    expect(preview.item?.name).toBe("Jail");
  });

  it("distinguishes cleared and unfinished input from an unknown code", () => {
    expect(lookupCode("  ").status).toBe("empty");
    expect(lookupCode("F0").status).toBe("partial");
    expect(lookupCode("F99").status).toBe("unknown");
    expect(lookupCode("F06").status).toBe("match");
    expect(lookupCode("F-06").item).toBeUndefined();
  });
});
