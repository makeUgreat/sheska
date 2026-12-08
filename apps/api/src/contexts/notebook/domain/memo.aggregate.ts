import { newId } from '@core/id';
import { AggregateRoot } from '@kernels/domain';
import { MemoBody } from './memo-body.vo';

interface MemoProps {
  body: MemoBody;
}

export class Memo extends AggregateRoot<MemoProps> {
  static create(params: MemoCreateParams): Memo {
    const { body } = params;

    return new Memo({
      id: newId(),
      props: { body },
    });
  }

  static restore(params: MemoRestoreParams): Memo {
    const { id, body, createdAt } = params;

    return new Memo({
      id,
      props: { body: MemoBody.of(body) },
      createdAt,
    });
  }

  public validate(): void {}
}

interface MemoCreateParams {
  body: MemoBody;
}

interface MemoRestoreParams {
  id: string;
  body: string;
  createdAt: Date;
}
