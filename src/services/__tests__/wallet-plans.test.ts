import { describe, expect, it } from "vitest";
import { CREDIT_PACKS, CREDIT_RATES, getCreditPackById } from "@/lib/plans";
import {
  formatYearMonthUtc,
  getMonthStartUtc,
  getNextMonthStartUtc,
} from "@/services/wallet.service";

describe("credit pack catalog", () => {
  it("resolves valid credit packs and rejects unknown pack IDs", () => {
    expect(getCreditPackById("pack_49")).toMatchObject({
      priceInr: 49,
      credits: 450,
    });
    expect(getCreditPackById("pack_249")).toMatchObject({
      priceInr: 249,
      credits: 2600,
    });
    expect(getCreditPackById("pack_999")).toMatchObject({
      priceInr: 999,
      credits: 11500,
    });
    expect(getCreditPackById("pack_99999")).toBeUndefined();
    expect(CREDIT_PACKS).toHaveLength(3);
    expect(CREDIT_RATES.pushRecipient).toBe(1);
    expect(CREDIT_RATES.emailRecipient).toBe(2);
    expect(CREDIT_RATES.pushAndEmailRecipient).toBe(3);
  });
});

describe("monthly UTC renewal helpers", () => {
  it("computes the 1st of the current and next UTC month", () => {
    const sample = new Date("2026-12-20T14:35:00.000Z");
    expect(getMonthStartUtc(sample).toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(getNextMonthStartUtc(sample).toISOString()).toBe("2027-01-01T00:00:00.000Z");
    expect(formatYearMonthUtc(sample)).toBe("2026-12");
  });
});
