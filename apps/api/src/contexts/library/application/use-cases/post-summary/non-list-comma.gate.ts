import { type FixableGate, type GateResult } from '@kernels/application';

interface SummarySentences {
  readonly sentences: readonly string[];
}

// prettier-ignore
const CLAUSE_ENDINGS = [
  '고', '며', '면서', '면서도',
  '지만', '는데', '은데', '인데', '으나', '하나', '거나', '되',
  '어서', '아서', '해서', '여서', '라서', '하여', '되어', '두어', '지어', '져', '쳐', '있어', '없어', '해', '줄여', '달라',
  '니까', '보니', '하니', '되니', '으니',
  '다면', '라면', '으면', '하면', '되면', '두면',
  '도록', '고자',
  '지자', '히자', '하자', '되자',
];
const PARTICLES = ['에서', '에게', '에도', '로', '부터', '까지', '처럼', '보다', '마다', '은', '는', '을', '를', '에'];
const ADVERBIAL_NOUNS = ['뒤', '후', '때', '동안', '반면', '대신'];
// prettier-ignore
const NOUNS_ENDING_LIKE_SUFFIX = [
  '경로', '회로', '도로', '통로', '진로', '미로',
  '광고', '재고', '창고', '참고', '최고',
  '이해', '피해', '오해', '방해', '올해', '손해',
  '하나',
];
const NON_LIST_SUFFIXES = [...CLAUSE_ENDINGS, ...PARTICLES];
const CLOSING_MARKS = /[)\]"'`”’」』]+$/;
const DIGIT = /\d/;

interface NonListComma {
  readonly index: number;
  readonly word: string;
}

export class NonListCommaGate implements FixableGate<SummarySentences> {
  readonly name = 'non-list-comma';

  judge({ sentences }: SummarySentences): GateResult {
    const findings = sentences.flatMap((sentence, index) =>
      findNonListCommas(sentence).map(({ word }) => `${index + 1}번 문장: "${word},"`),
    );

    if (findings.length === 0) return { passed: true };

    return { passed: false, explanation: `${findings.join(', ')} (쉼표는 나열에만 씀)` };
  }

  fix<TOutput extends SummarySentences>(input: TOutput): TOutput {
    return { ...input, sentences: input.sentences.map(removeNonListCommas) };

    function removeNonListCommas(sentence: string): string {
      return findNonListCommas(sentence)
        .reverse()
        .reduce((text, { index }) => {
          const replacement = /\s/.test(text.charAt(index + 1)) ? '' : ' ';

          return text.slice(0, index) + replacement + text.slice(index + 1);
        }, sentence);
    }
  }
}

function findNonListCommas(sentence: string): NonListComma[] {
  return [...sentence.matchAll(/,/g)]
    .map(({ index }) => ({ index, word: findWordBefore(index) }))
    .filter(({ index, word }) => !isNumberSeparator(index) && isNonListWord(word));

  function findWordBefore(commaIndex: number): string {
    return (sentence.slice(0, commaIndex).split(/\s/).at(-1) ?? '').replace(CLOSING_MARKS, '');
  }

  function isNumberSeparator(index: number): boolean {
    return DIGIT.test(sentence.charAt(index - 1)) && DIGIT.test(sentence.charAt(index + 1));
  }

  function isNonListWord(word: string): boolean {
    if (ADVERBIAL_NOUNS.includes(word)) return true;
    if (NOUNS_ENDING_LIKE_SUFFIX.includes(word)) return false;

    return NON_LIST_SUFFIXES.some((suffix) => word.endsWith(suffix));
  }
}
