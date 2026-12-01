// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between two screens —
// title and play — with the seed shop, help and day-end summary as overlays on play.
//
// ?seed=N fixes the weather, pests and growth rolls. ?shot=cover|harvest|shop|rain (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP, TOOLS } from './config.js';
import { cropById } from './crops.js';
import { createRandom } from './random.js';
import { createGarden, EVENT_CLEAR, EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_PLANT, EVENT_QUEST, EVENT_SOLD, EVENT_TILL, EVENT_WATER } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_HELP, ACTION_MUTE, ACTION_REFILL, ACTION_SELL, ACTION_SHOP, createInput } from './input.js';
import { createRenderer, endDayRect, helpButtonRect, modalCloseRect, plotRect, pointIn, SCREEN_PLAY, SCREEN_TITLE, sellButtonRect, shopButtonRect, shopBuyRect, summaryCloseRect, toolRect, upgradeRect, waterTankRect, seedRowRect } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';
import { CROPS } from './crops.js';
import { UPGRADES } from './config.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function playSound(events) {
  if (events & EVENT_PLANT) sound.plant();
  if (events & EVENT_WATER) sound.water();
  if (events & EVENT_HARVEST) sound.harvest();
  if (events & EVENT_SOLD) sound.coin();
  if (events & EVENT_TILL) sound.till();
  if (events & EVENT_CLEAR) sound.weed();
  if (events & EVENT_QUEST) sound.quest();
  if (events & EVENT_DAY) sound.dayEnd();
  if (events & EVENT_ERROR) sound.error();
}

function runShot(name) {
  const scene = stageShot(name, garden);
  let painted = 0;
  function paint() {
    renderer.draw(garden.state, scene.screen, 0, 1.2, { x: 640, y: 300, inside: true });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    garden.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing Sunnypatch Garden. Till a plot, plant a seed, water it.');
  }

  function endDay() {
    const summary = garden.endDay();
    playSound(EVENT_DAY);
    if (garden.state.stats.earned > best) {
      best = garden.state.stats.earned;
      saveBest(best);
    }
    announce(`Day ${summary.day} ended. ${summary.ripened.length > 0 ? `${summary.ripened.join(', ')} ripened.` : 'Nothing ripened.'}`);
  }

  function useToolOnPlot(index) {
    const state = garden.state;
    let events = 0;
    if (state.tool === 'hoe') events = garden.tillPlot(index);
    else if (state.tool === 'can') events = garden.waterPlot(index);
    else if (state.tool === 'hand') events = garden.clearPlot(index);
    else if (state.tool === 'sickle') events = garden.harvestPlot(index);
    else if (state.tool === 'shovel') events = garden.uprootPlot(index);
    playSound(events);
    if (events & EVENT_ERROR) announce(state.message);
    else if (events) announce(state.message);
  }

  function handleClick(point) {
    const state = garden.state;
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (state.ui.shop) {
      for (let i = 0; i < CROPS.length; i += 1) {
        if (pointIn(shopBuyRect(i), point.x, point.y)) {
          playSound(garden.buySeed(CROPS[i].id));
          announce(state.message);
          return;
        }
      }
      if (pointIn(modalCloseRect(), point.x, point.y)) {
        state.ui.shop = false;
        return;
      }
      return;
    }
    if (state.ui.help) {
      if (pointIn(modalCloseRect(), point.x, point.y)) state.ui.help = false;
      return;
    }
    if (state.summary) {
      if (pointIn(summaryCloseRect(), point.x, point.y)) {
        state.summary = null;
        announce('A new day dawns.');
      }
      return;
    }
    if (pointIn(shopButtonRect(), point.x, point.y)) {
      state.ui.shop = true;
      return;
    }
    if (pointIn(helpButtonRect(), point.x, point.y)) {
      state.ui.help = true;
      return;
    }
    if (pointIn(waterTankRect(), point.x, point.y)) {
      playSound(garden.refillWater());
      announce(state.message);
      return;
    }
    if (pointIn(endDayRect(), point.x, point.y)) {
      endDay();
      return;
    }
    for (let i = 0; i < TOOLS.length; i += 1) {
      if (pointIn(toolRect(i), point.x, point.y)) {
        state.tool = TOOLS[i].id;
        announce(`${TOOLS[i].name} in hand. ${TOOLS[i].hint}.`);
        return;
      }
    }
    for (let i = 0; i < CROPS.length; i += 1) {
      if (pointIn(seedRowRect(i), point.x, point.y)) {
        const crop = CROPS[i];
        if ((state.seeds[crop.id] ?? 0) > 0) {
          state.selectedSeed = crop.id;
          state.tool = 'can';
          announce(`${crop.name} seed selected. Click a tilled plot to plant.`);
        } else {
          announce(`No ${crop.name} seeds — buy some in the Seed Shop (B).`);
        }
        return;
      }
    }
    if (pointIn(sellButtonRect(), point.x, point.y)) {
      playSound(garden.sellAll());
      announce(state.message);
      return;
    }
    for (let i = 0; i < UPGRADES.length; i += 1) {
      if (pointIn(upgradeRect(i), point.x, point.y)) {
        playSound(garden.buyUpgrade(UPGRADES[i].id));
        announce(state.message);
        return;
      }
    }
    for (let i = 0; i < 12; i += 1) {
      if (pointIn(plotRect(i), point.x, point.y)) {
        const plot = state.plots[i];
        if (state.tool === 'can' && !plot.tilled && (state.seeds[state.selectedSeed] ?? 0) > 0) {
          // One click plants: till, then plant, so a new player never stalls.
          garden.tillPlot(i);
          playSound(garden.plantCrop(i));
          announce(state.message);
          return;
        }
        useToolOnPlot(i);
        return;
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const toolKey = input.takeToolKey();
    const clicks = input.takeClicks();
    const state = garden.state;
    if (toolKey >= 0 && toolKey < TOOLS.length && screen === SCREEN_PLAY) {
      state.tool = TOOLS[toolKey].id;
      announce(`${TOOLS[toolKey].name} in hand.`);
    }
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (state.summary) {
        state.summary = null;
        announce('A new day dawns.');
      } else if (state.ui.shop) state.ui.shop = false;
      else if (state.ui.help) state.ui.help = false;
    }
    if (screen !== SCREEN_PLAY) {
      // On the title screen a click starts the game — and only starts it: any
      // further queued clicks are dropped so the starting click never also
      // tills or plants the plot it happened to land on.
      if (clicks.length > 0) handleClick(clicks[0]);
      return;
    }
    if (actions & ACTION_END_DAY && !state.summary && !state.ui.shop && !state.ui.help) endDay();
    if (actions & ACTION_SHOP && !state.summary) state.ui.shop = !state.ui.shop;
    if (actions & ACTION_HELP && !state.summary) state.ui.help = !state.ui.help;
    if (actions & ACTION_SELL && !state.summary) {
      playSound(garden.sellAll());
      announce(state.message);
    }
    if (actions & ACTION_REFILL && !state.summary) {
      playSound(garden.refillWater());
      announce(state.message);
    }
    for (const click of clicks) handleClick(click);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    elapsed += dt;
    accumulator += dt;
    handleActions();
    while (accumulator >= STEP) {
      garden.step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(garden.state, screen, best, elapsed, input.mouse);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) last = performance.now();
  });

  announce('Sunnypatch Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
