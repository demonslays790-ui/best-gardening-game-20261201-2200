// The ten crops of Sunnypatch Garden. Each one pays off on its own schedule: `days` is how
// many watered days it takes to ripen, `yield` is how many units one harvest gives, `seed`
// is what a packet costs in the shop, `sell` is what one unit fetches at market, and
// `seasons` names the seasons it loves. `shape` picks how the renderer draws it at every
// stage, so each plant stays recognisable from sprout to harvest.

export const CROPS = [
  { id: 'carrot', name: 'Carrot', days: 3, yield: 2, seed: 3, sell: 4, seasons: ['Spring', 'Autumn'], colour: '#e07840', fruit: '#e07840', shape: 'root' },
  { id: 'lettuce', name: 'Lettuce', days: 2, yield: 3, seed: 2, sell: 3, seasons: ['Spring'], colour: '#7cc24a', fruit: '#8fd15e', shape: 'leafy' },
  { id: 'tomato', name: 'Tomato', days: 5, yield: 4, seed: 5, sell: 6, seasons: ['Summer'], colour: '#d94f3d', fruit: '#e85a44', shape: 'vine' },
  { id: 'pumpkin', name: 'Pumpkin', days: 7, yield: 1, seed: 8, sell: 25, seasons: ['Autumn'], colour: '#ef8f2e', fruit: '#f59a33', shape: 'mound' },
  { id: 'strawberry', name: 'Strawberry', days: 4, yield: 5, seed: 6, sell: 5, seasons: ['Spring', 'Summer'], colour: '#e84a6f', fruit: '#ef5b7d', shape: 'bush' },
  { id: 'corn', name: 'Corn', days: 6, yield: 3, seed: 5, sell: 8, seasons: ['Summer'], colour: '#e9b949', fruit: '#f2c94c', shape: 'stalk' },
  { id: 'potato', name: 'Potato', days: 4, yield: 3, seed: 3, sell: 5, seasons: ['Autumn', 'Winter'], colour: '#b08954', fruit: '#c49a62', shape: 'root' },
  { id: 'sunflower', name: 'Sunflower', days: 5, yield: 2, seed: 4, sell: 9, seasons: ['Summer'], colour: '#f2c94c', fruit: '#f7d54a', shape: 'flower' },
  { id: 'cabbage', name: 'Cabbage', days: 4, yield: 2, seed: 4, sell: 7, seasons: ['Winter'], colour: '#9ccb6b', fruit: '#a8d67e', shape: 'leafy' },
  { id: 'blueberry', name: 'Blueberry', days: 6, yield: 6, seed: 7, sell: 4, seasons: ['Summer', 'Autumn'], colour: '#5b6fc0', fruit: '#6d7fd6', shape: 'bush' },
];

export function cropById(id) {
  for (const crop of CROPS) if (crop.id === id) return crop;
  return null;
}

/**
 * How fast a crop grows in `season`: 1 in a season it loves, 0.65 in a neighbouring one,
 * 0.4 anywhere else. Winter is harsh on everything except the crops that love it.
 */
export function seasonFactor(crop, season) {
  if (crop.seasons.includes(season)) return 1;
  const order = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const here = order.indexOf(season);
  for (const loved of crop.seasons) {
    const there = order.indexOf(loved);
    if (Math.abs(here - there) === 1 || Math.abs(here - there) === 3) return 0.65;
  }
  return season === 'Winter' ? 0.35 : 0.4;
}

/** Growth stage from 0 (fresh sprout) to 4 (ripe and ready to pick). */
export function growthStage(growth) {
  if (growth >= 1) return 4;
  if (growth >= 0.85) return 3;
  if (growth >= 0.55) return 2;
  if (growth >= 0.25) return 1;
  return 0;
}
