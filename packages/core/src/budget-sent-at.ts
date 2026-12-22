import type { Budget } from '@aura/types';

/** O envio é registrado uma vez: responder ou salvar de novo não muda a data. Voltar a rascunho a descarta. */
export function resolveBudgetSentAt(status: Budget['status'], current: string | null, now: string) {
  if (status === 'draft') {
    return null;
  }

  return current ?? (status === 'sent' ? now : null);
}
