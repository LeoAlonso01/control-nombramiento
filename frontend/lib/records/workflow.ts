export const EXPEDIENTE_STATES = [
  "pendiente",
  "procesando",
  "revision_manual",
  "confirmado",
  "error",
  "rechazado",
] as const;

export type ExpedienteState = (typeof EXPEDIENTE_STATES)[number];

const ALLOWED_TRANSITIONS: Record<ExpedienteState, readonly ExpedienteState[]> = {
  pendiente: ["procesando", "confirmado"],
  procesando: ["revision_manual", "error"],
  revision_manual: ["confirmado", "rechazado"],
  confirmado: [],
  error: ["procesando"],
  rechazado: [],
};

export function isExpedienteState(value: unknown): value is ExpedienteState {
  return typeof value === "string" && Object.hasOwn(ALLOWED_TRANSITIONS, value);
}

/** Contrato puro de transiciones; debe validarse en servidor antes de persistir. */
export function canTransitionExpediente(
  from: unknown,
  to: ExpedienteState,
): boolean {
  return isExpedienteState(from) && ALLOWED_TRANSITIONS[from].includes(to);
}
