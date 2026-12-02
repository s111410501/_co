"""nand2tetris Jack compiler (Projects 11/12).

Usage:
    python jack_compiler.py <file.jack | directory> [more inputs ...] [-o OUTPUT_DIR]

Each .jack source is translated into a .vm file.  When a directory is given,
all .jack files below it are compiled recursively.  By default the .vm file is
written next to its source file; -o writes it below the given output directory.
"""

from __future__ import annotations

import argparse
import sys
from dataclasses import dataclass
from pathlib import Path


KEYWORDS = {
    "class", "constructor", "function", "method", "field", "static",
    "var", "int", "char", "boolean", "void", "true", "false", "null",
    "this", "let", "do", "if", "else", "while", "return",
}

SYMBOLS = set("{}()[].,;+-*/&|<>=~")

BINARY_OPERATORS = {
    "+": "add", "-": "sub", "*": "call Math.multiply 2",
    "/": "call Math.divide 2", "&": "and", "|": "or",
    "<": "lt", ">": "gt", "=": "eq",
}

SEGMENT = {
    "static": "static",
    "field": "this",
    "argument": "argument",
    "var": "local",
}


class JackError(Exception):
    """A source error with an optional position."""

    def __init__(self, message: str, line: int | None = None,
                 column: int | None = None):
        super().__init__(message)
        self.message = message
        self.line = line
        self.column = column


@dataclass(frozen=True)
class Token:
    type: str
    value: str
    line: int
    column: int


def tokenize(source: str) -> list[Token]:
    tokens: list[Token] = []
    i = 0
    line = 1
    column = 1
    length = len(source)

    def is_letter(ch: str) -> bool:
        return ("a" <= ch <= "z") or ("A" <= ch <= "Z") or ch == "_"

    def is_digit(ch: str) -> bool:
        return "0" <= ch <= "9"

    while i < length:
        ch = source[i]

        if ch in " \t\r\n":
            if ch == "\n":
                line += 1
                column = 1
            else:
                column += 1
            i += 1
            continue

        if ch == "/" and i + 1 < length and source[i + 1] == "/":
            i += 2
            column += 2
            while i < length and source[i] != "\n":
                i += 1
                column += 1
            continue

        if ch == "/" and i + 1 < length and source[i + 1] == "*":
            start_line, start_column = line, column
            i += 2
            column += 2
            closed = False
            while i < length:
                if source[i] == "*" and i + 1 < length and source[i + 1] == "/":
                    i += 2
                    column += 2
                    closed = True
                    break
                if source[i] == "\n":
                    line += 1
                    column = 1
                else:
                    column += 1
                i += 1
            if not closed:
                raise JackError("unterminated block comment", start_line,
                                start_column)
            continue

        start_line, start_column = line, column

        if ch == '"':
            i += 1
            column += 1
            chars: list[str] = []
            while i < length and source[i] != '"':
                if source[i] == "\n":
                    raise JackError("newline in string constant", line, column)
                chars.append(source[i])
                i += 1
                column += 1
            if i >= length:
                raise JackError("unterminated string constant", start_line,
                                start_column)
            i += 1
            column += 1
            tokens.append(Token("stringConstant", "".join(chars),
                                start_line, start_column))
            continue

        if ch in SYMBOLS:
            tokens.append(Token("symbol", ch, start_line, start_column))
            i += 1
            column += 1
            continue

        if is_digit(ch):
            start = i
            while i < length and is_digit(source[i]):
                i += 1
                column += 1
            value = source[start:i]
            if int(value) > 32767:
                raise JackError("integer constant out of range: " + value,
                                start_line, start_column)
            tokens.append(Token("integerConstant", value,
                                start_line, start_column))
            continue

        if is_letter(ch):
            start = i
            while i < length and (is_letter(source[i]) or is_digit(source[i])):
                i += 1
                column += 1
            value = source[start:i]
            token_type = "keyword" if value in KEYWORDS else "identifier"
            tokens.append(Token(token_type, value, start_line, start_column))
            continue

        raise JackError("unexpected character: " + repr(ch),
                        start_line, start_column)

    tokens.append(Token("eof", "", line, column))
    return tokens


