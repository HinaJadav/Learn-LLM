import { describe, expect, it } from "vitest";
import { buildToolReply, pickField } from "./tools.js";

const tools = [{ type: "function", function: { name: "getClinicInfo" } }];

function body(messages: object[], withTools = true): string {
  return JSON.stringify({
    model: "mock-model",
    messages,
    ...(withTools ? { tools } : {}),
  });
}

type Reply = {
  choices: Array<{
    message: {
      content: string | null;
      tool_calls?: Array<{ function: { name: string; arguments: string } }>;
    };
    finish_reason: string;
  }>;
};

describe("pickField", () => {
  it("maps question words to a field", () => {
    expect(pickField("what are the timings?")).toBe("timings");
    expect(pickField("where are you?")).toBe("address");
    expect(pickField("contact number please")).toBe("phone");
  });

  it("returns null when nothing matches", () => {
    expect(pickField("hello there")).toBeNull();
  });
});

describe("buildToolReply", () => {
  it("asks for the tool with arguments as a JSON string", () => {
    const result = buildToolReply(
      body([{ role: "user", content: "what are your hours?" }]),
    ) as Reply;

    const call = result.choices[0].message.tool_calls?.[0];

    expect(result.choices[0].finish_reason).toBe("tool_calls");
    expect(result.choices[0].message.content).toBeNull();
    expect(call?.function.name).toBe("getClinicInfo");
    expect(typeof call?.function.arguments).toBe("string");
    expect(JSON.parse(call?.function.arguments ?? "")).toEqual({
      field: "timings",
    });
  });

  it("answers for real once the tool result comes back", () => {
    const result = buildToolReply(
      body([
        { role: "user", content: "what are your hours?" },
        { role: "assistant", content: null },
        { role: "tool", tool_call_id: "call_1", content: "9am to 6pm" },
      ]),
    ) as Reply;

    expect(result.choices[0].finish_reason).toBe("stop");
    expect(result.choices[0].message.content).toContain("9am to 6pm");
  });

  it("stays out of the way when no tools are offered", () => {
    expect(buildToolReply(body([{ role: "user", content: "hours?" }], false))).toBeNull();
  });

  it("stays out of the way when the question needs no tool", () => {
    expect(buildToolReply(body([{ role: "user", content: "hi" }]))).toBeNull();
  });
});
