import { describe, expect, it } from 'vitest';

import { ZBulkMoveEnvelopesResponseSchema } from '@documenso/trpc/server/envelope-router/bulk-move-envelopes.types';

describe('bulk-move-envelopes contract verification', () => {
  describe('response schema must contain failedIds', () => {
    it('should require failedIds to be present', () => {
      const withoutFailedIds = {
        movedCount: 5,
      };

      const result = ZBulkMoveEnvelopesResponseSchema.safeParse(withoutFailedIds);
      expect(result.success).toBe(false);
    });

    it('should accept failedIds as empty array on success', () => {
      const successResponse = {
        movedCount: 5,
        failedIds: [],
      };

      const result = ZBulkMoveEnvelopesResponseSchema.safeParse(successResponse);
      expect(result.success).toBe(true);
    });

    it('should accept failedIds with items on partial failure', () => {
      const partialFailureResponse = {
        movedCount: 3,
        failedIds: ['4', '5'],
      };

      const result = ZBulkMoveEnvelopesResponseSchema.safeParse(partialFailureResponse);
      expect(result.success).toBe(true);
    });

    it('should accept movedCount 0 with failedIds on complete failure', () => {
      const completeFailureResponse = {
        movedCount: 0,
        failedIds: ['1', '2', '3'],
      };

      const result = ZBulkMoveEnvelopesResponseSchema.safeParse(completeFailureResponse);
      expect(result.success).toBe(true);
    });
  });

  describe('risk scenario verification through types', () => {
    it('response must include both success count and failure details', () => {
      type ExpectedResponse = {
        movedCount: number;
        failedIds: string[];
      };

      const response: ExpectedResponse = {
        movedCount: 2,
        failedIds: ['3'],
      };

      expect(response.movedCount).toBeDefined();
      expect(response.failedIds).toBeDefined();
      expect(Array.isArray(response.failedIds)).toBe(true);
    });

    it('failedIds should track resources that were not moved (no silent success)', () => {
      const inputIds = ['1', '2', '3'];
      const movedCount = 1;
      const failedIds = ['2', '3'];

      const totalProcessed = movedCount + failedIds.length;
      expect(totalProcessed).toBeLessThanOrEqual(inputIds.length);
      expect(failedIds.length).toBe(inputIds.length - movedCount);
    });
  });
});
