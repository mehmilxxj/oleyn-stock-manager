import { describe, expect, it } from "vitest";

import { formatMoney } from "@/lib/format";
import { navForRole } from "@/lib/nav";

describe("money", () => {
  it("shows amounts in BDT with the ৳ sign", () => {
    expect(formatMoney(125000, "en")).toBe("৳1,25,000");
    expect(formatMoney(125000, "bn")).toBe("৳১,২৫,০০০");
  });
});

describe("navigation by role", () => {
  it("gives the owner all eight app pages", () => {
    expect(navForRole("owner").map((item) => item.to)).toEqual([
      "/dashboard", "/products", "/purchases", "/sales",
      "/customers", "/stock-history", "/analytics", "/settings",
    ]);
  });

  it("hides purchases and analytics from a salesperson", () => {
    const paths = navForRole("salesperson").map((item) => item.to);
    expect(paths).not.toContain("/purchases");
    expect(paths).not.toContain("/analytics");
    expect(paths).toContain("/sales");
  });
});
