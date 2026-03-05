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
