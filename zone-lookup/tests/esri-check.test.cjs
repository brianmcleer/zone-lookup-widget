// Esri check (WIDGETHANDOFF Section 22), 1.6.1: cancellable lookups, the layer's own
// filter kept, recent points that keep their spatial reference, reduced motion on map moves.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadTs, root } = require('./load-ts.cjs')

const helpers = loadTs('src/runtime/lookup-helpers.ts')
const { runCascade } = loadTs('src/runtime/cascade.ts')
const widget = fs.readFileSync(path.join(root, 'src/runtime/widget.tsx'), 'utf8')

test('a cancelled request is recognised and is not a failure', () => {
  assert.equal(helpers.isAbortError({ name: 'AbortError' }), true)
  assert.equal(helpers.isAbortError({ name: 'Error', message: 'Aborted' }), true)
  assert.equal(helpers.isAbortError({ details: { raw: { name: 'AbortError' } } }), true)
  assert.equal(helpers.isAbortError(new Error('Unable to complete operation')), false)
  assert.equal(helpers.isAbortError(null), false)
})

test('recent searches keep a local coordinate system instead of a fake longitude/latitude', () => {
  const statePlane = { x: 2914000.5, y: 1252000.25, longitude: null, latitude: null, spatialReference: { toJSON: () => ({ wkid: 2232 }) } }
  const saved = helpers.recentFromPoint(statePlane)
  assert.deepEqual(saved, { x: 2914000.5, y: 1252000.25, spatialReference: { wkid: 2232 } })
  assert.deepEqual(helpers.recentPointProps(saved), { x: 2914000.5, y: 1252000.25, spatialReference: { wkid: 2232 } })
})

test('geographic points and entries saved before 1.6.1 still round-trip as longitude/latitude', () => {
  const wgs = { x: -108.55, y: 39.07, longitude: -108.55, latitude: 39.07, spatialReference: { wkid: 4326 } }
  assert.deepEqual(helpers.recentFromPoint(wgs), { x: -108.55, y: 39.07 })
  assert.deepEqual(helpers.recentPointProps({ x: -108.55, y: 39.07 }), { longitude: -108.55, latitude: 39.07 })
  assert.deepEqual(helpers.recentPointProps({ x: -108.55, y: 39.07, spatialReference: { wkid: 4326 } }), { longitude: -108.55, latitude: 39.07 })
  assert.equal(helpers.recentFromPoint(null), null)
})

test('reduced motion is read safely without a browser', () => {
  assert.equal(helpers.prefersReducedMotion(), false)
})

function fakeLayerClass (calls, behaviour) {
  return class {
    constructor ({ url }) { this.url = url }
    queryFeatures (query, options) {
      calls.push({ url: this.url, buffered: Boolean(query.distance), options })
      return behaviour(this.url, query, options)
    }
  }
}

test('cascade queries carry the AbortSignal on every round', async () => {
  const calls = []
  const FeatureLayer = fakeLayerClass(calls, () => Promise.resolve({ features: [] }))
  const controller = new AbortController()
  const config = { cascadePrimaryUrl: 'https://x/primary-signal', cascadePriorityUrl: 'https://x/priority-signal', bufferMeters: 30 }
  const out = await runCascade(FeatureLayer, { geometry: {}, outFields: ['*'] }, config, controller.signal)
  assert.equal(out.priority, false)
  assert.equal(calls.length, 4)
  assert.ok(calls.every(c => c.options && c.options.signal === controller.signal))
  assert.equal(calls.filter(c => c.buffered).length, 2)
})

test('cascade without a signal passes no request options (unchanged behaviour)', async () => {
  const calls = []
  const FeatureLayer = fakeLayerClass(calls, () => Promise.resolve({ features: [{ attributes: { A: 1 } }] }))
  await runCascade(FeatureLayer, { geometry: {} }, { cascadePrimaryUrl: 'https://x/primary-nosignal', bufferMeters: 0, cascadeLookupUrl: '', cascadeLookupField: '' }).catch(() => {})
  assert.ok(calls.length >= 1)
  assert.ok(calls.every(c => c.options === undefined))
})

test('a cancelled cascade rejects with the abort error instead of a result', async () => {
  const controller = new AbortController()
  const FeatureLayer = fakeLayerClass([], (_u, _q, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener('abort', () => { const e = new Error('Aborted'); e.name = 'AbortError'; reject(e) })
  }))
  const pending = runCascade(FeatureLayer, { geometry: {} }, { cascadePrimaryUrl: 'https://x/primary-abort', bufferMeters: 0 }, controller.signal)
  controller.abort()
  await assert.rejects(pending, e => helpers.isAbortError(e))
})

test('widget: a new lookup or unmount cancels the running one', () => {
  assert.match(widget, /lookupAbortRef\.current\?\.abort\(\)\n\s+const controller = new AbortController\(\)/)
  assert.match(widget, /lookupAbortRef\.current\?\.abort\(\)\n\s+lookupAbortRef\.current = null\n\s+geocodeAbortRef\.current\?\.abort\(\)\n\s+geocodeAbortRef\.current = null\n\s+suggestAbortRef\.current\?\.abort\(\)/)
  assert.match(widget, /if \(signal\.aborted \|\| isAbortError\(e\)\) return/)
  assert.match(widget, /if \(lookupAbortRef\.current === controller\)/)
  assert.match(widget, /runCascade\(FeatureLayer, baseQuery, config, signal\)/)
})

