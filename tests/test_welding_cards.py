"""Regression tests for the isolated card welder animation."""
import subprocess
import unittest
from pathlib import Path


class CardWelderTest(unittest.TestCase):
    def test_complete_cycle_and_contour(self):
        root = Path(__file__).resolve().parent.parent
        subprocess.run(
            ["node", "tests/welding-cards.test.cjs"], cwd=root, check=True,
            capture_output=True, text=True,
        )


if __name__ == "__main__":
    unittest.main()
