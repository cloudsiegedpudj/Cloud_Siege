"""Scaffold smoke test: the backend packages import cleanly."""

import importlib

import pytest

PACKAGES = ["core", "world", "red", "blue", "engine", "llm", "api"]


@pytest.mark.parametrize("package", PACKAGES)
def test_package_imports(package: str) -> None:
    assert importlib.import_module(package) is not None
