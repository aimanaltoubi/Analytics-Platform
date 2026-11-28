/**
 * @param {string | null | undefined} focusId
 * @param {string[]} entityIds
 */
export function matchesWorkspaceFocus(focusId, entityIds) {
  return !focusId || entityIds.includes(focusId);
}
