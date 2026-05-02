import { expect, test } from '@playwright/test';

import { seedDraftDocument } from '@documenso/prisma/seed/documents';
import { seedBlankFolder } from '@documenso/prisma/seed/folders';
import { seedUser } from '@documenso/prisma/seed/users';

import { apiSignin } from '../fixtures/authentication';
import { expectToastTextToBeVisible } from '../fixtures/generic';

test.describe.configure({ mode: 'parallel' });

const seedBulkActionsTestRequirements = async () => {
  const sender = await seedUser({ setTeamEmailAsOwner: true });

  const [doc1, doc2, doc3] = await Promise.all([
    seedDraftDocument(sender.user, sender.team.id, [], {
      createDocumentOptions: { title: 'Bulk Test Doc 1' },
    }),
    seedDraftDocument(sender.user, sender.team.id, [], {
      createDocumentOptions: { title: 'Bulk Test Doc 2' },
    }),
    seedDraftDocument(sender.user, sender.team.id, [], {
      createDocumentOptions: { title: 'Bulk Test Doc 3' },
    }),
  ]);

  const folder = await seedBlankFolder(sender.user, sender.team.id, {
    createFolderOptions: {
      name: 'Target Folder',
      teamId: sender.team.id,
    },
  });

  return {
    sender,
    documents: [doc1, doc2, doc3],
    folder,
  };
};

test('[BULK_ACTIONS]: can select multiple documents with checkboxes', async ({ page }) => {
  const { sender } = await seedBulkActionsTestRequirements();

  await apiSignin({
    page,
    email: sender.user.email,
    redirectPath: `/t/${sender.team.url}/documents`,
  });

  await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();
  await expect(page.getByText('1 selected')).toBeVisible();

  await page.locator('tr', { hasText: 'Bulk Test Doc 2' }).getByRole('checkbox').click();
  await expect(page.getByText('2 selected')).toBeVisible();
});

test('[BULK_ACTIONS]: header checkbox selects all documents on page', async ({ page }) => {
  const { sender, documents } = await seedBulkActionsTestRequirements();

  await apiSignin({
    page,
    email: sender.user.email,
    redirectPath: `/t/${sender.team.url}/documents`,
  });

  await page.locator('thead').getByRole('checkbox').click();

  await expect(page.getByText(`${documents.length} selected`)).toBeVisible();
});

test('[BULK_ACTIONS]: can clear selection with X button', async ({ page }) => {
  const { sender } = await seedBulkActionsTestRequirements();

  await apiSignin({
    page,
    email: sender.user.email,
    redirectPath: `/t/${sender.team.url}/documents`,
  });

  await page.locator('thead').getByRole('checkbox').click();
  await expect(page.getByText(/\d+ selected/)).toBeVisible();

  await page.getByLabel('Clear selection').click();

  await expect(page.getByText(/\d+ selected/)).not.toBeVisible();
});

