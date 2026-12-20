import { z } from 'zod';
import { buildPostSummaryExperiment } from '../experiments/post-summary/experiment';
import { type PhoenixExperiment } from './phoenix.runner';

export const EXPERIMENTS = {
  'post-summary': buildPostSummaryExperiment,
} as const satisfies Record<string, () => PhoenixExperiment>;

export type ExperimentRegistry = typeof EXPERIMENTS;
export type ExperimentName = keyof ExperimentRegistry;

export const experimentNameSchema = z.enum(Object.keys(EXPERIMENTS) as [ExperimentName, ...ExperimentName[]]);
