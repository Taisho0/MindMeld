import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as SQLite from "expo-sqlite";
import {
  recognizeText,
  type TextRecognitionOptions,
} from "@dariyd/react-native-text-recognition";

export type StudyCard = {
  id: string;
  term: string;
  definition: string;
  interval: number;
  repetitions: number;
  ease: number;
  dueAt: number;
  lastQuality?: number;
};

export type StudyModule = {
  id: string;
  title: string;
  fileName: string;
  extractedText: string;
  cards: StudyCard[];
  createdAt: number;
};

export type StudyMode =
  "Flashcards" | "Quiz" | "Timed" | "Sequence" | "Matching";

export type StudySession = {
  id: string;
  moduleId: string;
  mode: StudyMode;
  startedAt: number;
  endedAt: number | null;
  durationSeconds: number;
  score: number;
  total: number;
  focusLosses: number;
};

export type StudyAnswer = {
  id: number;
  sessionId: string;
  cardId: string;
  correct: boolean;
  quality: number | null;
  answeredAt: number;
};

export type StudyHistory = {
  sessions: StudySession[];
  answers: StudyAnswer[];
};

export type StudyBackup = {
  version: 2;
  exportedAt: string;
  modules: StudyModule[];
  sessions: StudySession[];
  answers: Omit<StudyAnswer, "id">[];
  displayName: string | null;
  onboardingCompleted: string | null;
};

const DATABASE_NAME = "mindmeld.db";
const LEGACY_MODULES_KEY = "@mindmeld_modules";
const PENDING_MODULE_KEY = "@mindmeld_pending_module";
let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;
const STUDY_MODES: StudyMode[] = [
  "Flashcards",
  "Quiz",
  "Timed",
  "Sequence",
  "Matching",
];

function isStudyCard(value: unknown): value is StudyCard {
  if (!value || typeof value !== "object") return false;
  const card = value as Partial<StudyCard>;
  return (
    typeof card.id === "string" &&
    typeof card.term === "string" &&
    typeof card.definition === "string" &&
    Number.isFinite(card.interval) &&
    Number.isFinite(card.repetitions) &&
    Number.isFinite(card.ease) &&
    Number.isFinite(card.dueAt) &&
    (card.lastQuality === undefined ||
      (Number.isInteger(card.lastQuality) &&
        card.lastQuality >= 0 &&
        card.lastQuality <= 5))
  );
}

function isStudyModule(value: unknown): value is StudyModule {
  if (!value || typeof value !== "object") return false;
  const module = value as Partial<StudyModule>;
  return (
    typeof module.id === "string" &&
    typeof module.title === "string" &&
    typeof module.fileName === "string" &&
    typeof module.extractedText === "string" &&
    Number.isFinite(module.createdAt) &&
    Array.isArray(module.cards) &&
    module.cards.every(isStudyCard)
  );
}

function isStudySession(value: unknown): value is StudySession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<StudySession>;
  return (
    typeof session.id === "string" &&
    typeof session.moduleId === "string" &&
    STUDY_MODES.includes(session.mode as StudyMode) &&
    Number.isFinite(session.startedAt) &&
    (session.endedAt === null || Number.isFinite(session.endedAt)) &&
    Number.isFinite(session.durationSeconds) &&
    Number.isFinite(session.score) &&
    Number.isFinite(session.total) &&
    Number.isFinite(session.focusLosses)
  );
}

function isStudyAnswer(value: unknown): value is Omit<StudyAnswer, "id"> {
  if (!value || typeof value !== "object") return false;
  const answer = value as Partial<Omit<StudyAnswer, "id">>;
  return (
    typeof answer.sessionId === "string" &&
    typeof answer.cardId === "string" &&
    typeof answer.correct === "boolean" &&
    (answer.quality === null ||
      (typeof answer.quality === "number" &&
        Number.isInteger(answer.quality) &&
        answer.quality >= 0 &&
        answer.quality <= 5)) &&
    Number.isFinite(answer.answeredAt)
  );
}

export function fisherYatesShuffle<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function sm2(card: StudyCard, quality: number): StudyCard {
  if (!Number.isInteger(quality) || quality < 0 || quality > 5) {
    throw new RangeError("SM-2 quality must be an integer from 0 to 5.");
  }

  const ease = Math.max(
    1.3,
    card.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)),
  );
  const repetitions = quality < 3 ? 0 : card.repetitions + 1;
  const interval =
    quality < 3
      ? 1
      : repetitions === 1
        ? 1
        : repetitions === 2
          ? 6
          : Math.max(1, Math.round(card.interval * ease));

  return {
    ...card,
    ease,
    repetitions,
    interval,
    lastQuality: quality,
    dueAt: Date.now() + interval * 24 * 60 * 60 * 1000,
  };
}

