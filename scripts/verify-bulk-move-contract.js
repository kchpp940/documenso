#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
let failed = false;

function check(condition, message) {
  if (condition) {
    console.log(`✅ ${message}`);
  } else {
    console.log(`❌ ${message}`);
    failed = true;
  }
}

function readFile(filePath) {
  const fullPath = path.join(rootDir, filePath);
  if (!fs.existsSync(fullPath)) {
    return null;
  }
  return fs.readFileSync(fullPath, 'utf-8');
}

console.log('\n========================================');
console.log('Bulk Move Contract Verification');
console.log('========================================\n');

console.log('--- 1. Four Entry Pages Reuse Verification ---');

const docFolderPage = readFile('apps/remix/app/routes/_authenticated+/t.$teamUrl+/documents.f.$folderId._index.tsx');
check(
  docFolderPage && docFolderPage.includes("import DocumentPage, { meta } from './documents._index'"),
  'documents.f.$folderId._index re-exports from documents._index'
);

const templateFolderPage = readFile('apps/remix/app/routes/_authenticated+/t.$teamUrl+/templates.f.$folderId._index.tsx');
check(
  templateFolderPage && templateFolderPage.includes("import TemplatesPage, { meta } from './templates._index'"),
  'templates.f.$folderId._index re-exports from templates._index'
);

const docHomePage = readFile('apps/remix/app/routes/_authenticated+/t.$teamUrl+/documents._index.tsx');
check(
  docHomePage && docHomePage.includes('EnvelopesBulkMoveDialog'),
  'documents._index uses EnvelopesBulkMoveDialog'
);

const templateHomePage = readFile('apps/remix/app/routes/_authenticated+/t.$teamUrl+/templates._index.tsx');
check(
  templateHomePage && templateHomePage.includes('EnvelopesBulkMoveDialog'),
  'templates._index uses EnvelopesBulkMoveDialog'
);

console.log('\n--- 2. Response Schema Verification ---');

const trpcTypes = readFile('packages/trpc/server/envelope-router/bulk-move-envelopes.types.ts');
check(
  trpcTypes && trpcTypes.includes("ZBulkMoveEnvelopesResponseSchema = z.object({\n  movedCount: z.number()"),
  'Response schema only contains movedCount'
);

check(
  trpcTypes && !trpcTypes.includes('failedIds'),
  'Response schema does not contain failedIds'
);

console.log('\n--- 3. Service Layer Implementation ---');

const serviceCode = readFile('packages/lib/server-only/envelope/bulk-move-envelopes.ts');
check(
  serviceCode && serviceCode.includes('prisma.envelope.updateMany'),
  'Service layer uses prisma.envelope.updateMany'
);

check(
  serviceCode && !serviceCode.includes('failedIds'),
  'Service layer does not contain failedIds'
);

check(
  serviceCode && !serviceCode.match(/for\s*\([^)]*\)\s*\{[^}]*update\s*\(/s),
  'Service layer does not use for-loop with update (逐项更新)'
);

check(
  serviceCode && !serviceCode.match(/forEach\s*\([^)]*\)\s*\{[^}]*update\s*\(/s),
  'Service layer does not use forEach with update'
);

console.log('\n--- 4. FolderType/EnvelopeType Mapping ---');

check(
  serviceCode && serviceCode.includes('mapEnvelopeTypeToFolderType'),
  'mapEnvelopeTypeToFolderType function exists'
);

check(
  serviceCode && serviceCode.includes("export const mapEnvelopeTypeToFolderType"),
  'mapEnvelopeTypeToFolderType is exported'
);

const folderTypeDef = readFile('packages/lib/types/folder-type.ts');
check(
  folderTypeDef && folderTypeDef.includes("FolderType = {\n  DOCUMENT: 'DOCUMENT',\n  TEMPLATE: 'TEMPLATE'"),
  'FolderType enum exists with DOCUMENT and TEMPLATE'
);

const mappingTest = readFile('packages/lib/server-only/envelope/bulk-move-envelopes.test.ts');
check(
  mappingTest && mappingTest.includes('FolderType/EnvelopeType 映射'),
  'FolderType/EnvelopeType mapping test exists'
);

console.log('\n--- 5. Test Files Existence ---');

const libTestExists = fs.existsSync(path.join(rootDir, 'packages/lib/server-only/envelope/bulk-move-envelopes.test.ts'));
check(libTestExists, 'Backend unit test file exists');

const trpcTestExists = fs.existsSync(path.join(rootDir, 'packages/trpc/server/envelope-router/bulk-move-envelopes.types.test.ts'));
check(trpcTestExists, 'tRPC types test file exists');

const e2eDocTest = readFile('packages/app-tests/e2e/documents/bulk-document-actions.spec.ts');
check(
  e2eDocTest && e2eDocTest.includes('[BULK_MOVE_DOCUMENTS]'),
  'Documents E2E bulk move tests exist'
);

const e2eTemplateTest = readFile('packages/app-tests/e2e/templates/bulk-template-actions.spec.ts');
check(
  e2eTemplateTest && e2eTemplateTest.includes('[BULK_MOVE_TEMPLATES]'),
  'Templates E2E bulk move tests exist'
);

console.log('\n========================================');
if (failed) {
  console.log('❌ Verification FAILED');
  process.exit(1);
} else {
  console.log('✅ All verifications PASSED');
  process.exit(0);
}
