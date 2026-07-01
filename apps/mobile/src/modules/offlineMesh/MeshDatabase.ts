import * as SQLite from 'expo-sqlite';
import { MeshMessage, MeshMessageType } from './MeshMessage';

let db: SQLite.SQLiteDatabase | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;

  db = await SQLite.openDatabaseAsync('mesh_messages.db');
  await createTables();
  return db;
}

async function createTables(): Promise<void> {
  const database = db!;

  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS mesh_messages (
      id TEXT PRIMARY KEY,
      senderId TEXT NOT NULL,
      type TEXT NOT NULL,
      payload TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      ttl INTEGER NOT NULL DEFAULT 10,
      hopCount INTEGER NOT NULL DEFAULT 0,
      forwarded INTEGER NOT NULL DEFAULT 0,
      synced INTEGER NOT NULL DEFAULT 0
    )
  `);

  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS seen_messages (
      messageId TEXT NOT NULL,
      deviceId TEXT NOT NULL,
      receivedAt INTEGER NOT NULL,
      PRIMARY KEY (messageId, deviceId)
    )
  `);

  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS mesh_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);

  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS pending_alerts (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      message TEXT,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      createdAt INTEGER NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0
    )
  `);

  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_mesh_messages_forwarded
    ON mesh_messages (forwarded)
  `);

  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_mesh_messages_type
    ON mesh_messages (type)
  `);

  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_seen_messages_messageId
    ON seen_messages (messageId)
  `);

  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_pending_alerts_synced
    ON pending_alerts (synced)
  `);
}

export async function saveMessage(message: MeshMessage): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    `INSERT OR REPLACE INTO mesh_messages (id, senderId, type, payload, createdAt, ttl, hopCount, forwarded, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [
      message.id,
      message.senderId,
      message.type,
      JSON.stringify(message.payload),
      message.createdAt,
      message.ttl,
      message.hopCount,
      message.forwarded ? 1 : 0,
    ],
  );
}

export async function getUnforwardedMessages(): Promise<MeshMessage[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<any>(
    `SELECT * FROM mesh_messages WHERE forwarded = 0 AND ttl > 0 ORDER BY createdAt ASC`,
  );
  return parseResults(rows);
}

export async function markForwarded(messageId: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(`UPDATE mesh_messages SET forwarded = 1 WHERE id = ?`, [messageId]);
}

export async function getPendingSyncMessages(): Promise<MeshMessage[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<any>(
    `SELECT * FROM mesh_messages WHERE synced = 0 ORDER BY createdAt ASC`,
  );
  return parseResults(rows);
}

export async function markSynced(messageId: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(`UPDATE mesh_messages SET synced = 1 WHERE id = ?`, [messageId]);
}

export async function messageExists(messageId: string): Promise<boolean> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<any>(
    `SELECT 1 as exists_flag FROM mesh_messages WHERE id = ? LIMIT 1`,
    [messageId],
  );
  return !!row;
}

export async function markSeen(messageId: string, deviceId: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    `INSERT OR IGNORE INTO seen_messages (messageId, deviceId, receivedAt) VALUES (?, ?, ?)`,
    [messageId, deviceId, Date.now()],
  );
}

export async function isSeen(messageId: string, deviceId: string): Promise<boolean> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<any>(
    `SELECT 1 as exists_flag FROM seen_messages WHERE messageId = ? AND deviceId = ? LIMIT 1`,
    [messageId, deviceId],
  );
  return !!row;
}

export async function getStats(): Promise<{
  totalMessages: number;
  pendingForward: number;
  pendingSync: number;
}> {
  const database = await getDatabase();
  const totalRow = await database.getFirstAsync<any>(`SELECT COUNT(*) as count FROM mesh_messages`);
  const forwardRow = await database.getFirstAsync<any>(
    `SELECT COUNT(*) as count FROM mesh_messages WHERE forwarded = 0 AND ttl > 0`,
  );
  const syncRow = await database.getFirstAsync<any>(
    `SELECT COUNT(*) as count FROM mesh_messages WHERE synced = 0`,
  );

  return {
    totalMessages: totalRow?.count ?? 0,
    pendingForward: forwardRow?.count ?? 0,
    pendingSync: syncRow?.count ?? 0,
  };
}

export async function savePendingAlert(
  id: string,
  type: string,
  latitude: number,
  longitude: number,
  message?: string,
): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    `INSERT OR REPLACE INTO pending_alerts (id, type, message, latitude, longitude, createdAt, synced)
     VALUES (?, ?, ?, ?, ?, ?, 0)`,
    [id, type, message || null, latitude, longitude, Date.now()],
  );
}

export async function getPendingAlerts(): Promise<
  {
    id: string;
    type: string;
    message: string | null;
    latitude: number;
    longitude: number;
    createdAt: number;
  }[]
> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<any>(
    `SELECT * FROM pending_alerts WHERE synced = 0 ORDER BY createdAt ASC`,
  );
  return rows.map((row: any) => ({
    id: row.id,
    type: row.type,
    message: row.message,
    latitude: row.latitude,
    longitude: row.longitude,
    createdAt: row.createdAt,
  }));
}

export async function markAlertSynced(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(`UPDATE pending_alerts SET synced = 1 WHERE id = ?`, [id]);
}

export async function saveConfig(key: string, value: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(`INSERT OR REPLACE INTO mesh_config (key, value) VALUES (?, ?)`, [
    key,
    value,
  ]);
}

export async function getConfig(key: string): Promise<string | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<any>(
    `SELECT value FROM mesh_config WHERE key = ? LIMIT 1`,
    [key],
  );
  return row?.value ?? null;
}

export async function deleteOldMessages(
  olderThan: number = 7 * 24 * 60 * 60 * 1000,
): Promise<void> {
  const database = await getDatabase();
  const cutoff = Date.now() - olderThan;
  await database.runAsync(`DELETE FROM mesh_messages WHERE createdAt < ? AND synced = 1`, [cutoff]);
  await database.runAsync(`DELETE FROM seen_messages WHERE receivedAt < ?`, [cutoff]);
}

function parseResults(rows: any[]): MeshMessage[] {
  return rows.map((row: any) => ({
    id: row.id,
    senderId: row.senderId,
    type: row.type as MeshMessageType,
    payload: JSON.parse(row.payload),
    createdAt: row.createdAt,
    ttl: row.ttl,
    hopCount: row.hopCount,
    forwarded: row.forwarded === 1,
  }));
}
