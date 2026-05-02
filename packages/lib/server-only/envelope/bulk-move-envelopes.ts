import { EnvelopeType } from '@prisma/client';

import { TEAM_DOCUMENT_VISIBILITY_MAP } from '../../constants/teams';
import { buildTeamWhereQuery } from '../../utils/teams';
import { prisma } from '@documenso/prisma';

import { getMultipleEnvelopeWhereInput } from './get-envelopes-by-ids';
import { FolderType, type TFolderType } from '../../types/folder-type';

export type BulkMoveEnvelopesOptions = {
  userId: number;
  teamId: number;
  envelopeIds: string[];
  envelopeType: EnvelopeType;
  folderId: string | null;
};

export type BulkMoveEnvelopesResult = {
  movedCount: number;
};

export const mapEnvelopeTypeToFolderType = (envelopeType: EnvelopeType): TFolderType => {
  return envelopeType === EnvelopeType.TEMPLATE ? FolderType.TEMPLATE : FolderType.DOCUMENT;
};

export const validateTargetFolder = async ({
  userId,
  teamId,
  folderId,
  envelopeType,
  team,
}: {
  userId: number;
  teamId: number;
  folderId: string | null;
  envelopeType: EnvelopeType;
  team: Awaited<ReturnType<typeof getMultipleEnvelopeWhereInput>>['team'];
}): Promise<void> => {
  if (!folderId) {
    return;
  }

  const folderType = mapEnvelopeTypeToFolderType(envelopeType);

  const folder = await prisma.folder.findFirst({
    where: {
      id: folderId,
      team: buildTeamWhereQuery({ teamId, userId }),
      type: folderType,
      visibility: {
        in: TEAM_DOCUMENT_VISIBILITY_MAP[team.currentTeamRole],
      },
    },
  });

  if (!folder) {
    throw new Error('FOLDER_NOT_FOUND');
  }
};

export const bulkMoveEnvelopes = async ({
  userId,
  teamId,
  envelopeIds,
  envelopeType,
  folderId,
}: BulkMoveEnvelopesOptions): Promise<BulkMoveEnvelopesResult> => {
  const { envelopeWhereInput, team } = await getMultipleEnvelopeWhereInput({
    ids: {
      type: 'envelopeId',
      ids: envelopeIds,
    },
    userId,
    teamId,
    type: envelopeType,
  });

  await validateTargetFolder({
    userId,
    teamId,
    folderId,
    envelopeType,
    team,
  });

  const result = await prisma.envelope.updateMany({
    where: envelopeWhereInput,
    data: {
      folderId,
    },
  });

  return {
    movedCount: result.count,
  };
};
