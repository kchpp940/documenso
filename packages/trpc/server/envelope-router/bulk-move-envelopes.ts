import { EnvelopeType, FolderType } from '@prisma/client';
import pMap from 'p-map';

import { TEAM_DOCUMENT_VISIBILITY_MAP } from '@documenso/lib/constants/teams';
import { AppError, AppErrorCode } from '@documenso/lib/errors/app-error';
import { getMultipleEnvelopeWhereInput } from '@documenso/lib/server-only/envelope/get-envelopes-by-ids';
import { buildTeamWhereQuery } from '@documenso/lib/utils/teams';
import { prisma } from '@documenso/prisma';

import { authenticatedProcedure } from '../trpc';
import {
  ZBulkMoveEnvelopesRequestSchema,
  ZBulkMoveEnvelopesResponseSchema,
} from './bulk-move-envelopes.types';

export const bulkMoveEnvelopesRoute = authenticatedProcedure
  .input(ZBulkMoveEnvelopesRequestSchema)
  .output(ZBulkMoveEnvelopesResponseSchema)
  .mutation(async ({ input, ctx }) => {
    const { teamId, user } = ctx;
    const { envelopeIds, envelopeType, folderId } = input;

    ctx.logger.info({
      input: {
        envelopeIds,
        envelopeType,
        folderId,
      },
    });

    const { envelopeWhereInput, team } = await getMultipleEnvelopeWhereInput({
      ids: {
        type: 'envelopeId',
        ids: envelopeIds,
      },
      userId: user.id,
      teamId,
      type: envelopeType,
    });

    if (folderId) {
      const folder = await prisma.folder.findFirst({
        where: {
          id: folderId,
          team: buildTeamWhereQuery({
            teamId,
            userId: user.id,
          }),
          type: envelopeType === EnvelopeType.DOCUMENT ? FolderType.DOCUMENT : FolderType.TEMPLATE,
          visibility: {
            in: TEAM_DOCUMENT_VISIBILITY_MAP[team.currentTeamRole],
          },
        },
      });

      if (!folder) {
        throw new AppError(AppErrorCode.NOT_FOUND, {
          message: 'Folder not found or access denied',
        });
      }
    }

    const envelopes = await prisma.envelope.findMany({
      where: envelopeWhereInput,
      select: {
        id: true,
        type: true,
        deletedAt: true,
        teamId: true,
      },
    });

    const results = await pMap(
      envelopes,
      async (envelope) => {
        const { id: envelopeId, type: envelopeTypeFromDb, deletedAt } = envelope;

        try {
          if (deletedAt) {
            ctx.logger.warn(
              {
                envelopeId,
              },
              'Cannot move deleted envelope during bulk move',
            );

            return {
              success: false,
              envelopeId: String(envelopeId),
            };
          }

          if (envelopeTypeFromDb !== envelopeType) {
            ctx.logger.warn(
              {
                envelopeId,
                expectedType: envelopeType,
                actualType: envelopeTypeFromDb,
              },
              'Envelope type mismatch during bulk move',
            );

            return {
              success: false,
              envelopeId: String(envelopeId),
            };
          }

          await prisma.envelope.update({
            where: {
              id: envelopeId,
            },
            data: {
              folderId: folderId,
            },
          });

          return {
            success: true,
            envelopeId: String(envelopeId),
          };
        } catch (err) {
          ctx.logger.warn(
            {
              envelopeId,
              error: err,
            },
            'Failed to move envelope during bulk move',
          );

          return {
            success: false,
            envelopeId: String(envelopeId),
          };
        }
      },
      {
        concurrency: 10,
        stopOnError: false,
      },
    );

    const movedCount = results.filter((r) => r.success).length;
    const failedIds = results.filter((r) => !r.success).map((r) => r.envelopeId);

    const attemptedIds = new Set(envelopes.map((e) => String(e.id)));
    const unattemptedIds = envelopeIds.filter((id) => !attemptedIds.has(id));

    return {
      movedCount,
      failedIds: [...failedIds, ...unattemptedIds],
    };
  });
