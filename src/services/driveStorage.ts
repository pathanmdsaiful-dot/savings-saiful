import type { AppData, BackupFileItem, CloudFileInfo } from '../types/savings';
import { sanitizeAppData, validateAndNormalizeAppData } from '../lib/savingsEngine';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export const PRIMARY_DATA_FILENAME = 'daily_savings_data.json';
export const BACKUP_FILE_PREFIX = 'daily_savings_backup_';

export class DriveAuthError extends Error {
  constructor(message = 'Your Google Drive session has expired. Please reconnect your account.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export class DriveNetworkError extends Error {
  constructor(message = 'Unable to reach Google Drive. Check your internet connection.') {
    super(message);
    this.name = 'DriveNetworkError';
  }
}

export class DriveConflictError extends Error {
  public remoteFileMeta: CloudFileInfo;
  public remoteData: AppData;

  constructor(remoteFileMeta: CloudFileInfo, remoteData: AppData) {
    super(
      'Newer changes were found in Google Drive from another device or session. Choose which version to keep.'
    );
    this.name = 'DriveConflictError';
    this.remoteFileMeta = remoteFileMeta;
    this.remoteData = remoteData;
  }
}

async function driveFetch(
  url: string,
  token: string,
  options: RequestInit = {}
): Promise<Response> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new DriveNetworkError('You are offline. Cloud saving is unavailable.');
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new DriveNetworkError();
  }

  if (response.status === 401) {
    throw new DriveAuthError();
  }

  if (response.status === 403) {
    const errText = await response.text().catch(() => '');
    if (errText.includes('insufficient') || errText.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT')) {
      throw new DriveAuthError(
        'Missing Google Drive permission. Please sign in again and allow app data folder access.'
      );
    }
    throw new Error(`Google Drive access denied (403): ${errText || 'Permission refused.'}`);
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Google Drive request failed (${response.status}): ${errText || response.statusText}`);
  }

  return response;
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  jsonContent: string
): { body: string; contentType: string } {
  const boundary = `dailysavings_boundary_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${jsonContent}\r\n` +
    `--${boundary}--`;

  return {
    body,
    contentType: `multipart/related; boundary=${boundary}`,
  };
}

/**
 * Finds the user's primary daily_savings_data.json file in appDataFolder.
 * Returns null strictly when Google Drive confirms no matching file exists.
 */
export async function findPrimaryDataFile(token: string): Promise<CloudFileInfo | null> {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name = '${PRIMARY_DATA_FILENAME}' and trashed = false`,
    fields: 'files(id, name, mimeType, size, modifiedTime, createdTime, headRevisionId, appProperties)',
    orderBy: 'modifiedTime desc',
    pageSize: '5',
  });

  const res = await driveFetch(`${DRIVE_API_BASE}/files?${params.toString()}`, token);
  const payload = (await res.json()) as { files?: CloudFileInfo[] };

  if (!payload.files || payload.files.length === 0) {
    return null;
  }
  return payload.files[0];
}

export async function fetchFileMetadata(token: string, fileId: string): Promise<CloudFileInfo> {
  const params = new URLSearchParams({
    fields: 'id, name, mimeType, size, modifiedTime, createdTime, headRevisionId, appProperties',
  });
  const res = await driveFetch(`${DRIVE_API_BASE}/files/${fileId}?${params.toString()}`, token);
  return (await res.json()) as CloudFileInfo;
}

export async function downloadFileJson(token: string, fileId: string): Promise<AppData> {
  const res = await driveFetch(`${DRIVE_API_BASE}/files/${fileId}?alt=media`, token);
  const rawJson = (await res.json()) as unknown;
  return validateAndNormalizeAppData(rawJson);
}

/**
 * Loads existing savings data from Drive, or signals isNewFile = true if none exists.
 */
export async function loadCloudData(
  token: string
): Promise<{ fileMeta: CloudFileInfo | null; data: AppData | null; isNewFile: boolean }> {
  const existing = await findPrimaryDataFile(token);
  if (!existing) {
    return { fileMeta: null, data: null, isNewFile: true };
  }
  const data = await downloadFileJson(token, existing.id);
  return { fileMeta: existing, data, isNewFile: false };
}

/**
 * Creates a brand-new daily_savings_data.json inside appDataFolder.
 * First checks again that no file exists so we never create a duplicate or clobber data.
 */
export async function createPrimaryDataFile(
  token: string,
  data: AppData
): Promise<{ fileMeta: CloudFileInfo; data: AppData }> {
  const alreadyExists = await findPrimaryDataFile(token);
  if (alreadyExists) {
    const existingData = await downloadFileJson(token, alreadyExists.id);
    throw new DriveConflictError(alreadyExists, existingData);
  }

  const sanitized = sanitizeAppData(data);
  const jsonContent = JSON.stringify(sanitized, null, 2);

  const metadata = {
    name: PRIMARY_DATA_FILENAME,
    parents: ['appDataFolder'],
    mimeType: 'application/json',
    appProperties: {
      appType: 'daily_savings_365',
      revision: String(sanitized.revision),
      updatedAt: sanitized.updatedAt,
    },
  };

  const { body, contentType } = buildMultipartBody(metadata, jsonContent);
  const params = new URLSearchParams({
    uploadType: 'multipart',
    fields: 'id, name, mimeType, size, modifiedTime, createdTime, headRevisionId, appProperties',
  });

  const res = await driveFetch(`${DRIVE_UPLOAD_BASE}/files?${params.toString()}`, token, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body,
  });

  const fileMeta = (await res.json()) as CloudFileInfo;
  return { fileMeta, data: sanitized };
}

