// RENT'S DUE: all the numbers and words. Edit this file to change prices, jobs and events.
// Money is in dollars, time is in hours, "wb" means Wellbeing (0-100).

const RULES = {
  hoursPerWeek: 60,
  lastWeek: 24,            // hard stop: highest progress wins
  startCash: 500,
  startWellbeing: 55,
  goalPoints: 200,         // points each player splits over the four goals
  goalMin: 20,
  goalMax: 80,
  // target = base + goal points x per. Money is net worth in dollars, the rest are out of 100.
  targets: {
    money:     { base: 10450, per: 33 },
    career:    { base: 44, per: 0.3 },
    education: { base: 52, per: 0.16 },
    wellbeing: { base: 50, per: 0.35 },
  },
  shiftHours: 8,
  studyHours: 6,
  takeout: 160,            // what a week of delivery costs when you have no groceries
  interest: 0.03,          // card interest per week
  borrowLimit: 1500,
  collectionsAt: 2500,     // debt above this gets you phone calls
  loanPayment: 150,        // weekly student loan payment, paused in weeks you study
  weeklyDrain: 10,         // Wellbeing everyone loses each week
  hoursPerCareerPoint: 30, // experience: 1 Career point per this many hours worked
  maxExperience: 20,
  maxNetwork: 10,
  benefit: 150,            // paid every 4 weeks to anyone well behind the leader
  weekendEvery: 3,
  indexWeek: [-0.04, 0.08], // smallest and largest weekly change in the index fund
  cryptoWeek: [-0.24, 0.24],
  keepBack: 500,           // the "buy everything" button leaves you this much cash
};

// x, y = where the place stands on the map. "does" is the short description under its name.
const LOCATIONS = {
  hospital: { name: 'Hospital', does: 'Therapy, flu shots', x: 140, y: 150, lines: ['The wait time sign just says "lol".', 'Parking costs more than the parking lot did.', 'Health care is free. The vending machine is not.'] },
  jobs:     { name: 'Job Centre', does: 'Find a better job', x: 300, y: 230, lines: ['"Entry level. Five years of experience required."', 'The printer has been jammed since 2009.', '"Have you tried being someone\'s nephew?"'] },
  campus:   { name: 'Campus', does: 'Courses for better jobs', x: 460, y: 150, lines: ['The textbook is $240 and the professor wrote it.', '"Attendance is not mandatory" is a trap.', 'Free pizza in Room 204. You are already walking.'] },
  clothes:  { name: 'Dress Code', does: 'Clothes for work', x: 620, y: 230, lines: ['"That colour is very brave on you."', 'The fitting room mirror is not your friend.', 'Business casual means nobody knows what it means.'] },
  office:   { name: 'Office Tower', does: 'Office jobs', x: 780, y: 150, lines: ['"Let\'s circle back" echoes through the lobby.', 'This meeting could have been an email. The email could have been nothing.', 'The plants are fake. So is the enthusiasm.'] },
  bank:     { name: 'Bank', does: 'Invest, borrow, pay debt', x: 940, y: 230, lines: ['The pen is chained down. They trust you with a loan, though.', '"Past performance does not guarantee..." You stopped listening.', 'There is a fee for reading this.'] },
  rec:      { name: 'Rec Centre', does: 'Raise your Wellbeing', x: 140, y: 470, lines: ['The pool is 40% chlorine and 60% toddlers.', 'A retiree just lapped you. Twice.', 'Pickleball has won. Resistance is pointless.'] },
  home:     { name: 'Home', does: 'Rest, gig work, housing', x: 460, y: 470, lines: ['Your landlord calls this "cozy". It is a hallway with a door.', 'Home. Where the wifi is.', 'The smoke alarm chirps. It has chirped since you moved in.'] },
  walmart:  { name: 'Walmart', does: 'Food and appliances', x: 620, y: 550, lines: ['You came for milk. You will leave with a kayak.', 'One checkout is open. It has always been one checkout.', 'The self-checkout suspects you of something.'] },
  tims:     { name: 'Tim Hortons', does: 'Hang out with friends', x: 780, y: 470, lines: ['The line is eleven people and one very complicated order.', 'Somebody is having a job interview at table four. It is not going well.', 'It smells like coffee and other people\'s mornings.'] },
  casino:   { name: 'Lucky Loonie Casino', does: 'Bad ideas, loudly', x: 940, y: 550, lines: ['There are no clocks. There are no windows. There is a buffet.', 'The carpet was designed to keep you awake.', '"The house always wins," says the house, winning.'] },
};

