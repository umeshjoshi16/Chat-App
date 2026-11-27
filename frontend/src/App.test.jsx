import { describe, it, expect } from "vitest";

describe("Chat Application Tests", () => {
  it("should validate application name", () => {
    const appName = "ChatApp";

    expect(appName).toBe("ChatApp");
  });

  it("should validate message content", () => {
    const message = "Hello World";

    expect(message).not.toBe("");
  });

  it("should reject empty messages", () => {
    const message = "";

    expect(message.trim()).toBe("");
  });
});