/**
 * Updates daily_savings_data.json with revision tracking and conflict detection.
 * If forceOverwrite is false and remote revision > expectedRevision, throws DriveConflictError.
 */
export async function savePrimaryDataFile(
  token: string,
  fileId: string,
  data: AppData,
  expectedRevision: number,
  forceOverwrite = false
): Promise<{ fileMeta: CloudFileInfo; data: AppData }> {
  // Check remote revision first to prevent silent overwrites across devices
  if (!forceOverwrite) {
    const remoteMeta = await fetchFileMetadata(token, fileId);
    const remoteRevision = Number(remoteMeta.appProperties?.revision ?? 0);
    if (remoteRevision > expectedRevision) {
      const remoteData = await downloadFileJson(token, fileId);
      throw new DriveConflictError(remoteMeta, remoteData);
    }
  }

  const nextRevision = Math.max(expectedRevision + 1, data.revision + 1);
  const now = new Date().toISOString();
  const sanitized = sanitizeAppData({
    ...data,
    revision: nextRevision,
    updatedAt: now,
    backupMetadata: {
      ...data.backupMetadata,
      lastSyncedAt: now,
    },
  });

  const jsonContent = JSON.stringify(sanitized, null, 2);
  const metadata = {
    name: PRIMARY_DATA_FILENAME,
    mimeType: 'application/json',
    appProperties: {
      appType: 'daily_savings_365',
      revision: String(sanitized.revision),
      updatedAt: sanitized.updatedAt,
    },
  };

  const { body, contentType } = buildMultipartBody(metadata, jsonContent);
  const params = new URLSearchParams({
    uploadType: 'multipart',
    fields: 'id, name, mimeType, size, modifiedTime, createdTime, headRevisionId, appProperties',
  });

  const res = await driveFetch(`${DRIVE_UPLOAD_BASE}/files/${fileId}?${params.toString()}`, token, {
    method: 'PATCH',
    headers: { 'Content-Type': contentType },
    body,
  });

  const fileMeta = (await res.json()) as CloudFileInfo;
  return { fileMeta, data: sanitized };
}

/**
 * Lists versioned backup snapshots stored inside Google Drive appDataFolder.
 */
export async function listDriveBackups(token: string): Promise<BackupFileItem[]> {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name contains '${BACKUP_FILE_PREFIX}' and trashed = false`,
    fields: 'files(id, name, size, createdTime, modifiedTime, appProperties)',
    orderBy: 'createdTime desc',
    pageSize: '30',
  });

  const res = await driveFetch(`${DRIVE_API_BASE}/files?${params.toString()}`, token);
  const payload = (await res.json()) as { files?: CloudFileInfo[] };

  return (payload.files ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    size: Number(f.size ?? 0),
    createdTime: f.createdTime ?? f.modifiedTime ?? '',
    modifiedTime: f.modifiedTime ?? f.createdTime ?? '',
    revision: f.appProperties?.revision,
    transactionCount: f.appProperties?.txCount ? Number(f.appProperties.txCount) : undefined,
    totalSaved: f.appProperties?.totalSaved ? Number(f.appProperties.totalSaved) : undefined,
    label: f.appProperties?.label,
  }));
}

/**
 * Creates a timestamped versioned backup snapshot in Google Drive appDataFolder.
 */
export async function createDriveBackup(
  token: string,
  data: AppData,
  label = 'Manual Snapshot'
): Promise<BackupFileItem> {
  const sanitized = sanitizeAppData(data);
  const now = new Date();
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  const filename = `${BACKUP_FILE_PREFIX}${stamp}.json`;
  const totalSaved = sanitized.transactions
    .filter((t) => t.challengeId === sanitized.activeChallenge.id)
    .reduce((sum, t) => sum + t.amount, 0);

  const metadata = {
    name: filename,
    parents: ['appDataFolder'],
    mimeType: 'application/json',
    appProperties: {
      appType: 'daily_savings_backup',
      revision: String(sanitized.revision),
      txCount: String(sanitized.transactions.length),
      totalSaved: String(Math.round(totalSaved * 100) / 100),
      label: label.slice(0, 60),
    },
  };

  const jsonContent = JSON.stringify(sanitized, null, 2);
  const { body, contentType } = buildMultipartBody(metadata, jsonContent);
  const params = new URLSearchParams({
    uploadType: 'multipart',
    fields: 'id, name, size, createdTime, modifiedTime, appProperties',
  });

  const res = await driveFetch(`${DRIVE_UPLOAD_BASE}/files?${params.toString()}`, token, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body,
  });

  const f = (await res.json()) as CloudFileInfo;
  return {
    id: f.id,
    name: f.name,
    size: Number(f.size ?? jsonContent.length),
    createdTime: f.createdTime ?? now.toISOString(),
    modifiedTime: f.modifiedTime ?? now.toISOString(),
    revision: f.appProperties?.revision,
    transactionCount: sanitized.transactions.length,
    totalSaved: Math.round(totalSaved * 100) / 100,
    label,
  };
}

/**
 * Deletes a specific backup file from Google Drive appDataFolder.
 */
export async function deleteDriveBackup(token: string, fileId: string): Promise<void> {
  await driveFetch(`${DRIVE_API_BASE}/files/${fileId}`, token, {
    method: 'DELETE',
  });
}
