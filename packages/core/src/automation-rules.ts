/** Avisos que só fazem sentido antes do compromisso (o `follow_up` é o único que sai depois). */
const PREPARATORY_TRIGGERS = new Set([
  'appointment_confirmation',
  'appointment_reminder',
  'same_day_reminder',
  'trial_reminder',
  'day_before_guidance',
]);

const INACTIVE_STATUSES = new Set(['cancelled', 'no_show']);

export type AutomationTargetInput = {
  triggerType: string;
  offsetMinutes: number;
  /** Status pedido em `payload.status` da regra, quando houver. */
  ruleStatus?: string;
  targetStatus: string;
  /** Início do atendimento ou data do evento. */
  startsAt: string;
  now: number;
};

/**
 * Diz se a regra ainda deve falar com a cliente sobre este atendimento ou evento:
 * - com `payload.status`, vale só esse status; sem ele, cancelados e faltas ficam de fora;
 * - lembrete marcado para antes do início (offset negativo) e confirmação não saem depois que ele passou.
 */
export function shouldNotifyTarget(input: AutomationTargetInput) {
  if (input.ruleStatus ? input.targetStatus !== input.ruleStatus : INACTIVE_STATUSES.has(input.targetStatus)) {
    return false;
  }

  const isBeforeStart =
    PREPARATORY_TRIGGERS.has(input.triggerType) &&
    (input.triggerType === 'appointment_confirmation' || input.offsetMinutes < 0);

  return !isBeforeStart || new Date(input.startsAt).getTime() > input.now;
}