test('widget: zone queries start from layer.createQuery and keep the layer filter', () => {
  assert.match(widget, /queryLayer\.createQuery\(\)/)
  assert.match(widget, /queryFeatures\(query, \{ signal \}\)/)
  assert.match(widget, /queryFeatures\(buffered, \{ signal \}\)/)
  assert.match(widget, /\(ds as any\)\?\.layer\?\.definitionExpression/)
  assert.doesNotMatch(widget, /queryFeatures\(\{ \.\.\.baseQuery/)
})

test('widget: every map move is cancellable and honours reduced motion', () => {
  const goTos = widget.match(/\.goTo\([^\n]*\)/g) || []
  assert.ok(goTos.length >= 2)
  for (const call of goTos) assert.match(call, /goToOptions\)$/)
  assert.match(widget, /const goToOptions = \{ signal, animate: !prefersReducedMotion\(\) \}/)
})

test('widget: recents save the spatial reference and rebuild a real Point', () => {
  assert.match(widget, /recentFromPoint\(point\)/)
  assert.match(widget, /new mods\.Point\(recentPointProps\(r\)\)/)
  assert.doesNotMatch(widget, /x: point\.longitude \?\? point\.x/)
})

test('widget: share text lines come from the translation file', () => {
  const messages = loadTs('src/runtime/translations/default.ts').default
  assert.equal(messages.shareAddressLine, 'Address: {address}')
  assert.equal(messages.shareZoneLine, 'Zone: {zone}')
  assert.doesNotMatch(widget, /`Address: \$\{address\}`|`Zone: \$\{titleVal\}`/)
})

test('widget code uses no deprecated Maps SDK patterns (Section 22 grep)', () => {
  const files = ['src/runtime/widget.tsx', 'src/runtime/cascade.ts', 'src/actions/look-up-location-action.ts', 'src/setting/setting.tsx']
  for (const f of files) {
    const s = fs.readFileSync(path.join(root, f), 'utf8')
    assert.doesNotMatch(s, /esri\/widgets\/|view\.popup\b|popupEnabled|highlightOptions|geometry\/projection|geometryEngine|__esri\.|view\.ui\.|breakpoints/, f)
    assert.doesNotMatch(s, /\.watch\(/, f)
  }
})

test('labels: five-decimal lat/lon, and x/y when a point cannot be projected', () => {
  assert.equal(helpers.formatLatLon(39.0639, -108.5507), '(39.06390, -108.55070)')
  assert.equal(helpers.formatXY(2914000.5, 1252000.25), '(2914000.50, 1252000.25)')
  assert.equal(helpers.formatXY(undefined, NaN), '(?, ?)')
})

test('widget: every geocoder call carries a cancel signal', () => {
  assert.match(widget, /suggestLocations\(config\.geocodeUrl, params, \{ signal: suggestController\.signal \}\)/)
  assert.equal((widget.match(/addressToLocations\([\s\S]*?\}, \{ signal: controller\.signal \}\)|addressToLocations\(config\.geocodeUrl, params, \{ signal: controller\.signal \}\)/g) || []).length, 2)
  assert.match(widget, /locationToAddress\(config\.geocodeUrl, \{ location: point \}, signal \? \{ signal \} : undefined\)/)
  assert.match(widget, /if \(geocodeAbortRef\.current === controller\) setLoading\(false\)/)
  assert.doesNotMatch(widget, /toFixed\(5\)/)
})

test('widget: the zone layer is reused between searches and rebuilt when the URL or filter changes', () => {
  assert.match(widget, /const layerKey = `\$\{layerUrl\}\|\$\{definitionExpression \|\| ''\}`/)
  assert.match(widget, /zoneLayerRef\.current\.key !== layerKey/)
})

test('widget: a state plane map click is labelled in lat/lon through projectOperator', () => {
  assert.match(widget, /'esri\/geometry\/operators\/projectOperator'/)
  assert.match(widget, /projectOperator\.execute\(p, SpatialReference\.WGS84\)/)
  assert.match(widget, /addressText \|\| await pointLabel\(mapPoint\)/)
})

test('message action label is translatable the way Esri widgets do it', () => {
  const messages = loadTs('src/runtime/translations/default.ts').default
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'))
  for (const a of manifest.messageActions) assert.equal(messages[`_action_${a.name}_label`], a.label)
})

test('every locale has the share lines and the message action label', () => {
  const dir = path.join(root, 'src/runtime/translations')
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'))
  assert.equal(files.length, 39)
  for (const f of files) {
    let out
    const System = { register: (_deps, fn) => { fn(o => { out = o }).execute() } }
    new Function('System', fs.readFileSync(path.join(dir, f), 'utf8'))(System)
    assert.match(out.shareAddressLine, /\{address\}/, f)
    assert.match(out.shareZoneLine, /\{zone\}/, f)
    assert.ok(out._action_lookUpLocation_label, f)
  }
})