class TokenStream:
    def __init__(self, tokens: list[Token]):
        self.tokens = tokens
        self.position = 0

    def peek(self, offset: int = 0) -> Token:
        index = self.position + offset
        if index >= len(self.tokens):
            return self.tokens[-1]
        return self.tokens[index]

    def advance(self) -> Token:
        token = self.peek()
        if token.type != "eof":
            self.position += 1
        return token

    def match_symbol(self, value: str) -> bool:
        token = self.peek()
        if token.type == "symbol" and token.value == value:
            self.position += 1
            return True
        return False

    def match_keyword(self, value: str | None = None) -> bool:
        token = self.peek()
        if token.type != "keyword":
            return False
        if value is not None and token.value != value:
            return False
        self.position += 1
        return True

    def expect_symbol(self, value: str) -> Token:
        token = self.peek()
        if token.type != "symbol" or token.value != value:
            raise JackError(f"expected '{value}', got {token.value!r}",
                            token.line, token.column)
        self.position += 1
        return token

    def expect_keyword(self, value: str) -> Token:
        token = self.peek()
        if token.type != "keyword" or token.value != value:
            raise JackError(f"expected '{value}', got {token.value!r}",
                            token.line, token.column)
        self.position += 1
        return token

    def expect_identifier(self) -> Token:
        token = self.peek()
        if token.type != "identifier":
            raise JackError(f"expected identifier, got {token.value!r}",
                            token.line, token.column)
        self.position += 1
        return token


@dataclass(frozen=True)
class Symbol:
    type: str
    kind: str
    index: int


class SymbolTable:
    def __init__(self) -> None:
        self.class_scope: dict[str, Symbol] = {}
        self.subroutine_scope: dict[str, Symbol] = {}
        self.counts = {
            "static": 0,
            "field": 0,
            "argument": 0,
            "var": 0,
        }

    def start_subroutine(self) -> None:
        self.subroutine_scope.clear()
        self.counts["argument"] = 0
        self.counts["var"] = 0

    def define(self, name: str, type_name: str, kind: str,
               line: int, column: int) -> None:
        if kind in ("static", "field"):
            if name in self.class_scope:
                raise JackError(f"duplicate class variable: {name}", line,
                                column)
            symbol = Symbol(type_name, kind, self.counts[kind])
            self.class_scope[name] = symbol
        else:
            if name in self.subroutine_scope:
                raise JackError(f"duplicate local variable: {name}", line,
                                column)
            symbol = Symbol(type_name, kind, self.counts[kind])
            self.subroutine_scope[name] = symbol
        self.counts[kind] += 1

    def lookup(self, name: str) -> Symbol | None:
        return self.subroutine_scope.get(name) or self.class_scope.get(name)

    def count(self, kind: str) -> int:
        return self.counts[kind]


class VMWriter:
    def __init__(self) -> None:
        self.lines: list[str] = []

    def emit(self, line: str) -> None:
        self.lines.append(line)

    def push(self, segment: str, index: int) -> None:
        self.emit(f"push {segment} {index}")

    def pop(self, segment: str, index: int) -> None:
        self.emit(f"pop {segment} {index}")

    def label(self, label: str) -> None:
        self.emit(f"label {label}")

    def goto(self, label: str) -> None:
        self.emit(f"goto {label}")

    def if_goto(self, label: str) -> None:
        self.emit(f"if-goto {label}")

    def call(self, name: str, arguments: int) -> None:
        self.emit(f"call {name} {arguments}")

    def function(self, name: str, locals_count: int) -> None:
        self.emit(f"function {name} {locals_count}")

    def return_(self) -> None:
        self.emit("return")


