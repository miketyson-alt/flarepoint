# FlarePoint

**A mobile web prototype for exploring how street-level hazard reports could change a pedestrian route.**

[Open the interactive demo](https://aegis-route-lab-mv26.indigocedar32768.chatgpt.site/) · [Contribute a test case](CONTRIBUTING.md) · [How routing works](docs/architecture.md)

> **For design research only.** The map, reports, routes, helper messages and emergency sharing are simulated. FlarePoint cannot verify safe passage, contact responders or dispatch help. Do not use it to navigate a real emergency.

<p>
  <img src="docs/home.png" width="24%" alt="Map with only flood and fire reports visible by default">
  <img src="docs/search.png" width="24%" alt="Destination search with six travel modes">
  <img src="docs/chart.png" width="24%" alt="Flood profile with depth measurements west and east of the pin">
  <img src="docs/avoided.png" width="24%" alt="Alternative route around a dust report">
</p>

## Try it in two minutes

1. Open **Search here**, choose **Bicycle**, then select **Municipal School** and **Directions**.
2. When the dust notification appears, tap **Reroute**. The dust report becomes visible and the path changes. **Ignore** leaves the original route in place.
3. End navigation. Tap the flood marker and open **Details**. Compare the depth at the pin with the reading 40 metres east. Use **View selected point on map** to see the exact sample location.
4. Tap **Evacuate** for a split camera and map view. Double-tap either view to enlarge it. The built-in street photo lets you try this without granting camera access.

## What the prototype explores

| Interaction | Implementation and limits |
| --- | --- |
| Keep the default map readable | Only fire and flood layers start visible. Sixteen sample hazard categories can still trigger route checks. |
| Avoid a specific hazard | The planner excludes matching street segments and can return no route. Its graph represents a fictional district. |
| Compare travel modes | Switching modes changes time estimates. This is a shared street graph without verified accessibility, transit schedules or road restrictions. |
| Interpret local reports | An interactive map strip and bar chart share a colour scale. The values are examples, including all water depths. |
| Try camera assistance | With permission, a bundled TensorFlow.js model recognises selected common objects locally. Road hazards and directional overlays are examples. |
| Record a contribution | Reviews, ratings and media can stay in this browser. There is no community reporting server. Dashcam pairing is simulated. |
| Rehearse emergency sharing | A simulated contact can respond and suggest a meeting point. No messages, calls or media are sent to contacts or authorities. |

## Run locally

From the repository root, run the following with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory web
```

Open [localhost](http://127.0.0.1:8000/) in a modern browser. On Windows, `py` also works in place of `python`. The app has no JavaScript build step, API key, account or backend requirement. Camera features require localhost or HTTPS and browser permission.

## Privacy during testing

Use fictional details. Contact and health fields, preferences and report metadata use browser storage. Media attachments can persist in IndexedDB. Enabling location may attach coordinates to a report. Browser speech recognition may use a network service. You can decline permissions and still try the map and sample camera view. Clear this site's data in your browser after testing, especially on a shared device.

## Run the checks

The tests start a temporary loopback server and open an isolated Chromium session. The server closes at the end of the run.

```sh
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
python -m unittest discover -s tests -v
```

The suite covers 240 combinations of destination, hazard and routing preference, plus the map, chart, route alert, simulated sharing and bundled model files. The suite checks software behaviour only.

## Project status

FlarePoint is a design-led prototype maintained by [@miketyson-alt](https://github.com/miketyson-alt). The project owner defined the interaction flows and iterated on phone rehearsals. OpenAI Codex assisted with implementation and testing. Feedback on screen-reader use, one-handed operation and understanding route changes is especially welcome.

Original project code is available under the [Apache License 2.0](LICENSE). The [third-party notices](THIRD_PARTY.md) identify separate terms for bundled resources.
