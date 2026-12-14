import { openStore } from './storage.js'
import { mount } from './ui.js'

try {
  mount(await openStore())
} catch (error) {
  console.error(error)
  document.querySelector('main').textContent = 'Could not open Lore Rush. Allow site storage and reload.'
}
