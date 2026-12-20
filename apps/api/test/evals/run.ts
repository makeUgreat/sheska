import { parseArgs } from 'node:util';
import { z } from 'zod';
import { createPhoenixClient } from './support/phoenix.connection';
import { PhoenixExperimentRunner } from './support/phoenix.runner';
import { EXPERIMENTS, type ExperimentRegistry, experimentNameSchema } from './support/experiments';

const cliArgsSchema = z
  .object({
    /** 실행할 실험 이름이다. */
    experiment: experimentNameSchema,
    /** Phoenix에 결과를 기록하지 않고 앞에서 지정한 개수만큼만 시험 실행한다. 기본값은 `false`다. */
    'dry-run': z.union([z.coerce.number().int().positive(), z.literal(false)]).default(false),
    /** 데이터셋의 각 예제를 반복 실행할 횟수다. 기본값은 `1`이다. */
    repetitions: z.coerce.number().int().positive().default(1),
    /** 실행할 데이터셋 split 이름이다. 비우면 전체 데이터셋을 실행한다. */
    split: z.string().min(1).optional(),
  })
  .transform(({ experiment, 'dry-run': dryRun, repetitions, split }) => ({
    experiment,
    options: { dryRun, repetitions, split },
  }));

async function main(runner: PhoenixExperimentRunner, experiments: ExperimentRegistry): Promise<void> {
  const { experiment, options } = cliArgsSchema.parse(
    parseArgs({
      options: {
        experiment: { type: 'string', short: 'e' },
        'dry-run': { type: 'string' },
        repetitions: { type: 'string' },
        split: { type: 'string' },
      },
    }).values,
  );

  await runner.run(experiments[experiment](), options);
}

void main(new PhoenixExperimentRunner(createPhoenixClient()), EXPERIMENTS);
