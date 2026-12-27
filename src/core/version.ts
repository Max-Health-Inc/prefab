/** Package version, stamped by `release.yml`. Identifies the app to MCP Apps hosts and pins the CDN URL. */
export const VERSION = '0.3.28'

/** `$prefab.version` of the wire format, matching upstream PrefectHQ/prefab 0.3; the renderer still reads 0.2. */
export const PROTOCOL_VERSION = '0.3'

/** `_meta` key of a lean tool result that carries the view for the renderer while the model reads only `content`. */
export const PREFAB_VIEW_META_KEY = 'tech.maxhealth.prefab/view'
