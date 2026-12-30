import { describe, expect, it } from 'vitest';
import type { Project } from '../src/lib/shelf';
import { roomOf } from '../src/rooms';

const idea = (p: Partial<Project>) => ({ id: 'a', title: 'Thing', pitch: '', why: '', kind: 'useful', time: 1, level: 1, cost: 1, gather: [], buy: [], tools: [], steps: [], stuck: '', ticks: [], at: 0, ...p }) as unknown as Project;

describe('a saved idea', () => {
  it('belongs to the room it came from', () => {
    expect(roomOf(idea({ want: 'gift', kind: 'light', buy: ['LEDs and a battery'] }))).toBe('ribbon');
    expect(roomOf(idea({ want: 'any', kind: 'storage' }))).toBe('lodge');
  });
  it('goes by what it is when it was saved before ideas knew their room', () => {
    expect(roomOf(idea({ kind: 'gadget', buy: ['A small motor'] }))).toBe('spark');
    expect(roomOf(idea({ kind: 'storage' }))).toBe('wood');
    expect(roomOf(idea({ kind: 'toy' }))).toBe('lodge');
  });
});
