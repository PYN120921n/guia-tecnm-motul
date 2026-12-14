import { describe, expect, it } from "vitest";
import { uuid5 } from "./uuid5";

describe("uuid5", () => {
  it("coincide con el vector de referencia de RFC 4122 / Python", () => {
    // uuid.uuid5(uuid.NAMESPACE_DNS, "python.org")
    expect(uuid5("python.org", "6ba7b810-9dad-11d1-80b4-00c04fd430c8")).toBe("886313e1-3b8a-5372-9b90-0c9aee199e5d");
  });

  it("es determinista y tiene versión 5 y variante RFC", () => {
    expect(uuid5("nodo:1")).toBe(uuid5("nodo:1"));
    expect(uuid5("nodo:1")).not.toBe(uuid5("nodo:2"));
    expect(uuid5("x")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
