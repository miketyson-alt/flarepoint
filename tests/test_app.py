"""Run with python -m unittest discover -s tests -v. See README for setup."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import os
import unittest

from playwright.sync_api import sync_playwright


WEB = Path(__file__).resolve().parents[1] / "web"


class QuietServer(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


class Prototype(unittest.TestCase):
    """Exercise the browser code against the same files that ship in the demo."""

    @classmethod
    def setUpClass(cls):
        server = ThreadingHTTPServer(
            ("127.0.0.1", 0), partial(QuietServer, directory=str(WEB))
        )
        Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.server_close)
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}/"
        engine = sync_playwright().start()
        cls.addClassCleanup(engine.stop)
        cls.browser = engine.chromium.launch(
            executable_path=os.environ.get("FLAREPOINT_CHROMIUM") or None,
            headless=True,
        )
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        self.page = self.browser.new_page(
            viewport={"width": 390, "height": 844},
            has_touch=True,
            is_mobile=True,
            reduced_motion="reduce",
        )
        self.addCleanup(self.page.close)
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.set_default_timeout(12000)
        self.page.goto(self.url)
        self.page.wait_for_function("typeof drawCity === 'function' && !!coords")
        self.page.evaluate("paused = true")
        self.page.locator("#splash").wait_for(state="hidden")

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def tap(self, action):
        self.page.locator(f'[data-act="{action}"]:visible').last.tap()

    def test_search_and_reroute(self):
        self.assertEqual(self.page.evaluate("visibleAlerts()"), ["flood", "fire"])
        self.tap("search")
        self.page.fill("#q", "School")
        self.tap("mode:cycle")
        self.assertEqual(self.page.input_value("#q"), "School")
        self.tap("place:school")
        self.tap("directions")
        self.assertTrue(self.page.evaluate("pathAlerts(path).includes('dust')"))
        self.assertFalse(self.page.evaluate("visibleAlerts().includes('dust')"))
        self.page.evaluate("routeSec = 3; paused = false")
        self.tap("detour:dust")
        self.page.evaluate("paused = true")
        self.assertTrue(self.page.evaluate("visibleAlerts().includes('dust')"))
        self.assertNotIn("dust", self.page.evaluate("pathAlerts(path)"))
        self.tap("end")
        self.tap("home")
        self.assertNotIn("dust", self.page.evaluate("visibleAlerts()"))

    def test_shortest_excludes_selected_hazards(self):
        self.tap("filters")
        for action in ("policy:short", "layer:water", "layer:pothole", "apply"):
            self.tap(action)
        self.tap("takePreview")
        self.assertTrue(self.page.evaluate("route && path.length > 1"))
        self.assertFalse({"pothole", "water"}.intersection(self.page.evaluate("pathAlerts(path)")))

    def test_all_scenario_exclusions(self):
        results = self.page.evaluate("""() => {
          let checked = 0, unavailable = 0, violations = [];
          for (const key of allFilters)
            for (const policy of ['short', 'balanced', 'avoid'])
              for (const [name, destination] of Object.entries(landmarks)) {
                const p = routeTo(destination, null, null, [0,0], {...pref, policy, avoid:[key]});
                if (!p) { unavailable++; continue; }
                checked++;
                const blocked = [key, ...dangerKeys];
                for (const alert of pathAlerts(p, 1.035))
                  if (blocked.includes(alert)) violations.push([key, policy, name, alert]);
              }
          return {checked, unavailable, violations};
        }""")
        self.assertGreater(results["checked"], 0)
        self.assertEqual(results["checked"] + results["unavailable"], 240)
        self.assertEqual(results["violations"], [])

    def test_water_chart(self):
        self.tap("peek:flood")
        self.tap("alert:flood")
        self.assertEqual(self.page.locator(".reading").count(), 5)
        self.tap("bar:flood,3")
        self.assertIn("31 cm", self.page.locator(".sampleDot[aria-pressed=true]").inner_text())
        self.tap("readingMap:flood,3")
        self.assertIn("40 m east", self.page.locator(".measurementPin").inner_text())

    def test_evacuation_preview_does_not_send(self):
        outbound = []
        self.page.on("request", lambda req: outbound.append(req.url))
        self.tap("evac")
        self.assertTrue(self.page.evaluate("live() && layout === 'split'"))
        self.tap("share")
        self.assertTrue(self.page.evaluate("active()"))
        self.tap("session")
        self.tap("stopShare")
        self.assertFalse(self.page.evaluate("active()"))
        self.assertFalse([url for url in outbound if not url.startswith(self.url)])

    def test_model_files(self):
        folder = WEB / "vision"
        model = json.loads((folder / "model.json").read_text(encoding="utf-8"))
        shards = [name for group in model["weightsManifest"] for name in group["paths"]]
        self.assertEqual(len(shards), 5)
        for name in shards:
            self.assertGreater((folder / name).stat().st_size, 0)


if __name__ == "__main__":
    unittest.main()
