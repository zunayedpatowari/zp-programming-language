#!/usr/bin/env python3
"""Automated test suite for the ZP C interpreter."""

import os
import subprocess
import sys
from dataclasses import dataclass
from typing import List, Optional

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZP_BIN = os.path.join(
    ROOT_DIR,
    "build",
    "zp.exe" if os.name == "nt" else "zp",
)


@dataclass
class TestCase:
    name: str
    args: List[str]
    expected_exit: int
    expected_stdout: Optional[str] = None
    expected_stdout_substrings: Optional[List[str]] = None
    expected_stderr_substrings: Optional[List[str]] = None


def run_case(case: TestCase) -> tuple[bool, str]:
    proc = subprocess.run(
        [ZP_BIN, *case.args],
        cwd=ROOT_DIR,
        capture_output=True,
        text=True,
        timeout=10,
    )
    stdout = proc.stdout.replace("\r\n", "\n")
    stderr = proc.stderr.replace("\r\n", "\n")

    if proc.returncode != case.expected_exit:
        return (
            False,
            f"exit code {proc.returncode} != expected {case.expected_exit}\n"
            f"  stdout: {stdout!r}\n  stderr: {stderr!r}",
        )

    if case.expected_stdout is not None and stdout != case.expected_stdout:
        return (
            False,
            f"stdout mismatch:\n  got:      {stdout!r}\n  expected: {case.expected_stdout!r}",
        )

    if case.expected_stdout_substrings:
        for sub in case.expected_stdout_substrings:
            if sub not in stdout:
                return False, f"stdout missing {sub!r}; got {stdout!r}"

    if case.expected_stderr_substrings:
        for sub in case.expected_stderr_substrings:
            if sub not in stderr:
                return False, f"stderr missing {sub!r}; got {stderr!r}"

    return True, "ok"


def build_cases() -> List[TestCase]:
    return [
        # CLI metadata & flags
        TestCase(
            name="cli_version",
            args=["--version"],
            expected_exit=0,
            expected_stdout_substrings=[
                "ZP 0.1.0",
                "Md Zunayed Hossain Patowari",
                "Your Logic. Your Language.",
            ],
        ),
        TestCase(
            name="cli_help",
            args=["--help"],
            expected_exit=0,
            expected_stdout_substrings=["Usage:", "zp run <file.zp>", "--version"],
        ),
        # Official examples
        TestCase(
            name="example_hello",
            args=["examples/hello.zp"],
            expected_exit=0,
            expected_stdout="Hello World!\n",
        ),
        TestCase(
            name="example_hello_run_subcommand",
            args=["run", "examples/hello.zp"],
            expected_exit=0,
            expected_stdout="Hello World!\n",
        ),
        TestCase(
            name="example_variables",
            args=["examples/variables.zp"],
            expected_exit=0,
            expected_stdout="Zunayed\n13\n50\n",
        ),
        TestCase(
            name="example_conditions",
            args=["examples/conditions.zp"],
            expected_exit=0,
            expected_stdout="Adult\n",
        ),
        TestCase(
            name="example_loops",
            args=["examples/loops.zp"],
            expected_exit=0,
            expected_stdout="Hello from ZP!\n" * 5,
        ),
        TestCase(
            name="example_functions",
            args=["examples/functions.zp"],
            expected_exit=0,
            expected_stdout="Hello Zunayed\n",
        ),
        # Pipeline inspection flags
        TestCase(
            name="cli_tokens",
            args=["--tokens", "examples/hello.zp"],
            expected_exit=0,
            expected_stdout_substrings=["SAY", "LPAREN", "STRING", "RPAREN", "SEMICOLON", "EOF"],
        ),
        TestCase(
            name="cli_ast",
            args=["--ast", "examples/hello.zp"],
            expected_exit=0,
            expected_stdout_substrings=["Program", "Say", 'String("Hello World!")'],
        ),
        TestCase(
            name="cli_check",
            args=["--check", "examples/functions.zp"],
            expected_exit=0,
            expected_stdout_substrings=["Syntax OK:"],
        ),
        # Core language tests
        TestCase(
            name="test_print_text",
            args=["tests/cases/01_print_text.zp"],
            expected_exit=0,
            expected_stdout='Hello, ZP!\nLine 1\tTabbed\nQuoted "text" and \\backslash\n',
        ),
        TestCase(
            name="test_print_numbers",
            args=["tests/cases/02_print_numbers.zp"],
            expected_exit=0,
            expected_stdout="0\n42\n-17\n3.14\n-0.5\n",
        ),
        TestCase(
            name="test_variables",
            args=["tests/cases/03_variables.zp"],
            expected_exit=0,
            expected_stdout="ZP\n1\n2\n",
        ),
        TestCase(
            name="test_arithmetic_precedence",
            args=["tests/cases/04_arithmetic_precedence.zp"],
            expected_exit=0,
            expected_stdout="15\n7\n42\n5\n2\n14\n16\n20\n2\n-16\n",
        ),
        TestCase(
            name="test_comments",
            args=["tests/cases/05_comments.zp"],
            expected_exit=0,
            expected_stdout="35\n",
        ),
        TestCase(
            name="test_control_and_functions",
            args=["tests/cases/06_control_and_functions.zp"],
            expected_exit=0,
            expected_stdout="B\n40\n120\n",
        ),
        # Negative tests (errors)
        TestCase(
            name="err_syntax_paren",
            args=["tests/cases/07_err_syntax_paren.zp"],
            expected_exit=2,
            expected_stderr_substrings=[
                "SyntaxError:",
                "Expected ')'",
                "line 3",
                "column 10",
            ],
        ),
        TestCase(
            name="err_undefined_variable",
            args=["tests/cases/08_err_undefined_var.zp"],
            expected_exit=3,
            expected_stderr_substrings=[
                "RuntimeError:",
                "Undefined variable 'username'",
                "line 3",
            ],
        ),
        TestCase(
            name="err_division_by_zero",
            args=["tests/cases/09_err_div_zero.zp"],
            expected_exit=3,
            expected_stderr_substrings=[
                "RuntimeError:",
                "Division by zero",
                "line 4",
            ],
        ),
        TestCase(
            name="err_missing_file",
            args=["tests/cases/does_not_exist.zp"],
            expected_exit=1,
            expected_stderr_substrings=["IOError:"],
        ),
    ]


def main() -> int:
    if not os.path.exists(ZP_BIN):
        print(f"ERROR: ZP binary not found at {ZP_BIN}. Run 'make' first.", file=sys.stderr)
        return 1

    cases = build_cases()
    passed = 0
    failed = 0

    print(f"Running {len(cases)} ZP tests against {ZP_BIN}...\n")
    for case in cases:
        ok, detail = run_case(case)
        if ok:
            passed += 1
            print(f"  [PASS] {case.name}")
        else:
            failed += 1
            print(f"  [FAIL] {case.name}: {detail}")

    print(f"\nSummary: {passed} passed, {failed} failed (total {len(cases)})")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
