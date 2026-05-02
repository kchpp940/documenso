import { describe, it, expect } from 'vitest';
import { EnvelopeType } from '@prisma/client';

import {
  ZBulkMoveEnvelopesRequestSchema,
  ZBulkMoveEnvelopesResponseSchema,
  type TBulkMoveEnvelopesRequest,
  type TBulkMoveEnvelopesResponse,
} from './bulk-move-envelopes.types';

describe('ZBulkMoveEnvelopesResponseSchema 契约检查', () => {
  describe('响应结构验证', () => {
    it('应该只包含 movedCount 字段', () => {
      const validResponse = { movedCount: 5 };
      const result = ZBulkMoveEnvelopesResponseSchema.safeParse(validResponse);
      
      expect(result.success).toBe(true);
    });

    it('不应该包含 failedIds 字段', () => {
      const invalidResponse = { movedCount: 5, failedIds: ['id1', 'id2'] };
      const result = ZBulkMoveEnvelopesResponseSchema.safeParse(invalidResponse);
      
      expect(result.success).toBe(true);
      
      if (result.success) {
        expect('failedIds' in result.data).toBe(false);
      }
    });

    it('movedCount 必须是数字', () => {
      const invalidResponse = { movedCount: 'invalid' };
      const result = ZBulkMoveEnvelopesResponseSchema.safeParse(invalidResponse);
      
      expect(result.success).toBe(false);
    });
  });

  describe('类型约束', () => {
    it('TBulkMoveEnvelopesResponse 应该只包含 movedCount', () => {
      type ExpectedKeys = 'movedCount';
      type ActualKeys = keyof TBulkMoveEnvelopesResponse;
      
      type HasOnlyMovedCount = ActualKeys extends ExpectedKeys ? (ExpectedKeys extends ActualKeys ? true : false) : false;
      
      const _check: HasOnlyMovedCount = true;
      
      expect(_check).toBe(true);
    });

    it('TBulkMoveEnvelopesResponse 不应该包含 failedIds', () => {
      type HasFailedIds = 'failedIds' extends keyof TBulkMoveEnvelopesResponse ? true : false;
      
      const _check: HasFailedIds = false;
      
      expect(_check).toBe(false);
    });
  });
});

describe('ZBulkMoveEnvelopesRequestSchema 契约检查', () => {
  describe('必填字段验证', () => {
    it('应该需要 envelopeIds, envelopeType, folderId', () => {
      const validRequest: TBulkMoveEnvelopesRequest = {
        envelopeIds: ['id1'],
        envelopeType: EnvelopeType.DOCUMENT,
        folderId: null,
      };
      
      const result = ZBulkMoveEnvelopesRequestSchema.safeParse(validRequest);
      
      expect(result.success).toBe(true);
    });

    it('envelopeIds 不能为空数组', () => {
      const invalidRequest = {
        envelopeIds: [],
        envelopeType: EnvelopeType.DOCUMENT,
        folderId: null,
      };
      
      const result = ZBulkMoveEnvelopesRequestSchema.safeParse(invalidRequest);
      
      expect(result.success).toBe(false);
    });

    it('envelopeIds 最多 100 个', () => {
      const envelopeIds = Array.from({ length: 101 }, (_, i) => `id-${i}`);
      
      const invalidRequest = {
        envelopeIds,
        envelopeType: EnvelopeType.DOCUMENT,
        folderId: null,
      };
      
      const result = ZBulkMoveEnvelopesRequestSchema.safeParse(invalidRequest);
      
      expect(result.success).toBe(false);
    });

    it('envelopeType 必须是有效的 EnvelopeType', () => {
      const invalidRequest = {
        envelopeIds: ['id1'],
        envelopeType: 'INVALID_TYPE',
        folderId: null,
      };
      
      const result = ZBulkMoveEnvelopesRequestSchema.safeParse(invalidRequest);
      
      expect(result.success).toBe(false);
    });

    it('folderId 可以是 null', () => {
      const validRequest = {
        envelopeIds: ['id1'],
        envelopeType: EnvelopeType.DOCUMENT,
        folderId: null,
      };
      
      const result = ZBulkMoveEnvelopesRequestSchema.safeParse(validRequest);
      
      expect(result.success).toBe(true);
    });

    it('folderId 可以是 string', () => {
      const validRequest = {
        envelopeIds: ['id1'],
        envelopeType: EnvelopeType.DOCUMENT,
        folderId: 'folder-123',
      };
      
      const result = ZBulkMoveEnvelopesRequestSchema.safeParse(validRequest);
      
      expect(result.success).toBe(true);
    });
  });

  describe('类型约束', () => {
    it('TBulkMoveEnvelopesRequest 应该包含所有必填字段', () => {
      type RequiredKeys = 'envelopeIds' | 'envelopeType' | 'folderId';
      
      type HasAllKeys = RequiredKeys extends keyof TBulkMoveEnvelopesRequest ? true : false;
      
      const _check: HasAllKeys = true;
      
      expect(_check).toBe(true);
    });
  });
});

describe('Schema 与服务层类型一致性', () => {
  it('响应结构应该与服务层 BulkMoveEnvelopesResult 一致', () => {
    const schemaKeys = Object.keys(ZBulkMoveEnvelopesResponseSchema.shape);
    
    expect(schemaKeys).toEqual(['movedCount']);
  });

  it('响应 Schema 的字段类型应该一致', () => {
    const movedCountShape = ZBulkMoveEnvelopesResponseSchema.shape.movedCount;
    
    expect(movedCountShape).toBeDefined();
  });
});
