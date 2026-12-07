/** The data the model is not allowed to invent. */
const CLINIC = {
  timings: "Mon-Sat 9am to 6pm, closed Sunday",
  address: "2nd floor, Shivalik Complex, Ahmedabad",
  phone: "+91 98250 12345",
};

/** What we tell the model it may ask for. Sent with every request. */
export const clinicTool = {
  type: "function",
  function: {
    name: "getClinicInfo",
    description:
      "Look up the clinic's timings, address or phone number. Use this instead of guessing.",
    parameters: {
      type: "object",
      properties: {
        field: {
          type: "string",
          enum: ["timings", "address", "phone"],
          description: "Which detail to look up.",
        },
      },
      required: ["field"],
    },
  },
};

/**
 * Runs the tool. Takes the raw arguments STRING the model produced,
 * because the model writes that JSON itself and can get it wrong.
 * Errors are returned as text, not thrown: the model reads them and retries.
 */
export function getClinicInfo(rawArguments: string): string {
  let parsed: { field?: unknown };

  try {
    parsed = JSON.parse(rawArguments) as { field?: unknown };
  } catch {
    return `Error: arguments were not valid JSON: ${rawArguments}`;
  }

  const field = parsed.field;

  if (typeof field !== "string" || !(field in CLINIC)) {
    return `Error: unknown field "${String(field)}". Use timings, address or phone.`;
  }

  return CLINIC[field as keyof typeof CLINIC];
}
