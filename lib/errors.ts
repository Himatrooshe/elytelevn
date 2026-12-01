import { z } from "zod";

// Errors whose message is safe and useful to show to the admin.
export class UserError extends Error {}

export function message(error: unknown) {
  if (error instanceof z.ZodError) return error.issues[0].message;
  if (error instanceof UserError) return error.message;
  console.error(error);
  return "Something went wrong. Please try again.";
}
