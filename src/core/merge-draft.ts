/** Preserve user edits while merging externally changed fields that are still clean. */
export function mergeDraft<T>(draft: T, before: T, after: T): T {
  if (JSON.stringify(draft) === JSON.stringify(before)) return structuredClone(after)
  if (draft && before && after && typeof draft === 'object' && typeof before === 'object' && typeof after === 'object'
    && !Array.isArray(draft) && !Array.isArray(before) && !Array.isArray(after)) {
    const result = { ...after }
    for (const key of Object.keys(after) as (keyof T)[]) result[key] = mergeDraft(draft[key], before[key], after[key])
    return result
  }
  return structuredClone(draft)
}
