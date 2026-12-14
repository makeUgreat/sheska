import { type GuardrailsRejection } from '@kernels/application';
import { type TextGenerationMessage, type TextGenerationRequest, type TextGenerationResult } from '@contexts/library/application/ports';

export interface InformativePostSummaryDraft extends TextGenerationResult {
  readonly sentences: readonly string[];
}

export interface PostSummaryPrompt {
  readonly instructions: string;
  readonly maxOutputTokens: number;
}

const SENTENCE_BOUNDARY = /(?<=다\.)\s+/;

const DEFAULT_INFORMATIVE_POST_SUMMARY_INSTRUCTIONS = `다음 글을 3문장으로 요약해 줘. 3문장에 담기 어려울 때만 4문장으로 쓴다. 문장을 줄여도 결론의 교훈과 남은 과제는 빼지 않는다.
- 요약을 읽는 사람은 본문을 읽기 전에 이 요약만으로 글이 무엇을 거쳐 어디에 이르는지 파악하려 한다.
- 글 종류에 맞는 전개 틀의 역할 순서로 쓰고, 마지막 문장에 결론을 둔다. 문제 해결 글은 문제 → 시도 → 해결, 설계 글은 요구사항 → 선택지 비교 → 결정, 개념 설명 글은 핵심 질문 → 관점과 방법 → 글쓴이의 핵심 주장, 회고 글은 처음 전제나 목표 → 시행착오와 실패 이유 → 바뀐 결정이나 배운 것.
- 같은 역할의 내용은 한 문장에 모으고, 다른 역할을 한 문장에 섞지 않는다. 원문 단계가 많으면 묶어서 추상화하고 문장 수를 늘리지 않는다.
- 결론은 원문의 결론부가 말하는 것을 담는다. 결론부는 "마치며", "결론", "결과" 같은 맺음 장이고, 맺음 장이 없으면 마지막 장의 마지막 소절이나 문단이다. 결론부에서 꺼낸 교훈과 약점은 담고, 결론부 밖에만 나온 약점은 담지 않는다.
- 단계 사이의 연결 이유(왜 다음 단계로 갔나)는 담는다. 선택 이유(왜 그것을 골랐나)는 한 구절로 짧게 담는다.
- 수치는 결론부가 결과로 말하는 대표 수치 1개만 담는다. 같은 결과를 나타내는 값이 여럿이면(전후 값, 비율 등) 읽기 쉬운 하나만 고른다. 측정 조건, 구현 설정값, 측정 과정, 코드는 담지 않는다.
- 원문이 세부로 표시한 하위 문제는 담지 않는다.
- 원문에 없는 내용을 넣지 않는다. 원문의 확신 정도를 따르고, 원문이 추론으로 쓴 것을 단정하지 않는다.
- "이후", "그 결과" 같은 시간·인과 접속어는 원문 사실과 맞게 쓴다. 원문이 시간이나 인과를 밝히지 않은 사건은 접속어 없이 나란히 쓴다.
- 요약하는 사람의 평가나 의견을 넣지 않는다.
- 한국어 평서문("~다")으로 쓴다. 기술 용어는 본문 표기를 그대로 쓰되, 이름 속 개수나 단계 수는 뺀다(예: "3단계 파이프라인"은 "파이프라인").
- 절과 절 사이에 쉼표를 쓰지 않는다. 나열에는 쉼표를 써도 된다.
- 글의 형식을 설명하지 말고 내용을 바로 쓴다. 예: "이 글은 ~을 다룬다", "~로 시작한다", "~라고 결론 내린다", "~로 마무리된다".`;

export const DEFAULT_INFORMATIVE_POST_SUMMARY_PROMPT: PostSummaryPrompt = {
  instructions: DEFAULT_INFORMATIVE_POST_SUMMARY_INSTRUCTIONS,
  maxOutputTokens: 8_192,
};

export function toInformativePostSummaryRequest(
  body: string,
  prompt: PostSummaryPrompt,
  rejected: readonly GuardrailsRejection<InformativePostSummaryDraft>[],
): TextGenerationRequest {
  return {
    instructions: prompt.instructions,
    input: [{ role: 'user', content: body }, ...rejected.flatMap(toRejectionFeedback)],
    maxOutputTokens: prompt.maxOutputTokens,
  };

  function toRejectionFeedback({ output, failure }: GuardrailsRejection<InformativePostSummaryDraft>): TextGenerationMessage[] {
    const feedback: TextGenerationMessage = {
      role: 'user',
      content: `<violation>${failure.explanation}</violation>\n앞의 요약은 지침을 어겼다. 처음부터 다시 써라.`,
    };
    if (output.text.trim().length === 0) return [feedback];

    return [{ role: 'assistant', content: output.text }, feedback];
  }
}

export function toPostSummarySentences(text: string): string[] {
  return text
    .split(SENTENCE_BOUNDARY)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

export function toInformativePostSummaryDraft(result: TextGenerationResult): InformativePostSummaryDraft {
  return { ...result, sentences: toPostSummarySentences(result.text) };
}
