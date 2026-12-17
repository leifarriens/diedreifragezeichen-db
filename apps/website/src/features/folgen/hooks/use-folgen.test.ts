import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchAllFolgen } from "./use-folgen";

afterEach(() => vi.unstubAllGlobals());

describe("fetchAllFolgen", () => {
  it("returns items from every page rather than the response envelope", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ count: 2, items: [{ id: 1 }] }))
      .mockResolvedValueOnce(Response.json({ count: 2, items: [{ id: 2 }] }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchAllFolgen()).resolves.toEqual([{ id: 1 }, { id: 2 }]);
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/api/v0/folgen?offset=1");
  });

  it("rejects an incomplete page rather than looping forever", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ count: 1, items: [] })));
    await expect(fetchAllFolgen()).rejects.toThrow("Incomplete folgen response");
  });
});
