import assert from 'node:assert/strict';
import type { TestGroup } from '../../../scripts/test-types.js';

import { resolveBudgetSentAt } from './budget-sent-at';

const sent = '2026-04-10T12:00:00.000Z';
const now = '2026-04-20T12:00:00.000Z';

export const testGroup: TestGroup = {
  name: 'budget sent date',
  cases: [
    {
      name: 'records the moment the budget is first sent',
      run: () => {
        assert.equal(resolveBudgetSentAt('sent', null, now), now);
      },
    },
    {
      name: 'keeps the original date when the budget is answered, expires or is saved again',
      run: () => {
        for (const status of ['sent', 'approved', 'rejected', 'expired'] as const) {
          assert.equal(resolveBudgetSentAt(status, sent, now), sent);
        }
      },
    },
    {
      name: 'has no date for drafts or for budgets that were never sent',
      run: () => {
        assert.equal(resolveBudgetSentAt('draft', sent, now), null);
        assert.equal(resolveBudgetSentAt('approved', null, now), null);
      },
    },
  ],
};