test('[BULK_ACTIONS]: can move multiple documents to a folder', async ({ page }) => {
  const { sender, folder } = await seedBulkActionsTestRequirements();

  await apiSignin({
    page,
    email: sender.user.email,
    redirectPath: `/t/${sender.team.url}/documents`,
  });

  await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();
  await page.locator('tr', { hasText: 'Bulk Test Doc 2' }).getByRole('checkbox').click();
  await page.getByRole('button', { name: 'Move to Folder' }).click();

  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByText('Move Documents to Folder')).toBeVisible();

  await page.getByRole('button', { name: folder.name }).click();
  await page.getByRole('button', { name: 'Move' }).click();

  await expectToastTextToBeVisible(page, 'Selected items have been moved.');

  await page.goto(`/t/${sender.team.url}/documents/f/${folder.id}`);
  await expect(page.getByRole('link', { name: 'Bulk Test Doc 1' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Bulk Test Doc 2' })).toBeVisible();
});

test('[BULK_ACTIONS]: can delete multiple draft documents', async ({ page }) => {
  const { sender } = await seedBulkActionsTestRequirements();

  await apiSignin({
    page,
    email: sender.user.email,
    redirectPath: `/t/${sender.team.url}/documents`,
  });

  await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();
  await page.locator('tr', { hasText: 'Bulk Test Doc 2' }).getByRole('checkbox').click();

  await page.getByRole('button', { name: 'Delete' }).click();

  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByText('Delete Documents')).toBeVisible();
  await expect(page.getByText('You are about to delete 2 documents')).toBeVisible();
  await expect(page.getByText('irreversible')).toBeVisible();

  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();

  await expectToastTextToBeVisible(page, 'Documents deleted');

  await expect(page.getByRole('link', { name: 'Bulk Test Doc 1' })).not.toBeVisible();
  await expect(page.getByRole('link', { name: 'Bulk Test Doc 2' })).not.toBeVisible();

  await expect(page.getByRole('link', { name: 'Bulk Test Doc 3' })).toBeVisible();
});

test('[BULK_ACTIONS]: selection clears after successful move', async ({ page }) => {
  const { sender, folder } = await seedBulkActionsTestRequirements();

  await apiSignin({
    page,
    email: sender.user.email,
    redirectPath: `/t/${sender.team.url}/documents`,
  });

  await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();
  await expect(page.getByText('1 selected')).toBeVisible();

  await page.getByRole('button', { name: 'Move to Folder' }).click();
  await page.getByRole('button', { name: folder.name }).click();
  await page.getByRole('button', { name: 'Move' }).click();

  await expectToastTextToBeVisible(page, 'Selected items have been moved.');
  await expect(page.getByText(/\d+ selected/)).not.toBeVisible();
});

test('[BULK_ACTIONS]: selection clears after successful delete', async ({ page }) => {
  const { sender } = await seedBulkActionsTestRequirements();

  await apiSignin({
    page,
    email: sender.user.email,
    redirectPath: `/t/${sender.team.url}/documents`,
  });

  await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();
  await expect(page.getByText('1 selected')).toBeVisible();

  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();

  await expectToastTextToBeVisible(page, 'Documents deleted');
  await expect(page.getByText(/\d+ selected/)).not.toBeVisible();
});

test('[BULK_ACTIONS]: can search for folders in move dialog', async ({ page }) => {
  const { sender, folder } = await seedBulkActionsTestRequirements();

  const otherFolder = await seedBlankFolder(sender.user, sender.team.id, {
    createFolderOptions: {
      name: 'Other Folder',
      teamId: sender.team.id,
    },
  });

  await apiSignin({
    page,
    email: sender.user.email,
    redirectPath: `/t/${sender.team.url}/documents`,
  });

  await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();

  await page.getByRole('button', { name: 'Move to Folder' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();

  await expect(page.getByRole('button', { name: folder.name })).toBeVisible();
  await expect(page.getByRole('button', { name: otherFolder.name })).toBeVisible();

  await page.getByPlaceholder('Search folders...').fill('Target');
  await expect(page.getByRole('button', { name: folder.name })).toBeVisible();
  await expect(page.getByRole('button', { name: otherFolder.name })).not.toBeVisible();

  await page.getByPlaceholder('Search folders...').fill('Other');
  await expect(page.getByRole('button', { name: folder.name })).not.toBeVisible();
  await expect(page.getByRole('button', { name: otherFolder.name })).toBeVisible();

  await page.getByPlaceholder('Search folders...').fill('NonExistent');
  await expect(page.getByText('No folders found')).toBeVisible();
});

test('[BULK_ACTIONS]: can move documents from folder to home (root)', async ({ page }) => {
  const { sender, documents, folder } = await seedBulkActionsTestRequirements();

  const { prisma } = await import('@documenso/prisma');

  await prisma.envelope.updateMany({
    where: { id: documents[0].id },
    data: { folderId: folder.id },
  });

  await apiSignin({
    page,
    email: sender.user.email,
    redirectPath: `/t/${sender.team.url}/documents/f/${folder.id}`,
  });

  await expect(page.getByRole('link', { name: 'Bulk Test Doc 1' })).toBeVisible();

  await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();
  await expect(page.getByText('1 selected')).toBeVisible();

  await page.getByRole('button', { name: 'Move to Folder' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();

  await page.getByRole('button', { name: 'Home (No Folder)' }).click();

  await page.getByRole('button', { name: 'Move' }).click();

  await expectToastTextToBeVisible(page, 'Selected items have been moved.');

  await page.goto(`/t/${sender.team.url}/documents`);
  await expect(page.getByRole('link', { name: 'Bulk Test Doc 1' })).toBeVisible();

  await page.goto(`/t/${sender.team.url}/documents/f/${folder.id}`);
  await expect(page.getByRole('link', { name: 'Bulk Test Doc 1' })).not.toBeVisible();
});

test.describe('[BULK_MOVE_DOCUMENTS]: 四入口页一致性验证', () => {
  test('[BULK_MOVE_DOCUMENTS]: documents._index 页面使用 EnvelopesBulkMoveDialog 组件', async ({
    page,
  }) => {
    const { sender, folder } = await seedBulkActionsTestRequirements();

    await apiSignin({
      page,
      email: sender.user.email,
      redirectPath: `/t/${sender.team.url}/documents`,
    });

    await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();
    await page.getByRole('button', { name: 'Move to Folder' }).click();

    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Move Documents to Folder')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Home (No Folder)' })).toBeVisible();
    await expect(page.getByRole('button', { name: folder.name })).toBeVisible();
  });

  test('[BULK_MOVE_DOCUMENTS]: documents.f.$folderId._index 页面复用同一套批量移动组件', async ({
    page,
  }) => {
    const { sender, documents, folder } = await seedBulkActionsTestRequirements();

    const { prisma } = await import('@documenso/prisma');

    await prisma.envelope.updateMany({
      where: { id: documents[0].id },
      data: { folderId: folder.id },
    });

    const targetFolder = await seedBlankFolder(sender.user, sender.team.id, {
      createFolderOptions: {
        name: 'Target Folder 2',
        teamId: sender.team.id,
      },
    });

    await apiSignin({
      page,
      email: sender.user.email,
      redirectPath: `/t/${sender.team.url}/documents/f/${folder.id}`,
    });

    await expect(page.getByRole('link', { name: 'Bulk Test Doc 1' })).toBeVisible();

    await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();
    await expect(page.getByText('1 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Move to Folder' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await expect(page.getByText('Move Documents to Folder')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Home (No Folder)' })).toBeVisible();
    await expect(page.getByRole('button', { name: targetFolder.name })).toBeVisible();
  });

  test('[BULK_MOVE_DOCUMENTS]: 从文件夹内页面移动到另一个文件夹', async ({ page }) => {
    const { sender, documents, folder } = await seedBulkActionsTestRequirements();

    const { prisma } = await import('@documenso/prisma');

    await prisma.envelope.updateMany({
      where: { id: documents[0].id },
      data: { folderId: folder.id },
    });

    const targetFolder = await seedBlankFolder(sender.user, sender.team.id, {
      createFolderOptions: {
        name: 'Target Folder 2',
        teamId: sender.team.id,
      },
    });

    await apiSignin({
      page,
      email: sender.user.email,
      redirectPath: `/t/${sender.team.url}/documents/f/${folder.id}`,
    });

    await expect(page.getByRole('link', { name: 'Bulk Test Doc 1' })).toBeVisible();

    await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();
    await page.getByRole('button', { name: 'Move to Folder' }).click();

    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: targetFolder.name }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');

    await page.goto(`/t/${sender.team.url}/documents/f/${targetFolder.id}`);
    await expect(page.getByRole('link', { name: 'Bulk Test Doc 1' })).toBeVisible();

    await page.goto(`/t/${sender.team.url}/documents/f/${folder.id}`);
    await expect(page.getByRole('link', { name: 'Bulk Test Doc 1' })).not.toBeVisible();
  });

  test('[BULK_MOVE_DOCUMENTS]: 从文件夹内移动后选择被清空', async ({ page }) => {
    const { sender, documents, folder } = await seedBulkActionsTestRequirements();

    const { prisma } = await import('@documenso/prisma');

    await prisma.envelope.updateMany({
      where: { id: documents[0].id },
      data: { folderId: folder.id },
    });

    const targetFolder = await seedBlankFolder(sender.user, sender.team.id, {
      createFolderOptions: {
        name: 'Target Folder 2',
        teamId: sender.team.id,
      },
    });

    await apiSignin({
      page,
      email: sender.user.email,
      redirectPath: `/t/${sender.team.url}/documents/f/${folder.id}`,
    });

    await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();
    await expect(page.getByText('1 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Move to Folder' }).click();
    await page.getByRole('button', { name: targetFolder.name }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');
    await expect(page.getByText(/\d+ selected/)).not.toBeVisible();
  });

  test('[BULK_MOVE_DOCUMENTS]: 从文件夹内移出到 Home 后列表刷新', async ({ page }) => {
    const { sender, documents, folder } = await seedBulkActionsTestRequirements();

    const { prisma } = await import('@documenso/prisma');

    await prisma.envelope.updateMany({
      where: { id: documents[0].id },
      data: { folderId: folder.id },
    });

    await apiSignin({
      page,
      email: sender.user.email,
      redirectPath: `/t/${sender.team.url}/documents/f/${folder.id}`,
    });

    await expect(page.getByRole('link', { name: 'Bulk Test Doc 1' })).toBeVisible();

    await page.locator('tr', { hasText: 'Bulk Test Doc 1' }).getByRole('checkbox').click();
    await page.getByRole('button', { name: 'Move to Folder' }).click();

    await page.getByRole('button', { name: 'Home (No Folder)' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');

    await expect(page.getByRole('link', { name: 'Bulk Test Doc 1' })).not.toBeVisible();
  });
});
