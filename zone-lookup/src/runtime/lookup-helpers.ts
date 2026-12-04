/**
 * Small, SDK-free helpers for the lookup (Esri check, 1.6.1).
 *
 * - isAbortError: a request cancelled by a newer lookup or by unmount is not a failure.
 * - recentFromPoint / recentPointProps: recent searches keep the point's spatial
 *   reference, so a geocoder or map in a local coordinate system (state plane, UTM)
 *   does not come back as a bogus longitude/latitude.
 * - prefersReducedMotion: map moves skip the animation when the person asks for less motion.
 */

export interface RecentPoint {
    x: number
    y: number
    /** Spatial reference JSON. Absent means x/y are longitude/latitude (entries saved before 1.6.1). */
    spatialReference?: { [key: string]: any }
}

export function isAbortError (e: any): boolean {
    if (!e) return false
    const name = e.name ?? e?.details?.name
    return name === 'AbortError' || e.message === 'Aborted' || e?.details?.raw?.name === 'AbortError'
}

export function recentFromPoint (point: any): RecentPoint | null {
    if (!point) return null
    const lon = point.longitude
    const lat = point.latitude
    if (typeof lon === 'number' && typeof lat === 'number' && Number.isFinite(lon) && Number.isFinite(lat)) {
        return { x: lon, y: lat }
    }
    if (typeof point.x !== 'number' || typeof point.y !== 'number') return null
    const sr = point.spatialReference
    const srJson = sr && typeof sr.toJSON === 'function' ? sr.toJSON() : sr
    return srJson ? { x: point.x, y: point.y, spatialReference: srJson } : { x: point.x, y: point.y }
}

/** Constructor properties for esri/geometry/Point from a stored recent search. */
export function recentPointProps (r: RecentPoint): { [key: string]: any } {
    const wkid = r.spatialReference?.wkid
    if (!r.spatialReference || wkid === 4326) return { longitude: r.x, latitude: r.y }
    return { x: r.x, y: r.y, spatialReference: r.spatialReference }
}

/** "(39.06390, -108.55070)" with five decimals, the label used when a point has no address. */
export function formatLatLon (lat: number, lon: number): string {
    return `(${Number(lat).toFixed(5)}, ${Number(lon).toFixed(5)})`
}

/** "(2914000.50, 1252000.25)" for a point that could not be projected to longitude/latitude. */
export function formatXY (x: number, y: number): string {
    const fx = typeof x === 'number' && Number.isFinite(x) ? x.toFixed(2) : '?'
    const fy = typeof y === 'number' && Number.isFinite(y) ? y.toFixed(2) : '?'
    return `(${fx}, ${fy})`
}

export function prefersReducedMotion (): boolean {
    try {
        return typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch (_e) { return false }
}