class Compiler:
    def __init__(self, tokens: list[Token]) -> None:
        self.tokens = TokenStream(tokens)
        self.vm = VMWriter()
        self.symbols = SymbolTable()
        self.class_name = ""
        self.subroutine_kind = ""
        self.if_count = 0
        self.while_count = 0

    def compile(self) -> list[str]:
        self.compile_class()
        if self.tokens.peek().type != "eof":
            token = self.tokens.peek()
            raise JackError(f"unexpected token after class: {token.value!r}",
                            token.line, token.column)
        return self.vm.lines

    def compile_class(self) -> None:
        self.tokens.expect_keyword("class")
        self.class_name = self.tokens.expect_identifier().value
        self.symbols = SymbolTable()
        self.tokens.expect_symbol("{")

        while (self.tokens.peek().type == "keyword"
               and self.tokens.peek().value in ("field", "static")):
            self.compile_class_var_dec()

        while (self.tokens.peek().type == "keyword"
               and self.tokens.peek().value in
               ("constructor", "function", "method")):
            self.compile_subroutine()

        self.tokens.expect_symbol("}")

    def compile_class_var_dec(self) -> None:
        kind = self.tokens.advance().value
        type_name = self.compile_type()
        self.compile_variable_names(type_name, kind)

    def compile_type(self) -> str:
        token = self.tokens.peek()
        if token.type == "keyword" and token.value in (
                "int", "char", "boolean", "void"):
            self.tokens.advance()
            return token.value
        if token.type == "identifier":
            self.tokens.advance()
            return token.value
        raise JackError(f"expected type, got {token.value!r}",
                        token.line, token.column)

    def compile_variable_names(self, type_name: str, kind: str) -> None:
        while True:
            name_token = self.tokens.expect_identifier()
            self.symbols.define(name_token.value, type_name, kind,
                                name_token.line, name_token.column)
            if not self.tokens.match_symbol(","):
                break
        self.tokens.expect_symbol(";")

    def compile_subroutine(self) -> None:
        kind = self.tokens.advance().value
        self.compile_type()
        name = self.tokens.expect_identifier().value

        self.symbols.start_subroutine()
        self.subroutine_kind = kind
        self.if_count = 0
        self.while_count = 0

        if kind == "method":
            self.symbols.define("this", self.class_name, "argument", 0, 0)

        self.tokens.expect_symbol("(")
        if not self.tokens.match_symbol(")"):
            self.compile_parameters()
            self.tokens.expect_symbol(")")

        self.tokens.expect_symbol("{")
        while (self.tokens.peek().type == "keyword"
               and self.tokens.peek().value == "var"):
            self.compile_var_dec()

        self.vm.function(f"{self.class_name}.{name}",
                         self.symbols.count("var"))

        if kind == "constructor":
            self.vm.push("constant", self.symbols.count("field"))
            self.vm.call("Memory.alloc", 1)
            self.vm.pop("pointer", 0)
        elif kind == "method":
            self.vm.push("argument", 0)
            self.vm.pop("pointer", 0)

        self.compile_statements()
        self.tokens.expect_symbol("}")

    def compile_parameters(self) -> None:
        while True:
            type_name = self.compile_type()
            name_token = self.tokens.expect_identifier()
            self.symbols.define(name_token.value, type_name, "argument",
                                name_token.line, name_token.column)
            if not self.tokens.match_symbol(","):
                break

    def compile_var_dec(self) -> None:
        self.tokens.expect_keyword("var")
        type_name = self.compile_type()
        self.compile_variable_names(type_name, "var")

    def compile_statements(self) -> None:
        while True:
            token = self.tokens.peek()
            if token.type == "symbol" and token.value == "}":
                break
            if token.type == "eof":
                raise JackError("unexpected end of file in statement block",
                                token.line, token.column)
            if token.type != "keyword":
                raise JackError(f"expected statement, got {token.value!r}",
                                token.line, token.column)
            if token.value == "let":
                self.compile_let()
            elif token.value == "if":
                self.compile_if()
            elif token.value == "while":
                self.compile_while()
            elif token.value == "do":
                self.compile_do()
            elif token.value == "return":
                self.compile_return()
            else:
                raise JackError(f"unexpected statement: {token.value!r}",
                                token.line, token.column)

    def compile_let(self) -> None:
        self.tokens.expect_keyword("let")
        name_token = self.tokens.expect_identifier()
        symbol = self.require_symbol(name_token)

        if self.tokens.match_symbol("["):
            self.compile_expression()
            self.tokens.expect_symbol("]")
            self.vm.push(SEGMENT[symbol.kind], symbol.index)
            self.vm.emit("add")
            self.tokens.expect_symbol("=")
            self.compile_expression()
            self.vm.pop("temp", 0)
            self.vm.pop("pointer", 1)
            self.vm.push("temp", 0)
            self.vm.pop("that", 0)
        else:
            self.tokens.expect_symbol("=")
            self.compile_expression()
            self.vm.pop(SEGMENT[symbol.kind], symbol.index)

        self.tokens.expect_symbol(";")

    def compile_if(self) -> None:
        self.tokens.expect_keyword("if")
        self.tokens.expect_symbol("(")
        self.compile_expression()
        self.tokens.expect_symbol(")")
        self.tokens.expect_symbol("{")

        index = self.if_count
        self.if_count += 1
        true_label = f"IF_TRUE{index}"
        false_label = f"IF_FALSE{index}"
        end_label = f"IF_END{index}"

        self.vm.if_goto(true_label)
        self.vm.goto(false_label)
        self.vm.label(true_label)
        self.compile_statements()
        self.tokens.expect_symbol("}")

        if self.tokens.match_keyword("else"):
            self.vm.goto(end_label)
            self.vm.label(false_label)
            self.tokens.expect_symbol("{")
            self.compile_statements()
            self.tokens.expect_symbol("}")
            self.vm.label(end_label)
        else:
            self.vm.label(false_label)

    def compile_while(self) -> None:
        self.tokens.expect_keyword("while")
        index = self.while_count
        self.while_count += 1
        expression_label = f"WHILE_EXP{index}"
        end_label = f"WHILE_END{index}"

        self.vm.label(expression_label)
        self.tokens.expect_symbol("(")
        self.compile_expression()
        self.tokens.expect_symbol(")")
        self.tokens.expect_symbol("{")
        self.vm.emit("not")
        self.vm.if_goto(end_label)
        self.compile_statements()
        self.tokens.expect_symbol("}")
        self.vm.goto(expression_label)
        self.vm.label(end_label)

    def compile_do(self) -> None:
        self.tokens.expect_keyword("do")
        self.compile_subroutine_call()
        self.vm.pop("temp", 0)
        self.tokens.expect_symbol(";")

    def compile_return(self) -> None:
        self.tokens.expect_keyword("return")
        if not self.tokens.match_symbol(";"):
            self.compile_expression()
            self.tokens.expect_symbol(";")
        else:
            self.vm.push("constant", 0)
        self.vm.return_()

    def compile_expression(self) -> None:
        self.compile_term()
        while (self.tokens.peek().type == "symbol"
               and self.tokens.peek().value in BINARY_OPERATORS):
            operator = self.tokens.advance().value
            self.compile_term()
            self.vm.emit(BINARY_OPERATORS[operator])

    def compile_term(self) -> None:
        token = self.tokens.peek()

        if token.type == "integerConstant":
            self.tokens.advance()
            self.vm.push("constant", int(token.value))
            return

        if token.type == "stringConstant":
            self.tokens.advance()
            self.compile_string(token.value)
            return

        if token.type == "keyword":
            if token.value == "true":
                self.tokens.advance()
                self.vm.push("constant", 0)
                self.vm.emit("not")
            elif token.value in ("false", "null"):
                self.tokens.advance()
                self.vm.push("constant", 0)
            elif token.value == "this":
                self.tokens.advance()
                self.vm.push("pointer", 0)
            else:
                raise JackError(
                    f"unexpected keyword in expression: {token.value!r}",
                    token.line, token.column)
            return

        if token.type == "symbol":
            if token.value == "(":
                self.tokens.advance()
                self.compile_expression()
                self.tokens.expect_symbol(")")
                return
            if token.value in ("-", "~"):
                self.tokens.advance()
                self.compile_term()
                self.vm.emit("neg" if token.value == "-" else "not")
                return
            raise JackError(
                f"unexpected symbol in expression: {token.value!r}",
                token.line, token.column)

        if token.type == "identifier":
            next_token = self.tokens.peek(1)
            if next_token.type == "symbol" and next_token.value == "[":
                name_token = self.tokens.advance()
                symbol = self.require_symbol(name_token)
                self.tokens.expect_symbol("[")
                self.compile_expression()
                self.tokens.expect_symbol("]")
                self.vm.push(SEGMENT[symbol.kind], symbol.index)
                self.vm.emit("add")
                self.vm.pop("pointer", 1)
                self.vm.push("that", 0)
                return
            if (next_token.type == "symbol"
                    and next_token.value in ("(", ".")):
                self.compile_subroutine_call()
                return

            self.tokens.advance()
            symbol = self.require_symbol(token)
            self.vm.push(SEGMENT[symbol.kind], symbol.index)
            return

        raise JackError(f"expected expression term, got {token.value!r}",
                        token.line, token.column)

    def compile_subroutine_call(self) -> None:
        name_token = self.tokens.expect_identifier()
        name = name_token.value

        if self.tokens.match_symbol("."):
            method_name = self.tokens.expect_identifier().value
            symbol = self.symbols.lookup(name)
            self.tokens.expect_symbol("(")
            if symbol is not None:
                self.vm.push(SEGMENT[symbol.kind], symbol.index)
            count = self.compile_expression_list()
            self.tokens.expect_symbol(")")
            if symbol is not None:
                self.vm.call(f"{symbol.type}.{method_name}", count + 1)
            else:
                self.vm.call(f"{name}.{method_name}", count)
        else:
            self.tokens.expect_symbol("(")
            is_method_call = self.subroutine_kind in ("method", "constructor")
            if is_method_call:
                self.vm.push("pointer", 0)
            count = self.compile_expression_list()
            self.tokens.expect_symbol(")")
            if is_method_call:
                self.vm.call(f"{self.class_name}.{name}", count + 1)
            else:
                self.vm.call(f"{self.class_name}.{name}", count)

    def compile_expression_list(self) -> int:
        count = 0
        if self.tokens.peek().type == "symbol" and self.tokens.peek().value == ")":
            return count
        self.compile_expression()
        count += 1
        while self.tokens.match_symbol(","):
            self.compile_expression()
            count += 1
        return count

    def compile_string(self, value: str) -> None:
        self.vm.push("constant", len(value))
        self.vm.call("String.new", 1)
        for char in value:
            self.vm.push("constant", ord(char))
            self.vm.call("String.appendChar", 2)

    def require_symbol(self, token: Token) -> Symbol:
        symbol = self.symbols.lookup(token.value)
        if symbol is None:
            raise JackError(f"undeclared variable: {token.value}",
                            token.line, token.column)
        return symbol


