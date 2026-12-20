import { type PhoenixClient } from '@arizeai/phoenix-client';
import { runExperiment } from '@arizeai/phoenix-client/experiments';

const CONCURRENCY = 4;

export interface PhoenixExperiment {
  readonly datasetName: string;
  readonly name: string;
  readonly metadata: Record<string, unknown>;
  readonly run: (input: Record<string, unknown>) => Promise<Record<string, unknown>>;
}

export interface PhoenixRunOptions {
  readonly dryRun: number | false;
  readonly repetitions: number;
  readonly split: string | undefined;
}

export class PhoenixExperimentRunner {
  constructor(private readonly client: PhoenixClient) {}

  async run(experiment: PhoenixExperiment, options: PhoenixRunOptions): Promise<void> {
    const { dataset, experimentName } = resolveTarget(experiment, options.split);

    await runExperiment({
      client: this.client,
      dataset,
      experimentName,
      experimentMetadata: experiment.metadata,
      concurrency: CONCURRENCY,
      dryRun: options.dryRun,
      repetitions: options.repetitions,
      task: (example) => experiment.run(example.input),
    });
  }
}

function resolveTarget(experiment: PhoenixExperiment, split: string | undefined) {
  if (split) {
    return {
      dataset: { datasetName: experiment.datasetName, splits: [split] },
      experimentName: `${experiment.name} [${split}]`,
    };
  }

  return {
    dataset: { datasetName: experiment.datasetName },
    experimentName: experiment.name,
  };
}