// wage = dollars per hour, status = Career points, seats = how many players can hold it at once.
// needs: finished education paths. exp: hours already worked in any of the listed jobs.
// dress: the clothes level you must own to work (0 anything, 1 casual, 2 smart, 3 suit).
// ai: pay drops during the AI wave. tiring: extra Wellbeing cost per shift.
const JOBS = {
  gig:        { name: 'Gig driver', loc: 'home', wage: 15, status: 5, seats: 9, dress: 0 },
  barista:    { name: 'Barista', loc: 'tims', wage: 18, status: 10, seats: 2, dress: 1, entry: true },
  cook:       { name: 'Line cook', loc: 'tims', wage: 20, status: 12, seats: 1, dress: 1, entry: true, tiring: 1 },
  retail:     { name: 'Retail associate', loc: 'walmart', wage: 18, status: 10, seats: 2, dress: 1, entry: true },
  supervisor: { name: 'Retail supervisor', loc: 'walmart', wage: 27, status: 26, seats: 2, dress: 1, exp: { of: ['retail', 'barista', 'cook'], hours: 80 } },
  manager:    { name: 'Store manager', loc: 'walmart', wage: 45, status: 56, seats: 1, dress: 2, needs: ['management'], exp: { of: ['supervisor'], hours: 100 } },
  sales:      { name: 'Fashion sales', loc: 'clothes', wage: 20, status: 12, seats: 2, dress: 2, entry: true },
  stylist:    { name: 'Personal stylist', loc: 'clothes', wage: 28, status: 30, seats: 1, dress: 2, exp: { of: ['sales'], hours: 80 } },
  buyer:      { name: 'Fashion buyer', loc: 'clothes', wage: 43, status: 58, seats: 1, dress: 3, needs: ['management'], exp: { of: ['stylist'], hours: 90 } },
  lifeguard:  { name: 'Lifeguard', loc: 'rec', wage: 22, status: 16, seats: 2, dress: 1, needs: ['ticket'] },
  trainer:    { name: 'Personal trainer', loc: 'rec', wage: 32, status: 32, seats: 2, dress: 1, exp: { of: ['lifeguard'], hours: 72 }, tiring: 1 },
  director:   { name: 'Rec Centre director', loc: 'rec', wage: 45, status: 56, seats: 1, dress: 2, needs: ['management'], exp: { of: ['trainer'], hours: 90 } },
  dealer:     { name: 'Card dealer', loc: 'casino', wage: 24, status: 18, seats: 2, dress: 2, needs: ['ticket'], tiring: 1 },
  pitboss:    { name: 'Casino floor boss', loc: 'casino', wage: 46, status: 56, seats: 1, dress: 3, needs: ['management'], exp: { of: ['dealer'], hours: 120 } },
  apprentice: { name: 'Apprentice electrician', loc: 'casino', wage: 18, status: 20, seats: 4, dress: 1, enrolled: 'trades' },
  electrician:{ name: 'Electrician', loc: 'casino', wage: 39, status: 48, seats: 2, dress: 1, needs: ['trades'], tiring: 1 },
  porter:     { name: 'Hospital porter', loc: 'hospital', wage: 20, status: 12, seats: 2, dress: 1, entry: true, tiring: 1 },
  nurse:      { name: 'Practical nurse', loc: 'hospital', wage: 42, status: 44, seats: 2, dress: 1, needs: ['college'], tiring: 1 },
  rn:         { name: 'Registered nurse', loc: 'hospital', wage: 42, status: 54, seats: 2, dress: 1, needs: ['university'], tiring: 1 },
  teller:     { name: 'Bank teller', loc: 'bank', wage: 27, status: 24, seats: 2, dress: 2, needs: ['certificate'], ai: true },
  advisor:    { name: 'Financial advisor', loc: 'bank', wage: 40, status: 56, seats: 1, dress: 3, needs: ['university'] },
  admin:      { name: 'Office admin', loc: 'office', wage: 30, status: 24, seats: 2, dress: 2, needs: ['certificate'], remote: true, ai: true },
  bookkeeper: { name: 'Bookkeeper', loc: 'office', wage: 45, status: 44, seats: 2, dress: 2, needs: ['certificate'], exp: { of: ['admin', 'teller'], hours: 64 }, remote: true, ai: true },
  developer:  { name: 'Software developer', loc: 'office', wage: 47, status: 54, seats: 1, dress: 1, needs: ['university'], remote: true, ai: true },
  itmanager:  { name: 'IT manager', loc: 'office', wage: 53, status: 72, seats: 1, dress: 3, needs: ['management'], exp: { of: ['developer'], hours: 120 }, ai: true },
  teacher:    { name: 'Teacher', loc: 'campus', wage: 40, status: 56, seats: 2, dress: 2, needs: ['university'] },
};
const APPRENTICE_RAISE = { wage: 4, status: 6 }; // per finished trades level

