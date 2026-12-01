// Keyboard and pointer input. Held keys are read every frame; one-shot presses (confirm,
// end the day, open the shop) and mouse clicks are queued as events and taken once by the
// loop, so a press between two frames is never lost and never counted twice. Mouse
// coordinates are converted into the 1280x720 logical field by the renderer’s scale.

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_SHOP = 4;
export const ACTION_HELP = 8;
export const ACTION_SELL = 16;
export const ACTION_REFILL = 32;
export const ACTION_MUTE = 64;

const CONFIRM = new Set(['Space', 'Enter']);
const END_DAY = new Set(['KeyE']);
const SHOP = new Set(['KeyB']);
const HELP = new Set(['KeyH', 'Slash']);
const SELL = new Set(['KeyS']);
const REFILL = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);
const TOOL_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'];

export function createInput(canvas) {
  let actions = 0;
  let toolKey = -1;
  const mouse = { x: -1, y: -1, inside: false };
  const clicks = [];

  window.addEventListener('keydown', (event) => {
    if (TOOL_KEYS.includes(event.code)) {
      if (!event.repeat) toolKey = TOOL_KEYS.indexOf(event.code);
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (END_DAY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (SHOP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SHOP;
    } else if (HELP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HELP;
    } else if (SELL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SELL;
    } else if (REFILL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_REFILL;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = toLogical(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    clicks.push(point);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  });

  return {
    mouse,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The tool key (0-4) pressed since the last call, or -1. */
    takeToolKey() {
      const taken = toolKey;
      toolKey = -1;
      return taken;
    },
    /** Clicks since the last call, in logical field coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
