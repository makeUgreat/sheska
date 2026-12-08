import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { type ApiRequest, type ApiResponse, MemoApi, type MemoResponse, PERMISSION } from '@sheska/contract';
import { type z } from 'zod';
import { cursorQueryParamSchema, encodeCursor, ErrorCodes, Permission, ZodValidationPipe } from '@kernels/presentation';
import { type MemoQueryListItem } from '@contexts/notebook/application/ports';
import { DeleteMemoUseCase } from '@contexts/notebook/application/use-cases/delete-memo.use-case';
import { ListMemosUseCase } from '@contexts/notebook/application/use-cases/list-memos.use-case';
import { WriteMemoUseCase } from '@contexts/notebook/application/use-cases/write-memo.use-case';

const listQuerySchema = MemoApi.list.query.extend({
  cursor: cursorQueryParamSchema.optional(),
});

@Controller()
@Permission(PERMISSION.MEMOS_MANAGE)
export class MemoHttpController {
  constructor(
    private readonly writeMemoUseCase: WriteMemoUseCase,
    private readonly listMemosUseCase: ListMemosUseCase,
    private readonly deleteMemoUseCase: DeleteMemoUseCase,
  ) {}

  @Post(MemoApi.write.path)
  @HttpCode(HttpStatus.CREATED)
  @ErrorCodes(MemoApi.write.errors)
  async write(
    @Body(new ZodValidationPipe(MemoApi.write.request))
    body: ApiRequest<typeof MemoApi.write>,
  ): Promise<ApiResponse<typeof MemoApi.write>> {
    const memo = await this.writeMemoUseCase.execute({ body: body.body });

    return MemoApi.write.response.parse(toMemoResponse(memo) satisfies ApiResponse<typeof MemoApi.write>);
  }

  @Get(MemoApi.list.path)
  @ErrorCodes(MemoApi.list.errors)
  async list(
    @Query(new ZodValidationPipe(listQuerySchema))
    query: z.output<typeof listQuerySchema>,
  ): Promise<ApiResponse<typeof MemoApi.list>> {
    const result = await this.listMemosUseCase.execute({
      cursor: query.cursor ? { id: query.cursor.id } : null,
      limit: query.limit,
    });

    return MemoApi.list.response.parse({
      memos: result.memos.map(toMemoResponse),
      nextCursor: result.nextCursor ? encodeCursor(result.nextCursor) : null,
    } satisfies ApiResponse<typeof MemoApi.list>);
  }

  @Delete(MemoApi.delete.path)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ErrorCodes(MemoApi.delete.errors)
  async delete(@Param('id') id: string): Promise<void> {
    await this.deleteMemoUseCase.execute({ memoId: id });
  }
}

function toMemoResponse(item: MemoQueryListItem): MemoResponse {
  return {
    memoId: item.memoId,
    body: item.body,
    createdAt: item.createdAt.toISOString(),
  };
}