export function createCards(text: string): StudyCard[] {
  const cleaned = text.replace(/\r/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const pairs: [string, string][] = [];
  const separatorPattern =
    /([^.!?;\n]{3,80})\s*(?:—|–|-|:|=)\s*([^.!?;\n]{8,180})/g;
  let match: RegExpExecArray | null;

  while ((match = separatorPattern.exec(cleaned)) !== null) {
    pairs.push([match[1].trim(), match[2].trim()]);
  }

  if (pairs.length === 0) {
    const sentences = cleaned
      .split(/(?<=[.!?])\s+/)
      .map((sentence) => sentence.trim())
      .filter((sentence) => sentence.length > 20);

    sentences.slice(0, 30).forEach((sentence) => {
      const words = sentence.split(" ");
      if (words.length >= 7) {
        const midpoint = Math.max(2, Math.floor(words.length * 0.35));
        pairs.push([
          words.slice(0, midpoint).join(" "),
          words.slice(midpoint).join(" "),
        ]);
      }
    });
  }

  return pairs.slice(0, 30).map(([term, definition], index) => ({
    id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
    term,
    definition,
    interval: 0,
    repetitions: 0,
    ease: 2.5,
    dueAt: Date.now(),
  }));
}

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;
        CREATE TABLE IF NOT EXISTS modules (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          file_name TEXT NOT NULL,
          extracted_text TEXT NOT NULL,
          created_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS app_meta (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS cards (
          id TEXT PRIMARY KEY NOT NULL,
          module_id TEXT NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
          term TEXT NOT NULL,
          definition TEXT NOT NULL,
          interval INTEGER NOT NULL,
          repetitions INTEGER NOT NULL,
          ease REAL NOT NULL,
          due_at INTEGER NOT NULL,
          last_quality INTEGER
        );
        CREATE INDEX IF NOT EXISTS cards_due_idx ON cards(module_id, due_at);
        CREATE TABLE IF NOT EXISTS study_sessions (
          id TEXT PRIMARY KEY NOT NULL,
          module_id TEXT NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
          mode TEXT NOT NULL,
          started_at INTEGER NOT NULL,
          ended_at INTEGER,
          duration_seconds INTEGER NOT NULL DEFAULT 0,
          score INTEGER NOT NULL DEFAULT 0,
          total INTEGER NOT NULL DEFAULT 0,
          focus_losses INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS study_answers (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          session_id TEXT NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
          card_id TEXT NOT NULL,
          correct INTEGER NOT NULL,
          quality INTEGER,
          answered_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS answers_session_idx ON study_answers(session_id);
      `);
      await migrateLegacyModules(db);
      const resumedAt = Date.now();
      await db.runAsync(
        `UPDATE study_sessions
          SET ended_at = ?, duration_seconds = MAX(0, CAST((? - started_at) / 1000 AS INTEGER))
          WHERE ended_at IS NULL`,
        resumedAt,
        resumedAt,
      );
      return db;
    })().catch((error) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

async function migrateLegacyModules(db: SQLite.SQLiteDatabase): Promise<void> {
  const migration = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_meta WHERE key = ?",
    "async_storage_modules_migrated",
  );
  if (migration?.value === "done") {
    if (await AsyncStorage.getItem(LEGACY_MODULES_KEY)) {
      await AsyncStorage.removeItem(LEGACY_MODULES_KEY);
    }
    return;
  }

  const legacy = await AsyncStorage.getItem(LEGACY_MODULES_KEY);
  let modules: StudyModule[] = [];
  if (legacy) {
    try {
      const parsed: unknown = JSON.parse(legacy);
      if (!Array.isArray(parsed))
        throw new Error("Legacy module data is not an array.");
      modules = parsed as StudyModule[];
    } catch (error) {
      throw new Error("Saved study modules could not be migrated.", {
        cause: error,
      });
    }
  }

  await db.withTransactionAsync(async () => {
    for (const module of modules) {
      if (
        !module ||
        typeof module.id !== "string" ||
        !Array.isArray(module.cards)
      ) {
        throw new Error("Saved study module has an invalid shape.");
      }
      await writeModule(db, module);
    }
    await db.runAsync(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
      "async_storage_modules_migrated",
      "done",
    );
  });
  if (legacy) await AsyncStorage.removeItem(LEGACY_MODULES_KEY);
}

async function writeModule(
  db: SQLite.SQLiteDatabase,
  module: StudyModule,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO modules (id, title, file_name, extracted_text, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET title=excluded.title, file_name=excluded.file_name,
       extracted_text=excluded.extracted_text, created_at=excluded.created_at`,
    module.id,
    module.title,
    module.fileName,
    module.extractedText,
    module.createdAt,
  );
  await db.runAsync("DELETE FROM cards WHERE module_id = ?", module.id);
  for (const card of module.cards) {
    await insertCard(db, module.id, card);
  }
}

async function insertCard(
  db: SQLite.SQLiteDatabase,
  moduleId: string,
  card: StudyCard,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO cards (id, module_id, term, definition, interval, repetitions, ease, due_at, last_quality)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    card.id,
    moduleId,
    card.term,
    card.definition,
    card.interval,
    card.repetitions,
    card.ease,
    card.dueAt,
    card.lastQuality ?? null,
  );
}

export async function saveModule(module: StudyModule): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(() => writeModule(db, module));
}

export async function getModules(): Promise<StudyModule[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    title: string;
    file_name: string;
    extracted_text: string;
    created_at: number;
  }>("SELECT * FROM modules ORDER BY created_at DESC");
  const cards = await db.getAllAsync<{
    id: string;
    module_id: string;
    term: string;
    definition: string;
    interval: number;
    repetitions: number;
    ease: number;
    due_at: number;
    last_quality: number | null;
  }>("SELECT * FROM cards ORDER BY rowid");
  const cardsByModule = new Map<string, StudyCard[]>();
  for (const card of cards) {
    const moduleCards = cardsByModule.get(card.module_id) || [];
    moduleCards.push({
      id: card.id,
      term: card.term,
      definition: card.definition,
      interval: card.interval,
      repetitions: card.repetitions,
      ease: card.ease,
      dueAt: card.due_at,
      lastQuality: card.last_quality ?? undefined,
    });
    cardsByModule.set(card.module_id, moduleCards);
  }
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    fileName: row.file_name,
    extractedText: row.extracted_text,
    createdAt: row.created_at,
    cards: cardsByModule.get(row.id) || [],
  }));
}

