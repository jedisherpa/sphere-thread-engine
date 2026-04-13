import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  COMPETITIVE_PARITY_SCHEMA_VERSION,
  resumableSessionRecordSchema,
  sessionSnapshotSchema,
  type ResumableSessionRecord,
  type SessionSnapshotRecord
} from './competitiveParityContracts.js';

export class TaskGraphStore {
  constructor(private readonly baseDir: string) {}

  snapshotPath(sessionId: string): string {
    return path.join(this.baseDir, `${sessionId}.snapshot.json`);
  }

  metadataPath(sessionId: string): string {
    return path.join(this.baseDir, `${sessionId}.session.json`);
  }

  createSessionRecord(input: {
    sessionId: string;
    traceId: string;
    rootNodeId: string;
    eventLogPath: string;
  }): ResumableSessionRecord {
    return resumableSessionRecordSchema.parse({
      schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION,
      sessionId: input.sessionId,
      traceId: input.traceId,
      rootNodeId: input.rootNodeId,
      eventLogPath: input.eventLogPath,
      snapshotPath: this.snapshotPath(input.sessionId)
    });
  }

  async saveSession(session: ResumableSessionRecord): Promise<void> {
    const target = this.metadataPath(session.sessionId);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, JSON.stringify(session, null, 2), 'utf8');
  }

  async loadSession(sessionId: string): Promise<ResumableSessionRecord> {
    const target = this.metadataPath(sessionId);
    const content = await readFile(target, 'utf8');
    return resumableSessionRecordSchema.parse(JSON.parse(content));
  }

  async saveSnapshot(snapshot: SessionSnapshotRecord): Promise<void> {
    const target = this.snapshotPath(snapshot.session.sessionId);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, JSON.stringify(snapshot, null, 2), 'utf8');
  }

  async loadSnapshot(sessionId: string): Promise<SessionSnapshotRecord> {
    const target = this.snapshotPath(sessionId);
    const content = await readFile(target, 'utf8');
    return sessionSnapshotSchema.parse(JSON.parse(content));
  }

  async listSessions(): Promise<ResumableSessionRecord[]> {
    await mkdir(this.baseDir, { recursive: true });
    const entries = await readdir(this.baseDir);
    const sessionFiles = entries.filter((entry) => entry.endsWith('.session.json'));
    const sessions = await Promise.all(
      sessionFiles.map(async (entry) => {
        const content = await readFile(path.join(this.baseDir, entry), 'utf8');
        return resumableSessionRecordSchema.parse(JSON.parse(content));
      })
    );
    return sessions.sort((a, b) => a.sessionId.localeCompare(b.sessionId));
  }
}
