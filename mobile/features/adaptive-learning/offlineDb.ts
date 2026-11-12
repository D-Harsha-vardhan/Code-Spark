import * as SQLite from "expo-sqlite";

import { syncOfflineSubmissions } from "./learningApi";
import type { LessonDetail } from "./types";

let dbInstance: SQLite.SQLiteDatabase | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync("edunexus_learning.db");
    await dbInstance.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS cached_lessons (
        id TEXT PRIMARY KEY NOT NULL,
        concept_id TEXT NOT NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        content TEXT NOT NULL,
        language TEXT NOT NULL,
        estimated_minutes INTEGER NOT NULL,
        cached_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS pending_submissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        concept_id TEXT NOT NULL,
        quiz_id TEXT NOT NULL,
        selected_option INTEGER NOT NULL,
        is_correct INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  }
  return dbInstance;
}

export async function cacheLessonOffline(lesson: LessonDetail): Promise<void> {
  try {
    const db = await getDb();
    await db.runAsync(
      `INSERT OR REPLACE INTO cached_lessons 
       (id, concept_id, title, summary, content, language, estimated_minutes, cached_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        lesson.id,
        lesson.concept_id,
        lesson.title,
        lesson.summary,
        lesson.content,
        lesson.language,
        lesson.estimated_minutes,
        new Date().toISOString(),
      ]
    );
  } catch (err) {
    console.warn("Could not cache lesson offline:", err);
  }
}

export async function getCachedLessonOffline(lessonId: string): Promise<LessonDetail | null> {
  try {
    const db = await getDb();
    const row = await db.getFirstAsync<any>(
      `SELECT * FROM cached_lessons WHERE id = ? LIMIT 1;`,
      [lessonId]
    );
    if (!row) return null;
    return {
      id: row.id,
      concept_id: row.concept_id,
      subject_id: "",
      title: row.title,
      summary: row.summary,
      content: row.content,
      language: row.language,
      estimated_minutes: row.estimated_minutes,
      source_references: [],
    };
  } catch {
    return null;
  }
}

export async function queuePendingQuizSubmission(
  conceptId: string,
  quizId: string,
  selectedOption: number,
  isCorrect: boolean
): Promise<void> {
  try {
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO pending_submissions (concept_id, quiz_id, selected_option, is_correct, created_at)
       VALUES (?, ?, ?, ?, ?);`,
      [conceptId, quizId, selectedOption, isCorrect ? 1 : 0, new Date().toISOString()]
    );
  } catch (err) {
    console.warn("Could not queue pending submission:", err);
  }
}

export async function getPendingSubmissionCount(): Promise<number> {
  try {
    const db = await getDb();
    const row = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM pending_submissions;`
    );
    return row?.count ?? 0;
  } catch {
    return 0;
  }
}

export async function syncPendingSubmissions(): Promise<{ synced: number; error?: string }> {
  try {
    const db = await getDb();
    const rows = await db.getAllAsync<{
      id: number;
      concept_id: string;
      quiz_id: string;
      selected_option: number;
      is_correct: number;
      created_at: string;
    }>(`SELECT * FROM pending_submissions ORDER BY id ASC;`);

    if (rows.length === 0) return { synced: 0 };

    const payload = rows.map((r) => ({
      concept_id: r.concept_id,
      quiz_id: r.quiz_id,
      selected_option: r.selected_option,
      is_correct: Boolean(r.is_correct),
      submitted_at: r.created_at,
    }));

    const res = await syncOfflineSubmissions(payload);
    await db.runAsync(`DELETE FROM pending_submissions;`);
    return { synced: res.synced_count };
  } catch (err) {
    return { synced: 0, error: err instanceof Error ? err.message : "Sync failed" };
  }
}

