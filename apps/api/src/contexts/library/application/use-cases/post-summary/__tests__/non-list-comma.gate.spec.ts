import { describe, expect, it } from 'vitest';
import { NonListCommaGate } from '../non-list-comma.gate';

const gate = new NonListCommaGate();

describe('NonListCommaGate', () => {
  it('쉼표가 없으면 통과한다', () => {
    expect(gate.judge({ sentences: ['캐시를 도입해 부하를 줄였다.'] })).toEqual({ passed: true });
  });

  it.each([
    ['한글 낱말', '트래픽, 지연, 에러, 포화도를 먼저 본다.'],
    ['영문 이름', 'PEM, DER, PKCS#12 형식을 모두 읽는다.'],
    ['괄호 안의 낱말', '네 가지 신호(트래픽, 지연, 에러, 포화도)로 나눈다.'],
  ])('%s을 나열하는 쉼표는 통과한다', (_, sentence) => {
    expect(gate.judge({ sentences: [sentence] }).passed).toBe(true);
  });

  it('숫자 속 쉼표는 통과한다', () => {
    expect(gate.judge({ sentences: ['2,500대 기준으로 쟀다.'] }).passed).toBe(true);
  });

  it('조사처럼 끝나는 명사를 나열하는 쉼표는 통과한다', () => {
    expect(gate.judge({ sentences: ['경로, 회로, 광고를 따로 본다.'] }).passed).toBe(true);
  });

  it('어미처럼 끝나는 명사를 나열하는 쉼표는 통과한다', () => {
    expect(gate.judge({ sentences: ['이해, 피해, 하나를 따로 본다.'] }).passed).toBe(true);
  });

  it.each([
    ['연결어미 뒤', '캐시를 도입하고, 부하를 줄였다.', '1번 문장: "도입하고," (쉼표는 나열에만 씀)'],
    ['"~으나" 뒤', '단순하게 출발했으나, 전제가 깨졌다.', '1번 문장: "출발했으나," (쉼표는 나열에만 씀)'],
    ['꾸미는 말 뒤', '사고를 계기로, 원인을 찾았다.', '1번 문장: "계기로," (쉼표는 나열에만 씀)'],
    ['서술어를 줄인 짝 사이', '공통 속성은 정형 컬럼에, 고유 속성은 JSONB 컬럼에 담았다.', '1번 문장: "컬럼에," (쉼표는 나열에만 씀)'],
    ['"~한 뒤" 뒤', '원리를 설명한 뒤, 새 방식을 소개한다.', '1번 문장: "뒤," (쉼표는 나열에만 씀)'],
    ['"~보니" 뒤', '조사해 보니, 중복 수집이 있었다.', '1번 문장: "보니," (쉼표는 나열에만 씀)'],
    ['"~있어" 뒤', '딜레마를 안고 있어, 다른 방식이 나았다.', '1번 문장: "있어," (쉼표는 나열에만 씀)'],
    ['"~해" 뒤', '요청과 수행을 분리해, 기다리지 않게 했다.', '1번 문장: "분리해," (쉼표는 나열에만 씀)'],
    ['"~자" 뒤', '두 시도가 막히자, 구조를 바꿨다.', '1번 문장: "막히자," (쉼표는 나열에만 씀)'],
    ['"~라서" 뒤', '도구마다 달라서, 동작을 알아야 한다.', '1번 문장: "달라서," (쉼표는 나열에만 씀)'],
    ['"~지어" 뒤', '두 값을 짝지어, 주체를 확인한다.', '1번 문장: "짝지어," (쉼표는 나열에만 씀)'],
    ['"~쳐" 뒤', '개인 프로젝트를 거쳐, 팀 프로젝트로 갔다.', '1번 문장: "거쳐," (쉼표는 나열에만 씀)'],
    ['"달라" 뒤', '제어 범위가 달라, 방어가 필요하다.', '1번 문장: "달라," (쉼표는 나열에만 씀)'],
    ['"~면서도" 뒤', '폴링을 유지하면서도, 부하를 줄였다.', '1번 문장: "유지하면서도," (쉼표는 나열에만 씀)'],
    ['"~되" 뒤', '웹은 읽기 전용으로 삼되, 노트를 복사한다.', '1번 문장: "삼되," (쉼표는 나열에만 씀)'],
    ['"~두면" 뒤', '순서를 합의해두면, 장애 때 빨라진다.', '1번 문장: "합의해두면," (쉼표는 나열에만 씀)'],
  ])('%s의 쉼표는 실패한다', (_, sentence, explanation) => {
    expect(gate.judge({ sentences: [sentence] })).toEqual({ passed: false, explanation });
  });

  it('실패한 쉼표마다 문장 번호와 쉼표 앞 낱말을 알린다', () => {
    const sentences = ['트래픽, 지연을 본다.', '폴링하고, 캐시를 택했으며, 부하를 줄였다.'];

    expect(gate.judge({ sentences })).toEqual({
      passed: false,
      explanation: '2번 문장: "폴링하고,", 2번 문장: "택했으며," (쉼표는 나열에만 씀)',
    });
  });
});

describe('NonListCommaGate.fix', () => {
  it('나열이 아닌 쉼표만 지운다', () => {
    const { sentences } = gate.fix({ sentences: ['트래픽, 지연을 보고, 원인을 찾았으며, 부하를 줄였다.'] });

    expect(sentences).toEqual(['트래픽, 지연을 보고 원인을 찾았으며 부하를 줄였다.']);
  });

  it('뒤에 공백이 없는 쉼표는 공백으로 바꾼다', () => {
    const { sentences } = gate.fix({ sentences: ['캐시를 도입하고,부하를 줄였다.'] });

    expect(sentences).toEqual(['캐시를 도입하고 부하를 줄였다.']);
  });

  it('숫자 속 쉼표는 남긴다', () => {
    const { sentences } = gate.fix({ sentences: ['2,500대에서 쟀고, 79% 줄었다.'] });

    expect(sentences).toEqual(['2,500대에서 쟀고 79% 줄었다.']);
  });

  it('지울 쉼표가 없으면 문장을 그대로 돌려준다', () => {
    const { sentences } = gate.fix({ sentences: ['PEM, DER, PKCS#12 형식을 모두 읽는다.'] });

    expect(sentences).toEqual(['PEM, DER, PKCS#12 형식을 모두 읽는다.']);
  });

  it('문장 밖의 필드는 그대로 둔다', () => {
    const fixed = gate.fix({ sentences: ['캐시를 도입하고, 부하를 줄였다.'], model: 'claude-haiku-5-5' });

    expect(fixed).toEqual({ sentences: ['캐시를 도입하고 부하를 줄였다.'], model: 'claude-haiku-5-5' });
  });
});
