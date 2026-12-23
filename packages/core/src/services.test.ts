import assert from 'node:assert/strict';
import type { TestGroup } from '../../../scripts/test-types.js';

import type { BudgetInput, Client } from '@aura/types';

import { assertBudgetDiscount, buildClientTimeline, calculateBudgetTotals } from './services';

export const testGroup: TestGroup = {
  name: 'service helpers',
  cases: [
    {
      name: 'calculates budget totals from items and discount',
      run: () => {
        const input: BudgetInput = {
          clientId: '7e137864-23f4-4a38-8a56-9a4595bf2294',
          eventId: '6500fadc-60c2-4c7f-b602-795f2d7258f4',
          status: 'draft',
          currency: 'BRL',
          discountAmount: 50,
          validUntil: undefined,
          items: [
            {
              description: 'Noiva',
              quantity: 1,
              unitPrice: 600,
            },
            {
              description: 'Mãe',
              quantity: 2,
              unitPrice: 180,
            },
          ],
        };

        assert.deepEqual(calculateBudgetTotals(input), {
          subtotal: 960,
          discountAmount: 50,
          totalAmount: 910,
        });
      },
    },
    {
      name: 'rejects a discount greater than the items, except when closing the budget',
      run: () => {
        const budget = (status: BudgetInput['status'], unitPrice: number, discountAmount: number): BudgetInput => ({
          clientId: '7e137864-23f4-4a38-8a56-9a4595bf2294',
          eventId: '6500fadc-60c2-4c7f-b602-795f2d7258f4',
          status,
          currency: 'BRL',
          discountAmount,
          items: [{ description: 'Noiva', quantity: 1, unitPrice }],
        });

        for (const status of ['draft', 'sent', 'approved'] as const) {
          assert.throws(() => assertBudgetDiscount(budget(status, 100, 100.01)), {
            code: 'validation_error',
            userMessage: 'O desconto não pode ser maior que a soma dos itens do orçamento.',
          });
        }

        assert.doesNotThrow(() => assertBudgetDiscount(budget('rejected', 100, 100.01)));
        assert.doesNotThrow(() => assertBudgetDiscount(budget('expired', 100, 100.01)));
        assert.doesNotThrow(() => assertBudgetDiscount(budget('sent', 100, 100)));
        // Diferença só de ponto flutuante não é desconto maior.
        assert.doesNotThrow(() => assertBudgetDiscount(budget('sent', 0.3, 0.1 + 0.2)));
      },
    },

    {
      name: 'builds a descending timeline without duplicating contract documents',
      run: () => {
        const client: Client = {
          id: '7e137864-23f4-4a38-8a56-9a4595bf2294',
          professionalId: 'd1c946d4-020a-4ef1-a67c-f1bfb9c91d63',
          fullName: 'Ana Costa',
          phone: '71999990000',
          lifecycleStage: 'confirmed',
          priorityScore: 88,
          createdAt: '2026-04-01T10:00:00.000Z',
          updatedAt: '2026-04-10T10:00:00.000Z',
        };

        const timeline = buildClientTimeline({
          client,
          score: undefined,
          events: [
            {
              id: 'e1',
              professionalId: client.professionalId,
              clientId: client.id,
              title: 'Casamento',
              eventType: 'Wedding',
              eventDate: '2026-05-01T10:00:00.000Z',
              status: 'booked',
              createdAt: '2026-04-02T10:00:00.000Z',
              updatedAt: '2026-04-02T10:00:00.000Z',
            },
          ],
          notes: [],
          media: [],
          budgets: [
            {
              id: 'b1',
              professionalId: client.professionalId,
              clientId: client.id,
              eventId: 'e1',
              status: 'sent',
              currency: 'BRL',
              subtotal: 600,
              discountAmount: 0,
              totalAmount: 600,
              items: [],
              createdAt: '2026-04-03T12:00:00.000Z',
              updatedAt: '2026-04-03T12:00:00.000Z',
            },
          ],
          appointments: [],
          contracts: [
            {
              id: 'c1',
              professionalId: client.professionalId,
              clientId: client.id,
              eventId: 'e1',
              status: 'uploaded',
              createdAt: '2026-04-03T10:00:00.000Z',
              updatedAt: '2026-04-03T10:00:00.000Z',
              version: {
                id: 'cv1',
                professionalId: client.professionalId,
                contractId: 'c1',
                versionNumber: 1,
                fileName: 'contrato.pdf',
                storagePath: 'x',
                status: 'uploaded',
                uploadedAt: '2026-04-04T10:00:00.000Z',
                createdAt: '2026-04-04T10:00:00.000Z',
              },
              versions: [],
            },
          ],
          optIn: undefined,
          documents: [
            {
              id: 'd1',
              professionalId: client.professionalId,
              clientId: client.id,
              documentType: 'contract',
              fileName: 'contrato.pdf',
              storagePath: 'x',
              mimeType: 'application/pdf',
              status: 'active',
              createdAt: '2026-04-04T10:00:00.000Z',
            },
            {
              id: 'd2',
              professionalId: client.professionalId,
              clientId: client.id,
              documentType: 'other',
              fileName: 'briefing.pdf',
              storagePath: 'y',
              mimeType: 'application/pdf',
              status: 'active',
              createdAt: '2026-04-05T10:00:00.000Z',
            },
          ],
          conversation: undefined,
          messageStatusEvents: [
            {
              id: 'm1',
              professionalId: client.professionalId,
              clientId: client.id,
              conversationId: 'conv1',
              messageId: 'msg1',
              status: 'delivered',
              payload: {},
              occurredAt: '2026-04-01T12:00:00.000Z',
              createdAt: '2026-04-01T12:00:00.000Z',
            },
          ],
          notificationLogs: [],
        });

        assert.deepEqual(
          timeline.map((item) => item.kind),
          ['document', 'contract', 'budget', 'event', 'message', 'client'],
        );
        assert.equal(timeline[0].title, 'briefing.pdf');
        assert.equal(timeline[1].description, 'Upload concluído');
        assert.equal(timeline[2].title, 'Orçamento: Enviado');
        assert.equal(timeline[4].title, 'Status de mensagem: Entregue');
      },
    },
  ],
};
