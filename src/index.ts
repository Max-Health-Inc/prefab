/**
 * prefab — TypeScript declarative UI component library for MCP apps.
 *
 * Wire-compatible with the Python prefab-ui library.
 * Serializes to JSON component trees using the $prefab wire format.
 */

// ── Core ─────────────────────────────────────────────────────────────────────
export { Component, ContainerComponent, StatefulComponent } from './core/index.js'
export type { ComponentJSON, ComponentProps, ContainerProps, StatefulProps, RxStr } from './core/index.js'
export { stringifyValue } from './core/stringify.js'
export { escapeHtml } from './core/escape.js'
export { validateWireFormat, isValidWireFormat } from './core/validate.js'
export type { ValidationError, ValidationResult } from './core/validate.js'
export { createLogger, log, setLogLevel, getLogLevel } from './core/logger.js'
export type { LogLevel, Logger } from './core/logger.js'

// ── App ──────────────────────────────────────────────────────────────────────
export { PrefabApp, PROTOCOL_VERSION } from './app.js'
export type { PrefabAppOptions, PrefabWireFormat, Theme, LayoutHints, ColorMode } from './app.js'
export { AppTool, exposedSchema } from './app-tools.js'
export type { AppToolOptions, AppToolJSON } from './app-tools.js'
export { ToolGateway } from './tool-resolver.js'
export type { ResolvedTool, ToolResolver, ToolRef, ToolFunction, SerializeOptions } from './tool-resolver.js'
export { compileThemeCss } from './core/theme-css.js'
export type { ThemeVars } from './core/theme-css.js'

// ── Layout ───────────────────────────────────────────────────────────────────
export { Column, Row, Grid, GridItem, Container, Div, Span, Dashboard, DashboardItem, Pages, Page, Detail, MasterDetail } from './components/layout/index.js'
export type { DetailProps, MasterDetailProps } from './components/layout/index.js'

// ── Typography ───────────────────────────────────────────────────────────────
export { Heading, H1, H2, H3, H4, Text, P, Lead, Large, Small, Muted, BlockQuote, Label, Link, Code, Markdown, Kbd } from './components/typography/index.js'

// ── Card ─────────────────────────────────────────────────────────────────────
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './components/card/index.js'

// ── Data Display ─────────────────────────────────────────────────────────────
export { DataTable, col, Badge, Dot, Metric, Ring, Progress, Separator, Loader, Icon } from './components/data/index.js'
export type { DataTableColumnDef, DataTableProps, BadgeVariant, MetricProps } from './components/data/index.js'

// ── Table ────────────────────────────────────────────────────────────────────
export { Table, TableHead, TableBody, TableFooter, TableRow, TableHeader, TableCell, TableCaption, ExpandableRow } from './components/table/index.js'

// ── Form ─────────────────────────────────────────────────────────────────────
export {
  Form, Input, Textarea, Button, ButtonGroup,
  Select, SelectOption, SelectGroup, SelectLabel, SelectSeparator,
  Checkbox, Switch, Slider,
  Radio, RadioGroup,
  Combobox, ComboboxOption, ComboboxGroup, ComboboxLabel, ComboboxSeparator,
  Calendar, DatePicker,
  Field, FieldTitle, FieldDescription, FieldContent, FieldError,
  ChoiceCard,
} from './components/form/index.js'
export type { FormProps, InputProps, ButtonVariant, ButtonSize } from './components/form/index.js'

// ── Interactive ──────────────────────────────────────────────────────────────
export { Tabs, Tab, Accordion, AccordionItem, Dialog, Popover, DropdownMenu, DropdownMenuItem, Tree, Tooltip, HoverCard, Carousel } from './components/interactive/index.js'
export type { OverlaySide, DropdownMenuProps, DropdownMenuItemProps, TreeNode, TreeProps } from './components/interactive/index.js'

// ── Control Flow ─────────────────────────────────────────────────────────────
export { ForEach, If, Elif, Else, Define, Use, Slot } from './components/control/index.js'

// ── Alert ────────────────────────────────────────────────────────────────────
export { Alert, AlertTitle, AlertDescription } from './components/alert/index.js'

// ── Media ────────────────────────────────────────────────────────────────────
export { Image, Audio, Video, Embed, Svg, DropZone, Mermaid } from './components/media/index.js'

// ── PDF ──────────────────────────────────────────────────────────────────────
export { PdfViewer } from './components/pdf/index.js'
export type { PdfViewerProps, PdfZoom } from './components/pdf/index.js'

// ── Charts ───────────────────────────────────────────────────────────────────
export { BarChart, LineChart, AreaChart, PieChart, RadarChart, ScatterChart, WaterfallChart, Sparkline, RadialChart, Histogram } from './components/charts/index.js'
export type { ChartSeries, ChartData, ChartHeight, BaseChartProps, AxisLabelProps, BarChartProps, LineChartProps, CategoricalChartProps, PieChartProps, ScatterChartProps, RadarChartProps, WaterfallChartProps, SparklineProps, RadialChartProps, HistogramProps } from './components/charts/index.js'

