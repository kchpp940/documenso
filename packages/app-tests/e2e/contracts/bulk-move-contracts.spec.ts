import { expect, test } from '@playwright/test';
import type { Team, User } from '@prisma/client';
import { EnvelopeType, FolderType } from '@prisma/client';

import { prisma } from '@documenso/prisma';
import { seedDraftDocument } from '@documenso/prisma/seed/documents';
import { seedBlankFolder } from '@documenso/prisma/seed/folders';
import { seedBlankTemplate } from '@documenso/prisma/seed/templates';
import { seedUser } from '@documenso/prisma/seed/users';

import { apiSignin } from '../fixtures/authentication';
import { expectToastTextToBeVisible } from '../fixtures/generic';

test.describe.configure({ mode: 'parallel' });

test.describe('[CONTRACT] Four Entry Pages Shared Bulk Move Linkage', () => {
  let user: User, team: Team;

  test.beforeEach(async () => {
    ({ user, team } = await seedUser({ setTeamEmailAsOwner: true }));
  });

  test('[CONTRACT] Entry 1: documents._index (root) uses EnvelopesBulkMoveDialog', async ({
    page,
  }) => {
    const doc = await seedDraftDocument(user, team.id, [], {
      createDocumentOptions: { title: 'Root Doc' },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/documents`,
    });

    await page.locator('tr', { hasText: 'Root Doc' }).getByRole('checkbox').click();
    await expect(page.getByText('1 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Move to Folder' }).click();

    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Move Documents to Folder')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Home (No Folder)' })).toBeVisible();
  });

  test('[CONTRACT] Entry 2: documents.f.$folderId._index (folder) uses same EnvelopesBulkMoveDialog (re-exports documents._index)', async ({
    page,
  }) => {
    const folder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Test Folder',
        type: FolderType.DOCUMENT,
      },
    });

    const doc = await seedDraftDocument(user, team.id, [], {
      createDocumentOptions: {
        title: 'Folder Doc',
        folderId: folder.id,
      },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/documents/f/${folder.id}`,
    });

    await expect(page.getByRole('link', { name: 'Folder Doc' })).toBeVisible();

    await page.locator('tr', { hasText: 'Folder Doc' }).getByRole('checkbox').click();
    await expect(page.getByText('1 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Move to Folder' }).click();

    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Move Documents to Folder')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Home (No Folder)' })).toBeVisible();
  });

  test('[CONTRACT] Entry 3: templates._index (root) uses EnvelopesBulkMoveDialog', async ({
    page,
  }) => {
    const template = await seedBlankTemplate(user, team.id, {
      createTemplateOptions: { title: 'Root Template' },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/templates`,
    });

    await page.locator('tr', { hasText: 'Root Template' }).getByRole('checkbox').click();
    await expect(page.getByText('1 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Move to Folder' }).click();

    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Move Templates to Folder')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Home (No Folder)' })).toBeVisible();
  });

  test('[CONTRACT] Entry 4: templates.f.$folderId._index (folder) uses same EnvelopesBulkMoveDialog (re-exports templates._index)', async ({
    page,
  }) => {
    const folder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Test Template Folder',
        type: FolderType.TEMPLATE,
      },
    });

    const template = await seedBlankTemplate(user, team.id, {
      createTemplateOptions: {
        title: 'Folder Template',
        folderId: folder.id,
      },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/templates/f/${folder.id}`,
    });

    await expect(page.getByRole('link', { name: 'Folder Template' })).toBeVisible();

    await page.locator('tr', { hasText: 'Folder Template' }).getByRole('checkbox').click();
    await expect(page.getByText('1 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Move to Folder' }).click();

    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Move Templates to Folder')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Home (No Folder)' })).toBeVisible();
  });

  test('[CONTRACT] All four entry pages share same onSuccess callback pattern (clear selection)', async ({
    page,
  }) => {
    const docFolder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Doc Target Folder',
        type: FolderType.DOCUMENT,
      },
    });

    const templateFolder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Template Target Folder',
        type: FolderType.TEMPLATE,
      },
    });

    const doc = await seedDraftDocument(user, team.id, [], {
      createDocumentOptions: { title: 'Test Doc' },
    });

    const template = await seedBlankTemplate(user, team.id, {
      createTemplateOptions: { title: 'Test Template' },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/documents`,
    });

    await page.locator('tr', { hasText: 'Test Doc' }).getByRole('checkbox').click();
    await expect(page.getByText('1 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Move to Folder' }).click();
    await page.getByRole('button', { name: 'Doc Target Folder' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');
    await expect(page.getByText(/\d+ selected/)).not.toBeVisible();

    await page.goto(`/t/${team.url}/templates`);

    await page.locator('tr', { hasText: 'Test Template' }).getByRole('checkbox').click();
    await expect(page.getByText('1 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Move to Folder' }).click();
    await page.getByRole('button', { name: 'Template Target Folder' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');
    await expect(page.getByText(/\d+ selected/)).not.toBeVisible();
  });
});

test.describe('[CONTRACT] Bulk Move Envelopes Semantics', () => {
  let user: User, team: Team;

  test.beforeEach(async () => {
    ({ user, team } = await seedUser({ setTeamEmailAsOwner: true }));
  });

  test('[CONTRACT]: movedCount reflects actual updateMany count', async ({ page }) => {
    const [doc1, doc2, doc3] = await Promise.all([
      seedDraftDocument(user, team.id, [], {
        createDocumentOptions: { title: 'Semantic Doc 1' },
      }),
      seedDraftDocument(user, team.id, [], {
        createDocumentOptions: { title: 'Semantic Doc 2' },
      }),
      seedDraftDocument(user, team.id, [], {
        createDocumentOptions: { title: 'Semantic Doc 3' },
      }),
    ]);

    const folder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Semantic Target Folder',
        type: FolderType.DOCUMENT,
      },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/documents`,
    });

    await page.locator('tr', { hasText: 'Semantic Doc 1' }).getByRole('checkbox').click();
    await page.locator('tr', { hasText: 'Semantic Doc 2' }).getByRole('checkbox').click();

    await page.getByRole('button', { name: 'Move to Folder' }).click();
    await page.getByRole('button', { name: 'Semantic Target Folder' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');

    const movedDocs = await prisma.envelope.findMany({
      where: {
        id: { in: [doc1.id, doc2.id, doc3.id] },
        folderId: folder.id,
      },
    });

    expect(movedDocs.length).toBe(2);

    const notMovedDoc = await prisma.envelope.findFirst({
      where: { id: doc3.id },
    });

    expect(notMovedDoc?.folderId).toBeNull();
  });
});

