// The garden's rules and state, with no drawing and no browser in it: the plots, the crops
// growing in them, soil moisture that carries between days, weather, pests and weeds, the
// seed pouch and the harvest basket, coins, quests and upgrades. Actions return bit flags
// so the caller can play sounds and announce them without the world knowing about screens.

import { DAYS_PER_SEASON, GARDEN, PLOT_COUNT, QUESTS, SEASONS, START_COINS, START_SEEDS, UPGRADES, WATER } from './config.js';
import { cropById, seasonFactor } from './crops.js';
import { dayInSeason, rollWeather, seasonForDay, weatherById } from './seasons.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SOLD = 8;
export const EVENT_QUEST = 16;
export const EVENT_DAY = 32;
export const EVENT_ERROR = 64;
export const EVENT_TILL = 128;
export const EVENT_CLEAR = 256;

function freshPlot() {
  return { tilled: false, cropId: null, growth: 0, moisture: 0, weed: false, pest: false };
}

export function createGarden(random) {
  const state = {
    coins: START_COINS,
    dayOfYear: 1,
    season: 'Spring',
    weather: 'sunny',
    water: WATER.start,
    waterMax: WATER.max,
    plots: [],
    seeds: {},
    harvest: {},
    tool: 'can',
    selectedSeed: 'carrot',
    upgrades: { bigcan: false, sprinkler: false, scarecrow: false, compost: false },
    questIndex: 0,
    questCount: 0,
    varietyHarvested: [],
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, soldToday: 0, daysPlayed: 0 },
    summary: null,
    ui: { shop: false, help: false },
    message: 'Welcome to Sunnypatch Garden! Till a plot, plant a seed, water it.',
    messageTimer: 0,
    best: 0,
  };

  function reset() {
    state.coins = START_COINS;
    state.dayOfYear = 1;
    state.season = 'Spring';
    state.weather = 'sunny';
    state.water = WATER.start;
    state.waterMax = WATER.max;
    state.plots = [];
    for (let i = 0; i < PLOT_COUNT; i += 1) state.plots.push(freshPlot());
    state.seeds = { ...START_SEEDS };
    state.harvest = {};
    state.tool = 'can';
    state.selectedSeed = 'carrot';
    state.upgrades = { bigcan: false, sprinkler: false, scarecrow: false, compost: false };
    state.questIndex = 0;
    state.questCount = 0;
    state.varietyHarvested = [];
    state.stats = { planted: 0, watered: 0, harvested: 0, earned: 0, soldToday: 0, daysPlayed: 0 };
    state.summary = null;
    state.ui = { shop: false, help: false };
    state.message = 'Welcome to Sunnypatch Garden! Till a plot, plant a seed, water it.';
    state.messageTimer = 0;
  }

  function setMessage(text) {
    state.message = text;
    state.messageTimer = 6;
  }

  function currentQuest() {
    return state.questIndex < QUESTS.length ? QUESTS[state.questIndex] : null;
  }

  /** Advance the quest when its counter reaches its target; returns true on completion. */
  function checkQuest() {
    const quest = currentQuest();
    if (!quest) return false;
    let count = 0;
    if (quest.kind === 'planted') count = state.stats.planted;
    else if (quest.kind === 'watered') count = state.stats.watered;
    else if (quest.kind === 'harvested') count = state.stats.harvested;
    else if (quest.kind === 'earned') count = state.stats.earned;
    else if (quest.kind === 'variety') count = state.varietyHarvested.length;
    if (quest.kind === 'harvested' && state.questIndex === QUESTS.length - 1) {
      // The last quest is repeatable: count this run's harvests only.
      count = state.questCount;
    }
    if (count < quest.target) {
      state.questCount = count;
      return false;
    }
    state.coins += quest.reward;
    state.stats.earned += quest.reward;
    setMessage(`Quest complete: ${quest.text} — earned ${quest.reward} coins!`);
    if (state.questIndex === QUESTS.length - 1) {
      state.questCount = 0;
    } else {
      state.questIndex += 1;
      state.questCount = 0;
    }
    return true;
  }

  function plotAt(index) {
    return index >= 0 && index < state.plots.length ? state.plots[index] : null;
  }

  function tillPlot(index) {
    const plot = plotAt(index);
    if (!plot || plot.tilled) return EVENT_ERROR;
    plot.tilled = true;
    plot.moisture = 25;
    setMessage('Plot tilled — ready for seeds.');
    return EVENT_TILL;
  }

  function plantCrop(index) {
    const plot = plotAt(index);
    const crop = cropById(state.selectedSeed);
    if (!plot || !crop) return EVENT_ERROR;
    if (!plot.tilled) {
      setMessage('Till the plot with the Hoe first.');
      return EVENT_ERROR;
    }
    if (plot.cropId) {
      setMessage('Something already grows here.');
      return EVENT_ERROR;
    }
    if ((state.seeds[crop.id] ?? 0) <= 0) {
      setMessage(`No ${crop.name} seeds left — buy more in the Seed Shop (B).`);
      return EVENT_ERROR;
    }
    state.seeds[crop.id] -= 1;
    plot.cropId = crop.id;
    plot.growth = 0;
    plot.weed = false;
    state.stats.planted += 1;
    setMessage(`${crop.name} planted. Keep it watered!`);
    let events = EVENT_PLANT;
    if (checkQuest()) events |= EVENT_QUEST;
    return events;
  }

  function waterPlot(index) {
    const plot = plotAt(index);
    if (!plot || !plot.tilled) return EVENT_ERROR;
    const cost = state.upgrades.bigcan ? WATER.perWaterBig : WATER.perWater;
    if (state.water < cost) {
      setMessage('The can is empty — click the water tank (top right) to refill.');
      return EVENT_ERROR;
    }
    state.water -= cost;
    plot.moisture = Math.min(100, plot.moisture + WATER.moisturePerWater);
    state.stats.watered += 1;
    setMessage('Splish! The soil drinks it in.');
    let events = EVENT_WATER;
    if (checkQuest()) events |= EVENT_QUEST;
    return events;
  }

  function clearPlot(index) {
    const plot = plotAt(index);
    if (!plot) return EVENT_ERROR;
    if (plot.weed) {
      plot.weed = false;
      setMessage('Weed pulled. The crop can breathe again.');
      return EVENT_CLEAR;
    }
    if (plot.pest) {
      plot.pest = false;
      setMessage('Pest shooed away!');
      return EVENT_CLEAR;
    }
    setMessage('Nothing to clear here.');
    return EVENT_ERROR;
  }

  function harvestPlot(index) {
    const plot = plotAt(index);
    if (!plot || !plot.cropId) return EVENT_ERROR;
    const crop = cropById(plot.cropId);
    if (plot.growth < 1) {
      setMessage(`${crop.name} is not ripe yet — ${Math.round(plot.growth * 100)}% grown.`);
      return EVENT_ERROR;
    }
    state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + crop.yield;
    state.stats.harvested += crop.yield;
    state.questCount += crop.yield;
    if (!state.varietyHarvested.includes(crop.id)) state.varietyHarvested.push(crop.id);
    plot.cropId = null;
    plot.growth = 0;
    setMessage(`Harvested ${crop.yield} ${crop.name}! Sell them in the basket.`);
    let events = EVENT_HARVEST;
    if (checkQuest()) events |= EVENT_QUEST;
    return events;
  }

  function uprootPlot(index) {
    const plot = plotAt(index);
    if (!plot || !plot.cropId) return EVENT_ERROR;
    const crop = cropById(plot.cropId);
    plot.cropId = null;
    plot.growth = 0;
    setMessage(`${crop.name} uprooted. The plot is free again.`);
    return EVENT_CLEAR;
  }

  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (!crop) return EVENT_ERROR;
    if (state.coins < crop.seed) {
      setMessage(`Not enough coins for ${crop.name} seeds (${crop.seed}c).`);
      return EVENT_ERROR;
    }
    state.coins -= crop.seed;
    state.seeds[crop.id] = (state.seeds[crop.id] ?? 0) + 1;
    state.selectedSeed = crop.id;
    setMessage(`Bought 1 ${crop.name} seed packet.`);
    return EVENT_PLANT;
  }

  function sellAll() {
    let total = 0;
    let units = 0;
    for (const id of Object.keys(state.harvest)) {
      const crop = cropById(id);
      const count = state.harvest[id];
      if (crop && count > 0) {
        total += count * crop.sell;
        units += count;
        state.harvest[id] = 0;
      }
    }
    if (units === 0) {
      setMessage('The harvest basket is empty — nothing to sell.');
      return EVENT_ERROR;
    }
    state.coins += total;
    state.stats.earned += total;
    state.stats.soldToday += total;
    setMessage(`Sold ${units} crops for ${total} coins!`);
    let events = EVENT_SOLD;
    if (checkQuest()) events |= EVENT_QUEST;
    return events;
  }

  function buyUpgrade(id) {
    const upgrade = UPGRADES.find((u) => u.id === id);
    if (!upgrade || state.upgrades[id]) return EVENT_ERROR;
    if (state.coins < upgrade.cost) {
      setMessage(`Not enough coins for the ${upgrade.name} (${upgrade.cost}c).`);
      return EVENT_ERROR;
    }
    state.coins -= upgrade.cost;
    state.upgrades[id] = true;
    if (id === 'bigcan') {
      state.waterMax = WATER.bigMax;
      state.water = WATER.bigMax;
    }
    setMessage(`${upgrade.name} bought! ${upgrade.desc}.`);
    return EVENT_PLANT;
  }

  function refillWater() {
    if (state.water >= state.waterMax) {
      setMessage('The can is already full.');
      return EVENT_ERROR;
    }
    state.water = state.waterMax;
    setMessage('Can refilled at the well.');
    return EVENT_WATER;
  }

  /** One fixed step: only the message timer ticks here; growth happens overnight. */
  function step(dt) {
    if (state.messageTimer > 0) state.messageTimer = Math.max(0, state.messageTimer - dt);
  }

  /**
   * End the day: crops grow by water, season and weather, the soil dries (or the rain
   * soaks it), pests and weeds may move in, and a new day — and maybe a new season — dawns.
   * Returns a summary object for the day-end panel.
   */
  function endDay() {
    const weather = weatherById(state.weather);
    const ripened = [];
    const notes = [];
    for (const plot of state.plots) {
      if (plot.cropId) {
        const crop = cropById(plot.cropId);
        const wasRipe = plot.growth >= 1;
        const moistureFactor = plot.moisture >= 50 ? 1 : plot.moisture >= 25 ? 0.6 : 0.25;
        let rate = (1 / crop.days) * seasonFactor(crop, state.season) * moistureFactor * weather.growth;
        if (plot.pest) rate *= 0.2;
        if (plot.weed) rate *= 0.6;
        if (state.upgrades.compost) rate *= 1.35;
        plot.growth = Math.min(1, plot.growth + rate);
        if (!wasRipe && plot.growth >= 1) ripened.push(crop.name);
      }
      if (weather.id === 'rainy') plot.moisture = 100;
      else plot.moisture = Math.max(0, plot.moisture - weather.dry);
      if (state.upgrades.sprinkler && plot.tilled) plot.moisture = Math.max(plot.moisture, 80);
      if (plot.tilled && !plot.weed && random() < 0.08) {
        plot.weed = true;
        notes.push('Weeds sprouted in a plot.');
      }
      if (plot.cropId && !plot.pest && random() < (state.upgrades.scarecrow ? 0.05 : 0.12)) {
        plot.pest = true;
        notes.push(`Pests found the ${cropById(plot.cropId).name}!`);
      }
    }
    state.stats.daysPlayed += 1;
    const oldSeason = state.season;
    state.dayOfYear += 1;
    state.season = seasonForDay(state.dayOfYear);
    if (state.season !== oldSeason) {
      state.varietyHarvested = [];
      notes.push(`A new season begins: ${state.season}!`);
    }
    state.weather = rollWeather(random, state.season);
    state.stats.soldToday = 0;
    const summary = {
      day: state.dayOfYear - 1,
      season: oldSeason,
      ripened,
      weather: state.weather,
      notes: [...new Set(notes)],
      harvested: state.stats.harvested,
      coins: state.coins,
    };
    state.summary = summary;
    setMessage(`Day ${state.dayOfYear - 1} ended. ${state.weather === 'rainy' ? 'Rain is coming — the garden will drink well.' : ''}`);
    return summary;
  }

  function seasonDay() {
    return dayInSeason(state.dayOfYear);
  }

  function yearNumber() {
    return Math.floor((state.dayOfYear - 1) / (DAYS_PER_SEASON * SEASONS.length)) + 1;
  }

  reset();
  return {
    state, reset, step, tillPlot, plantCrop, waterPlot, clearPlot, harvestPlot,
    uprootPlot, buySeed, sellAll, buyUpgrade, refillWater, endDay, checkQuest,
    currentQuest, seasonDay, yearNumber, setMessage,
  };
}