// Each path has stages. Pay for a stage, study its hours, then pay for the next one.
const PATHS = {
  ticket:      { name: 'Weekend licence', blurb: 'First aid and card dealing. One very odd weekend.', loc: 'campus', stages: 1, cost: 100, hours: 12, points: 6 },
  certificate: { name: 'Online certificate', blurb: 'Watch at 1.5x. Protects your pay when AI comes for office jobs.', loc: 'campus', online: true, stages: 1, cost: 400, hours: 42, points: 14 },
  college:     { name: 'College diploma', blurb: 'Practical, affordable, extremely fluorescent lighting.', loc: 'campus', stages: 2, cost: 600, hours: 48, points: 32, loan: true },
  trades:      { name: 'Trades (electrical)', blurb: 'Short classes, but each level needs 32 h on the job as an apprentice.', loc: 'campus', stages: 4, cost: 450, hours: 24, points: 42, loan: true, workHours: 32 },
  university:  { name: 'University degree', blurb: 'Four terms, one hoodie, several realisations.', loc: 'campus', stages: 4, cost: 800, hours: 42, points: 58, loan: true },
  management:  { name: 'Management course', blurb: 'Learn to say "alignment" without laughing.', loc: 'campus', stages: 1, cost: 1500, hours: 48, points: 18, loan: true },
};

const HOMES = {
  room:  { name: 'Rented room', rent: 200, wb: 0, blurb: 'Four roommates. Three of them are "between things".' },
  apt:   { name: 'One-bedroom', rent: 320, wb: 8, blurb: 'A door that closes. +8 Wellbeing a week.' },
  condo: { name: 'Nice condo', rent: 480, wb: 14, blurb: 'In-suite laundry. +14 Wellbeing a week.' },
};

// Without a fridge you can only keep food for one week.
const FOOD = { price: 100, bulkWeeks: 3, bulkPrice: 240, max: 1, fridgeMax: 4, freezerMax: 8 };

// Clothes, worst to best. Better clothes also count for jobs that need less.
// Only the outfit you wear wears out, one week at a time.
const CLOTHES = {
  casual: { name: 'Casual clothes', level: 1, price: 90, weeks: 10, blurb: 'Clean T-shirt, jeans with only the intended holes.' },
  smart:  { name: 'Smart clothes', level: 2, price: 190, weeks: 10, blurb: 'A shirt with a collar. People ask you for directions.' },
  suit:   { name: 'Business suit', level: 3, price: 380, weeks: 12, blurb: 'You look like you own a boat. You do not own a boat.' },
};
const CHEAP_CLOTHES = { price: 45, weeks: 4 }; // the casual clothes at Walmart
const START_CLOTHES = { casual: 6 };

const ITEMS = {
  fridge:   { name: 'Fridge', price: 300, blurb: 'Keep up to 4 weeks of food, so you can buy in bulk.' },
  freezer:  { name: 'Chest freezer', price: 200, needs: 'fridge', blurb: 'Keep up to 8 weeks of food. You will forget the peas.' },
  airfryer: { name: 'Air fryer', price: 140, blurb: '+2 Wellbeing every week you eat groceries. You will tell everyone.' },
  coffee:   { name: 'Coffee machine', price: 260, blurb: '+2 hours every week. Sleep is a suggestion.' },
  washer:   { name: 'Washing machine', price: 320, blurb: 'Your clothes last twice as long. Your socks do not.' },
  mattress: { name: 'Real mattress', price: 450, blurb: 'Resting at Home gives +3 more Wellbeing.' },
  laptop:   { name: 'Laptop', price: 400, blurb: 'Work remote jobs and take the online certificate from Home.' },
  ebike:    { name: 'E-bike', price: 600, blurb: 'Every trip takes 1 h, even in a transit strike.' },
};
const COFFEE_HOURS = 2;
const AIRFRYER_WB = 2;

