/**
 * Register all built-in component renderers.
 */

import { registerLayoutComponents } from './layout.js'
import { registerTypographyComponents } from './typography.js'
import { registerCardComponents } from './card.js'
import { registerDataComponents } from './data.js'
import { registerFormComponents } from './form.js'
import { registerChoiceComponents } from './choice.js'
import { registerInteractiveComponents } from './interactive.js'
import { registerControlComponents } from './control.js'
import { registerAlertComponents } from './alert.js'
import { registerMediaComponents } from './media.js'
import { registerPdfComponents } from './pdf/index.js'
import { registerChartComponents } from './charts/index.js'
import { registerTableComponents } from './table.js'
import { registerTreeComponents } from './navigation/tree.js'
import { registerMenuComponents } from './navigation/menu.js'
import { registeredComponentTypes, setBuiltinComponentTypes } from '../engine.js'

let registered = false

export function registerAllComponents(): void {
  if (registered) return
  registered = true

  // The built-in set is the delta these registrars add, rather than whatever the
  // registry holds afterwards: a caller may have registered its own components
  // first, and those are not built-ins.
  const before = new Set(registeredComponentTypes())

  registerLayoutComponents()
  registerTypographyComponents()
  registerCardComponents()
  registerDataComponents()
  registerFormComponents()
  registerChoiceComponents()
  registerInteractiveComponents()
  registerControlComponents()
  registerAlertComponents()
  registerMediaComponents()
  registerPdfComponents()
  registerChartComponents()
  registerTableComponents()
  registerTreeComponents()
  registerMenuComponents()

  setBuiltinComponentTypes(registeredComponentTypes().filter(t => !before.has(t)))
}