export async function updateCards(
  moduleId: string,
  cards: StudyCard[],
): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM cards WHERE module_id = ?", moduleId);
    for (const card of cards) await insertCard(db, moduleId, card);
  });
}

export async function deleteModule(moduleId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync("DELETE FROM modules WHERE id = ?", moduleId);
}

export async function setPendingModule(module: StudyModule): Promise<void> {
  await AsyncStorage.setItem(PENDING_MODULE_KEY, JSON.stringify(module));
}

export async function getPendingModule(): Promise<StudyModule | null> {
  const value = await AsyncStorage.getItem(PENDING_MODULE_KEY);
  if (!value) return null;
  const parsed: unknown = JSON.parse(value);
  if (
    !parsed ||
    typeof parsed !== "object" ||
    !("cards" in parsed) ||
    !Array.isArray(parsed.cards)
  ) {
    throw new Error("The pending study module is invalid.");
  }
  return parsed as StudyModule;
}

export async function clearPendingModule(): Promise<void> {
  await AsyncStorage.removeItem(PENDING_MODULE_KEY);
}

export async function createStudySession(
  moduleId: string,
  mode: StudyMode,
): Promise<StudySession> {
  const session: StudySession = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    moduleId,
    mode,
    startedAt: Date.now(),
    endedAt: null,
    durationSeconds: 0,
    score: 0,
    total: 0,
    focusLosses: 0,
  };
  const db = await getDatabase();
  await db.runAsync(
    "INSERT INTO study_sessions (id, module_id, mode, started_at) VALUES (?, ?, ?, ?)",
    session.id,
    session.moduleId,
    session.mode,
    session.startedAt,
  );
  return session;
}

export async function recordStudyAnswer(
  sessionId: string,
  cardId: string,
  correct: boolean,
  quality: number | null = null,
): Promise<void> {
  await recordStudyAnswers(sessionId, [{ cardId, correct, quality }]);
}

