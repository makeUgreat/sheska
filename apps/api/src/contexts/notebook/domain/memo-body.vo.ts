import { InvariantViolationError } from '@core/errors';
import { ValueObject, type DomainPrimitive } from '@kernels/domain';

const MAX_LENGTH = 10_000;

export class MemoBody extends ValueObject<string> {
  private constructor(props: DomainPrimitive<string>) {
    super(props);
  }

  static of(value: string): MemoBody {
    return new MemoBody({ value: value.trim() });
  }

  protected validate(props: DomainPrimitive<string>): void {
    if (props.value.length === 0 || props.value.length > MAX_LENGTH) {
      throw new InvariantViolationError({
        code: 'memo.invalid_body',
        message: `Memo body must be 1-${MAX_LENGTH} characters`,
        details: { fields: ['body'] },
      });
    }
  }
}
