import { describe, expect, it } from 'vitest';

import {
  ZBulkMoveEnvelopesRequestSchema,
  ZBulkMoveEnvelopesResponseSchema,
} from './bulk-move-envelopes.types';

describe('bulk-move-envelopes API contract', () => {
  describe('request schema', () => {
    it('should require envelopeIds as non-empty string array', () => {
      const validInput = {
        envelopeIds: ['1', '2', '3'],
        envelopeType: 'DOCUMENT',
        folderId: 'folder-123',
      };

      const result = ZBulkMoveEnvelopesRequestSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should reject empty envelopeIds array', () => {
      const invalidInput = {
        envelopeIds: [],
        envelopeType: 'DOCUMENT',
        folderId: 'folder-123',
      };

      const result = ZBulkMoveEnvelopesRequestSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should allow null folderId for moving to root', () => {
      const validInput = {
        envelopeIds: ['1'],
        envelopeType: 'TEMPLATE',
        folderId: null,
      };

      const result = ZBulkMoveEnvelopesRequestSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });
  });

  describe('response schema', () => {
    it('should return movedCount and failedIds for complete success', () => {
      const successResponse = {
        movedCount: 3,
        failedIds: [],
      };

      const result = ZBulkMoveEnvelopesResponseSchema.safeParse(successResponse);
      expect(result.success).toBe(true);
    });

    it('should return failedIds for partial failure', () => {
      const partialFailureResponse = {
        movedCount: 2,
        failedIds: ['3', '4'],
      };

      const result = ZBulkMoveEnvelopesResponseSchema.safeParse(partialFailureResponse);
      expect(result.success).toBe(true);
    });

    it('should return all failedIds when nothing moved', () => {
      const completeFailureResponse = {
        movedCount: 0,
        failedIds: ['1', '2', '3'],
      };

      const result = ZBulkMoveEnvelopesResponseSchema.safeParse(completeFailureResponse);
      expect(result.success).toBe(true);
    });

    it('should require failedIds field (contract break detection)', () => {
      const oldResponseFormat = {
        movedCount: 3,
      };

      const result = ZBulkMoveEnvelopesResponseSchema.safeParse(oldResponseFormat);
      expect(result.success).toBe(false);
    });
  });
});
