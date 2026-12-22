import assert from 'node:assert/strict';
import type { TestGroup } from '../../../scripts/test-types.js';

import { countContractsInProgress, sumOpenBudgets } from './dashboard-rules';

export const testGroup: TestGroup = {
  name: 'dashboard rules',
  cases: [
    {
      name: 'pipeline adds only budgets still in negotiation',
      run: () => {
        assert.equal(
          sumOpenBudgets([
            { status: 'draft', totalAmount: 100 },
            { status: 'sent', totalAmount: 200 },
            { status: 'approved', totalAmount: 1000 },
            { status: 'rejected', totalAmount: 2000 },
            { status: 'expired', totalAmount: 4000 },
          ]),
          300,
        );
      },
    },
    {
      name: 'cancelled and signed contracts are not in progress',
      run: () => {
        assert.equal(
          countContractsInProgress([
            { status: 'draft' },
            { status: 'uploaded' },
            { status: 'sent' },
            { status: 'signed' },
            { status: 'cancelled' },
          ]),
          3,
        );
      },
    },
  ],
};
