import { type FixableGate, type Gate, type GateFailure } from './gate';

/**
 * - `regenerate`: 재생성 횟수가 남았으면 다시 생성함
 * - `reject`: 다시 생성하지 않고 거절함
 * - `fix`: gate가 고친 출력으로 바꾸고 다음 gate를 판정함. 재생성 횟수를 쓰지 않음
 */
type GateFailureAction = 'regenerate' | 'reject' | 'fix';

/**
 * - `completed`: 모델이 응답을 스스로 끝냄
 * - `truncated`: 출력 토큰 상한에 닿아 응답이 잘림
 * - `refused`: 모델이 안전 정책으로 응답을 거부함
 */
export type TextGenerationFinishReason = 'completed' | 'truncated' | 'refused';

interface TextGenerationOutput {
  readonly finishReason: TextGenerationFinishReason;
}

export interface GuardrailsRejection<TOutput extends TextGenerationOutput> {
  readonly output: TOutput;
  readonly failure: GateFailure;
}

export type GuardrailsOutcome<TOutput extends TextGenerationOutput> =
  { readonly kind: 'accepted'; readonly output: TOutput } | { readonly kind: 'rejected'; readonly failure: GateFailure };

/**
 * Gate를 묶어 텍스트 생성 출력을 지키는 guardrail. Gate는 출력 하나를 판정하는 검사 하나이고,
 * guardrails는 Gate를 등록 순서대로 판정하며 실패하면 고치거나 다시 생성하거나 거절함.
 * completed로 끝나지 않은 출력은 등록한 Gate보다 먼저, 다시 생성하지 않고 거절함
 */
export interface TextGenerationGuardrails<TOutput extends TextGenerationOutput> {
  check(gate: FixableGate<TOutput>, onFail: 'fix'): TextGenerationGuardrails<TOutput>;
  check(gate: Gate<TOutput>, onFail: Exclude<GateFailureAction, 'fix'>): TextGenerationGuardrails<TOutput>;
  /** operation은 앞선 시도의 출력과 실패 사유를 시간 순서로 받음. 첫 시도에서는 빈 배열 */
  execute(operation: (rejected: readonly GuardrailsRejection<TOutput>[]) => Promise<TOutput>): Promise<GuardrailsOutcome<TOutput>>;
}

type GateCheck<TOutput> =
  | { readonly onFail: 'fix'; readonly gate: FixableGate<TOutput> }
  | { readonly onFail: Exclude<GateFailureAction, 'fix'>; readonly gate: Gate<TOutput> };

interface FailedCheck {
  readonly failure: GateFailure;
  readonly onFail: Exclude<GateFailureAction, 'fix'>;
}

interface Judgment<TOutput> {
  readonly output: TOutput;
  readonly failed?: FailedCheck;
}

class Guardrails<TOutput extends TextGenerationOutput> implements TextGenerationGuardrails<TOutput> {
  constructor(
    private readonly maxRegenerations: number,
    private readonly checks: readonly GateCheck<TOutput>[],
  ) {}

  check(gate: FixableGate<TOutput>, onFail: 'fix'): TextGenerationGuardrails<TOutput>;
  check(gate: Gate<TOutput>, onFail: Exclude<GateFailureAction, 'fix'>): TextGenerationGuardrails<TOutput>;
  check(gate: Gate<TOutput> | FixableGate<TOutput>, onFail: GateFailureAction): TextGenerationGuardrails<TOutput> {
    const check = { gate, onFail } as GateCheck<TOutput>;

    return new Guardrails(this.maxRegenerations, [...this.checks, check]);
  }

  async execute(operation: (rejected: readonly GuardrailsRejection<TOutput>[]) => Promise<TOutput>): Promise<GuardrailsOutcome<TOutput>> {
    let rejected: readonly GuardrailsRejection<TOutput>[] = [];

    while (true) {
      const { output, failed } = this.judge(await operation(rejected));

      if (failed && this.canRegenerate(failed, rejected.length)) {
        rejected = [...rejected, { output, failure: failed.failure }];
        continue;
      }
      if (failed) return { kind: 'rejected', failure: failed.failure };

      return { kind: 'accepted', output };
    }
  }

  private judge(output: TOutput): Judgment<TOutput> {
    const isCompleted = output.finishReason === 'completed';
    if (!isCompleted) return { output, failed: { failure: { gate: 'completed', explanation: output.finishReason }, onFail: 'reject' } };

    let current = output;
    for (const check of this.checks) {
      const result = check.gate.judge(current);
      if (result.passed) continue;
      if (check.onFail === 'fix') {
        current = check.gate.fix(current);
        continue;
      }

      return { output: current, failed: { failure: { gate: check.gate.name, explanation: result.explanation }, onFail: check.onFail } };
    }

    return { output: current };
  }

  private canRegenerate(failed: FailedCheck, regenerations: number): boolean {
    return failed.onFail === 'regenerate' && regenerations < this.maxRegenerations;
  }
}

export function guardrails<TOutput extends TextGenerationOutput>(options: {
  readonly maxRegenerations: number;
}): TextGenerationGuardrails<TOutput> {
  return new Guardrails(options.maxRegenerations, []);
}
