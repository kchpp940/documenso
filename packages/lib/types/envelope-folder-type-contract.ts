import { z } from 'zod';
import type { EnvelopeType } from '@prisma/client';

import { FolderType, ZFolderTypeSchema, type TFolderType } from './folder-type';

export const ENVELOPE_TYPE_TO_FOLDER_TYPE_MAP: Record<EnvelopeType, TFolderType> = {
  [EnvelopeType.DOCUMENT]: FolderType.DOCUMENT,
  [EnvelopeType.TEMPLATE]: FolderType.TEMPLATE,
} as const;

export const FOLDER_TYPE_TO_ENVELOPE_TYPE_MAP: Record<TFolderType, EnvelopeType> = {
  [FolderType.DOCUMENT]: EnvelopeType.DOCUMENT,
  [FolderType.TEMPLATE]: EnvelopeType.TEMPLATE,
} as const;

export const envelopeTypeToFolderType = (envelopeType: EnvelopeType): TFolderType => {
  return ENVELOPE_TYPE_TO_FOLDER_TYPE_MAP[envelopeType];
};

export const folderTypeToEnvelopeType = (folderType: TFolderType): EnvelopeType => {
  return FOLDER_TYPE_TO_ENVELOPE_TYPE_MAP[folderType];
};

export const isValidEnvelopeFolderTypePair = (
  envelopeType: EnvelopeType,
  folderType: TFolderType,
): boolean => {
  return ENVELOPE_TYPE_TO_FOLDER_TYPE_MAP[envelopeType] === folderType;
};

type AssertEquals<T, U> = T extends U ? (U extends T ? true : false) : false;

const _envelopeTypeLiteralCheck: AssertEquals<
  EnvelopeType,
  typeof FolderType.DOCUMENT | typeof FolderType.TEMPLATE
> = true;

const _folderTypeValuesCheck: AssertEquals<
  TFolderType,
  'DOCUMENT' | 'TEMPLATE'
> = true;

const _zodSchemaEnvelopeTypeCheck: AssertEquals<
  TFolderType,
  z.infer<typeof ZFolderTypeSchema>
> = true;
