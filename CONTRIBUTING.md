# Contributing to FlarePoint

Design feedback, accessibility findings and code changes are welcome. To report a problem, open an issue with the device, browser, screen size, selected travel mode, steps, expected result and actual result. Use only sample locations and invented details. A cropped screenshot is useful if it contains no personal information.

## Three useful things to investigate

- **Accessible alerts.** Can a screen-reader user find the reroute and dismiss actions, then hear which path changed?
- **Depth chart.** Can someone identify the deepest point without relying on colour? Try this with a narrow viewport and larger text.
- **Map and camera.** Can a person return to split view with one hand after enlarging the map?

## Making a change

1. Fork the repository, create a branch and follow the local setup in the [README](README.md).
2. Keep each pull request focused on one user-visible outcome. For layout changes, include before and after screenshots at a phone width.
3. Add a regression check when practical and run the test suite. Mention what was tested and what still needs a real device.
4. Preserve the simulation disclosures. Never add real emergency contacts, incident coordinates, faces, licence plates, private recordings or account tokens to fixtures or issues.

Please report security or privacy problems privately to the maintainer before posting any detail that could expose a person's data. Do not send real personal records as evidence.
