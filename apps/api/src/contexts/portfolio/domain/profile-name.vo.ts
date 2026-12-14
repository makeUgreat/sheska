import { InvariantViolationError } from '@core/errors';
import { ValueObject, type DomainPrimitive } from '@kernels/domain';

const MAX_LENGTH = 30;

export class ProfileName extends ValueObject<string> {
  private constructor(props: DomainPrimitive<string>) {
    super(props);
  }

  static of(value: string): ProfileName {
    return new ProfileName({ value: value.trim() });
  }

  protected validate(props: DomainPrimitive<string>): void {
    if (props.value.length === 0 || props.value.length > MAX_LENGTH) {
      throw new InvariantViolationError({
        code: 'profile.invalid_name',
        message: `Profile name must be 1-${MAX_LENGTH} characters`,
        details: { fields: ['name'] },
      });
    }
  }
}