// The casino. Every game costs 1 hour and, on average, a bit of your money. The house wins.
const CASINO = {
  slots: { bet: 20, pays: { cherry: 5, lemon: 8, bell: 10, goose: 15, loonie: 25, seven: 50 } }, // three of a kind pays bet x this, a pair pays the bet back
  roulette: { red: 100, number: 20, lucky: 17 },
  cards: [50, 300],
};

const SUBS = {
  streaming: { name: 'Streaming bundle', price: 15, blurb: 'Resting gives +2 more. You will watch the same show again.' },
  gym:       { name: 'Gym membership', price: 20, blurb: 'Workouts are free and give +2 more. If you go.' },
  assistant: { name: 'AI assistant', price: 55, blurb: 'Study sessions take 1 h less. It says "great question" a lot.' },
};

// Wellbeing activities. gains = Wellbeing for the 1st, 2nd, 3rd time in one week.
const FUN = {
  rest:       { loc: 'home', name: 'Rest and do nothing', hours: 4, cost: 0, gains: [6, 4, 2] },
  hangout:    { loc: 'tims', name: 'Hang out with a double-double', hours: 3, cost: 15, gains: [6, 3, 1] },
  workout:    { loc: 'rec', name: 'Work out', hours: 3, cost: 15, gains: [7, 4, 2] },
  pickleball: { loc: 'rec', name: 'Pickleball league', hours: 5, cost: 25, gains: [12] },
  therapy:    { loc: 'hospital', name: 'See a therapist', hours: 2, cost: 120, gains: [12] },
};

const HUSTLE = { hours: 6, perLevel: 25, max: 6 };

// How strong each perk is. If you change one, change its perkText below to match.
const PERKS = {
  walmartPrice: 0.55,      // Penny pays this share of Walmart prices
  extraCash: { bill: 650, joy: 200 }, // added to starting cash
  calmWb: 4,               // Wellbeing Kam and Sunny keep each week
  freeShifts: 1,           // Manny's shifts each week that cost no Wellbeing
  hustlePay: 1.5,          // Chad's side hustle pay
};

// perk is what the rules check. perkText is what players read.
const CHARACTERS = {
  penny: { name: 'Penny Less', perk: 'groceries', perkText: 'Everything at Walmart is 45% off', bio: 'Owns a coupon binder with tabs.' },
  bill:  { name: 'Bill Overdue', perk: 'credit', perkText: 'Starts with $650 more and pays half the card interest', bio: 'On first-name terms with the bank\'s hold music.' },
  paige: { name: 'Paige Turner', perk: 'study', perkText: 'Study sessions take 1 h less', bio: 'Reads the terms and conditions. For fun.' },
  manny: { name: 'Manny Shifts', perk: 'overtime', perkText: 'Overtime never costs extra Wellbeing, and the first shift each week costs 1 less', bio: 'Has not seen a Saturday since March.' },
  joy:   { name: 'Joy Rider', perk: 'travel', perkText: 'Trips take 1 h less (never under 1 h) and starts with $200 more', bio: 'Knows a shortcut. It is a bike lane.' },
  kam:   { name: 'Kam Down', perk: 'calm', perkText: 'Loses 4 less Wellbeing a week', bio: 'Breathes in for four, out for rent.' },
  chad:  { name: 'Chad Hustleton', perk: 'hustle', perkText: 'Side hustles pay 50% more', bio: 'Wakes up at 4 a.m. to tell people about it.', rival: true, goals: { money: 60, career: 50, education: 40, wellbeing: 50 } },
  ivy:   { name: 'Ivy Overachiever', perk: 'study', perkText: 'Study sessions take 1 h less', bio: 'Asked for extra homework. As an adult.', rival: true, goals: { money: 40, career: 60, education: 60, wellbeing: 40 } },
  sunny: { name: 'Sunny Daze', perk: 'calm', perkText: 'Loses 4 less Wellbeing a week', bio: 'No plan. No stress. Somehow has a pension.', rival: true, goals: { money: 50, career: 40, education: 40, wellbeing: 70 } },
};

