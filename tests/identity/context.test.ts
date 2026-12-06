import { describe, expect, it } from 'vitest';
import { createContextGuard } from '../../src/collectors/context';

const doc = '22222222-2222-4222-8222-222222222222';
const other = '33333333-3333-4333-8333-333333333333';

describe('document identity', () => {
  it('accepts only the current scan, main frame, tab and document', () => {
    const guard = createContextGuard();
    const scan = guard.begin(1, doc);
    expect(guard.accept(scan, { tabId: 1, frameId: 0, documentId: doc })).toBe(true);
    expect(guard.accept(scan, { tabId: 2, frameId: 0, documentId: doc })).toBe(false);
    expect(guard.accept(scan, { tabId: 1, frameId: 1, documentId: doc })).toBe(false);
    expect(guard.accept(scan, { tabId: 1, frameId: 0, documentId: other })).toBe(false);
    expect(guard.accept(scan, { tabId: 1, frameId: 0 })).toBe(false);
  });
  it('rejects late results after navigation and after a new scan', () => {
    const guard = createContextGuard();
    const first = guard.begin(1, doc);
    guard.invalidate(1);
    expect(guard.accept(first, { tabId: 1, frameId: 0, documentId: doc })).toBe(false);
    const second = guard.begin(1, doc);
    expect(guard.accept(first, { tabId: 1, frameId: 0, documentId: doc })).toBe(false);
    expect(guard.accept(second, { tabId: 1, frameId: 0, documentId: doc })).toBe(true);
  });
  it('does not invalidate a scan because another tab navigated', () => {
    const guard = createContextGuard(); const scan = guard.begin(1, doc);
    guard.invalidate(2);
    expect(guard.accept(scan, { tabId: 1, frameId: 0, documentId: doc })).toBe(true);
  });
  it('never recovers authorization after an explicit reset', () => {
    const guard = createContextGuard(); const scan = guard.begin(1, doc);
    guard.reset();
    expect(guard.accept(scan, { tabId: 1, frameId: 0, documentId: doc })).toBe(false);
  });
});
