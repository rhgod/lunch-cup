# Lunch Cup

Turkish universities run a horse race every day at 12:30, fuelled by what their dining halls serve. Everyone who opens the page watches the same race. The site itself is in Turkish (*Yemekhane Kupası*).

## Run

Requires Node 24.

```sh
npm install
npm run collect   # read today's menus into src/menus.json
npm run dev
npm test
npm run build
```

## How it works

There is no server. `src/race.ts` computes the whole race from the date and that day's menus, so every browser arrives at the same result, and the page plays it back against the clock in İstanbul.

The deploy workflow collects the menus three times before the race and publishes the site again. A race that has been run is never changed. On days without at least four menus, an earlier race is shown again.

## Adding a university

Add a line to `src/horses.ts` with its id, horse name and public menu page. The general reader in `scripts/read.ts` handles dated lists, tables and calendars. Check the result with `npm run collect`.

## Limitations

- Menus are read automatically and can be wrong. Each horse links to the university's own page.
- Many universities publish no calories, or only a day total. The gaps are estimated from the same dish elsewhere and marked as such on the page.
- A university whose site is unreachable or not yet updated sits the day out.

Not affiliated with any university.
