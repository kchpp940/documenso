import { describe, it, expectTypeOf } from 'vitest';
import { EnvelopeType } from '@prisma/client';

import {
  type BulkMoveEnvelopesOptions,
  type BulkMoveEnvelopesResult,
  mapEnvelopeTypeToFolderType,
} from './bulk-move-envelopes';
import { FolderType, type TFolderType } from '../../types/folder-type';

describe('bulkMoveEnvelopes 静态契约检查', () => {
  describe('返回类型', () => {
    it('应该只返回 { movedCount }，没有 failedIds', () => {
      type ExpectedResult = {
        movedCount: number;
      };

      type IsSame<T, U> = T extends U ? (U extends T ? true : false) : false;
      
      const _check: IsSame<BulkMoveEnvelopesResult, ExpectedResult> = true;
      
      expect(_check).toBe(true);
    });

    it('Result 类型不应该包含 failedIds', () => {
      type HasFailedIds<T> = 'failedIds' extends keyof T ? true : false;
      
      const _check: HasFailedIds<BulkMoveEnvelopesResult> = false;
      
      expect(_check).toBe(false);
    });
  });

  describe('FolderType/EnvelopeType 映射', () => {
    it('EnvelopeType.DOCUMENT 应该映射到 FolderType.DOCUMENT', () => {
      const result = mapEnvelopeTypeToFolderType(EnvelopeType.DOCUMENT);
      expect(result).toBe(FolderType.DOCUMENT);
    });

    it('EnvelopeType.TEMPLATE 应该映射到 FolderType.TEMPLATE', () => {
      const result = mapEnvelopeTypeToFolderType(EnvelopeType.TEMPLATE);
      expect(result).toBe(FolderType.TEMPLATE);
    });

    it('返回类型应该是 TFolderType', () => {
      const result = mapEnvelopeTypeToFolderType(EnvelopeType.DOCUMENT);
      expectTypeOf(result).toEqualTypeOf<TFolderType>();
    });
  });

  describe('Options 类型', () => {
    it('应该包含必要的字段', () => {
      type RequiredKeys = 'userId' | 'teamId' | 'envelopeIds' | 'envelopeType' | 'folderId';
      
      type HasAllKeys<T> = RequiredKeys extends keyof T ? true : false;
      
      const _check: HasAllKeys<BulkMoveEnvelopesOptions> = true;
      
      expect(_check).toBe(true);
    });

    it('envelopeIds 应该是 string[]', () => {
      expectTypeOf<BulkMoveEnvelopesOptions['envelopeIds']>().toEqualTypeOf<string[]>();
    });

    it('folderId 应该是 string | null', () => {
      expectTypeOf<BulkMoveEnvelopesOptions['folderId']>().toEqualTypeOf<string | null>();
    });
  });
});
