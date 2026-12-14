import { InvariantViolationError } from '@core/errors';
import { ValueObject, type DomainPrimitive } from '@kernels/domain';

const MAX_LENGTH = 200;

export class ProfileHeadline extends ValueObject<string> {
  private constructor(props: DomainPrimitive<string>) {
    super(props);
  }

  static of(value: string): ProfileHeadline {
    return new ProfileHeadline({ value: value.trim() });
  }

  protected validate(props: DomainPrimitive<string>): void {
    if (props.value.length === 0 || props.value.length > MAX_LENGTH) {
      throw new InvariantViolationError({
        code: 'profile.invalid_headline',
        message: `Profile headline must be 1-${MAX_LENGTH} characters`,
        details: { fields: ['headline'] },
      });
    }
  }
}
