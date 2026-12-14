export type GateResult = { readonly passed: true } | { readonly passed: false; readonly explanation: string };

export interface Gate<TInput> {
  readonly name: string;
  judge(input: TInput): GateResult;
}

export interface FixableGate<TInput> extends Gate<TInput> {
  fix<TOutput extends TInput>(input: TOutput): TOutput;
}

export interface GateFailure {
  /** 실패한 게이트의 name */
  readonly gate: string;
  readonly explanation: string;
}