// Colour-blind-friendly colours. Each has its own shape, so colour is never the only clue.
const COLOURS = [
  { name: 'Blue', hex: '#0072B2', shape: 'circle' },
  { name: 'Orange', hex: '#D55E00', shape: 'square' },
  { name: 'Yellow', hex: '#F0E442', shape: 'triangle' },
  { name: 'Pink', hex: '#CC79A7', shape: 'diamond' },
  { name: 'Green', hex: '#009E73', shape: 'hexagon' },
  { name: 'Sky', hex: '#8FD0F2', shape: 'star' },
];

// ---------- 30 EVENTS: 12 headlines, 12 personal events, 6 weekends ----------

// Headlines hit everyone. The rumour appears one week early. "sure" is the chance it really happens.
// weeks = how long it lasts. The other fields change shared prices once.
const HEADLINES = [
  { id: 'rentHike', title: 'Rents jump 10%', rumour: 'Landlords are "reviewing the market". Locking in a lease at Home would help.', text: 'Landlords cite "vibes". Anyone who locked in a lease is smug and protected.', sure: 0.85, rent: 1.1 },
  { id: 'groceries', title: 'Groceries up 40%', rumour: 'Grocery prices look ready to climb. Stock up at Walmart.', text: 'Cauliflower is now a financial asset. Lasts 3 weeks.', sure: 0.85, weeks: 3 },
  { id: 'aiWave', title: 'AI comes for the office', rumour: 'Office bosses have discovered chatbots. The online certificate protects your pay.', text: 'Office pay drops 25% for 4 weeks. Anyone with the online certificate now "manages the AI" and keeps full pay.', sure: 0.85, weeks: 4 },
  { id: 'minWage', title: 'Minimum wage goes up', rumour: 'Politicians are being nice to baristas. An election may be near.', text: 'All entry-level jobs pay $2 more per hour, for good.', sure: 0.9, entryWage: 2 },
  { id: 'crash', title: 'Markets drop 15%', rumour: 'Analysts are "cautiously screaming". Index funds could dip.', text: 'Index funds fall 15%. An expert on TV says this was obvious.', sure: 0.7, index: 0.85 },
  { id: 'moon', title: 'Crypto jumps 40%', rumour: 'Your cousin says crypto is about to go "parabolic".', text: 'Your cousin was right. This will be unbearable.', sure: 0.55, crypto: 1.4, dud: { title: 'Crypto drops 25%', text: 'Your cousin has stopped replying.', crypto: 0.75 } },
  { id: 'strike', title: 'Transit strike', rumour: 'Bus drivers are drafting signs. An e-bike looks smart.', text: 'Every trip takes 1 h longer this week, unless you own an e-bike.', sure: 0.85, weeks: 1 },
  { id: 'tuition', title: 'Tuition sale', rumour: 'Campus may cut fees to fill empty seats.', text: 'All courses are 30% off for 2 weeks. Dignity sold separately.', sure: 0.85, weeks: 2 },
  { id: 'surge', title: 'Gig surge', rumour: 'A big festival is coming. Drivers could clean up.', text: 'Gig driving pays 60% more for 2 weeks. Bring air freshener.', sure: 0.85, weeks: 2 },
  { id: 'flu', title: 'Flu season', rumour: 'Everyone at the Rec Centre is coughing. Flu shots are free at the Hospital.', text: 'Everyone without a flu shot loses 10 Wellbeing and sounds like a seal.', sure: 0.85, flu: 10 },
  { id: 'rates', title: 'Card interest climbs', rumour: 'The central bank is frowning. Pay down your card.', text: 'Card interest is 5% a week for 4 weeks. The bank sends its thoughts.', sure: 0.85, weeks: 4 },
  { id: 'refund', title: 'Surprise tax refund', rumour: 'The tax office found a box labelled "oops".', text: 'Everyone gets $150. Nobody asks questions.', sure: 0.9, cash: 150 },
];
const QUIET_WEEKS = [
  'Local goose blocks intersection. Goose declines to comment.',
  'City council meets for six hours, names a bench.',
  'Man says he will "just have one Timbit". Investigation ongoing.',
  'Weather: some. More at eleven.',
  'New condo tower announced on site of older condo tower.',
  'Study finds studies expensive.',
];