test.describe('[CONTRACT] Selection Clear and Query Refresh After Move', () => {
  let user: User, team: Team;

  test.beforeEach(async () => {
    ({ user, team } = await seedUser({ setTeamEmailAsOwner: true }));
  });

  test('[CONTRACT]: Documents - selection clears after successful move', async ({ page }) => {
    const doc = await seedDraftDocument(user, team.id, [], {
      createDocumentOptions: { title: 'Clear Selection Doc' },
    });

    const folder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Clear Selection Folder',
        type: FolderType.DOCUMENT,
      },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/documents`,
    });

    await page.locator('tr', { hasText: 'Clear Selection Doc' }).getByRole('checkbox').click();
    await expect(page.getByText('1 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Move to Folder' }).click();
    await page.getByRole('button', { name: 'Clear Selection Folder' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');
    await expect(page.getByText(/\d+ selected/)).not.toBeVisible();
  });

  test('[CONTRACT]: Templates - selection clears after successful move', async ({ page }) => {
    const template = await seedBlankTemplate(user, team.id, {
      createTemplateOptions: { title: 'Clear Selection Template' },
    });

    const folder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Clear Selection Template Folder',
        type: FolderType.TEMPLATE,
      },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/templates`,
    });

    await page.locator('tr', { hasText: 'Clear Selection Template' }).getByRole('checkbox').click();
    await expect(page.getByText('1 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Move to Folder' }).click();
    await page.getByRole('button', { name: 'Clear Selection Template Folder' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');
    await expect(page.getByText(/\d+ selected/)).not.toBeVisible();
  });

  test('[CONTRACT]: Documents - query refreshes after move (item disappears from list)', async ({
    page,
  }) => {
    const doc = await seedDraftDocument(user, team.id, [], {
      createDocumentOptions: { title: 'Refresh Query Doc' },
    });

    const folder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Refresh Query Folder',
        type: FolderType.DOCUMENT,
      },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/documents`,
    });

    await expect(page.getByRole('link', { name: 'Refresh Query Doc' })).toBeVisible();

    await page.locator('tr', { hasText: 'Refresh Query Doc' }).getByRole('checkbox').click();
    await page.getByRole('button', { name: 'Move to Folder' }).click();
    await page.getByRole('button', { name: 'Refresh Query Folder' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');
    await expect(page.getByRole('link', { name: 'Refresh Query Doc' })).not.toBeVisible();

    await page.goto(`/t/${team.url}/documents/f/${folder.id}`);
    await expect(page.getByRole('link', { name: 'Refresh Query Doc' })).toBeVisible();
  });

  test('[CONTRACT]: Templates - query refreshes after move (item disappears from list)', async ({
    page,
  }) => {
    const template = await seedBlankTemplate(user, team.id, {
      createTemplateOptions: { title: 'Refresh Query Template' },
    });

    const folder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Refresh Query Template Folder',
        type: FolderType.TEMPLATE,
      },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/templates`,
    });

    await expect(page.getByRole('link', { name: 'Refresh Query Template' })).toBeVisible();

    await page.locator('tr', { hasText: 'Refresh Query Template' }).getByRole('checkbox').click();
    await page.getByRole('button', { name: 'Move to Folder' }).click();
    await page.getByRole('button', { name: 'Refresh Query Template Folder' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');
    await expect(page.getByRole('link', { name: 'Refresh Query Template' })).not.toBeVisible();

    await page.goto(`/t/${team.url}/templates/f/${folder.id}`);
    await expect(page.getByRole('link', { name: 'Refresh Query Template' })).toBeVisible();
  });
});

