import { describe, expect, it } from "vitest";
import { normalizeRoomCode, ROOM_CODE_RE } from "../../shared/codes";

describe("normalizeRoomCode", () => {
  it("aceita código completo, com ou sem separador e em minúsculas", () => {
    expect(normalizeRoomCode("F4-ABCD")).toBe("F4-ABCD");
    expect(normalizeRoomCode("f4abcd")).toBe("F4-ABCD");
    expect(normalizeRoomCode(" f4 abcd ")).toBe("F4-ABCD");
  });

  it("aceita só o sufixo, inclusive quando ele começa com F4", () => {
    expect(normalizeRoomCode("ABCD")).toBe("F4-ABCD");
    const code = normalizeRoomCode("F4AB");
    expect(code).toBe("F4-F4AB");
    expect(ROOM_CODE_RE.test(code)).toBe(true);
    expect(normalizeRoomCode("F4-F4AB")).toBe("F4-F4AB");
  });
});
