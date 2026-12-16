'use strict';

function xmlText(value) {
  return String(value ?? '').replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function serializeRoute(geojson, format) {
  if (format === 'geojson') return new Blob([JSON.stringify(geojson)], { type: 'application/geo+json' });
  const features = geojson.type === 'FeatureCollection' ? geojson.features : [geojson];
  const header = '<?xml version="1.0" encoding="UTF-8"?>\n';
  const gpx = format === 'gpx';
  if (!gpx && format !== 'kml') throw new Error('Unknown export format');
  const parts = [header, gpx
    ? '<gpx version="1.1" creator="AllTrails Route Exporter" xmlns="http://www.topografix.com/GPX/1/1">'
    : '<kml xmlns="http://www.opengis.net/kml/2.2"><Document>'];
  for (const { geometry, properties } of features) {
    const name = '<name>' + xmlText(properties.name) + '</name>';
    const lines = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
    if (gpx) {
      parts.push('<trk>', name);
      for (const line of lines) {
        parts.push('<trkseg>', line.map(([lon, lat]) => `<trkpt lat="${lat}" lon="${lon}"/>`).join(''), '</trkseg>');
      }
      parts.push('</trk>');
    } else {
      parts.push('<Placemark>', name);
      if (lines.length > 1) parts.push('<MultiGeometry>');
      for (const line of lines) {
        parts.push('<LineString><coordinates>', line.map(([lon, lat]) => `${lon},${lat}`).join(' '), '</coordinates></LineString>');
      }
      if (lines.length > 1) parts.push('</MultiGeometry>');
      parts.push('</Placemark>');
    }
  }
  parts.push(gpx ? '</gpx>' : '</Document></kml>');
  return new Blob(parts, { type: gpx ? 'application/gpx+xml' : 'application/vnd.google-earth.kml+xml' });
}