// Personal events. Each choice can use: cash, wb, hours, food, study (course hours), network (Career points),
// hustle (levels), shiftPay (hours of your wage). chance = odds of "win", otherwise "lose".
// need: 'job' or 'course' limits who can draw it. bad: true is skipped for players who are far behind.
const PERSONAL = [
  { id: 'phone', title: 'Your phone takes a dive', text: 'It landed face down. It always lands face down.', bad: true, choices: [
    { label: 'Fix the screen', cash: -120, text: 'Good as new. You drop it again in the parking lot. It survives.' },
    { label: 'Live with the cracks', wb: -6, text: 'You now read everything through a spiderweb.' } ] },
  { id: 'mlm', title: 'An old friend has "an opportunity"', text: '"Hey hun! Do you like money AND essential oils?"', choices: [
    { label: 'Hear them out', chance: 0.3, win: { cash: 250, text: 'You sold it all to an even older friend. You feel powerful and unclean.' }, lose: { cash: -90, text: 'You own forty lavender candles.' } },
    { label: 'Mute the chat', wb: 3, text: 'Peace. Beautiful, scentless peace.' } ] },
  { id: 'cover', title: 'Your boss texts on your day off', text: '"Hey superstar, any chance you could cover?"', need: 'job', choices: [
    { label: 'Cover the shift', shiftPay: 12, hours: -8, wb: -3, text: 'Time and a half. You are a superstar. It says so in the text.' },
    { label: 'Pretend your phone died', wb: 4, text: 'You type "sorry just saw this!!" on Thursday.' } ] },
  { id: 'wedding', title: 'Destination wedding invite', text: 'Your cousin is getting married "somewhere meaningful". It is an airport hotel.', choices: [
    { label: 'Go and dance badly', cash: -180, hours: -8, wb: 14, text: 'You did the worm. There is video.' },
    { label: 'Send an air fryer', cash: -60, wb: 2, text: 'It is the ninth air fryer they received.' } ] },
  { id: 'roommate', title: 'Someone ate your leftovers', text: 'The container had your name on it. In marker. Twice.', bad: true, choices: [
    { label: 'Call a house meeting', hours: -2, chance: 0.5, win: { cash: 60, wb: 4, text: 'They confess and pay you back. Justice exists.' }, lose: { wb: -5, text: 'It ends in a chore chart. You are on it.' } },
    { label: 'Buy a tiny fridge lock', cash: -30, text: 'You are now the person with a fridge lock.' } ] },
  { id: 'recruiter', title: 'A recruiter slides into your inbox', text: '"Your profile is impressive." You have not updated it since high school.', choices: [
    { label: 'Take the call', hours: -4, chance: 0.6, win: { network: 4, text: 'You learned three names and one secret. +4 Career.' }, lose: { wb: -2, text: 'It was a webinar.' } },
    { label: 'Leave it on read', wb: 2, text: 'Power move.' } ] },
  { id: 'viral', title: 'You went viral', text: 'Your video of a raccoon using a door has two million views.', choices: [
    { label: 'Sell raccoon merch', hours: -6, hustle: 2, text: 'Your side hustle gains 2 levels. The raccoon gets nothing.' },
    { label: 'Log off forever', wb: 8, text: 'You touched grass. It was fine.' } ] },
  { id: 'couch', title: 'Free couch on the curb', text: 'It is velvet. It is suspicious. It is free.', choices: [
    { label: 'Flip it online', hours: -4, chance: 0.7, win: { cash: 180, text: 'Sold to someone who called it "mid-century".' }, lose: { cash: -40, text: 'It had tenants. You paid for the disposal.' } },
    { label: 'Keep it', wb: 6, text: 'You nap on it immediately. No regrets yet.' } ] },
  { id: 'dentist', title: 'A tooth has feelings', text: 'Cold water now comes with a small scream.', bad: true, choices: [
    { label: 'See the dentist', cash: -140, hours: -2, text: 'They ask if you floss. You both know.' },
    { label: 'Chew on the other side', chance: 0.5, win: { text: 'It went away. That is probably how teeth work.' }, lose: { cash: -190, wb: -5, text: 'It did not go away. It brought friends.' } } ] },
  { id: 'deadline', title: 'Assignment due at midnight', text: 'It is 9 p.m. You have a title and a good attitude.', need: 'course', choices: [
    { label: 'Join a study group', hours: -4, study: 9, text: 'One person did the work. Miraculously, it was you.' },
    { label: 'Let the chatbot write it', chance: 0.5, win: { study: 10, text: 'You got a B+. The chatbot is thrilled.' }, lose: { hours: -6, wb: -5, text: 'It cited a book that does not exist. You rewrite it all.' } } ] },
  { id: 'parking', title: 'Parking ticket', text: 'You were parked for four minutes. The officer was hiding in a hedge.', bad: true, choices: [
    { label: 'Just pay it', cash: -75, text: 'Paid online, plus a $3 fee for paying online.' },
    { label: 'Fight it in court', hours: -4, chance: 0.6, win: { wb: 5, text: 'Dismissed! You bowed. Nobody asked you to.' }, lose: { cash: -100, text: 'The hedge testified.' } } ] },
  { id: 'dinner', title: 'Family dinner', text: 'Your mother says you look thin. Your uncle has thoughts about housing.', choices: [
    { label: 'Go, and take leftovers', hours: -5, wb: 9, food: 1, text: 'You leave with a week of food and one unsolicited opinion.' },
    { label: 'Say you are swamped', wb: -2, cash: 40, text: 'She sends $40 and a sad emoji.' } ] },
];

