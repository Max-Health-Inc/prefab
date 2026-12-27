---
url: /prefab/reference/wire-format.md
description: >-
  $prefab v0.3 wire format specification — JSON structure, component nodes,
  state, actions, pipes, defs, and template slots.
---

# Wire Format Specification

The `$prefab` wire format is the JSON protocol that connects server-side component builders to client-side renderers. Both the TypeScript and Python libraries produce this format.

> **Note:** This TypeScript library is a superset of the Python `prefab-ui` (v0.20.x). Core components and the v0.3 protocol are identical. Chart formatting props (`xAxisFormat`, `tooltipXFormat`, `tooltipXKey`, per-series `tooltipFormat`, dual Y-axis) are TS-only extensions. The renderer handles both payloads seamlessly, and still accepts legacy `0.2` payloads.

## Envelope

Every prefab UI is wrapped in a top-level envelope:

```json
{
  "$prefab": { "version": "0.3" },
  "view": { ... },
  "state": { ... },
  "css": [ ... ],
  "stylesheets": [ ... ],
  "mode": "dark",
  "locale": "es-CL",
  "defs": { ... },
  "keyBindings": { ... },
  "onMount": { ... },
  "tools": [ ... ]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `$prefab` | `{ version: string }` | **Yes** | Format identifier. Current version: `"0.3"` |
| `view` | `ComponentJSON` | **Yes** | Root component tree |
| `state` | `Record<string, unknown>` | No | Initial reactive state |
| `css` | `string[]` | No | Inline CSS blocks injected as `<style>` tags. The theme is compiled into this array (`:root` for light, `.dark, [data-theme="dark"]` for dark). |
| `stylesheets` | `string[]` | No | External CSS **URLs** loaded as `<link rel="stylesheet">` |
| `mode` | `"light" \| "dark"` | No | Force a color scheme regardless of OS preference |
| `locale` | `string` | No | BCP 47 tag for the number, currency, date and time pipes. Defaults to `en-US`; a malformed tag falls back to it |
| `defs` | `Record<string, ComponentJSON>` | No | Reusable component templates |
| `keyBindings` | `Record<string, ActionJSON>` | No | Keyboard shortcut → action |
| `onMount` | `ActionJSON \| ActionJSON[]` | No | Action(s) to run when the UI renders |
| `tools` | `AppToolJSON[]` | No | [App tools](#app-tools) the host can list and call on the running view |

> **Protocol 0.3 (upstream PR #431).** The theme moved off the wire: instead of a structured `theme` object, `PrefabApp.toJSON()` compiles it into the `css` array and emits `mode`. `stylesheets` now means external URLs. The renderer still accepts `0.2` payloads (a structured `theme` object, and inline CSS in `stylesheets`) for backward compatibility.

## Component JSON

Every component serializes to a flat JSON object:

```json
{
  "type": "Button",
  "label": "Click me",
  "variant": "default",
  "size": "sm",
  "onClick": { "action": "setState", "key": "count", "value": "{{ count + 1 }}" }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `type` | `string` | **Required.** Component type name (PascalCase) |
| `content` | `string` | Text content (supports `{{ }}` expressions) |
| `children` | `ComponentJSON[]` | Child components |
| `cssClass` | `string` | Extra CSS class |
| `id` | `string` | DOM id. Form controls (`Input`, `Textarea`, `Checkbox`, `Switch`, `Radio`, `Select`, `Combobox`, `Slider`, `DatePicker`, `Calendar`) put it on their native control, so `Label` `forId` names it |
| `ariaLabel` | `string` | Accessible name independent of visible text (supports `{{ }}`); form controls carry it on the native control |
| `ariaLabelledBy` | `string` | Space-separated ids of the elements that name the component (supports `{{ }}`) |
| `*` | `unknown` | Any other props specific to the component type |

### Type Names

Component types use PascalCase and map 1:1 to the TypeScript/Python function names:

```
Layout:       Column, Row, Grid, GridItem, Container, Div, Span,
              Dashboard, DashboardItem, Pages, Page, MasterDetail, Detail
Typography:   Heading, H1, H2, H3, H4, Text, P, Lead, Large, Small, Muted,
              BlockQuote, Label, Link, Code, Markdown, Kbd
Card:         Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter
Data:         DataTable, Badge, Dot, Metric, Ring, Progress, Separator, Loader, Icon
Table:        Table, TableHead, TableBody, TableFooter, TableRow,
              TableHeader, TableCell, TableCaption, ExpandableRow
Form:         Form, Input, Textarea, Button, ButtonGroup,
              Select, SelectOption, SelectGroup, SelectLabel, SelectSeparator,
              Checkbox, Switch, Slider, Radio, RadioGroup,
              Combobox, ComboboxOption, ComboboxGroup, ComboboxLabel, ComboboxSeparator,
              Calendar, DatePicker, Field, FieldTitle, FieldDescription,
              FieldContent, FieldError, ChoiceCard
Interactive:  Tabs, Tab, Accordion, AccordionItem, Dialog, Popover, Tooltip,
              HoverCard, Carousel, DropdownMenu, DropdownMenuItem, Tree
Charts:       BarChart, LineChart, AreaChart, PieChart, RadarChart, ScatterChart,
              WaterfallChart, Sparkline, RadialChart, Histogram
Media:        Image, Audio, Video, Embed, Svg, DropZone, Mermaid, PdfViewer
Alert:        Alert, AlertTitle, AlertDescription
Control:      ForEach, If, Elif, Else, Condition, Define, Use, Slot
```

## Action JSON

Actions are serialized as objects with an `action` field:

```json
{ "action": "setState", "key": "count", "value": 42 }
```

```json
{ "action": "toolCall", "tool": "get_data", "arguments": { "id": "{{ selectedId }}" } }
```

```json
{ "action": "showToast", "message": "Saved!", "variant": "success" }
```

### Action Types

| `action` | Description | Key Fields |
|----------|-------------|------------|
| `setState` | Set state value | `key`, `value` |
| `toggleState` | Toggle boolean | `key` |
| `appendState` | Append to array | `key`, `value`, `index?` |
| `popState` | Remove from array | `key`, `index` |
| `showToast` | Toast notification | `message`, `description?`, `variant?`, `duration?` |
| `closeOverlay` | Close dialog/popover | — |
| `focus` | Move keyboard focus to a control, such as after a validation error. A missing, hidden or disabled target leaves focus where it is | `targetId` |
| `openLink` | Navigate to URL | `url`, `target?` |
| `setInterval` | Periodic timer | `intervalMs`, `onTick` |
| `fetch` | HTTP request | `url`, `method?`, `headers?`, `body?`, `resultKey?` |
| `openFilePicker` | File picker | `accept?`, `multiple?`, `resultKey?` |
| `callHandler` | Client handler | `handler`, `arguments?`, `resultKey?` |
| `toolCall` | MCP tool call | `tool`, `arguments?` (object, or one expression resolving to an object), `resultKey?`, `unwrapResult?` |
| `invokeAppTool` | Run one of this view's [app tools](#app-tools) | `tool`, `arguments?` |
| `sendMessage` | Chat message from the user (`ui/message`) | `content` |
| `updateContext` | Replace what the view has told the model (`ui/update-model-context`) | `content`, `structuredContent` |
| `requestDisplayMode` | Display mode | `mode` |
| `readResource` | Read a server resource through the host; `$result` is the list of content blocks | `uri`, `resultKey?` |
| `downloadFile` | Ask the host to save a file | `filename`, `mimeType?`, exactly one of `data` (base64) or `url` (HTTPS) |
| `subscribe` | Resource subscription, polling fallback | `uri`, `stateKey`, `push?`, `fallbackInterval?`, `fallbackTool?`, `fallbackArgs?`, `onData?` |
| `unsubscribe` | End a subscription | `uri` |

All actions support optional `onSuccess` and `onError` callbacks (single action or array). The renderer also accepts `callTool` as an alias of `toolCall`. A list of actions stops at the first one that fails.

A `toolCall` answered with `isError: true` runs `onError`. Otherwise `onSuccess` sees the result's `structuredContent` as `$result` (with `unwrapResult`, the `result` field of a `{ result }` envelope), or its text content parsed as JSON. `resultKey` stores the same value. A tool resolver with a gateway serializes the call as `{ "tool": "<gateway>", "arguments": { "tool_id": "<backend tool>", "arguments": { ... } } }`.

Actions attach to `onClick`, `onChange`, `onSubmit` and `onMount`. To run several on one event, pass an array:

```json
{
  "type": "Button",
  "label": "Save",
  "onClick": [
    { "action": "setState", "key": "saved", "value": true },
    { "action": "showToast", "message": "Saved!" }
  ]
}
```

## App Tools

Each entry of `tools` is an MCP `Tool` plus how to run it:

```json
{
  "name": "increment",
  "description": "Increment this counter",
  "inputSchema": { "type": "object", "properties": { "amount": { "type": "integer", "default": 1 } }, "required": [], "additionalProperties": false },
  "bind": { "counter_id": "{{ counter_id }}" },
  "actions": { "action": "toolCall", "tool": "counters_increment", "arguments": "{{ $event }}" },
  "result": { "count": "{{ count }}" }
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `name` | **Yes** | 1-128 characters of `[a-zA-Z0-9_.-]`, unique in the payload |
| `description` | No | Shown to the model |
| `inputSchema` | **Yes** | JSON Schema with `"type": "object"`; arguments are validated against it without coercion |
| `bind` | No | Arguments filled from state at call time; a caller supplying one is rejected |
| `actions` | No | Action or list run with the arguments (plus bindings) as `$event` |
| `result` | **Yes** | Evaluated after the actions; returned as `structuredContent` and JSON text |

`tools/list` returns only `name`, `description` and `inputSchema`. A button runs a tool with `{ "action": "invokeAppTool", "tool": "increment", "arguments": { "amount": 1 } }`, through the same queue as host calls; its `onSuccess` sees the tool's result as `$result`.

## Reactive Expressions

String values containing `{{ }}` are evaluated as reactive expressions:

```json
{ "type": "Text", "content": "{{ count }}" }
{ "type": "Text", "content": "Hello, {{ name | upper }}!" }
```

### Expression Grammar

```
expression   = ternary | logical
ternary      = logical "?" value ":" value
logical      = comparison (("&&" | "||") comparison)*
comparison   = additive (("===" | "!==" | ">" | ">=" | "<" | "<=") additive)?
additive     = multiplicative (("+" | "-") multiplicative)*
multiplicative = unary (("*" | "/" | "%") unary)*
unary        = "!" primary | primary
primary      = number | string | boolean | null | dotpath | "(" expression ")"
dotpath      = identifier ("." identifier)*
piped        = expression ("|" pipeName (":" pipeArg)* )*
```

### Pipes

| Pipe | Syntax | Description |
|------|--------|-------------|
| `upper` / `lower` | `name \| upper` | Change case |
| `truncate` | `desc \| truncate:50` | Cut to N characters |
| `currency` | `price \| currency:'EUR'` | Format as currency in the app locale (default `USD`) |
| `number` | `value \| number:2` | Number in the app locale, optionally fixed to N decimals |
| `percent` | `rate \| percent:1` | Ratio as a percentage |
| `compact` | `count \| compact` | Compact number (1.2K) |
| `round` | `value \| round:2` | Round to N decimals |
| `abs` | `delta \| abs` | Absolute value |
| `date` / `time` / `datetime` | `ts \| date:long` | Date (`short`, `medium` default, `long`), time, or both in the app locale. A date-only value keeps its calendar day |
| `localDate` | `picked \| localDate` | The browser-local calendar day of a timestamp, as `YYYY-MM-DD` (`''` when invalid) |
| `addDays` / `addMonths` | `$today \| addDays:7` | Calendar arithmetic on a `YYYY-MM-DD` day; months clamp to the end of the target month |
| `startOfMonth` | `$today \| startOfMonth` | First day of the month |
| `length` | `items \| length` | Array or string length |
| `first` / `last` | `items \| first` | First or last element |
| `join` | `tags \| join:', '` | Join an array |
| `default` | `name \| default:'N/A'` | Fallback for `null`, `undefined`, or `''` |
| `pluralize` | `count \| pluralize:'mouse':'mice'` | The singular for 1, otherwise the plural (default: singular plus `s`) |
| `selectattr` / `rejectattr` | `rows \| selectattr:'active'` | Keep rows whose field is truthy / falsy |
| `find` | `collection \| find:'keyField',stateKeyRef` | Find a row where `row[keyField]` matches the value of `stateKeyRef` |
| `dot` | `object \| dot:'field'` | Extract a property from an object |

Each argument follows a colon: `{{ count | pluralize:'mouse':'mice' }}`. Arguments are literals: quoted strings, numbers, booleans or `null`; a bare word is a string. Pipes chain left to right: `{{ patients | find:'id',selectedPatientId | dot:'name' }}`. `find` and `dot` carry the Signal/Collection/Ref data pattern on the wire. A wire or custom pipe cannot shadow a built-in name.

### Scope Variables

| Variable | Available In | Description |
|----------|-------------|-------------|
| `key.path` | Everywhere | State value, by dot path (no `state.` prefix) |
| `$today` | Everywhere | The browser's calendar date, `YYYY-MM-DD`, read when the expression evaluates |
| `$now` | Everywhere | The current instant as a UTC ISO timestamp |
| `$item` | `ForEach` body | Current iteration item |
| `$index` | `ForEach` body | Current iteration index |
| `$event` | `onChange` | The new value |
| `$error` | `onError` callback | Error value |
| `$result` | `onSuccess` callback | Action result |

In `onSubmit`, each form field is available by its `name`.

## Theme (authoring input → compiled `css`)

You author a theme as a `{ light, dark }` map of CSS custom properties:

```ts
new PrefabApp({
  view,
  theme: {
    light: { primary: '#3b82f6', background: '#ffffff', foreground: '#0a0a0a' },
    dark:  { primary: '#60a5fa', background: '#0a0a0a', foreground: '#fafafa' },
  },
})
```

In protocol **0.3** this is **compiled into the wire `css` array** (it is *not* sent as a structured `theme` object). Light variables target `:root`; dark variables target `.dark, [data-theme="dark"]` plus a `prefers-color-scheme: dark` block:

```json
{
  "$prefab": { "version": "0.3" },
  "view": { ... },
  "css": [
    ":root {\n  --primary: #3b82f6;\n  --background: #ffffff;\n}\n.dark, [data-theme=\"dark\"] {\n  --primary: #60a5fa;\n}"
  ]
}
```

The renderer injects each `css` entry as a `<style>` tag. Color scheme is selected by the host's `prefers-color-scheme`, the `data-theme` attribute, or the `dark`/`light` class. Use the top-level `mode` field to force one. (Legacy `0.2` payloads carrying a structured `theme` object still render.)

### Theme Tokens

Each key becomes a CSS custom property (`primary` → `--primary`). The base theme defines:

`background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `destructive`, `destructive-foreground`, `success`, `success-foreground`, `warning`, `warning-foreground`, `border`, `input`, `ring`

These optional variables tune display and controls when a theme or `css` block sets them:

| Variable | Controls |
|----------|----------|
| `pf-display-font` | Font stack for headings, card titles and metric values (inherits when unset) |
| `pf-action-cursor` | Cursor on buttons, toggles, options and other actionable controls (default `pointer`) |
| `pf-badge-height` | Default badge height |
| `pf-progress-thickness` | Default progress bar thickness |
| `pf-slider-track-thickness` | Default slider track thickness |
| `pf-scatter-point-radius` | Scatter chart point radius |

A `Card` takes `variant` `outline`, `muted` or `destructive` (also `ghost` and `elevated`), sent as the `pf-card-variant-*` class.

## State Updates (Partial)

For incremental updates without re-rendering the full UI, use a state update wire:

```json
{
  "$prefab": { "version": "0.3" },
  "stateUpdate": {
    "count": 42,
    "status": "complete"
  }
}
```

This merges values into the existing state store and triggers re-evaluation of affected reactive expressions.

## Validation

Use `validateWireFormat()` to check a payload:

```ts
import { validateWireFormat } from '@maxhealth.tech/prefab'

const result = validateWireFormat(jsonPayload)
if (!result.valid) {
  console.error(result.errors)
  // [{ path: '$.view', message: 'Missing required "view" field' }]
}
```
