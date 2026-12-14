import { type Gate, type GateResult } from '@kernels/application';

interface SummarySentences {
  readonly sentences: readonly string[];
}

export interface SentenceCountGateOptions {
  readonly min: number;
  readonly max: number;
}

export class SentenceCountGate implements Gate<SummarySentences> {
  readonly name = 'sentence-count';

  constructor(private readonly options: SentenceCountGateOptions) {}

  judge({ sentences }: SummarySentences): GateResult {
    const count = sentences.length;
    const { min, max } = this.options;
    if (count >= min && count <= max) return { passed: true };

    const expected = min === max ? `${max}문장` : `${min}~${max}문장`;
    return { passed: false, explanation: `${count}문장 (${expected}이어야 함)` };
  }
}