// Weekends: everyone picks at once. n = how many picked this option, other = how many picked the other one.
const WEEKENDS = [
  { id: 'patio', title: 'First warm Saturday', text: 'Every patio in town is open. Every shift needs covering.',
    a: { label: 'Hit the patio', hint: 'Better with company', get: n => n > 1 ? { cash: -40, wb: 14, text: 'Loud, sunny, slightly burnt.' } : { cash: -40, wb: 3, text: 'You had a table for six. Alone.' } },
    b: { label: 'Cover a shift', hint: 'Better if you are the only one', get: n => n > 1 ? { cash: 90, text: 'Overstaffed. You all got sent home early.' } : { cash: 240, text: 'The only one who showed up. Double pay.' } } },
  { id: 'tickets', title: 'Big concert in town', text: 'Tickets sold out in nine seconds, mostly to people like you.',
    a: { label: 'Scalp tickets', hint: 'You split $320 with anyone else who does', get: n => ({ cash: Math.round(320 / n), text: n > 1 ? 'Too many sellers on one corner.' : 'You own the corner.' }) },
    b: { label: 'Go to the show', hint: '$60 and a sore throat', get: () => ({ cash: -60, wb: 11, text: 'They played the one song you know.' }) } },
  { id: 'cottage', title: 'Cottage weekend', text: 'A cottage costs $280, sleeps nine, has one working burner.',
    a: { label: 'Rent the cottage', hint: 'The $280 is split between everyone who goes', get: n => ({ cash: -Math.round(280 / n), wb: 14, text: n > 1 ? 'Someone brought a guitar. You forgive them.' : 'Very quiet. Too quiet. A loon judged you.' }) },
    b: { label: 'Stay in and meal prep', hint: 'A free week of groceries', get: () => ({ food: 1, wb: 3, text: 'Eleven identical containers of rice.' }) } },
  { id: 'garage', title: 'Neighbourhood garage sale', text: 'One person\'s junk is another person\'s junk.',
    a: { label: 'Sell your stuff', hint: '$60, plus $80 for every shopper', get: (n, other) => ({ cash: 60 + 80 * other, text: other ? 'They fought over your blender.' : 'Your only customer was a crow.' }) },
    b: { label: 'Hunt for treasure', hint: 'Shoppers split a $260 find', get: n => ({ cash: Math.round(260 / n), wb: 2, text: 'An actual first edition, under a fondue set.' }) } },
  { id: 'ape', title: 'The group chat found a coin', text: 'It has a dog on it. It pays out only if enough of you believe.',
    a: { label: 'Put in $150', hint: 'Alone you lose it. Together it pays', get: n => n > 2 ? { cash: 250, text: 'It went up! Then you all sold. Friendship.' } : n === 2 ? { cash: 80, text: 'Two believers, one small profit.' } : { cash: -150, text: 'You were the whole market.' } },
    b: { label: 'Mute the chat', hint: 'Quiet, safe', get: () => ({ wb: 6, text: '214 unread messages. You feel nothing.' }) } },
  { id: 'potluck', title: 'Building potluck', text: 'The sign-up sheet says "bring something!!" with two threatening exclamation marks.',
    a: { label: 'Bring a real dish', hint: '$40. Everyone gets +5 for every real dish', get: n => ({ cash: -40, wb: 3 + 5 * n, text: 'People asked for the recipe. You said "oh, it\'s nothing".' }) },
    b: { label: 'Bring napkins', hint: 'Free. You eat what the others bring', get: (n, other) => ({ wb: 5 * other, text: other ? 'You ate like royalty and were thanked for the napkins.' : 'Four kinds of napkins. No food.' }) } },
];
