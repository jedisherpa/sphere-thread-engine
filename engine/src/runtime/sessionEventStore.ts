import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  createSessionEventRecord,
  sessionEventRecordSchema,
  type SessionEventRecord
} from './competitiveParityContracts.js';

export class SessionEventStore {
  constructor(private readonly baseDir: string) {}

  eventLogPath(sessionId: string): string {
    return path.join(this.baseDir, `${sessionId}.events.ndjson`);
  }

  async append(input: {
    sessionId: string;
    eventIndex: number;
    eventType: string;
    payload?: unknown;
  }): Promise<SessionEventRecord> {
    const event = createSessionEventRecord(input);
    const filePath = this.eventLogPath(input.sessionId);
    await mkdir(path.dirname(filePath), { recursive: true });
    const line = `${JSON.stringify(event)}\n`;
    const existing = await this.read(input.sessionId).catch(() => []);
    await writeFile(filePath, `${existing.map((item) => JSON.stringify(item)).join('\n')}${existing.length ? '\n' : ''}${line}`, 'utf8');
    return event;
  }

  async read(sessionId: string): Promise<SessionEventRecord[]> {
    const filePath = this.eventLogPath(sessionId);
    const content = await readFile(filePath, 'utf8');
    return content
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => sessionEventRecordSchema.parse(JSON.parse(line)));
  }
}
