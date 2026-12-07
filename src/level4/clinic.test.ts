import { describe, expect, it } from "vitest";
import { clinicTool, getClinicInfo } from "./clinic.js";
import { readToolCalls } from "./toolCalls.js";

describe("getClinicInfo", () => {
  it("returns the field the model asked for", () => {
    expect(getClinicInfo('{"field":"timings"}')).toContain("9am to 6pm");
    expect(getClinicInfo('{"field":"phone"}')).toContain("98250");
  });

  it("returns an error string when the arguments are not JSON", () => {
    expect(getClinicInfo('{"field":')).toMatch(/not valid JSON/);
  });

  it("returns an error string for a field it does not know", () => {
    expect(getClinicInfo('{"field":"doctors"}')).toMatch(/unknown field/);
  });

  it("offers exactly the three fields in its schema", () => {
    expect(clinicTool.function.parameters.properties.field.enum).toEqual([
      "timings",
      "address",
      "phone",
    ]);
  });
});

describe("readToolCalls", () => {
  const withCall = {
    choices: [
      {
        message: {
          content: null,
          tool_calls: [
            {
              id: "call_1",
              type: "function",
              function: {
                name: "getClinicInfo",
                arguments: '{"field":"timings"}',
              },
            },
          ],
        },
        finish_reason: "tool_calls",
      },
    ],
  };

  it("reads id, name and the raw arguments string", () => {
    expect(readToolCalls(withCall)).toEqual([
      {
        id: "call_1",
        name: "getClinicInfo",
        rawArguments: '{"field":"timings"}',
      },
    ]);
  });

  it("returns nothing for a normal answer", () => {
    const plain = { choices: [{ message: { content: "hi" } }] };
    expect(readToolCalls(plain)).toEqual([]);
  });

  it("skips malformed calls instead of throwing", () => {
    const broken = { choices: [{ message: { tool_calls: [{ id: 7 }] } }] };
    expect(readToolCalls(broken)).toEqual([]);
  });
});
