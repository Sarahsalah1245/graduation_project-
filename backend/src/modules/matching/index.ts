import { NearestFirstStrategy, WeightedScoreStrategy } from './strategies';
import type { MatchingStrategy } from './types';

export * from './geo';
export * from './types';
export * from './strategies';

/**
 * Strategy registry (FR-MAT-04): the strategy for each request type is chosen by name from
 * configuration, so swapping a ranking rule needs no change outside M5 (TC-MAT-011).
 */
const registry = new Map<string, () => MatchingStrategy>([
  ['weighted-score', () => new WeightedScoreStrategy()],
  ['nearest-first', () => new NearestFirstStrategy()],
]);

export const strategyByRequestType: Record<'ROUTINE' | 'EMERGENCY', string> = {
  ROUTINE: process.env.MATCHING_ROUTINE_STRATEGY ?? 'weighted-score',
  EMERGENCY: process.env.MATCHING_EMERGENCY_STRATEGY ?? 'nearest-first',
};

export function getStrategy(name: string): MatchingStrategy {
  const factory = registry.get(name);
  if (!factory) throw new Error(`Unknown matching strategy: ${name}`);
  return factory();
}

export function registerStrategy(name: string, factory: () => MatchingStrategy): void {
  registry.set(name, factory);
}
