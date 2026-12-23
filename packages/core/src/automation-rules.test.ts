import assert from 'node:assert/strict';
import type { TestGroup } from '../../../scripts/test-types.js';

import { shouldNotifyTarget } from './automation-rules';

const now = new Date('2026-04-24T12:00:00.000Z').getTime();
const reminder = {
  triggerType: 'appointment_reminder',
  offsetMinutes: -1440,
  targetStatus: 'confirmed',
  startsAt: '2026-04-25T10:00:00.000Z',
  now,
};

export const testGroup: TestGroup = {
  name: 'automation rules',
  cases: [
    {
      name: 'reminds about upcoming appointments only',
      run: () => {
        assert.equal(shouldNotifyTarget(reminder), true);
        assert.equal(shouldNotifyTarget({ ...reminder, startsAt: '2026-04-20T10:00:00.000Z' }), false);
        assert.equal(
          shouldNotifyTarget({
            ...reminder,
            triggerType: 'appointment_confirmation',
            offsetMinutes: 0,
            startsAt: '2026-04-24T11:59:00.000Z',
          }),
          false,
        );
      },
    },
    {
      name: 'skips cancelled appointments and no-shows unless the rule asks for that status',
      run: () => {
        assert.equal(shouldNotifyTarget({ ...reminder, targetStatus: 'cancelled' }), false);
        assert.equal(shouldNotifyTarget({ ...reminder, targetStatus: 'no_show' }), false);
        assert.equal(
          shouldNotifyTarget({ ...reminder, targetStatus: 'cancelled', ruleStatus: 'cancelled' }),
          true,
        );
        assert.equal(shouldNotifyTarget({ ...reminder, ruleStatus: 'scheduled' }), false);
      },
    },
    {
      name: 'keeps follow-ups and rules scheduled at or after the start',
      run: () => {
        const past = { ...reminder, startsAt: '2026-04-24T00:00:00.000Z', targetStatus: 'completed' };
        assert.equal(shouldNotifyTarget({ ...past, triggerType: 'follow_up', offsetMinutes: 720 }), true);
        assert.equal(shouldNotifyTarget({ ...past, triggerType: 'same_day_reminder', offsetMinutes: 0 }), true);
      },
    },
  ],
};