// ── Auto-rendering ───────────────────────────────────────────────────────────
export { autoDetail, autoTable, statusVariant, registerStatusVariants } from './auto/index.js'
export { autoChart } from './auto/chart.js'
export { autoForm } from './auto/form.js'
export { fieldsFromJsonSchema } from './auto/schema.js'
export { autoComparison } from './auto/comparison.js'
export { autoMetrics } from './auto/metrics.js'
export { autoTimeline } from './auto/timeline.js'
export { autoProgress } from './auto/progress.js'
export type { AutoDetailOptions, AutoTableOptions } from './auto/index.js'
export type { AutoChartOptions, ChartType } from './auto/chart.js'
export type { AutoFormField, AutoFormOption, AutoFormOptions } from './auto/form.js'
export type { FieldsFromJsonSchemaOptions, JsonSchemaNode } from './auto/schema.js'
export type { AutoComparisonOptions } from './auto/comparison.js'
export type { AutoMetricDef, AutoMetricsOptions } from './auto/metrics.js'
export type { AutoTimelineEvent, AutoTimelineOptions } from './auto/timeline.js'
export type { AutoProgressStep, AutoProgressOptions } from './auto/progress.js'

// ── MCP Display Helpers ──────────────────────────────────────────────────────
export { display, display_form, display_update, display_error, display_success, displayForm, displayUpdate, displayError, displaySuccess } from './mcp/display.js'
export type { DisplayOptions, DisplayFormOptions, DisplayUpdateOptions, DisplayErrorOptions, DisplaySuccessOptions, StateUpdate, PrefabUpdateWire } from './mcp/display.js'
export { toolResult, leanResult } from './mcp/result.js'
export type { ToolResultOptions, LeanResultOptions } from './mcp/result.js'
export { themeBridgeCss, VSCODE_BRIDGE } from './mcp/theme-bridge.js'
export type { ThemeBridge, VsCodeTokenSource } from './mcp/theme-bridge.js'
export { resourceMeta, registerViewerResource, rendererHtml, PREFAB_CDN_META, PREFAB_RESOURCE_URI, uiToolMeta, MCP_APP_MIME, APPS_EXTENSION, DEFAULT_VIEWER_CACHE } from './mcp/resource.js'
export type { McpAppCsp, McpAppPermissions, ResourceMetaOptions, RendererHtmlOptions, ViewerResourceOptions, McpServerLike, ResourceConfig, ResourceReadHandler } from './mcp/resource.js'
export type { McpToolResult, McpDisplayResult, McpContent, McpTextContent, McpImageContent, McpResourceContent, McpTextResourceContents, McpBlobResourceContents, McpCacheScope, McpCacheHint, McpResourceReadResult } from './mcp/types.js'
export { formSchema, formInputRequest, acceptedFormInput, inputResponse } from './mcp/input-required.js'
export type { FormInputRequestOptions, FormValue } from './mcp/input-required.js'
export type { McpPrimitiveSchema, McpRestrictedSchema, McpElicitRequest, McpElicitResult, McpInputRequests, McpInputResponses, McpInputRequiredResult } from './mcp/types.js'

// ── A2UI ─────────────────────────────────────────────────────────────────────
export { emitA2UI, mappedTypes, A2UI_VERSION, A2UI_BASIC_CATALOG, A2UI_MIME, A2UI_SCHEME } from './a2ui/index.js'
export type { A2uiEmitOptions, A2uiEmitResult, A2uiEmitSource, A2uiMessage, A2uiMessageList, A2uiComponent, A2uiDiagnostic, A2uiDiagnosticKind } from './a2ui/index.js'
export { display_a2ui, displayA2ui, registerA2uiResource, a2uiPayload, A2UI_RESOURCE_URI } from './mcp/a2ui.js'
export type { DisplayA2uiOptions, A2uiResourceOptions } from './mcp/a2ui.js'

// ── Re-export actions and rx for convenience ─────────────────────────────────
export { rx, Rx, ITEM, INDEX, EVENT, ERROR, RESULT, TODAY, NOW, STATE, signal, Signal, collection, Collection, Ref, registerPipe, unregisterPipe, listPipes, resetAutoState } from './rx/index.js'
export type { SignalValue, SignalOptions, PipeFn } from './rx/index.js'
export { SetState, ToggleState, AppendState, PopState, ShowToast, CloseOverlay, Focus, OpenLink, SetInterval, Fetch, OpenFilePicker, CallHandler } from './actions/client.js'
export { CallTool, SendMessage, UpdateContext, RequestDisplayMode } from './actions/mcp.js'
export { InvokeAppTool } from './actions/app-tool.js'
export { Subscribe, Unsubscribe } from './actions/subscribe.js'
export type { SubscribeOpts } from './actions/subscribe.js'
export { ReadResource, DownloadFile } from './actions/mcp.js'
export type { HostActionOpts, DownloadFileOpts } from './actions/mcp.js'
export { set, toggle, append, pop } from './actions/sugar.js'
export type { StateTarget } from './actions/sugar.js'
export type { Action, ActionJSON } from './actions/types.js'
