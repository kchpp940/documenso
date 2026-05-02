import { AppError, AppErrorCode } from '@documenso/lib/errors/app-error';
import { bulkMoveEnvelopes } from '@documenso/lib/server-only/envelope/bulk-move-envelopes';

import { authenticatedProcedure } from '../trpc';
import {
  ZBulkMoveEnvelopesRequestSchema,
  ZBulkMoveEnvelopesResponseSchema,
} from './bulk-move-envelopes.types';

export const bulkMoveEnvelopesRoute = authenticatedProcedure
  // .meta(bulkMoveEnvelopesMeta)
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

    try {
      const result = await bulkMoveEnvelopes({
        userId: user.id,
        teamId,
        envelopeIds,
        envelopeType,
        folderId,
      });

      return result;
    } catch (err) {
      if (err instanceof Error && err.message === 'FOLDER_NOT_FOUND') {
        throw new AppError(AppErrorCode.NOT_FOUND, {
          message: 'Folder not found or access denied',
        });
      }

      throw err;
    }
  });
