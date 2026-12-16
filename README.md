# AllTrails Route Exporter

Save an AllTrails trail or custom route as GPX, GeoJSON, or KML in your desktop browser (eg. Edge, Chrome, Brave).

## Install in Browser

1. [Download the extension ZIP](https://github.com/sudface/alltrails-downloader/archive/refs/heads/main.zip).
2. Unzip it and move the extracted `alltrails-downloader` folder somewhere you’ll keep it permanently. The browser loads the extension from this folder.
3. Type `about://extensions` in the address bar and press Enter.
4. Turn on **Developer mode**, then click **Load unpacked**. Select the folder that directly contains `manifest.json`.
5. Open the **Extensions** menu (the puzzle-piece icon in the toolbar) and click the pin beside **AllTrails Route Exporter** for easy access.

### Example installation screenshots
The below screenshot is for Microsoft Edge, though any similar browser will work.

<img src="installation.jpg">

## Export a route

1. Open a trail or custom route on `www.alltrails.com` and expand its main map.
2. Click the **AllTrails Route Exporter** extension icon.
3. Choose **GPX**, **GeoJSON**, or **KML**. The file takes its name from the route URL and uses the extension for your chosen format.

<img src="download1.jpg">
<img src="download2.jpg">

## Troubleshooting

- **No map detected.** Ensure you are on the page with the main expanded map view. Wait for it to load, then click the exporter icon again. If the message persists, refresh the route page and retry.
- **“Manifest file is missing or unreadable” during installation.** Open the extracted folder and locate `manifest.json`. Click **Load unpacked** again and choose the folder containing that file.
