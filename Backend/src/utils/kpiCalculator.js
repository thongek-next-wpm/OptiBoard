/**
 * Evaluates KPI achievement percentage, variance, and RAG status.
 * For `lower_is_better` KPIs (e.g. Churn Rate), lower actuals yield higher achievement.
 */
export function evaluateKpi({ actual, target, direction, greenThreshold, amberThreshold }) {
  if (actual === null || target === null || Number.isNaN(actual) || Number.isNaN(target)) {
    return { achievementPct: null, variance: null, status: 'no_data' };
  }

  const variance = Number((actual - target).toFixed(4));
  let achievementPct;

  if (target === 0) {
    if (direction === 'higher_is_better') {
      achievementPct = actual >= 0 ? 100 : 0;
    } else {
      achievementPct = actual <= 0 ? 100 : 0;
    }
  } else if (direction === 'higher_is_better') {
    achievementPct = (actual / target) * 100;
  } else {
    achievementPct = actual <= 0 ? 100 : (target / actual) * 100;
  }

  const roundedAchievement = Number(achievementPct.toFixed(2));

  let status = 'red';
  if (roundedAchievement >= greenThreshold) {
    status = 'green';
  } else if (roundedAchievement >= amberThreshold) {
    status = 'amber';
  }

  return {
    achievementPct: roundedAchievement,
    variance,
    status,
  };
}

/**
 * Computes weighted average achievement score across KPIs that have data.
 */
export function calculateWeightedScore(items) {
  let weightedSum = 0;
  let totalWeight = 0;

  for (const item of items) {
    if (item.achievementPct !== null && item.weight > 0) {
      weightedSum += item.achievementPct * item.weight;
      totalWeight += item.weight;
    }
  }

  if (totalWeight === 0) return null;
  return Number((weightedSum / totalWeight).toFixed(2));
}
