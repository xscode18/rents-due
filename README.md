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
- Choose a **Medium** game (about 17 weeks) or a **Long** one (about 33 weeks). A Long game has much bigger goals, with twice as many jobs, courses, homes and stocks.
- **Unlimited** has no finish line. Play until you choose Retire in the menu, and everyone gets a certificate with their stats and a life score out of 1000. The best score wins. It also hides some absurdly expensive things in odd places.
- Each turn is one week with 60 hours. Click a place on the map to travel there, then pick what to do.
- The yellow tip under the map suggests a good next step. Turn tips off in the menu.
- As your hours run out, the town goes from day to night.
- Far trips take much longer than near ones. Vroom Bike Shop sells a bike, two e-bikes and a motorcycle that make them shorter. Trading up gives you half your old ride's price back.
- Better jobs need better clothes, sold at Sew What Clothing. Clothes wear out while you wear them. If you have none that suit your job, you can't work there.
- Eat every week: buy groceries at Wallet-Mart, or a week of meals at Tim Snortons Café that usually costs more but takes no time. Without a fridge you can only keep one week of food.
- Watts Up Electronics sells appliances and tech, and what you buy appears in your home. Whoopsie Discounts has one to three random items from the other shops at 10 to 15% off. They change every week.
- Rent-a-Hovel Homes is where you move to a nicer home and sign a lease, which stops your rent going up.
- The Bank of Nope sells whole shares, from a few dollars each to thousands. Dearer ones tend to grow faster or more calmly. Stocks and crypto are sorted from low to high risk, and each one you own shows what you put in and what it is worth now. Prices move once a week, and some stock tips are more believable than others.
- Looty Alley lets you risk hours for money. Better equipment unlocks better-paid jobs, each with a careful and a risky version. If you get caught you lose the hours you risked, and any you don't have come off next week.
- Very rarely you get robbed at home or on the street. A safe from Watts Up Electronics protects you.
- Lose-a-Loonie Casino has slots, roulette and blackjack. On average you lose a little.
- Rent, food and subscriptions are charged when you end your week. Anything you can't pay goes on your credit card.
- Keep some Wellbeing. Below 30 you lose 5 hours next week, and below 15 you lose 15. Huff and Puff Gym has cheap workouts, quicker treats that cost more, and a spa pass that works every week on its own. Snoreplex Theater next door shows four movies a week.
- After 60 hours in a job you can ask for a raise. Asking costs 3 hours in the first half of a game for $2 an hour more, and 4 hours later on for $3 more. Every raise takes another 60 hours of work. If they say no, you keep your hours and can ask again next week.
- The Awards button shows things to race for. The first player to get there wins a prize, and everyone after that gets a little Wellbeing.
- Whoever is furthest behind goes first each week.
- Every third week, up to week 18 in a Medium game, is a Weekend. Everyone picks at once: player 1 uses Q or A, player 2 R or F, player 3 U or J, player 4 P or L.
- The first to reach all four targets wins, after everyone finishes that week. If nobody has by week 24 (52 in a Long game), the closest player wins.

## Change prices, jobs and events
Edit `data.js`, save it, then refresh the browser. Everything is there: rent, wages, courses, food, clothes, appliances, rides, stocks, alley jobs, robbery odds, casino bets, characters, awards and all 30 events. Notes in the file explain each field.

If you change a lot of numbers, run `node test.js` in this folder. It plays 400 AI-only games (4 sets of 100) and shows who wins and how long games last.

## Files
| File | What it does |
|---|---|
| `data.js` | Prices, jobs, courses, characters, events and jokes |
| `game.js` | The rules |
| `market.js` | The stock market and its rumours, newspapers, inflation and deflation |
| `offers.js` | Pop-ups: cards, pets, insurance, dares, the lottery, taxes and the front page |
| `awards.js` | The awards players race for |
| `ai.js` | How the AI players think |
| `ui.js` | Screens, clicks, keys and saving |
| `art.js` | Drawing tools and icons |
| `people.js` | Puts the people on the screen |
| `pictures.js` | The pictures of everyone, made with an AI image generator |
| `town.js`, `rooms.js` | The map, and the inside of each place |
| `theme.css` | Every colour, font, corner and shadow of the map screen |
| `map.css` | The map screen and the panels floating over it |
| `retro.css` | Which old-console frame goes around each panel, card and button |
| `frames.js` | Draws those frames, using the colours in `theme.css` and `style.css` |
| `style.css` | The other screens |
| `fonts` | Lilita One and Nunito, both free under the Open Font License |
| `sound.js` | Music and sound effects |
| `fx.js` | Coins, hearts, confetti and other small movements |
| `server.js`, `start.bat` | Starts the game and shares it on your Wi-Fi |
| `test.js` | Plays AI-only games to check the balance |

The people behind the counters are parodies, made with an AI image generator. Nobody real said any of this, and nobody real approved it.
