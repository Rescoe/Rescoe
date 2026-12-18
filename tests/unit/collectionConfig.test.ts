import { it, expect } from "vitest";
import { configSlot, creationStep } from "@/lib/collectionConfig";
it("isole la préparation par nom exact et par créateur", () => {
  const a = "0x" + "01".repeat(20),
    b = "0x" + "02".repeat(20);
  expect(configSlot(a, "TEST")).not.toBe(configSlot(b, "TEST"));
  expect(configSlot(a, "TEST")).not.toBe(configSlot(a, "Test"));
});
it("reprend sans nouvelle préparation payante quand le plafond correspond", () => {
  expect(creationStep(null, 10)).toBe(1);
  expect(creationStep({ count: 10n, shared: false }, 10)).toBe(2);
});
it("préserve les collaborateurs et les plafonds existants", () => {
  expect(() => creationStep({ count: 10n, shared: true }, 10)).toThrow(/collaborateurs/);
  expect(() => creationStep({ count: 10n, shared: false }, 1)).toThrow(/10 éditions/);
});
