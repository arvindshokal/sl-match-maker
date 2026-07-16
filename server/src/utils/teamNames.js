/** Random fun / superhero / popular cricket-ish team names */

const TEAM_NAMES = [
  'Thunderbolts',
  'Nightcrawlers',
  'Pitch Invaders',
  'Boundary Bandits',
  'Sixer Syndicate',
  'Yorker Yodhas',
  'Googly Gang',
  'Duck Dodgers',
  'Wide Boys',
  'Maiden Overlords',
  'Avengers XI',
  'Guardians of the Gully',
  'Iron Will XI',
  'Spider Squad',
  'Black Panthers',
  'Flash Force',
  'Captain Cool',
  'Hulk Smashers',
  'Storm Troopers',
  'Rebel Runners',
  'Mavericks',
  'Renegades',
  'Outlaws',
  'Vikings',
  'Titans',
  'Phantoms',
  'Falcons',
  'Sharks',
  'Cobras',
  'Wolves',
  'Knights',
  'Warriors',
  'Gladiators',
  'Nomads',
  'Strikers',
  'Blazers',
  'Rocket Racers',
  'Chaos Crew',
  'Lucky Charms',
  'Banana Bunch',
];

function pickIndex(exclude = new Set()) {
  const available = TEAM_NAMES.map((_, i) => i).filter((i) => !exclude.has(i));
  return available[Math.floor(Math.random() * available.length)];
}

/** Returns two distinct random team names. */
export function pickRandomTeamNames() {
  const i = pickIndex();
  const j = pickIndex(new Set([i]));
  return [TEAM_NAMES[i], TEAM_NAMES[j]];
}
