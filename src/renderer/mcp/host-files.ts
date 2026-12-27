import { isRecord, optionalRecord } from '../../core/guards.js'
import type { McpTransport } from '../actions.js'

/** The fields of a `downloadFile` action once its templates are resolved. */
export interface DownloadFileRequest {
  filename: string
  mimeType?: string
  data?: string
  url?: string
}

/** One `ui/download-file` content block: an embedded base64 resource or a link the host fetches. */
export type DownloadContent =
  | { type: 'resource'; resource: { uri: string; mimeType: string; blob: string } }
  | { type: 'resource_link'; name: string; uri: string; mimeType?: string }

/** Whether the host proxies `resources/read` and accepts `ui/download-file`, from its `hostCapabilities`. */
export interface HostFileCapabilities {
  serverResources: boolean
  downloadFile: boolean
}

export function hostFileCapabilities(hostCapabilities: Record<string, unknown>): HostFileCapabilities {
  return {
    serverResources: isRecord(hostCapabilities.serverResources),
    downloadFile: isRecord(hostCapabilities.downloadFile),
  }
}

/** The `contents` of a `resources/read` result, every text and blob block in order. */
export function resourceContents(result: unknown): unknown[] {
  const contents = optionalRecord(result)?.contents
  return Array.isArray(contents) ? contents : []
}

/** Throws when the host answered a `ui/download-file` request with `isError`. */
export function assertDownloadAccepted(result: unknown): void {
  if (optionalRecord(result)?.isError === true) throw new Error('Download declined by host')
}

function isBareFilename(filename: string): boolean {
  return filename.trim() !== '' && !/[/\\]/.test(filename) && filename !== '.' && filename !== '..'
}

/** The single content block for a download, or an error naming what the request got wrong. */
export function downloadContent({ filename, mimeType, data, url }: DownloadFileRequest): DownloadContent {
  if (!isBareFilename(filename)) throw new Error('Expected a filename without a directory')
  if (url !== undefined && data === undefined) {
    const link = new URL(url)
    if (link.protocol !== 'https:' || link.username || link.password) {
      throw new Error('Expected an HTTPS download URL without credentials')
    }
    return { type: 'resource_link', name: filename, uri: link.href, ...(mimeType !== undefined && { mimeType }) }
  }
  if (data !== undefined && url === undefined) {
    return {
      type: 'resource',
      resource: { uri: `file:///${encodeURIComponent(filename)}`, mimeType: mimeType ?? 'application/octet-stream', blob: data },
    }
  }
  throw new Error('Pass exactly one of data or url')
}

export async function readHostResource(transport: McpTransport | undefined, uri: string): Promise<unknown[]> {
  if (!transport?.readResource || transport.capabilities?.serverResources !== true) {
    throw new Error('The host does not support reading resources')
  }
  return transport.readResource(uri)
}

export async function downloadHostFile(transport: McpTransport | undefined, request: DownloadFileRequest): Promise<void> {
  if (!transport?.downloadFile || transport.capabilities?.downloadFile !== true) {
    throw new Error('The host does not support file downloads')
  }
  await transport.downloadFile([downloadContent(request)])
}
