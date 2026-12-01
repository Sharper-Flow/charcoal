export class Refusal extends Error {
  constructor(public reason: string, message: string, public details: Record<string, unknown> = {}) {
    super(message);
  }
}
