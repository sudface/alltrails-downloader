(async () => {
  'use strict';

  const page = new URL(location.href);
  const pageType = page.pathname.match(/^\/(?:explore\/)?(trail|custom-routes)\/.+/)?.[1];
  if (page.origin !== 'https://www.alltrails.com' || !pageType) return null;

  function readFlight(doc) {
    const chunks = [];
    for (const script of doc.querySelectorAll('script:not([src])')) {
      const match = script.textContent.match(/^\s*self\.__next_f\.push\(\s*(\[.*\])\s*\);?\s*$/s);
      if (match) {
        const [type, value] = JSON.parse(match[1]);
        if (type === 1) chunks.push(value);
      }
    }
    const stream = new TextEncoder().encode(chunks.join(''));
    const decoder = new TextDecoder();
    const records = new Map();
    let pos = 0;
    while (pos < stream.length) {
      const colon = stream.indexOf(58, pos);
      if (colon < 0) break;
      const id = decoder.decode(stream.subarray(pos, colon));
      pos = colon + 1;
      if (stream[pos] === 84) { // T records have a hexadecimal UTF-8 byte length.
        const comma = stream.indexOf(44, pos);
        const length = parseInt(decoder.decode(stream.subarray(pos + 1, comma)), 16);
        pos = comma + 1;
        if (comma < 0 || !Number.isSafeInteger(length) || pos + length > stream.length) {
          throw new Error('Incomplete embedded text record.');
        }
        records.set(id, decoder.decode(stream.subarray(pos, pos + length)));
        pos += length;
      } else {
        const newline = stream.indexOf(10, pos);
        const end = newline < 0 ? stream.length : newline;
        const row = decoder.decode(stream.subarray(pos, end));
        if (/^[\[{" ]/.test(row)) {
          records.set(id, JSON.parse(row));
        }
        pos = end + 1;
      }
    }
    return records;
  }

  function* objects(value) {
    if (!value || typeof value !== 'object') return;
    yield value;
    for (const child of Object.values(value)) yield* objects(child);
  }

  function decodeLine(encoded) {
    if (typeof encoded !== 'string') throw new Error('Route coordinates are missing.');
    let pos = 0;
    function delta() {
      let value = 0;
      for (let shift = 0; shift <= 30 && pos < encoded.length; shift += 5) {
        const digit = encoded.charCodeAt(pos++) - 63;
        if (digit < 0 || digit > 63) break;
        value += (digit & 31) * 2 ** shift;
        if (digit < 32) return value % 2 ? -(value + 1) / 2 : value / 2;
      }
      throw new Error('Incomplete or invalid route polyline.');
    }
    let lat = 0, lon = 0;
    const coords = [];
    while (pos < encoded.length) {
      lat += delta();
      lon += delta();
      if (Math.abs(lat) > 9000000 || Math.abs(lon) > 18000000) throw new Error('Invalid route coordinate.');
      coords.push([lon / 100000, lat / 100000]);
    }
    if (coords.length < 2) throw new Error('Route segment has fewer than two points.');
    return coords;
  }

  function extract(doc, checkPath) {
    const records = readFlight(doc);
    const maps = new Set();
    let matchesPage = false;
    const trailPath = path => path.replace(/^\/explore\//, '/').replace(/\/$/, '');
    for (const record of records.values()) {
      for (const obj of objects(record)) {
        if (obj.rel === 'canonical' && typeof obj.href === 'string') {
          matchesPage ||= trailPath(new URL(obj.href, page).pathname) === trailPath(page.pathname);
        }
        const map = obj.map;
        if (!Array.isArray(map?.routes) || !map.routes.length) continue;
        if (pageType === 'custom-routes' && map.slug !== page.pathname.split('/').filter(Boolean).pop()) continue;
        maps.add(map);
      }
    }
    if (checkPath && !matchesPage) throw new Error('Page has changed.');
    const byId = new Map(Array.from(maps, map => [map.id ?? map, map]));
    if (byId.size !== 1) throw new Error('Could not identify a single trail map in the page data.');
    const [map] = byId.values();
    const sequence = pageType === 'custom-routes'
      ? item => item.sequence_num ?? item.sequenceNum ?? 0
      : item => item.sequenceNum ?? item.sequence_num ?? 0;
    const ordered = items => [...items].sort((a, b) => sequence(a) - sequence(b));
    const features = ordered(map.routes).map(route => {
      if (!route.lineSegments?.length) throw new Error('Route has no line segments.');
      const lines = ordered(route.lineSegments).map(segment => {
        const data = segment.polyline?.pointsData;
        const reference = typeof data === 'string' && data.match(/^\$([0-9a-f]+)$/i);
        return decodeLine(reference ? records.get(reference[1]) : data);
      });
      const geometry = lines.length === 1
        ? { type: 'LineString', coordinates: lines[0] }
        : { type: 'MultiLineString', coordinates: lines };
      return { type: 'Feature', properties: { name: route.name || map.name, source: page.href }, geometry };
    });
    return features.length === 1 ? features[0] : { type: 'FeatureCollection', features };
  }

  let geojson;
  try {
    geojson = extract(document, true);
  } catch {
    // A client-side navigation can leave the previous trail's scripts in the DOM.
    try {
      const response = await fetch(page.href, { credentials: 'same-origin', headers: { Accept: 'text/html' } });
      if (!response.ok) return null;
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      geojson = extract(doc, true);
    } catch {
      return null;
    }
  }
  if (location.href !== page.href) return null;
  return { geojson, filename: page.pathname.split('/').filter(Boolean).pop() || 'trail' };
})();
