import { InvariantViolationError } from '@core/errors';
import { ValueObject, type DomainPrimitive } from '@kernels/domain';

const MAX_LENGTH = 50;

export class ProfileEnglishName extends ValueObject<string> {
  private constructor(props: DomainPrimitive<string>) {
    super(props);
  }

  static of(value: string): ProfileEnglishName {
    return new ProfileEnglishName({ value: value.trim() });
  }

  protected validate(props: DomainPrimitive<string>): void {
    if (props.value.length === 0 || props.value.length > MAX_LENGTH) {
      throw new InvariantViolationError({
        code: 'profile.invalid_english_name',
        message: `Profile English name must be 1-${MAX_LENGTH} characters`,
        details: { fields: ['englishName'] },
      });
    }
  }
}
