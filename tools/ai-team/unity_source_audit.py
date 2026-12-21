#!/usr/bin/env python3
"""Offline structural audit for PURE FEAR's Unity project; no Unity install required."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
UNITY = ROOT / "unity" / "PureFear"
ASSETS = UNITY / "Assets" / "PureFear"
RUNTIME = ASSETS / "Scripts"
EDITOR = ASSETS / "Editor"
REQUIRED_SCRIPTS = [
    "PF.cs", "Rig.cs", "Chapters.cs", "Descent.cs", "World.cs",
    "Systems.cs", "Spatial.cs", "Sfx.cs", "HospitalPrologue.cs",
]
REQUIRED_AUDIO = [
    "amb1", "heart", "breath1", "step1", "c_scream1", "c_eat1", "c_eat3",
    "thud2", "thud5",
]

def fail(message: str) -> None:
    print("FAIL:", message)
    raise SystemExit(1)

def balanced(path: Path) -> None:
    source = path.read_text(encoding="utf-8")
    # Remove comments, normal/verbatim/interpolated strings and character literals
    # before delimiter checking. This is a structural sanity check, not a C# compiler.
    token = re.compile(
        r'//[^\n]*|/\*[\s\S]*?\*/|@?"(?:\\.|[^"\\])*"|'
        r"'(?:\\.|[^'\\])*'",
        re.MULTILINE,
    )
    code = token.sub("", source)
    pairs = {")": "(", "]": "[", "}": "{"}
    stack: list[tuple[str, int]] = []
    line = 1
    for ch in code:
        if ch == "\n":
            line += 1
        elif ch in "([{":
            stack.append((ch, line))
        elif ch in ")]}":
            if not stack or stack[-1][0] != pairs[ch]:
                fail(f"{path.relative_to(ROOT)}:{line}: unmatched {ch}")
            stack.pop()
    if stack:
        ch, at = stack[-1]
        fail(f"{path.relative_to(ROOT)}:{at}: unclosed {ch}")

def main() -> int:
    version_file = UNITY / "ProjectSettings" / "ProjectVersion.txt"
    manifest_file = UNITY / "Packages" / "manifest.json"
    if not version_file.is_file() or "6000.0.32f1" not in version_file.read_text():
        fail("Unity editor version is missing or differs from the pinned 6000.0.32f1.")
    if not manifest_file.is_file():
        fail("Unity package manifest is missing.")
    manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
    deps = manifest.get("dependencies", {})
    for package in (
        "com.unity.inputsystem", "com.unity.xr.management",
        "com.unity.xr.openxr", "com.unity.render-pipelines.universal",
        "com.meta.xr.sdk.audio",
    ):
        if package not in deps:
            fail(f"Required Unity package is not declared: {package}")

    for name in REQUIRED_SCRIPTS:
        path = RUNTIME / name
        if not path.is_file():
            fail(f"Required runtime source missing: {path.relative_to(ROOT)}")
        balanced(path)

    setup = EDITOR / "PureFearSetup.cs"
    if not setup.is_file():
        fail("PureFearSetup.cs is missing.")
    balanced(setup)
    setup_source = setup.read_text(encoding="utf-8")

    pf = (RUNTIME / "PF.cs").read_text(encoding="utf-8")
    descent = (RUNTIME / "Descent.cs").read_text(encoding="utf-8")
    prologue = (RUNTIME / "HospitalPrologue.cs").read_text(encoding="utf-8")
    if '() => Load(0)' not in pf:
        fail("The new-game menu does not route through depth zero.")
    if "0 => new HospitalPrologue()" not in descent:
        fail("Depth zero is not registered as HospitalPrologue.")
    if "public const int Count = 66;" not in descent:
        fail("The established 66-depth structure was changed.")
    for stage in ("HOSPITAL ROOM", "SEVEN DEADLY SINS", "YOU ARE DEAD.", "Break out.", "Follow the fire."):
        if stage not in prologue:
            fail(f"Prologue stage marker is missing: {stage}")
    if 'SayText("x_ps116", "PSALM 116:3"' not in prologue or 'SayText("x_ps88", "PSALM 88:6"' not in prologue:
        fail("The hospital or coffin scripture reading is missing.")
    if "not a rapid strobe" not in prologue.lower():
        fail("The hospital lighting must not use rapid strobe flashing.")
    if "Coffin ember light" not in prologue:
        fail("The coffin interior has no readable light source.")
    if "BuildSinEmblem" not in prologue or "ChildPart" not in prologue:
        fail("The seven-sin emblems or creature local-space rig are missing.")
    if "reducedMotion" not in pf:
        fail("The persistent reduced-motion comfort option is missing.")
    if "Required shader not found" not in setup_source:
        fail("Missing required shaders can still be silently skipped.")
    if "Failures.Count > 0" not in setup_source or "setup incomplete" not in setup_source.lower():
        fail("Unity setup still lacks explicit failure reporting.")
    if "Verify Project" not in setup_source:
        fail("Unity project preflight menu is missing.")
    if "BuildForCI()" not in setup_source or "RunSetup(false)" not in setup_source:
        fail("The noninteractive Unity CI build method is missing.")
    if 'Path.Combine(projectRoot, "build", "Android")' not in setup_source:
        fail("The CI APK output is not anchored to the Unity project directory.")

    build_workflow = ROOT / ".github" / "workflows" / "quest-apk-build.yml"
    if not build_workflow.is_file():
        fail("The optional Quest APK workflow is missing.")
    build_yaml = build_workflow.read_text(encoding="utf-8")
    for required in ("workflow_dispatch:", "game-ci/unity-builder@v4",
                     "PureFear.EditorTools.PureFearSetup.BuildForCI",
                     "secrets.UNITY_LICENSE", "secrets.UNITY_EMAIL", "secrets.UNITY_PASSWORD",
                     "steps.license.outputs.ready", "unity/PureFear/build/Android/PureFear.apk"):
        if required not in build_yaml:
            fail(f"Quest APK workflow is missing required configuration: {required}")
    if "    env:\\n      UNITY_LICENSE:" in build_yaml:
        fail("Unity credentials must not be exposed as job-wide environment variables.")

    audio_dir = ASSETS / "Resources" / "Audio"
    for name in REQUIRED_AUDIO:
        if not any((audio_dir / f"{name}{ext}").is_file() for ext in (".ogg", ".wav", ".mp3")):
            fail(f"Prologue audio resource is missing: {name}")

    print("PASS: Unity project version and package manifest")
    print(f"PASS: {len(REQUIRED_SCRIPTS) + 1} C# files have balanced structural delimiters")
    print("PASS: new game -> hospital -> seven sins -> coffin -> existing 66-depth descent")
    print("PASS: scripture reading and referenced audio assets")
    print("PASS: setup failure reporting, preflight, and optional Unity Personal APK workflow")
    print("NOTE: This offline audit is not a Unity compile, APK build, or Quest hardware test.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
