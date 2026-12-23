import assert from 'node:assert/strict';
import type { TestGroup } from '../../../scripts/test-types.js';

import { formatMessageDateTime, resolveTimeZone } from './formatters';

export const testGroup: TestGroup = {
  name: 'message date formatting',
  cases: [
    {
      name: 'uses the professional time zone instead of the server one',
      run: () => {
        assert.deepEqual(formatMessageDateTime('2026-04-24T17:00:00.000Z', 'America/Sao_Paulo'), {
          date: '24/04/2026',
          time: '14:00',
        });
        assert.deepEqual(formatMessageDateTime('2026-04-24T17:00:00.000Z', 'America/Manaus'), {
          date: '24/04/2026',
          time: '13:00',
        });
      },
    },
    {
      name: 'keeps the local day for appointments after 21h in Brasilia',
      run: () => {
        assert.deepEqual(formatMessageDateTime('2026-04-25T01:30:00.000Z', 'America/Bahia'), {
          date: '24/04/2026',
          time: '22:30',
        });
      },
    },
    {
      name: 'falls back to Sao Paulo when the time zone is missing or invalid',
      run: () => {
        assert.equal(resolveTimeZone(null), 'America/Sao_Paulo');
        assert.equal(resolveTimeZone('Horario de Brasilia'), 'America/Sao_Paulo');
      },
    },
  ],
};
