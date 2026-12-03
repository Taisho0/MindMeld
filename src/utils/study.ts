import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
/* eslint-disable @typescript-eslint/no-require-imports */

export type StudyCard = {
  id: string;
  term: string;
  definition: string;
  interval: number;
  repetitions: number;
  ease: number;
  dueAt: number;
};

export type StudyModule = {
  id: string;
  title: string;
  fileName: string;
  extractedText: string;
  cards: StudyCard[];
  createdAt: number;
};

const MODULES_KEY = "@mindmeld_modules";

export function fisherYatesShuffle<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function sm2(card: StudyCard, quality: number): StudyCard {
  let ease = card.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (ease < 1.3) ease = 1.3;

  let repetitions = card.repetitions;
  let interval = card.interval;

  if (quality < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) interval = 1;
    else if (repetitions === 2) interval = 6;
    else interval = Math.round(interval * ease);
  }

  return {
    ...card,
    ease,
    repetitions,
    interval,
    dueAt: Date.now() + interval * 24 * 60 * 60 * 1000,
  };
}

export function createCards(text: string): StudyCard[] {
  const cleaned = text.replace(/\r/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const pairs: [string, string][] = [];
  const separatorPattern = /([^.!?;\n]{3,80})\s*(?:—|–|-|:|=)\s*([^.!?;\n]{8,180})/g;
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
        pairs.push([words.slice(0, midpoint).join(" "), words.slice(midpoint).join(" ")]);
      }
    });
  }

  return fisherYatesShuffle(pairs)
    .slice(0, 30)
    .map(([term, definition], index) => ({
      id: `${Date.now()}-${index}`,
      term,
      definition,
      interval: 0,
      repetitions: 0,
      ease: 2.5,
      dueAt: Date.now(),
    }));
}

export async function saveModule(module: StudyModule) {
  const modules = await getModules();
  const remaining = modules.filter((item) => item.id !== module.id);
  await AsyncStorage.setItem(MODULES_KEY, JSON.stringify([module, ...remaining]));
}

export async function getModules(): Promise<StudyModule[]> {
  const value = await AsyncStorage.getItem(MODULES_KEY);
  if (!value) return [];
  try {
    return JSON.parse(value) as StudyModule[];
  } catch {
    return [];
  }
}

export async function updateCards(moduleId: string, cards: StudyCard[]) {
  const modules = await getModules();
  const next = modules.map((module) =>
    module.id === moduleId ? { ...module, cards } : module,
  );
  await AsyncStorage.setItem(MODULES_KEY, JSON.stringify(next));
}

export async function exportBackup() {
  const [modules, name, onboarding] = await Promise.all([
    AsyncStorage.getItem(MODULES_KEY),
    AsyncStorage.getItem("@user_display_name"),
    AsyncStorage.getItem("@onboarding_completed"),
  ]);

  const backup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    modules: JSON.parse(modules || "[]"),
    displayName: name,
    onboardingCompleted: onboarding,
  };

  const uri = `${FileSystem.documentDirectory}mindmeld-backup-${Date.now()}.json`;
  await FileSystem.writeAsStringAsync(uri, JSON.stringify(backup, null, 2), {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return uri;
}

export async function extractPdfText(uri: string): Promise<string> {
  try {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const pdfjs = require("pdfjs-dist/legacy/build/pdf.mjs");
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const pdf = await pdfjs.getDocument({ data: bytes, disableWorker: true }).promise;

    let text = "";
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item: any) => (typeof item?.str === "string" ? item.str : ""))
        .join(" ");
      text += ` ${pageText}`;
    }

    text = text.replace(/\s+/g, " ").trim();

    if (text.length >= 100) return text;

    const converter = require("react-native-pdf-to-image") as {
      convert: (source: string) => Promise<{ outputFiles?: string[] }>;
    };
    const ocrModule = require("expo-mlkit-ocr") as {
      recognizeText: (imageUri: string) => Promise<{ text: string }>;
      isSupported: () => boolean;
    };

    if (!ocrModule.isSupported()) return text;

    const rendered = await converter.convert(uri);
    let ocrText = "";
    for (const imageUri of rendered.outputFiles || []) {
      const result = await ocrModule.recognizeText(imageUri);
      ocrText += ` ${result.text}`;
    }

    return (ocrText || text).replace(/\s+/g, " ").trim();
  } catch (error) {
    throw error;
  }
}