def compile_source(source: str) -> list[str]:
    return Compiler(tokenize(source)).compile()


def compile_file(source_path: Path, output_path: Path | None = None) -> Path:
    source = source_path.read_text(encoding="utf-8")
    lines = compile_source(source)
    destination = output_path or source_path.with_suffix(".vm")
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return destination


def collect_sources(input_path: Path) -> tuple[list[Path], Path]:
    if input_path.is_file():
        if input_path.suffix.lower() != ".jack":
            raise JackError(f"not a .jack file: {input_path}")
        return [input_path], input_path.parent
    if input_path.is_dir():
        return sorted(input_path.rglob("*.jack")), input_path
    raise JackError(f"input does not exist: {input_path}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Compile nand2tetris Jack source files to VM code.")
    parser.add_argument("inputs", nargs="+", type=Path,
                        help=".jack file(s) or directories to compile")
    parser.add_argument("-o", "--out", type=Path,
                        help="write .vm files below this directory")
    args = parser.parse_args(argv)

    failures = 0
    compiled = 0

    for input_path in args.inputs:
        try:
            sources, base = collect_sources(input_path)
        except JackError as error:
            print(f"{input_path}: {error.message}", file=sys.stderr)
            failures += 1
            continue

        if not sources:
            print(f"{input_path}: no .jack files found", file=sys.stderr)
            failures += 1
            continue

        for source_path in sources:
            try:
                output_path = None
                if args.out is not None:
                    try:
                        relative = source_path.relative_to(base)
                    except ValueError:
                        relative = Path(source_path.name)
                    output_path = args.out / relative.with_suffix(".vm")
                destination = compile_file(source_path, output_path)
                compiled += 1
                print(f"compiled {source_path} -> {destination}")
            except JackError as error:
                location = source_path
                if error.line is not None:
                    location = Path(f"{source_path}:{error.line}:"
                                    f"{error.column}")
                print(f"{location}: error: {error.message}", file=sys.stderr)
                failures += 1
            except OSError as error:
                print(f"{source_path}: {error}", file=sys.stderr)
                failures += 1

    if failures:
        print(f"{failures} failure(s), {compiled} file(s) compiled",
              file=sys.stderr)
        return 1
    print(f"{compiled} file(s) compiled successfully")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
