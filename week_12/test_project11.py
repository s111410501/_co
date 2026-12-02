"""Compile the nand2tetris project 11 programs and compare VM output.

The official Jack compiler that ships with nand2tetris is used as the
reference implementation when Java and the tools directory are available.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
PROJECT = ROOT / "11"
COMPILER = Path(__file__).with_name("jack_compiler.py")
TOOLS = ROOT / "nand2tetris" / "tools"
CLASSES = TOOLS / "bin" / "classes"
HACK_JAR = TOOLS / "bin" / "lib" / "Hack.jar"
COMPILERS_JAR = TOOLS / "bin" / "lib" / "Compilers.jar"


def copy_project(destination: Path) -> None:
    shutil.copytree(PROJECT, destination,
                    ignore=shutil.ignore_patterns(".DS_Store"))


def run_our_compiler(directory: Path) -> None:
    print(f"compiling {directory} with week_12 compiler", flush=True)
    result = subprocess.run(
        [sys.executable, str(COMPILER), str(directory)],
        check=False,
    )
    if result.returncode != 0:
        raise SystemExit("week_12 Jack compiler failed")


def reference_available() -> bool:
    return (shutil.which("java") is not None
            and CLASSES.is_dir()
            and HACK_JAR.is_file()
            and COMPILERS_JAR.is_file())


def run_reference_compiler(directory: Path) -> None:
    classpath = os.pathsep.join(
        [str(CLASSES), str(HACK_JAR), str(COMPILERS_JAR)])
    source_directories = sorted({path.parent for path
                                 in directory.rglob("*.jack")})
    print(f"compiling reference output in {directory}", flush=True)
    for source_directory in source_directories:
        result = subprocess.run(
            [shutil.which("java"), "-classpath", classpath,
             "Hack.Compiler.JackCompiler", str(source_directory)],
            check=False,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        if result.returncode != 0:
            print(result.stdout)
            raise SystemExit("reference Jack compiler failed")


def collect_vm_files(directory: Path) -> dict[str, str]:
    return {
        path.relative_to(directory).as_posix(): path.read_text(encoding="utf-8")
        for path in sorted(directory.rglob("*.vm"))
    }


def main() -> int:
    if not PROJECT.is_dir():
        print(f"project 11 directory not found: {PROJECT}", file=sys.stderr)
        return 1

    with tempfile.TemporaryDirectory(prefix="jack_project11_") as temp:
        temp_path = Path(temp)
        ours = temp_path / "ours"
        reference = temp_path / "reference"
        copy_project(ours)

        run_our_compiler(ours)
        our_output = collect_vm_files(ours)
        if not our_output:
            print("no VM files were generated", file=sys.stderr)
            return 1

        if not reference_available():
            print(f"compiled {len(our_output)} VM files")
            print("reference compiler not available; skipped comparison")
            return 0

        copy_project(reference)
        run_reference_compiler(reference)
        reference_output = collect_vm_files(reference)

        failures = 0
        for name in sorted(set(our_output) | set(reference_output)):
            if name not in our_output:
                print(f"MISSING  {name}")
                failures += 1
            elif name not in reference_output:
                print(f"EXTRA    {name}")
                failures += 1
            elif our_output[name] != reference_output[name]:
                print(f"DIFF     {name}")
                failures += 1
            else:
                print(f"OK       {name}")

        if failures:
            print(f"{failures} comparison failure(s)", file=sys.stderr)
            return 1

        print(f"all {len(our_output)} project 11 VM files match the reference")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
