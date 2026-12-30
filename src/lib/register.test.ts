import { describe, expect, it } from "vitest";
import { readRegister } from "./register";

describe("Wiki register links", () => {
  it("opens Jail by name, code, or lift gossip", () => {
    for (const query of ["jAiL", "F06", "soup+is+criminal"]) {
      const { items } = readRegister("?version=0.1&q=" + query);
      expect(items.map((item) => item.id)).toEqual(["F06"]);
    }
  });

  it("restores a filtered, sorted all-items link after reload", () => {
    const link = "?q=alone&slot=rider&trait=vip&version=0.1&sort=name&view=all";
    const result = readRegister(link);
    expect(result.items.map((item) => item.id)).toEqual(["F14"]);
    expect(result.search).toBe(link);
    expect(readRegister(result.search)).toMatchObject({ showAll: true, sort: "name", trait: "vip" });
    expect(readRegister("?slot=floor&trait=vip").items).toEqual([]);
  });

  it("pages through floors and drops stale or invalid parameters", () => {
    const result = readRegister("?slot=floor&page=99&sort=unknown&version=0.1");
    expect(result.search).toBe("?slot=floor&version=0.1&page=2");
    expect(result.items[0].id).toBe("F09");
    expect(readRegister("?page=2&view=all").search).toBe("?view=all");
    expect(readRegister("?page=-1&trait=none&version=missing").search).toBe("");
  });

  it("orders paid luggage by price before slicing the list", () => {
    const sorted = (sort: string) => readRegister("?slot=luggage&version=0.1&sort=" + sort)
      .items.map((item) => item.name);
    expect(sorted("price-desc")).toEqual(["Cat Basket", "Egg"]);
    expect(sorted("price-asc")).toEqual(["Egg", "Cat Basket"]);
    expect(sorted("name")).toEqual(["Cat Basket", "Egg"]);
  });
});
