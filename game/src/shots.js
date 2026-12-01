// The screenshot scenes behind ?shot=cover|harvest|shop|rain. Each one plays the real
// rules forward from a fresh garden for six days, planting different crops on different
// days so the frame shows beds at several stages of growth — a ripe row, a near-ripe
// pumpkin, mid-growth beds, a fresh sprout — then stages the named moment: a harvest-day
// summary, the seed shop open, or a rainy morning. The same seed always gives the same
// frame.

import { CROPS, cropById } from './crops.js';
import { SCREEN_PLAY } from './render.js';

function cropName(id) {
  const crop = cropById(id);
  return crop ? crop.name : id;
}

/** Six days of real play: slow crops first, quick crops last, watered every morning. */
function playDays(garden, days) {
  const state = garden.state;
  const plan = [
    { day: 0, crop: 'lettuce' },
    { day: 0, crop: 'carrot' },
    { day: 0, crop: 'strawberry' },
    { day: 0, crop: 'tomato' },
    { day: 1, crop: 'pumpkin' },
    { day: 1, crop: 'corn' },
    { day: 1, crop: 'sunflower' },
    { day: 1, crop: 'cabbage' },
    { day: 3, crop: 'blueberry' },
    { day: 3, crop: 'potato' },
    { day: 3, crop: 'carrot' },
    { day: 5, crop: 'blueberry' },
  ];
  for (let day = 0; day < days; day += 1) {
    for (let plot = 0; plot < plan.length; plot += 1) {
      if (plan[plot].day !== day) continue;
      const crop = CROPS.find((c) => c.id === plan[plot].crop);
      garden.state.selectedSeed = crop.id;
      garden.state.seeds[crop.id] = (garden.state.seeds[crop.id] ?? 0) + 1;
      garden.tillPlot(plot);
      garden.plantCrop(plot);
    }
    for (let plot = 0; plot < 12; plot += 1) {
      if (!state.plots[plot].tilled) continue;
      if (state.water < 12) garden.refillWater();
      garden.waterPlot(plot);
    }
    garden.refillWater();
    garden.endDay();
    state.summary = null;
    // Pests and weeds are part of the game, but the staged frame picks its own two.
    for (const plot of state.plots) {
      plot.weed = false;
      plot.pest = false;
    }
  }
}

function seedBasket(garden) {
  const state = garden.state;
  state.coins = 128;
  state.seeds = { carrot: 4, lettuce: 3, tomato: 2, strawberry: 2, corn: 1, pumpkin: 1, sunflower: 2, cabbage: 2, potato: 3, blueberry: 1 };
  state.harvest = { carrot: 6, tomato: 4, lettuce: 3, strawberry: 5 };
  state.selectedSeed = 'carrot';
  state.tool = 'can';
}

/**
 * Set `garden` to the named scene and return the screen to draw over it.
 * cover: a full Spring garden, crops at every stage, can in hand.
 * harvest: the same garden after a big harvest, day-end summary open.
 * shop: the seed shop open over the garden.
 * rain: a rainy morning, soil soaked, rain falling.
 */
export function stageShot(name, garden) {
  const state = garden.state;
  garden.reset();
  if (name === 'rain') {
    playDays(garden, 6);
    seedBasket(garden);
    state.weather = 'rainy';
    for (const plot of state.plots) if (plot.tilled) plot.moisture = 100;
    state.message = 'Rain! The whole garden drinks for free today.';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'shop') {
    playDays(garden, 6);
    seedBasket(garden);
    state.weather = 'sunny';
    state.ui.shop = true;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'harvest') {
    playDays(garden, 6);
    seedBasket(garden);
    // Pick the ripe beds: a real harvest, through the real rules.
    const picked = [];
    for (let plot = 0; plot < 12; plot += 1) {
      const p = state.plots[plot];
      if (p.cropId && p.growth >= 1) {
        picked.push(cropName(p.cropId));
        garden.harvestPlot(plot);
      }
    }
    garden.sellAll();
    const summary = garden.endDay();
    summary.ripened = [...new Set(picked)];
    summary.notes = ['A fine Spring day — the market paid well.', 'A new season begins: Summer!'];
    state.summary = summary;
    return { screen: SCREEN_PLAY };
  }
  // cover
  playDays(garden, 6);
  seedBasket(garden);
  state.weather = 'sunny';
  // One weed and one pest, so the frame shows the garden's troubles too.
  state.plots[5].weed = true;
  state.plots[9].pest = true;
  state.message = 'A full Spring garden — water the thirsty beds!';
  return { screen: SCREEN_PLAY };
}
