import { useMemo, useState } from 'react';

import { useSessionStorage } from '@documenso/lib/client-only/hooks/use-session-storage';
import type { RowSelectionState } from '@documenso/ui/primitives/data-table';

export type UseEnvelopesBulkSelectionOptions = {
  storageKey: string;
};

export type UseEnvelopesBulkSelectionResult = {
  rowSelection: RowSelectionState;
  setRowSelection: (selection: RowSelectionState) => void;
  selectedEnvelopeIds: string[];
  selectedCount: number;
  isBulkMoveDialogOpen: boolean;
  setIsBulkMoveDialogOpen: (open: boolean) => void;
  isBulkDeleteDialogOpen: boolean;
  setIsBulkDeleteDialogOpen: (open: boolean) => void;
  clearSelection: () => void;
  openMoveDialog: () => void;
  openDeleteDialog: () => void;
};

export const useEnvelopesBulkSelection = ({
  storageKey,
}: UseEnvelopesBulkSelectionOptions): UseEnvelopesBulkSelectionResult => {
  const [rowSelection, setRowSelection] = useSessionStorage<RowSelectionState>(storageKey, {});

  const [isBulkMoveDialogOpen, setIsBulkMoveDialogOpen] = useState(false);
  const [isBulkDeleteDialogOpen, setIsBulkDeleteDialogOpen] = useState(false);

  const selectedEnvelopeIds = useMemo(() => {
    return Object.keys(rowSelection).filter((id) => rowSelection[id]);
  }, [rowSelection]);

  const selectedCount = selectedEnvelopeIds.length;

  const clearSelection = () => {
    setRowSelection({});
  };

  const openMoveDialog = () => {
    setIsBulkMoveDialogOpen(true);
  };

  const openDeleteDialog = () => {
    setIsBulkDeleteDialogOpen(true);
  };

  return {
    rowSelection,
    setRowSelection,
    selectedEnvelopeIds,
    selectedCount,
    isBulkMoveDialogOpen,
    setIsBulkMoveDialogOpen,
    isBulkDeleteDialogOpen,
    setIsBulkDeleteDialogOpen,
    clearSelection,
    openMoveDialog,
    openDeleteDialog,
  };
};