export async function recordStudyAnswers(
  sessionId: string,
  answers: { cardId: string; correct: boolean; quality?: number | null }[],
): Promise<void> {
  if (answers.length === 0) return;
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    const session = await db.getFirstAsync<{ ended_at: number | null }>(
      "SELECT ended_at FROM study_sessions WHERE id = ?",
      sessionId,
    );
    if (!session || session.ended_at !== null) {
      throw new Error("This study session is no longer active.");
    }
    let score = 0;
    for (const answer of answers) {
      score += answer.correct ? 1 : 0;
      await db.runAsync(
        "INSERT INTO study_answers (session_id, card_id, correct, quality, answered_at) VALUES (?, ?, ?, ?, ?)",
        sessionId,
        answer.cardId,
        answer.correct ? 1 : 0,
        answer.quality ?? null,
        Date.now(),
      );
    }
    await db.runAsync(
      "UPDATE study_sessions SET total = total + ?, score = score + ? WHERE id = ?",
      answers.length,
      score,
      sessionId,
    );
  });
}

export async function saveCardReview(
  sessionId: string,
  moduleId: string,
  card: StudyCard,
): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    const session = await db.getFirstAsync<{ ended_at: number | null }>(
      "SELECT ended_at FROM study_sessions WHERE id = ?",
      sessionId,
    );
    if (!session || session.ended_at !== null) {
      throw new Error("This study session is no longer active.");
    }
    const result = await db.runAsync(
      `UPDATE cards SET interval = ?, repetitions = ?, ease = ?, due_at = ?, last_quality = ?
       WHERE id = ? AND module_id = ?`,
      card.interval,
      card.repetitions,
      card.ease,
      card.dueAt,
      card.lastQuality ?? null,
      card.id,
      moduleId,
    );
    if (result.changes !== 1)
      throw new Error("The reviewed card could not be found.");
    await db.runAsync(
      "INSERT INTO study_answers (session_id, card_id, correct, quality, answered_at) VALUES (?, ?, ?, ?, ?)",
      sessionId,
      card.id,
      (card.lastQuality ?? 0) >= 3 ? 1 : 0,
      card.lastQuality ?? null,
      Date.now(),
    );
    await db.runAsync(
      "UPDATE study_sessions SET total = total + 1, score = score + ? WHERE id = ?",
      (card.lastQuality ?? 0) >= 3 ? 1 : 0,
      sessionId,
    );
  });
}

export async function recordFocusLoss(sessionId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    "UPDATE study_sessions SET focus_losses = focus_losses + 1 WHERE id = ? AND ended_at IS NULL",
    sessionId,
  );
}

