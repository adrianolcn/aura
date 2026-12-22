import type { Appointment, Budget, Contract } from '@aura/types';

/** Compromisso que ainda vai acontecer: cancelado, concluído e falta ficam fora de "próximos". */
export const UPCOMING_APPOINTMENT_STATUSES: Array<Appointment['status']> = ['scheduled', 'confirmed'];

/** Receita em negociação: rascunhos e enviados. Aprovado já fechou; recusado e expirado não entram mais. */
export function sumOpenBudgets(budgets: Array<Pick<Budget, 'status' | 'totalAmount'>>) {
  return budgets
    .filter((item) => item.status === 'draft' || item.status === 'sent')
    .reduce((sum, item) => sum + item.totalAmount, 0);
}

export function countContractsInProgress(contracts: Array<Pick<Contract, 'status'>>) {
  return contracts.filter((item) => item.status !== 'signed' && item.status !== 'cancelled').length;
}
