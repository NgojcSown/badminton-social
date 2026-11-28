import { describe, expect, it, vi } from "vitest";
import { deleteAccount } from "./safety";

describe("deleteAccount", () => {
  it("refuses without the exact confirmation word and makes no calls", async () => {
    const invoke = vi.fn();
    const client = { functions: { invoke }, auth: { signOut: vi.fn() } };
    expect(await deleteAccount(client as never, "delete")).toBe(false);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("invokes the function and signs out locally on success", async () => {
    const invoke = vi.fn().mockResolvedValue({ error: null });
    const signOut = vi.fn();
    const client = { functions: { invoke }, auth: { signOut } };
    expect(await deleteAccount(client as never, "DELETE")).toBe(true);
    expect(invoke).toHaveBeenCalledWith("delete-account", { body: { confirm: "DELETE" } });
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("keeps the session when the function fails", async () => {
    const signOut = vi.fn();
    const client = {
      functions: { invoke: vi.fn().mockResolvedValue({ error: new Error("x") }) },
      auth: { signOut },
    };
    expect(await deleteAccount(client as never, "DELETE")).toBe(false);
    expect(signOut).not.toHaveBeenCalled();
  });
});