export async function finishStudySession(sessionId: string): Promise<void> {
  const endedAt = Date.now();
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE study_sessions
     SET ended_at = ?, duration_seconds = MAX(0, CAST((? - started_at) / 1000 AS INTEGER))
     WHERE id = ? AND ended_at IS NULL`,
    endedAt,
    endedAt,
    sessionId,
  );
}

export async function getStudyHistory(): Promise<StudyHistory> {
  const db = await getDatabase();
  const sessionRows = await db.getAllAsync<{
    id: string;
    module_id: string;
    mode: StudyMode;
    started_at: number;
    ended_at: number | null;
    duration_seconds: number;
    score: number;
    total: number;
    focus_losses: number;
  }>("SELECT * FROM study_sessions ORDER BY started_at DESC");
  const answerRows = await db.getAllAsync<{
    id: number;
    session_id: string;
    card_id: string;
    correct: number;
    quality: number | null;
    answered_at: number;
  }>("SELECT * FROM study_answers ORDER BY answered_at DESC");
  return {
    sessions: sessionRows.map((row) => ({
      id: row.id,
      moduleId: row.module_id,
      mode: row.mode,
      startedAt: row.started_at,
      endedAt: row.ended_at,
      durationSeconds: row.duration_seconds,
      score: row.score,
      total: row.total,
      focusLosses: row.focus_losses,
    })),
    answers: answerRows.map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      cardId: row.card_id,
      correct: row.correct === 1,
      quality: row.quality,
      answeredAt: row.answered_at,
    })),
  };
}

export async function createBackup(): Promise<StudyBackup> {
  const [modules, history, displayName, onboardingCompleted] =
    await Promise.all([
      getModules(),
      getStudyHistory(),
      AsyncStorage.getItem("@user_display_name"),
      AsyncStorage.getItem("@onboarding_completed"),
    ]);
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    modules,
    sessions: history.sessions,
    answers: history.answers.map(({ id: _id, ...answer }) => answer),
    displayName,
    onboardingCompleted,
  };
}

export async function importBackup(json: string): Promise<void> {
  const parsed: unknown = JSON.parse(json);
  if (!parsed || typeof parsed !== "object")
    throw new Error("Invalid backup file.");
  const backup = parsed as {
    version?: number;
    modules?: unknown;
    sessions?: unknown;
    answers?: unknown;
    displayName?: unknown;
    onboardingCompleted?: unknown;
  };
  if (
    (backup.version !== 1 && backup.version !== 2) ||
    !Array.isArray(backup.modules) ||
    (backup.version === 2 &&
      (!Array.isArray(backup.sessions) || !Array.isArray(backup.answers)))
  ) {
    throw new Error("Unsupported or incomplete MindMeld backup.");
  }

  const modules = backup.modules;
  const sessions = (
    Array.isArray(backup.sessions) ? backup.sessions : []
  ) as unknown[];
  const answers = (
    Array.isArray(backup.answers) ? backup.answers : []
  ) as unknown[];
  if (!modules.every(isStudyModule))
    throw new Error("Backup contains an invalid study module.");
  if (!sessions.every(isStudySession))
    throw new Error("Backup contains an invalid study session.");
  if (!answers.every(isStudyAnswer))
    throw new Error("Backup contains an invalid study answer.");

  const moduleIds = new Set<string>();
  const cardModuleIds = new Map<string, string>();
  const cardIds = new Set<string>();
  for (const module of modules) {
    if (moduleIds.has(module.id))
      throw new Error("Backup contains duplicate module IDs.");
    moduleIds.add(module.id);
    for (const card of module.cards) {
      if (cardIds.has(card.id))
        throw new Error("Backup contains duplicate card IDs.");
      cardIds.add(card.id);
      cardModuleIds.set(card.id, module.id);
    }
  }
  const sessionById = new Map<string, StudySession>();
  for (const session of sessions as StudySession[]) {
    if (sessionById.has(session.id) || !moduleIds.has(session.moduleId)) {
      throw new Error(
        "Backup contains a study session with an invalid module.",
      );
    }
    sessionById.set(session.id, session);
  }
  for (const answer of answers as Omit<StudyAnswer, "id">[]) {
    const session = sessionById.get(answer.sessionId);
    const cardModuleId = cardModuleIds.get(answer.cardId);
    if (!session || (cardModuleId && cardModuleId !== session.moduleId)) {
      throw new Error(
        "Backup contains an answer linked to missing study data.",
      );
    }
  }

  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM study_answers");
    await db.runAsync("DELETE FROM study_sessions");
    await db.runAsync("DELETE FROM modules");
    for (const module of modules) await writeModule(db, module);
    for (const session of sessions as StudySession[]) {
      await db.runAsync(
        `INSERT INTO study_sessions
         (id, module_id, mode, started_at, ended_at, duration_seconds, score, total, focus_losses)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        session.id,
        session.moduleId,
        session.mode,
        session.startedAt,
        session.endedAt,
        session.durationSeconds,
        session.score,
        session.total,
        session.focusLosses,
      );
    }
    for (const answer of answers as Omit<StudyAnswer, "id">[]) {
      await db.runAsync(
        "INSERT INTO study_answers (session_id, card_id, correct, quality, answered_at) VALUES (?, ?, ?, ?, ?)",
        answer.sessionId,
        answer.cardId,
        answer.correct ? 1 : 0,
        answer.quality,
        answer.answeredAt,
      );
    }
  });
  if (typeof backup.displayName === "string") {
    await AsyncStorage.setItem("@user_display_name", backup.displayName);
  } else {
    await AsyncStorage.removeItem("@user_display_name");
  }
  if (typeof backup.onboardingCompleted === "string") {
    await AsyncStorage.setItem(
      "@onboarding_completed",
      backup.onboardingCompleted,
    );
  } else {
    await AsyncStorage.removeItem("@onboarding_completed");
  }
}

export async function exportBackup(): Promise<string> {
  const backup = await createBackup();
  const uri = `${FileSystem.documentDirectory}mindmeld-backup-${Date.now()}.json`;
  await FileSystem.writeAsStringAsync(uri, JSON.stringify(backup, null, 2), {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return uri;
}

export async function extractPdfText(uri: string): Promise<string> {
  const scannedPdfOptions: TextRecognitionOptions = {
    pdfDpi: 500,
    recognitionLevel: "line",
    preprocessImages: true,
  };
  let lastError: unknown;

  for (const options of [undefined, scannedPdfOptions]) {
    try {
      const result = await recognizeText(uri, options);
      const text = result.fullText?.trim() ?? "";
      if (result.success && text.length >= 20) {
        return text.replace(/\s+/g, " ");
      }
      lastError = new Error(
        result.errorMessage || "No readable text was recognized.",
      );
    } catch (error) {
      lastError = error;
    }
  }

  const reason =
    lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`Text recognition failed. ${reason}`);
}
