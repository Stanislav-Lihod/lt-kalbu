import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { SpeakingData, WritingData } from '../data/types';

const WRITING_URL = new URL('../../../data/writing.json', import.meta.url);
const SPEAKING_URL = new URL('../../../data/speaking.json', import.meta.url);

const writing = JSON.parse(readFileSync(WRITING_URL, 'utf8')) as WritingData;
const speaking = JSON.parse(readFileSync(SPEAKING_URL, 'utf8')) as SpeakingData;

describe('data/writing.json', () => {
  it('содержит четыре задания с образцами', () => {
    expect(writing.tasks.length).toBe(4);
    for (const task of writing.tasks) {
      expect(task.id.trim().length).toBeGreaterThan(0);
      expect(task.brief.trim().length).toBeGreaterThan(0);
      expect(task.points.length).toBeGreaterThan(0);
      expect(task.modelLt.trim().length).toBeGreaterThan(0);
      expect(task.modelRu.trim().length).toBeGreaterThan(0);
    }
  });

  it('содержит подсказки для начала и не хранит личные данные', () => {
    expect(Object.keys(writing.starters).length).toBeGreaterThan(0);
    expect('facts' in writing).toBe(false);
  });
});

describe('data/speaking.json', () => {
  it('содержит девять тем и 64 вопроса', () => {
    expect(speaking.topics.length).toBe(9);
    expect(speaking.questions.length).toBe(64);
    expect('facts' in speaking).toBe(false);
  });

  it('каждый вопрос относится к существующей теме', () => {
    const ids = new Set(speaking.topics.map((topic) => topic.id));
    for (const question of speaking.questions) {
      expect(ids.has(question.topicId)).toBe(true);
      expect(question.question.trim().length).toBeGreaterThan(0);
    }
  });

  it('вопросы тем совпадают с общим списком', () => {
    const total = speaking.topics.reduce((sum, topic) => sum + topic.questions.length, 0);
    expect(total).toBe(speaking.questions.length);
  });
});
