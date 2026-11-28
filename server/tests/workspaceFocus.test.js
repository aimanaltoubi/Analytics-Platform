import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesWorkspaceFocus } from '../../src/lib/workspaceFocus.js';

test('workspace focus keeps only records involving the selected entity', () => {
  assert.equal(matchesWorkspaceFocus(null, ['a', 'b']), true);
  assert.equal(matchesWorkspaceFocus('a', ['a', 'b']), true);
  assert.equal(matchesWorkspaceFocus('b', ['a', 'b']), true);
  assert.equal(matchesWorkspaceFocus('c', ['a', 'b']), false);
  assert.equal(matchesWorkspaceFocus('a', []), false);
});
