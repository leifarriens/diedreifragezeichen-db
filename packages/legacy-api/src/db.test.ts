import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { connect, MongoClient } = vi.hoisted(() => ({
  connect: vi.fn(),
  MongoClient: vi.fn(),
}));

vi.mock("mongodb", () => ({ MongoClient, ObjectId: vi.fn() }));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("MONGODB_URI", "mongodb://localhost/test");
  connect.mockReset();
  MongoClient.mockReset();
  MongoClient.mockImplementation(function () {
    return { connect };
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("legacy MongoDB connection", () => {
  it("does not connect or require configuration when the legacy API is imported", async () => {
    vi.stubEnv("MONGODB_URI", "");
    await import("./index");
    expect(MongoClient).not.toHaveBeenCalled();
    expect(connect).not.toHaveBeenCalled();
  });

  it("connects on demand and shares the connection", async () => {
    const client = {};
    connect.mockResolvedValue(client);
    const { getMongoClient } = await import("./db");

    const first = getMongoClient();
    const second = getMongoClient();
    expect(first).toBe(second);
    await expect(first).resolves.toBe(client);
    await expect(getMongoClient()).resolves.toBe(client);
    expect(MongoClient).toHaveBeenCalledOnce();
    expect(connect).toHaveBeenCalledOnce();
  });

  it("allows retry after a connection failure", async () => {
    const error = new Error("connection failed");
    const client = {};
    connect.mockRejectedValueOnce(error).mockResolvedValueOnce(client);
    const { getMongoClient } = await import("./db");

    await expect(getMongoClient()).rejects.toBe(error);
    await expect(getMongoClient()).resolves.toBe(client);
    expect(connect).toHaveBeenCalledTimes(2);
  });

  it("requires configuration only when a connection is requested", async () => {
    vi.stubEnv("MONGODB_URI", "");
    const { getMongoClient } = await import("./db");
    expect(() => getMongoClient()).toThrow("MONGODB_URI must be configured");
  });
});
