# Rent's Due

A hot-seat race through modern adult life for 1 to 4 people on one laptop. AI rivals can fill empty seats.

## Play online
Open https://xscode18.github.io/rents-due/ on any computer. Nothing to install.

## Start on this laptop
Double-click `start.bat`. A small black window opens, then the game opens in your browser at http://localhost:4173.

It needs Node.js, which is already on this laptop.

## Play on another computer
Start the game here, then open the Wi-Fi link shown in the black window on the other computer. Both must be on the same Wi-Fi. The link can change, so check the window each time.

Each computer plays its own separate game with its own save.

The first time, Windows may ask about Node.js. Allow it on **private** networks only, and set your home Wi-Fi to Private in Windows settings. Anyone on the same Wi-Fi can open the game while it runs. To turn this off, change `HOST` in `server.js` to `'127.0.0.1'`.

## Stop
Close the black window. Your game is saved in the browser after every move, so choose **Continue** next time. Use the same browser, because each browser keeps its own save. There is one save, and starting a new game replaces it.

## How to play
- Each turn is one week with 60 hours. Click a place on the map to travel there, then pick what to do.
- The yellow tip under the map suggests a good next step, and an orange arrow shows where. Turn tips off in the menu.
- As your hours run out, the town goes from day to night.
- Better jobs need better clothes, sold at Dress Code. Clothes wear out while you wear them. If you have none that suit your job, you can't work there.
- Without a fridge you can only keep one week of food. Walmart sells the fridge and other appliances, and what you buy appears in your home.
- The casino has slots, roulette and blackjack. On average you lose a little.
- Rent, food and subscriptions are charged when you end your week. Anything you can't pay goes on your credit card.
- Keep some Wellbeing. Below 40 you lose 5 hours next week, and below 25 you lose 15.
- Whoever is furthest behind goes first each week.
- Every third week, up to week 18, is a Weekend. Everyone picks at once: player 1 uses Q or A, player 2 R or F, player 3 U or J, player 4 P or L.
- The first to reach all four targets wins, after everyone finishes that week. If nobody has by week 24, the closest player wins.

## Change prices, jobs and events
Edit `data.js`, save it, then refresh the browser. Everything is there: rent, wages, courses, food, clothes, appliances, casino bets, characters and all 30 events. Notes in the file explain each field.

If you change a lot of numbers, run `node test.js` in this folder. It plays 400 AI-only games (4 sets of 100) and shows who wins and how long games last.

## Files
| File | What it does |
|---|---|
| `data.js` | Prices, jobs, courses, characters, events and jokes |
| `game.js` | The rules and the AI players |
| `ui.js` | Screens, clicks, keys and saving |
| `art.js` | Drawing tools, characters and icons |
| `town.js`, `rooms.js` | The map, and the inside of each place |
| `style.css` | Layout, colours and buttons |
| `sound.js` | Music and sound effects |
| `server.js`, `start.bat` | Starts the game and shares it on your Wi-Fi |
| `test.js` | Plays AI-only games to check the balance |
