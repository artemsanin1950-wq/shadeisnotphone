# shadeisnotphone — DSH phone tools

A local DeepSeek Harness plugin that wraps the same adb layer as the desktop app.
It lets the agent work with an Android phone connected by USB or Wi-Fi through shadeisnotphone.

## Tools

| Tool | What it does |
| --- | --- |
| phone_status | Lists connected devices with serial, transport, Android version and battery, plus where adb/scrcpy were found. |
| phone_screenshot | Saves a PNG screenshot of the phone screen to the temp folder and returns the path. Use read_image on the path. |
| phone_tap | Taps the phone screen at pixel coordinates. |
| phone_swipe | Swipes between two points with an optional duration in milliseconds. |
| phone_open | Opens a URL in the phone browser or launches an app by package name. |

Every tool accepts an optional serial. Without it the USB device is preferred, otherwise the first online one.
The phone must be visible in adb (USB debugging or wireless debugging enabled).

## Install (local directory)

The plugin lives in the shadeisnotphone repo at dsh-plugin/ and imports the shared core from ../src/core/,
so install it from the working copy, not from a packed tarball.

In DeepSeek Harness: Plugins -> Add plugin -> choose the dsh-plugin directory.
Or ask the agent to install the bundle from this directory with the plugin manager.

## Requirements

- Node-side: nothing beyond @deepseek-ai/dsh-tools (installed with the bundle).
- adb + scrcpy are found in the same places as the desktop app: SCRCPY_DIR, the appData shadeisnotphone/scrcpy folder, ~/tools/scrcpy, or PATH.
- The desktop app does not need to be running: the plugin talks to adb directly.
