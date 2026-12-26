# How FlarePoint works

The prototype is a static browser application. The files in [web](../web) can be served from a subdirectory. No server process beyond a file server is required.

## From a report to a detour

1. [city.js](../web/city.js) builds the fictional street grid, landmarks and map projection. The map, the chart strip and the route use the same coordinates.
2. [app.js](../web/app.js) defines the sample hazard centres, extents and readings. The map starts with flood and fire. Showing a layer is separate from choosing what to avoid.
3. `edgeDistance` measures the shortest distance from an edge to a hazard centre after scaling by the extent of that hazard. This catches a road crossing a hazard even if both endpoints are outside it.
4. `routeTo` uses Dijkstra's algorithm on grid neighbours. It skips blocked segments and weighs the remaining ones according to the route preference. The fictional model treats floodwater, fire, road closures, debris and open manholes as exclusions. A conflicting destination may produce no route.
5. `pathAlerts` checks the remaining route independently of the map's visibility settings. Accepting a suggestion adds a trip-specific exclusion. Returning home clears those temporary choices.
6. `snapGraph` and `drawTransect` link five sample readings to points at 40 m intervals. Distances are derived from a diagram scale. All readings are fictional.

## Camera, speech and offline behaviour

The camera view uses a bundled street image until camera access is enabled. The optional detector loads the local TensorFlow.js and COCO-SSD files in [web/vision](../web/vision). It has no model for water depth, structural integrity or a safe escape path. The directions are driven by the sample route and simulated progress.

Voice availability depends on the browser. The offline download stores selected application files in Cache Storage through [sw.js](../web/sw.js). It does not provide offline incident updates or guarantee offline speech or model loading.

## Boundaries for future research

Reliable deployment would require independently verified incident sources, timestamps, location uncertainty, device and accessibility testing, and validated emergency-service integrations. None of those should be inferred from a successful demo.
