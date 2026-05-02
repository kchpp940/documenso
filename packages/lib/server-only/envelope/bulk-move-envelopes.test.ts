import fs from 'fs';
import path from 'path';

import { describe, it, expect, expectTypeOf } from 'vitest';
import { EnvelopeType } from '@prisma/client';

import {
  type BulkMoveEnvelopesOptions,
  type BulkMoveEnvelopesResult,
  bulkMoveEnvelopes,
} from './bulk-move-envelopes';
import { envelopeTypeToFolderType } from '../../types/envelope-folder-type-contract';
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
      const result = envelopeTypeToFolderType(EnvelopeType.DOCUMENT);
      expect(result).toBe(FolderType.DOCUMENT);
    });

    it('EnvelopeType.TEMPLATE 应该映射到 FolderType.TEMPLATE', () => {
      const result = envelopeTypeToFolderType(EnvelopeType.TEMPLATE);
      expect(result).toBe(FolderType.TEMPLATE);
    });

    it('返回类型应该是 TFolderType', () => {
      const result = envelopeTypeToFolderType(EnvelopeType.DOCUMENT);
      expectTypeOf(result).toEqualTypeOf<TFolderType>();
    });

    it('映射函数应该是纯函数，无副作用', () => {
      const docResult1 = envelopeTypeToFolderType(EnvelopeType.DOCUMENT);
      const docResult2 = envelopeTypeToFolderType(EnvelopeType.DOCUMENT);
      const templateResult1 = envelopeTypeToFolderType(EnvelopeType.TEMPLATE);
      const templateResult2 = envelopeTypeToFolderType(EnvelopeType.TEMPLATE);

      expect(docResult1).toBe(docResult2);
      expect(templateResult1).toBe(templateResult2);
      expect(docResult1).not.toBe(templateResult1);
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

describe('bulkMoveEnvelopes 实现约束检查', () => {
  const sourceFilePath = path.resolve(__dirname, './bulk-move-envelopes.ts');
  const sourceCode = fs.readFileSync(sourceFilePath, 'utf-8');

  describe('使用 updateMany 而非逐项更新', () => {
    it('应该使用 prisma.envelope.updateMany', () => {
      expect(sourceCode).toContain('prisma.envelope.updateMany');
    });

    it('不应该使用循环中的 update（逐项更新模式）', () => {
      const pattern1 = /for\s*\([^)]*\)\s*\{[^}]*update\s*\(/s;
      const pattern2 = /forEach\s*\([^)]*\)\s*\{[^}]*update\s*\(/s;
      const pattern3 = /\.map\s*\([^)]*\)\s*\{[^}]*update\s*\(/s;

      expect(pattern1.test(sourceCode)).toBe(false);
      expect(pattern2.test(sourceCode)).toBe(false);
      expect(pattern3.test(sourceCode)).toBe(false);
    });

    it('不应该在 bulkMoveEnvelopes 函数内包含 for 循环来处理 envelopeIds', () => {
      const functionMatch = sourceCode.match(/export const bulkMoveEnvelopes[\s\S]*?^};/m);
      expect(functionMatch).not.toBeNull();

      const functionBody = functionMatch ? functionMatch[0] : '';
      
      const hasForLoop = /\bfor\s*\(/.test(functionBody);
      const hasForEach = /\.forEach\s*\(/.test(functionBody);
      const hasMap = /envelopeIds\s*\.\s*map\s*\(/.test(functionBody);

      expect(hasForLoop).toBe(false);
      expect(hasForEach).toBe(false);
      expect(hasMap).toBe(false);
    });
  });

  describe('不包含 failedIds 相关逻辑', () => {
    it('源代码不应该包含 failedIds 字符串', () => {
      expect(sourceCode).not.toContain('failedIds');
    });

    it('返回对象只包含 movedCount', () => {
      const returnMatch = sourceCode.match(/return\s*\{[^}]*\}/s);
      expect(returnMatch).not.toBeNull();

      const returnStatement = returnMatch ? returnMatch[0] : '';
      
      expect(returnStatement).toContain('movedCount');
      expect(returnStatement).not.toContain('failedIds');
    });
  });

  describe('函数签名检查', () => {
    it('bulkMoveEnvelopes 应该是导出的函数', () => {
      expect(typeof bulkMoveEnvelopes).toBe('function');
    });

    it('应该使用标准的 envelopeTypeToFolderType 函数', () => {
      expect(sourceCode).toContain('envelopeTypeToFolderType');
      expect(sourceCode).toContain('from \'../../types/envelope-folder-type-contract\'');
    });
  });
});
