import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ThinkingLevel } from '@google/genai';
import { buildThinkingConfig } from './geminiItineraryService.ts';

describe('buildThinkingConfig', () => {
  it('omits thinkingLevel for Gemini 2.x models that reject it', () => {
    assert.deepEqual(buildThinkingConfig('gemini-2.5-flash'), {});
    assert.deepEqual(buildThinkingConfig('gemini-2.5-pro'), {});
    assert.deepEqual(buildThinkingConfig('gemini-2.0-flash'), {});
  });

  it('enables low thinkingLevel for Gemini 3+ models', () => {
    assert.deepEqual(buildThinkingConfig('gemini-3-flash-preview'), {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    });
    assert.deepEqual(buildThinkingConfig('gemini-3.1-pro-preview'), {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    });
  });
});
