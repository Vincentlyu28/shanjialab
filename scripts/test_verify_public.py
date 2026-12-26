"""Offline regression checks. Never contact the production host."""
from contextlib import redirect_stdout
from email.message import Message
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import MagicMock, patch

import verify_public as v


class Checks(unittest.TestCase):
    def test_article_text_ignores_scripts_and_footer(self):
        page = v.Page()
        page.feed('<p>header</p><article><p>测试<script>serialized text</script></p>'
                  '<a href="/blog/">archive</a></article><p>footer</p>')
        self.assertEqual(page.text_length, 2)
        self.assertIn("/blog/", page.links)

    def test_noindex(self):
        with self.assertRaises(ValueError):
            v.Page().feed('<meta name="robots" content="follow, NOINDEX">')

    @patch.object(v, "paths", return_value=["/blog/", "/blog/test/"])
    def test_missing_archive_link_or_empty_body(self, _):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "robots.txt").write_text("User-agent: *\nAllow: /\n")
            (root / "blog/test").mkdir(parents=True)
            archive = root / "blog/index.html"
            archive.write_text("<main></main>")
            with self.assertRaisesRegex(ValueError, "archive link"):
                v.manifest(root)
            archive.write_text('<a href="/blog/test/">Read</a>')
            (root / "blog/test/index.html").write_text('<article></article>')
            with self.assertRaisesRegex(ValueError, "static paragraphs"):
                v.manifest(root)

    @patch.object(v, "build_opener")
    def test_old_cache_and_headers(self, opener):
        response = MagicMock(status=200, headers=Message())
        response.headers["Content-Type"] = "text/html"
        response.read.return_value = b"current"
        opener.return_value.open.return_value.__enter__.return_value = response
        digest = v.sha256(b"current").hexdigest()
        self.assertEqual(v.fetch("/", digest), "")
        self.assertIn("differs", v.fetch("/", "old"))
        response.headers["X-Robots-Tag"] = "noindex"
        self.assertIn("excludes", v.fetch("/", digest))

    @patch.object(v, "paths", return_value=["/", "/feed.xml"])
    @patch.object(v, "fetch")
    def test_retry_only_failures(self, fetch, _):
        attempts = iter(["stale", ""])
        fetch.side_effect = lambda path, _: next(attempts) if path == "/" else ""
        checks = {"/": "a", "/feed.xml": "b"}
        with patch.dict(v.os.environ, {"GITHUB_STEP_SUMMARY": ""}), redirect_stdout(StringIO()):
            v.verify(checks, (0, 0))
            self.assertEqual(fetch.call_count, 3)
            fetch.side_effect = lambda *_: "not found"
            with self.assertRaises(SystemExit):
                v.verify(checks, (0,))


if __name__ == "__main__":
    unittest.main()
