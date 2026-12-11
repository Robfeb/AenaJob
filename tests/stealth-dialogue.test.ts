import { describe, expect, it } from 'vitest';
import { evaluateVisionCone, hasLineOfSight } from '../src/stealth/vision.ts';
import {
  resolveTouristDialogue,
  TOURIST_PROMPTS,
} from '../src/dialogue/encounters.ts';

describe('stealth line-of-sight & vision cones', () => {
  it('blocks line-of-sight behind pillars or desks', () => {
    const blockers = new Set(['3,2']);
    const blocksVision = (c: number, r: number) => blockers.has(`${c},${r}`);

    expect(hasLineOfSight({ col: 1, row: 2 }, { col: 5, row: 2 }, blocksVision)).toBe(false);
    expect(hasLineOfSight({ col: 1, row: 1 }, { col: 5, row: 1 }, blocksVision)).toBe(true);
  });

  it('shrinks tourist detection range when Fake-Busy is active', () => {
    const noBlock = () => false;
    // Observer at (2, 2) facing SE (+col, dir=7), target at (5, 2) (distance 3)
    const config = {
      rangeTiles: 4.5,
      halfAngleRad: Math.PI / 4,
      isSupervisor: false,
    };

    const normal = evaluateVisionCone(
      { col: 2, row: 2 },
      7,
      { col: 5, row: 2 },
      config,
      false,
      noBlock
    );
    const busy = evaluateVisionCone(
      { col: 2, row: 2 },
      7,
      { col: 5, row: 2 },
      config,
      true,
      noBlock
    );

    expect(normal.detected).toBe(true);
    expect(busy.detected).toBe(false);
  });

  it('hides Fake-Busy Óscar from Supervisor unless dangerously close', () => {
    const noBlock = () => false;
    const config = {
      rangeTiles: 4.8,
      halfAngleRad: Math.PI / 5,
      isSupervisor: true,
    };

    const atMediumRange = evaluateVisionCone(
      { col: 2, row: 2 },
      7,
      { col: 4.5, row: 2 },
      config,
      true,
      noBlock
    );
    const atPointBlank = evaluateVisionCone(
      { col: 2, row: 2 },
      7,
      { col: 3, row: 2 },
      config,
      true,
      noBlock
    );

    expect(atMediumRange.detected).toBe(false);
    expect(atPointBlank.detected).toBe(true);
  });
});

describe('Gromenaguer dialogue resolution', () => {
  const helpPrompt = TOURIST_PROMPTS.find((p) => p.kind === 'help_request')!;
  const confirmPrompt = TOURIST_PROMPTS.find((p) => p.kind === 'yesno_confirm')!;

  it('penalizes YES on help requests but rewards YES on yes/no confirmations', () => {
    const failRes = resolveTouristDialogue(helpPrompt, 'YES', false, 'ES');
    expect(failRes.success).toBe(false);
    expect(failRes.marronDelta).toBeGreaterThan(0);

    const okRes = resolveTouristDialogue(confirmPrompt, 'YES', false, 'ES');
    expect(okRes.success).toBe(true);
    expect(okRes.marronDelta).toBe(0);
  });

  it('penalizes NO when a Supervisor is within earshot', () => {
    const safeNo = resolveTouristDialogue(helpPrompt, 'NO', false, 'ES');
    const riskyNo = resolveTouristDialogue(helpPrompt, 'NO', true, 'ES');

    expect(safeNo.success).toBe(true);
    expect(safeNo.marronDelta).toBe(0);
    expect(riskyNo.success).toBe(false);
    expect(riskyNo.marronDelta).toBeGreaterThan(0);
  });

  it('resolves GROMENAGUER wildcard and TIMEOUT cleanly', () => {
    const winRoll = resolveTouristDialogue(helpPrompt, 'GROMENAGUER', true, 'GROMENAGUER', () => 0.1);
    expect(winRoll.isGromenaguerWin).toBe(true);
    expect(winRoll.marronDelta).toBe(0);

    const awkwardRoll = resolveTouristDialogue(helpPrompt, 'GROMENAGUER', false, 'ES', () => 0.95);
    expect(awkwardRoll.isGromenaguerWin).toBe(false);
    expect(awkwardRoll.marronDelta).toBe(10);

    const timeout = resolveTouristDialogue(helpPrompt, 'TIMEOUT', false, 'EN');
    expect(timeout.success).toBe(false);
    expect(timeout.marronDelta).toBe(25);
  });
});
