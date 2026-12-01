// Seasons and weather. A year has four seasons of seven days; the weather is rolled fresh
// each morning and decides how thirsty the garden is: rain waters every plot for free,
// sunshine dries the soil out, and cloud is kind in between.

import { DAYS_PER_SEASON, SEASONS } from './config.js';
import { pickWeighted } from './random.js';

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', weight: 5, dry: 38, growth: 1 },
  { id: 'cloudy', name: 'Cloudy', weight: 3, dry: 22, growth: 1 },
  { id: 'rainy', name: 'Rainy', weight: 2, dry: 0, growth: 1.15 },
];

/** The season name for a day number inside the year (1-based). */
export function seasonForDay(dayOfYear) {
  return SEASONS[Math.floor((dayOfYear - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

/** Which day of its season a day number is (1-based). */
export function dayInSeason(dayOfYear) {
  return ((dayOfYear - 1) % DAYS_PER_SEASON) + 1;
}

export function weatherById(id) {
  for (const weather of WEATHERS) if (weather.id === id) return weather;
  return WEATHERS[0];
}

/** Roll tomorrow's weather. Rain is rarer in winter, sunshine rarer still. */
export function rollWeather(random, season) {
  const list = WEATHERS.map((w) => ({ ...w }));
  if (season === 'Winter') {
    list[0].weight = 2;
    list[2].weight = 3;
  } else if (season === 'Summer') {
    list[0].weight = 6;
    list[2].weight = 1;
  }
  return pickWeighted(random, list).id;
}