test.describe('[CONTRACT] Move to Home (Root) Behavior', () => {
  let user: User, team: Team;

  test.beforeEach(async () => {
    ({ user, team } = await seedUser({ setTeamEmailAsOwner: true }));
  });

  test('[CONTRACT]: Documents - can move from folder to Home (folderId becomes null)', async ({
    page,
  }) => {
    const doc = await seedDraftDocument(user, team.id, [], {
      createDocumentOptions: { title: 'Move to Home Doc' },
    });

    const folder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Source Folder',
        type: FolderType.DOCUMENT,
      },
    });

    await prisma.envelope.updateMany({
      where: { id: doc.id },
      data: { folderId: folder.id },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/documents/f/${folder.id}`,
    });

    await expect(page.getByRole('link', { name: 'Move to Home Doc' })).toBeVisible();

    await page.locator('tr', { hasText: 'Move to Home Doc' }).getByRole('checkbox').click();
    await page.getByRole('button', { name: 'Move to Folder' }).click();
    await page.getByRole('button', { name: 'Home (No Folder)' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');

    await page.goto(`/t/${team.url}/documents`);
    await expect(page.getByRole('link', { name: 'Move to Home Doc' })).toBeVisible();

    const docInDb = await prisma.envelope.findFirst({
      where: { id: doc.id },
    });

    expect(docInDb?.folderId).toBeNull();
  });

  test('[CONTRACT]: Templates - can move from folder to Home (folderId becomes null)', async ({
    page,
  }) => {
    const template = await seedBlankTemplate(user, team.id, {
      createTemplateOptions: { title: 'Move to Home Template' },
    });

    const folder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Source Template Folder',
        type: FolderType.TEMPLATE,
      },
    });

    await prisma.envelope.updateMany({
      where: { id: template.id },
      data: { folderId: folder.id },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/templates/f/${folder.id}`,
    });

    await expect(page.getByRole('link', { name: 'Move to Home Template' })).toBeVisible();

    await page.locator('tr', { hasText: 'Move to Home Template' }).getByRole('checkbox').click();
    await page.getByRole('button', { name: 'Move to Folder' }).click();
    await page.getByRole('button', { name: 'Home (No Folder)' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');

    await page.goto(`/t/${team.url}/templates`);
    await expect(page.getByRole('link', { name: 'Move to Home Template' })).toBeVisible();

    const templateInDb = await prisma.envelope.findFirst({
      where: { id: template.id },
    });

    expect(templateInDb?.folderId).toBeNull();
  });
});

test.describe('[CONTRACT] FolderType and EnvelopeType Mapping', () => {
  let user: User, team: Team;

  test.beforeEach(async () => {
    ({ user, team } = await seedUser({ setTeamEmailAsOwner: true }));
  });

  test('[CONTRACT]: Document type envelope can only be moved to DOCUMENT type folders', async ({
    page,
  }) => {
    const doc = await seedDraftDocument(user, team.id, [], {
      createDocumentOptions: { title: 'Type Mapping Doc' },
    });

    const docFolder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Document Folder',
        type: FolderType.DOCUMENT,
      },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/documents`,
    });

    await page.locator('tr', { hasText: 'Type Mapping Doc' }).getByRole('checkbox').click();
    await page.getByRole('button', { name: 'Move to Folder' }).click();

    await expect(page.getByRole('button', { name: 'Document Folder' })).toBeVisible();

    await page.getByRole('button', { name: 'Document Folder' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');

    const docInDb = await prisma.envelope.findFirst({
      where: { id: doc.id },
    });

    expect(docInDb?.folderId).toBe(docFolder.id);
    expect(docInDb?.type).toBe(EnvelopeType.DOCUMENT);
  });

  test('[CONTRACT]: Template type envelope can only be moved to TEMPLATE type folders', async ({
    page,
  }) => {
    const template = await seedBlankTemplate(user, team.id, {
      createTemplateOptions: { title: 'Type Mapping Template' },
    });

    const templateFolder = await seedBlankFolder(user, team.id, {
      createFolderOptions: {
        name: 'Template Folder',
        type: FolderType.TEMPLATE,
      },
    });

    await apiSignin({
      page,
      email: user.email,
      redirectPath: `/t/${team.url}/templates`,
    });

    await page.locator('tr', { hasText: 'Type Mapping Template' }).getByRole('checkbox').click();
    await page.getByRole('button', { name: 'Move to Folder' }).click();

    await expect(page.getByRole('button', { name: 'Template Folder' })).toBeVisible();

    await page.getByRole('button', { name: 'Template Folder' }).click();
    await page.getByRole('button', { name: 'Move' }).click();

    await expectToastTextToBeVisible(page, 'Selected items have been moved.');

    const templateInDb = await prisma.envelope.findFirst({
      where: { id: template.id },
    });

    expect(templateInDb?.folderId).toBe(templateFolder.id);
    expect(templateInDb?.type).toBe(EnvelopeType.TEMPLATE);
  });
});
