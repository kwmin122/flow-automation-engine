type TokenType = 'NUMBER' | 'STRING' | 'OPERATOR' | 'LOGICAL' | 'KEYWORD' | 'BOOLEAN';

interface Token {
  type: TokenType;
  value: string;
}

export class ExpressionParser {
  evaluate(expression: string): boolean {
    const tokens = this.tokenize(expression);
    return this.parseOr(tokens, 0).value;
  }

  private isWordBoundary(ch: string | undefined): boolean {
    if (ch === undefined) return true;
    return !/[a-zA-Z0-9_]/.test(ch);
  }

  private tokenize(expr: string): Token[] {
    const tokens: Token[] = [];
    let i = 0;

    while (i < expr.length) {
      if (expr[i] === ' ') { i++; continue; }

      // String literal
      if (expr[i] === '"' || expr[i] === "'") {
        const quote = expr[i];
        let str = '';
        i++;
        while (i < expr.length && expr[i] !== quote) {
          str += expr[i];
          i++;
        }
        i++; // closing quote
        tokens.push({ type: 'STRING', value: str });
        continue;
      }

      // Number (negative only if previous token is operator/logical or no tokens)
      if (
        /[0-9]/.test(expr[i]) ||
        (expr[i] === '-' && /[0-9]/.test(expr[i + 1] || '') &&
          (tokens.length === 0 ||
            tokens[tokens.length - 1].type === 'OPERATOR' ||
            tokens[tokens.length - 1].type === 'LOGICAL'))
      ) {
        let num = '';
        if (expr[i] === '-') { num += '-'; i++; }
        while (i < expr.length && /[0-9.]/.test(expr[i])) {
          num += expr[i];
          i++;
        }
        tokens.push({ type: 'NUMBER', value: num });
        continue;
      }

      // Boolean with boundary check
      if (expr.slice(i, i + 4) === 'true' && this.isWordBoundary(expr[i + 4])) {
        tokens.push({ type: 'BOOLEAN', value: 'true' });
        i += 4;
        continue;
      }
      if (expr.slice(i, i + 5) === 'false' && this.isWordBoundary(expr[i + 5])) {
        tokens.push({ type: 'BOOLEAN', value: 'false' });
        i += 5;
        continue;
      }

      // Two-char operators
      const twoChar = expr.slice(i, i + 2);
      if (['==', '!=', '>=', '<=', '&&', '||'].includes(twoChar)) {
        const type = ['&&', '||'].includes(twoChar) ? 'LOGICAL' : 'OPERATOR';
        tokens.push({ type, value: twoChar });
        i += 2;
        continue;
      }

      if (['>', '<'].includes(expr[i])) {
        tokens.push({ type: 'OPERATOR', value: expr[i] });
        i++;
        continue;
      }

      // Keywords: contains (with boundary check)
      if (expr.slice(i, i + 8) === 'contains' && this.isWordBoundary(expr[i + 8])) {
        tokens.push({ type: 'KEYWORD', value: 'contains' });
        i += 8;
        continue;
      }

      i++;
    }

    return tokens;
  }

  // || (lowest precedence)
  private parseOr(tokens: Token[], pos: number): { value: boolean; pos: number } {
    let left = this.parseAnd(tokens, pos);

    while (left.pos < tokens.length && tokens[left.pos]?.type === 'LOGICAL' && tokens[left.pos].value === '||') {
      const right = this.parseAnd(tokens, left.pos + 1);
      left = { value: left.value || right.value, pos: right.pos };
    }

    return left;
  }

  // && (higher precedence than ||)
  private parseAnd(tokens: Token[], pos: number): { value: boolean; pos: number } {
    let left = this.parseComparison(tokens, pos);

    while (left.pos < tokens.length && tokens[left.pos]?.type === 'LOGICAL' && tokens[left.pos].value === '&&') {
      const right = this.parseComparison(tokens, left.pos + 1);
      left = { value: left.value && right.value, pos: right.pos };
    }

    return left;
  }

  private parseComparison(tokens: Token[], pos: number): { value: boolean; pos: number } {
    const leftToken = tokens[pos];
    const leftVal = this.tokenValue(leftToken);

    if (pos + 1 >= tokens.length) {
      return { value: Boolean(leftVal), pos: pos + 1 };
    }

    const opToken = tokens[pos + 1];
    if (opToken.type !== 'OPERATOR' && opToken.type !== 'KEYWORD') {
      return { value: Boolean(leftVal), pos: pos + 1 };
    }

    const rightToken = tokens[pos + 2];
    const rightVal = this.tokenValue(rightToken);

    let result: boolean;
    switch (opToken.value) {
      case '==': result = leftVal === rightVal; break;
      case '!=': result = leftVal !== rightVal; break;
      case '>':  result = Number(leftVal) > Number(rightVal); break;
      case '>=': result = Number(leftVal) >= Number(rightVal); break;
      case '<':  result = Number(leftVal) < Number(rightVal); break;
      case '<=': result = Number(leftVal) <= Number(rightVal); break;
      case 'contains': result = String(leftVal).includes(String(rightVal)); break;
      default: result = false;
    }

    return { value: result, pos: pos + 3 };
  }

  private tokenValue(token: Token): string | number | boolean {
    switch (token.type) {
      case 'NUMBER': return parseFloat(token.value);
      case 'STRING': return token.value;
      case 'BOOLEAN': return token.value === 'true';
      default: return token.value;
    }
  }
}
