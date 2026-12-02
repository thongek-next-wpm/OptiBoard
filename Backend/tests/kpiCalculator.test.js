import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateWeightedScore, evaluateKpi } from '../src/utils/kpiCalculator.js';

describe('evaluateKpi', () => {
  it('computes green status when higher_is_better meets target', () => {
    const result = evaluateKpi({
      actual: 5610000,
      target: 5500000,
      direction: 'higher_is_better',
      greenThreshold: 100,
      amberThreshold: 85,
    });

    assert.equal(result.achievementPct, 102);
    assert.equal(result.variance, 110000);
    assert.equal(result.status, 'green');
  });

  it('computes amber status when higher_is_better is within amber threshold', () => {
    const result = evaluateKpi({
      actual: 90,
      target: 100,
      direction: 'higher_is_better',
      greenThreshold: 100,
      amberThreshold: 85,
    });

    assert.equal(result.achievementPct, 90);
    assert.equal(result.variance, -10);
    assert.equal(result.status, 'amber');
  });

  it('computes lower_is_better correctly (e.g. churn rate)', () => {
    const result = evaluateKpi({
      actual: 2.0,
      target: 2.5,
      direction: 'lower_is_better',
      greenThreshold: 100,
      amberThreshold: 80,
    });

    assert.equal(result.achievementPct, 125);
    assert.equal(result.variance, -0.5);
    assert.equal(result.status, 'green');
  });

  it('returns red when lower_is_better exceeds target significantly', () => {
    const result = evaluateKpi({
      actual: 4.0,
      target: 2.0,
      direction: 'lower_is_better',
      greenThreshold: 100,
      amberThreshold: 80,
    });

    assert.equal(result.achievementPct, 50);
    assert.equal(result.variance, 2);
    assert.equal(result.status, 'red');
  });

  it('returns no_data when actual or target is null', () => {
    const result = evaluateKpi({
      actual: null,
      target: 100,
      direction: 'higher_is_better',
      greenThreshold: 100,
      amberThreshold: 80,
    });

    assert.deepEqual(result, {
      achievementPct: null,
      variance: null,
      status: 'no_data',
    });
  });
});

describe('calculateWeightedScore', () => {
  it('computes weighted average ignoring null items', () => {
    const score = calculateWeightedScore([
      { achievementPct: 100, weight: 3 },
      { achievementPct: 80, weight: 1 },
      { achievementPct: null, weight: 2 },
    ]);

    assert.equal(score, 95);
  });

  it('returns null when no items have data', () => {
    const score = calculateWeightedScore([{ achievementPct: null, weight: 1 }]);
    assert.equal(score, null);
  });
});
