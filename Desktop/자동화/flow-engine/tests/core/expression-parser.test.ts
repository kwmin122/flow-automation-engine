import { ExpressionParser } from '../../src/core/expression-parser';

describe('ExpressionParser', () => {
  const parser = new ExpressionParser();

  describe('비교 연산', () => {
    test('== 동등', () => {
      expect(parser.evaluate('5 == 5')).toBe(true);
      expect(parser.evaluate('"hello" == "hello"')).toBe(true);
      expect(parser.evaluate('5 == 3')).toBe(false);
    });

    test('!= 부등', () => {
      expect(parser.evaluate('5 != 3')).toBe(true);
      expect(parser.evaluate('5 != 5')).toBe(false);
    });

    test('> >= < <=', () => {
      expect(parser.evaluate('10 > 5')).toBe(true);
      expect(parser.evaluate('10 >= 10')).toBe(true);
      expect(parser.evaluate('3 < 5')).toBe(true);
      expect(parser.evaluate('5 <= 5')).toBe(true);
      expect(parser.evaluate('3 > 5')).toBe(false);
    });
  });

  describe('논리 연산', () => {
    test('&& AND', () => {
      expect(parser.evaluate('5 > 3 && 10 > 7')).toBe(true);
      expect(parser.evaluate('5 > 3 && 10 < 7')).toBe(false);
    });

    test('|| OR', () => {
      expect(parser.evaluate('5 > 3 || 10 < 7')).toBe(true);
      expect(parser.evaluate('5 < 3 || 10 < 7')).toBe(false);
    });
  });

  describe('문자열 연산', () => {
    test('contains', () => {
      expect(parser.evaluate('"hello world" contains "world"')).toBe(true);
      expect(parser.evaluate('"hello" contains "xyz"')).toBe(false);
    });
  });

  describe('연산자 우선순위', () => {
    test('&& binds tighter than ||', () => {
      // false && true || true => (false && true) || true => false || true => true
      expect(parser.evaluate('1 > 2 && 3 > 4 || 5 > 4')).toBe(true);
      // true || false && false => true || (false && false) => true || false => true
      expect(parser.evaluate('5 > 4 || 1 > 2 && 3 > 4')).toBe(true);
    });
  });

  describe('키워드 경계', () => {
    test('boolean 리터럴', () => {
      expect(parser.evaluate('true == true')).toBe(true);
      expect(parser.evaluate('false == false')).toBe(true);
      expect(parser.evaluate('true != false')).toBe(true);
    });
  });

  describe('숫자와 문자열 혼합', () => {
    test('숫자 비교', () => {
      expect(parser.evaluate('70 >= 70')).toBe(true);
      expect(parser.evaluate('69 >= 70')).toBe(false);
    });

    test('소수점', () => {
      expect(parser.evaluate('3.5 > 3.0')).toBe(true);
    });
  });
});
