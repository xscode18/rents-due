// RENT'S DUE: all the numbers and words. Edit this file to change prices, jobs and events.
// Money is in dollars, time is in hours, "wb" means Wellbeing (0-100).

// How long a game lasts. target = base + goal points x per. Money is net worth in dollars.
// half = the last week that counts as the first half of a usual game.
// scale also stretches how much experience, networking and education can count.
// Anything marked big: true below only exists in the long and unlimited games, and endless: true only in unlimited.
const LENGTHS = {
  medium: { name: 'Medium', weeks: 24, half: 9, scale: 1, text: 'About 17 weeks. The usual climb.',
    targets: { money: { base: 11200, per: 15 }, career: { base: 51, per: 0.16 }, education: { base: 54, per: 0.09 }, wellbeing: { base: 26, per: 0.62 } } },
  long: { name: 'Long', weeks: 52, half: 17, scale: 2, text: 'About 33 weeks. Much bigger goals, with twice as many jobs, courses, homes and stocks.',
    targets: { money: { base: 58000, per: 60 }, career: { base: 102, per: 0.32 }, education: { base: 108, per: 0.18 }, wellbeing: { base: 40, per: 0.6 } } },
  unlimited: { name: 'Unlimited', weeks: Infinity, half: 17, scale: 2, text: 'No finish line. Play until you retire. Best life score wins.',
    targets: { money: { base: 58000, per: 60 }, career: { base: 102, per: 0.32 }, education: { base: 108, per: 0.18 }, wellbeing: { base: 40, per: 0.6 } } },
};

const RULES = {
  hoursPerWeek: 60,
  startCash: 500,
  startWellbeing: 45,
  goalPoints: 200,         // points each player splits over the four goals
  goalMin: 20,
  goalMax: 80,
  shiftHours: 8,
  studyHours: 6,
  takeout: 160,            // what a week of delivery costs when you have no groceries
  interest: 0.03,          // card interest per week
  borrowLimit: 600,        // with the basic card
  loan: 300,               // what the basic card lends at a time
  collectionsAt: 2500,     // debt above this gets you phone calls
  weeklyDrain: 8,          // Wellbeing everyone loses each week
  hoursPerCareerPoint: 30, // experience: 1 Career point per this many hours worked
  maxExperience: 20,
  maxNetwork: 10,
  tired: [[15, 15], [30, 5]], // below 15 Wellbeing you lose 15 hours a week, below 30 you lose 5
  benefit: 150,            // paid every 4 weeks to anyone well behind the leader
  weekendEvery: 3,
  keepBack: 500,           // the "buy everything" button leaves you this much cash
};

// x, y = where the place stands on the map. sign = what the building says. lines = what the person there says. "does" is the short description under its name.
const LOCATIONS = {
  hospital: { name: 'Sick Bay Hospital', sign: 'SICK BAY', does: 'Therapy and flu shots', x: 140, y: 150, lines: ['The wait is four hours. Or until you feel better. Whichever is cheaper.', 'Have you tried not being sick?', 'We ran out of lollipops. That is the real emergency.'] },
  housing:  { name: 'Rent-a-Hovel Homes', sign: 'RENT-A-HOVEL', does: 'Move and sign leases', x: 300, y: 230, lines: ['"Cozy" means your knees touch the oven.', 'The ghost is included. Heating is not.', 'Great view! Of a wall. A really great wall.'] },
  campus:   { name: 'Owe U College', sign: 'OWE U', does: 'Courses for better jobs', x: 460, y: 150, lines: ['The textbook is $240. I wrote it. It is mostly pictures of me.', 'There are no silly questions. There are so many silly answers.', 'Free pizza in Room 204. It is a trap. A delicious trap.'] },
  bank:     { name: 'Bank of Nope', sign: 'BANK OF NOPE', does: 'Stocks, crypto, loans', x: 620, y: 230, lines: ['Your money is safe with us. We are hiding it from you.', 'There is a fee for blinking.', 'Would you like a mint? The mint is $4.'] },
  jobs:     { name: 'Jobby Job Centre', sign: 'JOBBY JOBS', does: 'Find a better job', x: 780, y: 150, lines: ['Your CV just says "good at stuff". Bold. I like it.', 'This one needs ten years of experience and a cape.', 'The printer jammed in 2009. We named it Kevin.'] },
  clothes:  { name: 'Sew What Clothing', sign: 'SEW WHAT?', does: 'Clothes for work', x: 940, y: 230, lines: ['That colour says "help". I love it.', 'Trousers make the person. Please wear some.', 'The mirror is honest. We are sorry about the mirror.'] },
  office:   { name: 'Blah Blah Offices', sign: 'BLAH BLAH', does: 'Office jobs', x: 1100, y: 150, lines: ['Let us circle back to the circle.', 'This is a meeting about the meeting about meetings.', 'I put the "fun" in "quarterly funnel review".'] },
  rides:    { name: 'Vroom Bike Shop', sign: 'VROOM BIKES', does: 'Bikes and motorcycles', x: 1260, y: 230, lines: ['It goes zoom. Legally, I can only say "whoosh".', 'The bell is the best part. Ding ding. See?', 'Helmet hair is free with every purchase.'] },
  rec:      { name: 'Huff and Puff Gym', sign: 'HUFF + PUFF', does: 'Workouts, pool, spa', x: 140, y: 470, lines: ['Drop and give me one! Two if you are feeling fancy.', 'The pool is 40% chlorine and 60% toddlers.', 'I do not sweat. I sparkle aggressively.'] },
  cinema:   { name: 'Snoreplex Theater', sign: 'SNOREPLEX', does: 'Movies for Wellbeing', x: 140, y: 310, lines: ['I was in a movie once. I played a lamp. Critics said "bright".', 'The popcorn costs more than your shoes. It is also crunchier.', 'Shh! It is starting. In forty minutes. After the ads.'] },
  home:     { name: 'Home-ish', sign: '', does: 'Rest and gig work', x: 460, y: 470, lines: ['The leak is a water feature. You are welcome.', 'The smoke alarm is not broken. It is singing.', 'I fixed the heat! It is now either zero or lava.'] },
  alley:    { name: 'Looty Alley', sign: 'PSST', does: 'Crime: risk hours for cash', x: 300, y: 550, lines: ['Dave is not here. I am not Dave. Dave says hi.', 'It fell off a truck. I was driving the truck.', 'The cat is the boss. Do not look the boss in the eye.'] },
  shack:    { name: 'Odd Little Shack', sign: '?', does: 'Do not knock', x: 300, y: 390, lines: ['You are early. Or late. Time is mostly soup.', 'The jar likes you. That is not a good thing.', 'No refunds. No returns. No sudden movements.'], endless: true },
  walmart:  { name: 'Wallet-Mart', sign: 'Wallet-Mart', does: 'Groceries and basics', x: 620, y: 550, lines: ['You came for milk. You will leave with a kayak.', 'Aisle nine is lost. Not closed. Lost.', 'Unexpected item in the bagging area. It is you.'] },
  tims:     { name: 'Tim Snortons Café', sign: 'Tim Snortons', does: 'Meals and friends', x: 780, y: 470, lines: ['One coffee with nineteen sugars, coming up.', 'The donut has a hole. So does my schedule.', 'We spell your name wrong on purpose. It is tradition.'] },
  outlet:   { name: 'Whoopsie Discounts', sign: 'WHOOPSIE!', does: 'New discounts weekly', x: 940, y: 550, lines: ['It is not broken. It is pre-broken.', 'The box says fridge. The box has lied before.', 'No refunds. No receipts. No eye contact.'] },
  tech:     { name: 'Watts Up Electronics', sign: 'WATTS UP', does: 'Appliances and tech', x: 1100, y: 470, lines: ['This toaster has wifi. Nobody knows why.', 'Have you tried turning yourself off and on again?', 'The smart fridge knows about the midnight cheese.'] },
  casino:   { name: 'Lose-a-Loonie Casino', sign: 'LOSE-A-LOONIE', does: 'Slots, roulette, cards', x: 1260, y: 550, lines: ['The house always wins. The house just bought a boat.', 'There are no clocks here. It is either Tuesday or May.', 'That machine is about to pay out! It has said so since 1998.'] },
};

// Hours a trip takes, by distance on the map. The last number is for anything further than the last distance.
const TRIPS = [200, 400, 650, 900];
const BUS = [1, 2, 3, 5, 7];
// You own one ride at a time. Trading up gives you half the old one's price back.
const RIDES = {
  bike:       { name: 'City bike', price: 220, hours: [1, 2, 3, 4, 5], blurb: 'The longest trips get shorter. Your calves get longer.' },
  ebike:      { name: 'E-bike', price: 600, hours: [1, 2, 2, 3, 4], blurb: 'Far trips take about half the bus time. You pass cyclists and avoid eye contact.' },
  longrange:  { name: 'Long-range e-bike', price: 950, hours: [1, 1, 2, 2, 3], blurb: 'Across town in 3 h or less. The battery has its own personality.' },
  motorcycle: { name: 'Motorcycle', price: 1400, hours: [1, 1, 1, 1, 1], weekly: 15, blurb: 'Every trip takes 1 h. Gas and insurance cost a little every week.' },
};
const TRADE_IN = 0.5;

// wage = dollars per hour, status = Career points, seats = how many players can hold it at once.
// needs: finished education paths. exp: hours already worked in any of the listed jobs.
// dress: the clothes level you must own to work (0 anything, 1 casual, 2 smart, 3 suit).
// ai: pay drops during the AI wave. tiring: extra Wellbeing cost per shift.
const JOBS = {
  gig:        { name: 'Gig driver', loc: 'home', wage: 15, status: 5, seats: 9, dress: 0 },
  barista:    { name: 'Barista', loc: 'tims', wage: 18, status: 10, seats: 2, dress: 1, entry: true },
  cook:       { name: 'Line cook', loc: 'tims', wage: 20, status: 12, seats: 1, dress: 1, entry: true, tiring: 1 },
  shiftlead:  { name: 'Shift lead', loc: 'tims', wage: 22, status: 26, seats: 2, dress: 1, exp: { of: ['barista', 'cook'], hours: 72 } },
  cafemanager:{ name: 'Café manager', loc: 'tims', wage: 37.5, status: 56, seats: 1, dress: 2, needs: ['management'], exp: { of: ['shiftlead'], hours: 90 } },
  franchise:  { name: 'Franchise owner', loc: 'tims', wage: 79, status: 116, seats: 1, dress: 3, needs: ['mba'], exp: { of: ['cafemanager'], hours: 240 }, big: true },
  retail:     { name: 'Retail associate', loc: 'walmart', wage: 18, status: 10, seats: 2, dress: 1, entry: true },
  supervisor: { name: 'Retail supervisor', loc: 'walmart', wage: 23, status: 26, seats: 2, dress: 1, exp: { of: ['retail', 'barista', 'cook'], hours: 80 } },
  manager:    { name: 'Store manager', loc: 'walmart', wage: 40, status: 56, seats: 1, dress: 2, needs: ['management'], exp: { of: ['supervisor'], hours: 100 } },
  regional:   { name: 'Regional manager', loc: 'walmart', wage: 62, status: 90, seats: 1, dress: 3, exp: { of: ['manager'], hours: 110 }, big: true },
  retailexec: { name: 'Retail executive', loc: 'walmart', wage: 81, status: 118, seats: 1, dress: 3, needs: ['mba'], exp: { of: ['regional'], hours: 110 }, big: true },
  sales:      { name: 'Fashion sales', loc: 'clothes', wage: 20, status: 12, seats: 2, dress: 2, entry: true },
  stylist:    { name: 'Personal stylist', loc: 'clothes', wage: 27, status: 30, seats: 1, dress: 2, exp: { of: ['sales'], hours: 80 } },
  buyer:      { name: 'Fashion buyer', loc: 'clothes', wage: 41, status: 58, seats: 1, dress: 3, needs: ['management'], exp: { of: ['stylist'], hours: 90 } },
  designer:   { name: 'Fashion designer', loc: 'clothes', wage: 57, status: 92, seats: 1, dress: 3, exp: { of: ['buyer'], hours: 110 }, big: true },
  brand:      { name: 'Brand director', loc: 'clothes', wage: 77, status: 120, seats: 1, dress: 3, needs: ['mba'], exp: { of: ['designer'], hours: 110 }, big: true },
  lifeguard:  { name: 'Lifeguard', loc: 'rec', wage: 18, status: 16, seats: 2, dress: 1, needs: ['ticket'] },
  trainer:    { name: 'Personal trainer', loc: 'rec', wage: 27.5, status: 32, seats: 2, dress: 1, exp: { of: ['lifeguard'], hours: 72 }, tiring: 1 },
  director:   { name: 'Gym director', loc: 'rec', wage: 40.5, status: 56, seats: 1, dress: 2, needs: ['management'], exp: { of: ['trainer'], hours: 90 } },
  physio:     { name: 'Physiotherapist', loc: 'rec', wage: 62, status: 92, seats: 2, dress: 1, needs: ['masters'], big: true },
  clubmanager:{ name: 'Sports club manager', loc: 'rec', wage: 66, status: 90, seats: 1, dress: 2, exp: { of: ['director'], hours: 110 }, big: true },
  clubpresident: { name: 'Sports club president', loc: 'rec', wage: 86, status: 118, seats: 1, dress: 3, needs: ['mba'], exp: { of: ['clubmanager'], hours: 110 }, big: true },
  dealer:     { name: 'Card dealer', loc: 'casino', wage: 26, status: 18, seats: 2, dress: 2, needs: ['ticket'], tiring: 1 },
  pitboss:    { name: 'Casino floor boss', loc: 'casino', wage: 47, status: 56, seats: 1, dress: 3, needs: ['management'], exp: { of: ['dealer'], hours: 120 } },
  casinogm:   { name: 'Casino general manager', loc: 'casino', wage: 67, status: 92, seats: 1, dress: 3, exp: { of: ['pitboss'], hours: 110 }, big: true },
  casinoexec: { name: 'Casino executive', loc: 'casino', wage: 85, status: 120, seats: 1, dress: 3, needs: ['mba'], exp: { of: ['casinogm'], hours: 110 }, big: true },
  apprentice: { name: 'Apprentice electrician', loc: 'casino', wage: 19, status: 20, seats: 4, dress: 1, enrolled: 'trades' },
  electrician:{ name: 'Electrician', loc: 'casino', wage: 41.5, status: 48, seats: 2, dress: 1, needs: ['trades'], tiring: 1 },
  masterelec: { name: 'Master electrician', loc: 'casino', wage: 58.5, status: 88, seats: 2, dress: 1, needs: ['masterlicence'], exp: { of: ['electrician'], hours: 120 }, tiring: 1, big: true },
  contractor: { name: 'Electrical contractor', loc: 'casino', wage: 79, status: 116, seats: 1, dress: 2, needs: ['masterlicence', 'management'], exp: { of: ['masterelec'], hours: 150 }, big: true },
  porter:     { name: 'Hospital porter', loc: 'hospital', wage: 20, status: 12, seats: 2, dress: 1, entry: true, tiring: 1 },
  nurse:      { name: 'Practical nurse', loc: 'hospital', wage: 44, status: 44, seats: 2, dress: 1, needs: ['college'], tiring: 1 },
  rn:         { name: 'Registered nurse', loc: 'hospital', wage: 44.5, status: 54, seats: 2, dress: 1, needs: ['university'], tiring: 1 },
  nursepract: { name: 'Nurse practitioner', loc: 'hospital', wage: 78, status: 92, seats: 2, dress: 1, needs: ['masters'], exp: { of: ['nurse', 'rn'], hours: 120 }, tiring: 1, big: true },
  pharmacist: { name: 'Pharmacist', loc: 'hospital', wage: 81, status: 96, seats: 1, dress: 2, needs: ['masters'], big: true },
  doctor:     { name: 'Doctor', loc: 'hospital', wage: 106, status: 118, seats: 2, dress: 2, needs: ['medical'], tiring: 1, big: true },
  surgeon:    { name: 'Surgeon', loc: 'hospital', wage: 122, status: 136, seats: 1, dress: 2, needs: ['medical'], exp: { of: ['doctor'], hours: 160 }, tiring: 2, big: true },
  hospdirector: { name: 'Hospital director', loc: 'hospital', wage: 82, status: 120, seats: 1, dress: 3, needs: ['mba'], exp: { of: ['nurse', 'rn', 'nursepract'], hours: 240 }, big: true },
  teller:     { name: 'Bank teller', loc: 'bank', wage: 27, status: 24, seats: 2, dress: 2, needs: ['certificate'], ai: true },
  advisor:    { name: 'Financial advisor', loc: 'bank', wage: 38.5, status: 56, seats: 1, dress: 3, needs: ['university'] },
  broker:     { name: 'Stockbroker', loc: 'bank', wage: 60, status: 84, seats: 2, dress: 3, needs: ['cpa'], big: true },
  branch:     { name: 'Branch manager', loc: 'bank', wage: 52, status: 90, seats: 1, dress: 3, exp: { of: ['advisor'], hours: 150 }, big: true },
  banker:     { name: 'Investment banker', loc: 'bank', wage: 77, status: 122, seats: 1, dress: 3, needs: ['masters'], exp: { of: ['branch', 'broker'], hours: 180 }, big: true },
  admin:      { name: 'Office admin', loc: 'office', wage: 27.5, status: 24, seats: 2, dress: 2, needs: ['certificate'], remote: true, ai: true },
  bookkeeper: { name: 'Bookkeeper', loc: 'office', wage: 45, status: 44, seats: 2, dress: 2, needs: ['certificate'], exp: { of: ['admin', 'teller'], hours: 64 }, remote: true, ai: true },
  developer:  { name: 'Software developer', loc: 'office', wage: 54, status: 54, seats: 1, dress: 1, needs: ['university'], remote: true, ai: true },
  itmanager:  { name: 'IT manager', loc: 'office', wage: 60, status: 72, seats: 1, dress: 3, needs: ['management'], exp: { of: ['developer'], hours: 120 }, ai: true },
  accountant: { name: 'Accountant', loc: 'office', wage: 52, status: 84, seats: 2, dress: 2, needs: ['cpa'], remote: true, ai: true, big: true },
  controller: { name: 'Financial controller', loc: 'office', wage: 62, status: 102, seats: 1, dress: 3, needs: ['cpa'], exp: { of: ['accountant'], hours: 150 }, big: true },
  cfo:        { name: 'Chief financial officer', loc: 'office', wage: 80, status: 124, seats: 1, dress: 3, needs: ['cpa', 'management'], exp: { of: ['controller'], hours: 180 }, big: true },
  seniordev:  { name: 'Senior developer', loc: 'office', wage: 60, status: 88, seats: 2, dress: 1, needs: ['university'], exp: { of: ['developer'], hours: 160 }, remote: true, ai: true, big: true },
  datascientist: { name: 'Data scientist', loc: 'office', wage: 66, status: 100, seats: 1, dress: 2, needs: ['masters'], remote: true, ai: true, big: true },
  cto:        { name: 'Chief technology officer', loc: 'office', wage: 84, status: 126, seats: 1, dress: 3, needs: ['masters'], exp: { of: ['seniordev', 'itmanager', 'datascientist'], hours: 150 }, big: true },
  teacher:    { name: 'Teacher', loc: 'campus', wage: 39.5, status: 56, seats: 2, dress: 2, needs: ['university'] },
  principal:  { name: 'School principal', loc: 'campus', wage: 61, status: 90, seats: 1, dress: 3, needs: ['masters'], exp: { of: ['teacher'], hours: 150 }, big: true },
  professor:  { name: 'University professor', loc: 'campus', wage: 82, status: 118, seats: 1, dress: 2, needs: ['phd'], big: true },
  dean:       { name: 'Dean', loc: 'campus', wage: 90, status: 130, seats: 1, dress: 3, needs: ['phd'], exp: { of: ['professor', 'principal'], hours: 160 }, big: true },
  leasing:    { name: 'Leasing agent', loc: 'housing', wage: 18, status: 14, seats: 2, dress: 2, entry: true },
  property:   { name: 'Property manager', loc: 'housing', wage: 35.5, status: 50, seats: 1, dress: 2, needs: ['certificate'], exp: { of: ['leasing'], hours: 90 } },
  realestate: { name: 'Real estate developer', loc: 'housing', wage: 74.5, status: 118, seats: 1, dress: 3, needs: ['mba'], exp: { of: ['property'], hours: 320 }, big: true },
};
const APPRENTICE_RAISE = { wage: 4, status: 6 }; // per finished trades level

// after = the course you must finish first. Each path has stages. Pay for a stage, study its hours, then pay for the next one.
const PATHS = {
  ticket:      { name: 'Weekend licence', blurb: 'First aid and card dealing. One very odd weekend. Unlocks lifeguard and card dealer.', loc: 'campus', stages: 1, cost: 100, hours: 12, points: 6 },
  certificate: { name: 'Online certificate', blurb: 'Watch at 1.5x. Unlocks bank teller and office admin, then bookkeeper with experience, and protects your pay when AI comes for the office.', loc: 'campus', online: true, stages: 1, cost: 400, hours: 42, points: 14 },
  college:     { name: 'College diploma', blurb: 'Practical, affordable, extremely fluorescent lighting. Unlocks practical nurse.', loc: 'campus', stages: 2, cost: 300, hours: 42, points: 32 },
  trades:      { name: 'Trades (electrical)', blurb: 'Unlocks apprentice electrician now and electrician at the end. Each level needs 32 h on the job.', loc: 'campus', stages: 4, cost: 180, hours: 24, points: 42, workHours: 32 },
  university:  { name: 'University degree', blurb: 'Four terms, one hoodie. Unlocks teacher, registered nurse, financial advisor and software developer.', loc: 'campus', stages: 4, cost: 380, hours: 36, points: 58 },
  management:  { name: 'Management course', blurb: 'Learn to say "alignment" without laughing. Most boss jobs want this, plus experience.', loc: 'campus', stages: 1, cost: 1000, hours: 42, points: 18 },
  masterlicence: { name: 'Master electrician licence', blurb: 'More wires, more paperwork, more respect. Unlocks master electrician, then electrical contractor if you also have the Management course.', loc: 'campus', stages: 2, cost: 700, hours: 45, points: 30, after: 'trades', big: true },
  cpa:         { name: 'Accounting designation', blurb: 'You will dream in spreadsheets. Unlocks accountant, stockbroker and the finance jobs above them.', loc: 'campus', online: true, stages: 2, cost: 700, hours: 42, points: 28, after: 'certificate', big: true },
  masters:     { name: 'Master\'s degree', blurb: 'Like university, but quieter. Unlocks pharmacist, physiotherapist, data scientist and many top jobs.', loc: 'campus', stages: 3, cost: 900, hours: 36, points: 34, after: 'university', big: true },
  mba:         { name: 'MBA', blurb: 'Mostly networking lunches. Nearly every executive job wants one.', loc: 'campus', stages: 3, cost: 1200, hours: 38, points: 36, after: 'management', big: true },
  medical:     { name: 'Medical school', blurb: 'Five long years. Please do not faint. Unlocks doctor and surgeon.', loc: 'campus', stages: 5, cost: 1400, hours: 38, points: 60, after: 'university', big: true },
  phd:         { name: 'Doctorate', blurb: 'Become the world expert on one very small thing. Unlocks university professor and dean.', loc: 'campus', stages: 3, cost: 900, hours: 42, points: 40, after: 'masters', big: true },
};

const LEASE = { price: 80, hours: 1 };
const HOMES = {
  room:  { name: 'Rented room', rent: 200, wb: 0, blurb: 'Four roommates. Three of them are "between things".' },
  apt:   { name: 'One-bedroom', rent: 320, wb: 8, blurb: 'A door that closes. +8 Wellbeing a week.' },
  condo: { name: 'Nice condo', rent: 480, wb: 14, blurb: 'In-suite laundry. +14 Wellbeing a week.' },
  penthouse: { name: 'Penthouse', rent: 720, wb: 20, blurb: 'Floor-to-ceiling windows, floor-to-ceiling bills. +20 Wellbeing a week.' },
  townhouse: { name: 'Townhouse', rent: 950, wb: 24, blurb: 'Three floors. You will always need the thing on the other one. +24 Wellbeing a week.', big: true },
  house: { name: 'Detached house', rent: 1200, wb: 28, blurb: 'A lawn, and strong opinions about lawns. +28 Wellbeing a week.', big: true },
  lakehouse: { name: 'Lake house', rent: 1550, wb: 32, blurb: 'The lake is right there. So are the mosquitoes. +32 Wellbeing a week.', big: true },
  mansion: { name: 'Mansion', rent: 2100, wb: 38, blurb: 'You have a room for each mood. +38 Wellbeing a week.', big: true },
};

// Without a fridge you can only keep food for one week.
const FOOD = { price: 100, bulkWeeks: 3, bulkPrice: 240, max: 1, fridgeMax: 4, freezerMax: 8, tims: 130 }; // tims = a week of meals from Tim Snortons

// Little things to eat and drink at Tim Snortons. They take no time, but each one works once a week and nobody can eat more than two.
const TREATS = {
  coffee:   { name: 'Extra-large double-double', price: 8, hours: 1, blurb: 'You can hear colours now.' },
  donut:    { name: 'Maple-dip donut', price: 6, wb: 1, blurb: 'Gone before you sit down.' },
  icedcap:  { name: 'Iced Snortcap', price: 11, wb: 2, blurb: 'Brain freeze included at no extra cost.' },
  sandwich: { name: 'Breakfast sandwich', price: 14, wb: 2, blurb: 'Served all day, because mornings are a feeling.' },
  bits:     { name: 'Box of 40 Snortbits', price: 22, wb: 3, blurb: 'For sharing. You do not share.' },
  chili:    { name: 'Chili in a bread bowl', price: 30, wb: 4, blurb: 'The bowl is also food. What a time to be alive.' },
  poutine:  { name: 'Loaded poutine', price: 38, wb: 5, blurb: 'Fries, cheese curds, gravy, silence.' },
};
const TREATS_A_WEEK = 2;
const MEAL_BOX = { weeks: 2, price: 235 }; // two weeks of meals at once, for people with a fridge

// Clothes, worst to best. Better clothes also count for jobs that need less.
// Only the outfit you wear wears out, one week at a time.
const CLOTHES = {
  casual: { name: 'Casual clothes', level: 1, price: 90, weeks: 10, blurb: 'Clean T-shirt, jeans with only the intended holes.' },
  smart:  { name: 'Smart clothes', level: 2, price: 190, weeks: 10, blurb: 'A shirt with a collar. People ask you for directions.' },
  suit:   { name: 'Business suit', level: 3, price: 380, weeks: 12, blurb: 'You look like you own a boat. You do not own a boat.' },
};
const CHEAP_CLOTHES = { price: 45, weeks: 4 }; // the casual clothes at Wallet-Mart
const START_CLOTHES = { casual: 6 };

// shop = who sells it.
const ITEMS = {
  fridge:   { name: 'Fridge', shop: 'tech', price: 260, blurb: 'Keep up to 4 weeks of food, so you can buy in bulk.' },
  freezer:  { name: 'Chest freezer', shop: 'tech', price: 120, needs: 'fridge', blurb: 'Keep up to 8 weeks of food. You will forget the peas.' },
  airfryer: { name: 'Air fryer', shop: 'tech', price: 140, blurb: '+2 Wellbeing every week you have food at home. You will tell everyone.' },
  coffee:   { name: 'Coffee machine', shop: 'tech', price: 260, blurb: '+2 hours every week. Sleep is a suggestion.' },
  washer:   { name: 'Washing machine', shop: 'tech', price: 180, blurb: 'Your clothes last twice as long. Your socks do not.' },
  safe:     { name: 'Home safe', shop: 'tech', price: 200, blurb: 'Burglars get nothing, and muggers get $20 at most.' },
  laptop:   { name: 'Laptop', shop: 'tech', price: 280, blurb: 'Work remote jobs and take the online certificate from home.' },
  mattress: { name: 'Real mattress', shop: 'walmart', price: 280, blurb: 'Resting at home gives +3 more Wellbeing.' },
  robotvac: { name: 'Robot vacuum', shop: 'tech', price: 900, blurb: '+2 hours every week. It is scared of the rug.', big: true },
  desk:     { name: 'Standing desk', shop: 'tech', price: 800, blurb: 'Study sessions take 1 h less. You will still sit.', big: true },
  tv:       { name: 'Giant TV', shop: 'tech', price: 1100, blurb: 'Resting at home gives +4 more Wellbeing.', big: true },
  hottub:   { name: 'Hot tub', shop: 'walmart', price: 2200, blurb: '+4 Wellbeing every week. Delivery was a whole event.', big: true },
};
// Robberies are rare. home = chance each week, street = chance each trip. Never happens to someone who is far behind.
const ROBBERY = { home: 0.07, street: 0.012, share: [0.25, 0.45], homeMax: 500, streetMax: 250, withSafe: 20, minCash: 150 };

// Looty Alley. You wager hours, not money: get caught and you lose them. If you run out, the rest comes off next week.
// Each piece of equipment unlocks a careful job and a risky one. pay = dollars for the smallest wager.
const ALLEY = {
  hours: 3,                                  // what any job takes, caught or not
  wagers: [6, 12, 24],
  times: [1, 1.5, 2.05],                      // how much more the bigger wagers pay
  odds: { careful: 0.8, risky: 0.55 },
  heat: 0.12,                                // each job makes the next one this week riskier
  caughtWb: 3,
  levels: [
    { gear: 'Fake moustache', price: 40, blurb: 'Nobody will ever suspect you. Or take you seriously.', careful: ['Sell "vintage" air', 90], risky: ['Sell a raccoon as a cat', 150] },
    { gear: 'Walkie-talkies', price: 100, blurb: 'You could just text. This is cooler.', careful: ['Swap tags at a garage sale', 115], risky: ['Kidnap a lawn flamingo', 200] },
    { gear: 'Getaway scooter', price: 180, blurb: 'Top speed: brisk.', careful: ['Run a fake parking lot', 150], risky: ['Goose heist at the park', 260] },
    { gear: 'Drone with googly eyes', price: 280, blurb: 'It sees everything. It understands nothing.', careful: ['Haunt a condo showroom', 185], risky: ['Lift the mayor\'s toupee', 320] },
    { gear: 'Unmarked van', price: 400, blurb: 'It says "NOT A HEIST" on the side.', careful: ['Smuggle discount cheese', 225], risky: ['The Great Maple Syrup Heist', 380] },
    { gear: 'Night-vision goggles', price: 700, blurb: 'Everything is green now. Even the cat.', careful: ['Midnight mini-golf hustle', 275], risky: ['Steal a parade float', 460], big: true },
    { gear: 'Fake mayor costume', price: 950, blurb: 'Comes with a sash and unearned confidence.', careful: ['Sell keys to the city', 325], risky: ['Cancel Monday, for a fee', 540], big: true },
    { gear: 'Second-hand submarine', price: 1250, blurb: 'One previous owner. Smells of soup.', careful: ['Smuggle ducks across the lake', 380], risky: ['Borrow the lighthouse', 630], big: true },
    { gear: 'Blimp', price: 1600, blurb: 'Slow, huge and shaped like evidence.', careful: ['Fake weather reports', 435], risky: ['Lift the giant hot dog', 725], big: true },
    { gear: 'Secret lair', price: 2000, blurb: 'Has a big chair. The chair does most of the work.', careful: ['Run the raffle that nobody wins', 500], risky: ['Replace the moon with a cheese', 830], big: true },
  ],
};

// Absurdly expensive things in odd places, only in the unlimited game. shop = where it is hidden. Each has its own power.
const TREASURES = {
  watch:    { name: 'Rolox gold watch', shop: 'hospital', price: 60000, blurb: 'From the lost and found. Nobody asked twice. +6 hours every week.' },
  egg:      { name: 'Warm golden egg', shop: 'shack', price: 77777, blurb: 'Something inside is humming. +12 Wellbeing every week.' },
  tracksuit:{ name: 'Diamond tracksuit', shop: 'rec', price: 120000, blurb: 'Counts as a business suit and never wears out. Very hard to sit down in.' },
  donut:    { name: 'Solid gold donut', shop: 'tims', price: 200000, blurb: 'Lick it once a week. You never need food again.' },
  building: { name: 'College building with your name on it', shop: 'campus', price: 350000, blurb: '+40 Career, for good. The roof leaks, but it is your roof.' },
  raccoon:  { name: 'Trained raccoon', shop: 'alley', price: 500000, blurb: 'Tiny gloves, huge talent. Your alley jobs never fail.' },
  jet:      { name: 'Private jet', shop: 'rides', price: 1500000, blurb: 'Every trip takes no time at all. Parking is somebody else\'s problem.' },
  jar:      { name: 'The Jar', shop: 'shack', price: 4000000, blurb: 'Do not open it. Every week there is $60,000 next to it. Nobody knows why.' },
  moon:     { name: 'The Moon (deed)', shop: 'shack', price: 25000000, blurb: 'It is yours now. You never pay rent again, and people look up to you.' },
};
// The life score on the retirement certificate: 1000 points in all. full = what earns every point.
const LIFE = {
  money:     { name: 'Money', points: 400, from: 1000, full: 100000000 }, // every ten times richer is worth the same again
  career:    { name: 'Career', points: 200, full: 150 },
  education: { name: 'Education', points: 150, full: 130 },
  wellbeing: { name: 'Wellbeing', points: 100, full: 100 },
  treasures: { name: 'Treasures', points: 150 },
};
const LIFE_RANKS = [ // best first
  [900, 'S', 'Supreme Grown-Up', 'Schools will be named after you. Bad ones, but still.'],
  [750, 'A', 'Certified Big Deal', 'People lower their voices when you buy a sandwich.'],
  [600, 'B', 'Properly Grown Up', 'Owns a drawer just for batteries.'],
  [450, 'C', 'Functioning Adult', 'Replies to most emails. Fears the rest.'],
  [300, 'D', 'Adult-ish', 'Has a plan. The plan is a nap.'],
  [150, 'E', 'Adult in Training', 'Still calls home to ask about laundry.'],
  [0, 'F', 'Large Child', 'Rent was a surprise every single week.'],
];
const TREASURE = { watchHours: 6, eggWb: 12, buildingCareer: 40, jarCash: 60000 };

// The Whoopsie Outlet gets a few random things from the other shops every week. One of each: first come, first served.
const DEALS = { count: [1, 3], off: [0.10, 0.15] };
const COFFEE_HOURS = 2;
const ROBOT_HOURS = 2;
const HOTTUB_WB = 4;
const TV_REST = 4;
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
  spa:       { name: 'Spa pass', price: 65, blurb: '+4 Wellbeing every week without lifting a finger.' },
  assistant: { name: 'AI assistant', price: 55, blurb: 'Study sessions take 1 h less. It says "great question" a lot.' },
};

// Wellbeing activities. gains = Wellbeing for the 1st, 2nd, 3rd time in one week.
const FUN = {
  rest:       { loc: 'home', name: 'Rest and do nothing', hours: 4, cost: 0, gains: [6, 4, 2] },
  hangout:    { loc: 'tims', name: 'Hang out with a double-double', hours: 3, cost: 15, gains: [6, 3, 1] },
  workout:    { loc: 'rec', name: 'Work out', hours: 3, cost: 15, gains: [7, 4, 2] },
  pickleball: { loc: 'rec', name: 'Pickleball league', hours: 5, cost: 25, gains: [12] },
  swim:       { loc: 'rec', name: 'Swim laps', hours: 2, cost: 10, gains: [5, 3, 1] },
  yoga:       { loc: 'rec', name: 'Yoga class', hours: 2, cost: 25, gains: [7, 3] },
  sauna:      { loc: 'rec', group: 'Sit back and relax', name: 'Sauna and steam room', hours: 2, cost: 45, gains: [8, 5] },
  massage:    { loc: 'rec', group: 'Sit back and relax', name: 'Massage', hours: 1, cost: 90, gains: [11] },
  matinee:     { loc: 'cinema', film: true, name: 'Matinee', hours: 3, cost: 12, gains: [7, 3] },
  blockbuster: { loc: 'cinema', film: true, name: 'Evening blockbuster', hours: 3, cost: 28, gains: [9, 4] },
  recliner:    { loc: 'cinema', film: true, name: 'VIP recliner screening', hours: 3, cost: 70, gains: [13] },
  marathon:    { loc: 'cinema', film: true, name: 'Movie marathon', hours: 6, cost: 40, gains: [16], films: 3 },
  therapy:    { loc: 'hospital', name: 'See a therapist', hours: 2, cost: 120, gains: [12] },
};

// What is on at the movie theater. Each screen shows a different one, and they change every week.
const FILMS = ['Fast and Slightly Late 12', 'The Lord of the Onion Rings', 'Titanic 2: It Floats', 'Jurassic Parking', 'Mission: Improbable', 'Finding Rent', 'The Good, the Bad and the Invoice', 'Harry Plumber and the Leaky Pipe', 'Frozen Pizza', 'Star Wards: A New Nurse', 'Gone With the Wifi', 'The Silence of the Landlords', 'Raiders of the Lost Remote', 'Some Like It Lukewarm', 'Beauty and the Beets', 'Back to the Futon'];

const SPA_WB = 4;

const HUSTLE = { hours: 6, perLevel: 20, max: 6 };

// Things you can invest in at the Bank of Nope, from pocket money to big money. price = one share in week 1.
// Each week the price moves by drift, give or take up to swing. jump = the chance of a surprise on top, up or down.
// Expensive shares grow a little faster or more calmly, which is the reward for saving up.
const STOCKS = {
  klondike: { name: 'Klondike Mining', tag: 'KLON', colour: '#8A5A2B', price: 3, drift: 0.008, swing: 0.3, jump: 0.2, risk: 'Very high risk', blurb: 'They have not found gold. They have found a boot.', big: true },
  goose:    { name: 'Goose Air', tag: 'GOOS', colour: '#0F7F83', price: 12, drift: 0.014, swing: 0.17, jump: 0.14, risk: 'High risk', blurb: 'An airline. Hisses at customers.' },
  moose:    { name: 'Moose Motors', tag: 'MOOS', colour: '#7A4A3A', price: 28, drift: 0.017, swing: 0.12, jump: 0.1, risk: 'Medium risk', blurb: 'Trucks with antlers. They are optional.', big: true },
  index:    { name: 'Index fund', tag: 'INDX', colour: '#2776BD', price: 50, drift: 0.02, swing: 0.06, jump: 0, risk: 'Low risk', blurb: 'A bit of everything. Slow and boring.' },
  syrup:    { name: 'Big Maple', tag: 'MAPL', colour: '#B4551F', price: 95, drift: 0.02, swing: 0.07, jump: 0.06, risk: 'Low risk', blurb: 'Sticky, but steady.' },
  condo:    { name: 'CondoCorp', tag: 'COND', colour: '#5B6C8F', price: 180, drift: 0.022, swing: 0.11, jump: 0.1, risk: 'Medium risk', blurb: 'Builds towers on top of other towers.' },
  rail:     { name: 'Northern Rail', tag: 'RAIL', colour: '#3E6B4F', price: 320, drift: 0.024, swing: 0.06, jump: 0.04, risk: 'Low risk', blurb: 'Always late, always profitable.', big: true },
  beaver:   { name: 'BeaverTech AI', tag: 'BEAV', colour: '#8450BF', price: 550, drift: 0.027, swing: 0.18, jump: 0.16, risk: 'High risk', blurb: 'Nobody knows what it does. Very exciting.' },
  quantum:  { name: 'Quantum Labs', tag: 'QNTM', colour: '#A13B78', price: 1100, drift: 0.029, swing: 0.2, jump: 0.16, risk: 'High risk', blurb: 'Both up and down until you look.', big: true },
  crypto:   { name: 'Bitloonie', tag: 'COIN', colour: '#9A6200', price: 120, drift: 0.022, swing: 0.24, jump: 0.16, risk: 'Very high risk', blurb: 'The famous one. Your cousin has a poster of it.', coin: true },
  stable:   { name: 'StableBuck', tag: 'STBL', colour: '#4C7A57', price: 10, drift: 0.012, swing: 0.015, jump: 0, risk: 'Low risk', blurb: 'Designed to do nothing. Does it beautifully.', coin: true, calm: true },
  pancake:  { name: 'PancakeCoin', tag: 'PNCK', colour: '#A8621B', price: 2, drift: 0.018, swing: 0.34, jump: 0.24, risk: 'Very high risk', blurb: 'Flat most days. Then somebody flips it.', coin: true },
  ether:    { name: 'Etherealm', tag: 'ETHR', colour: '#5A5FA8', price: 640, drift: 0.027, swing: 0.18, jump: 0.14, risk: 'High risk', blurb: 'Runs the apps that explain what it is.', coin: true, big: true },
  moonmoose: { name: 'MoonMoose', tag: 'MNMS', colour: '#A03A5E', price: 5, drift: 0.02, swing: 0.4, jump: 0.28, risk: 'Extreme risk', blurb: 'The logo is a rocket with antlers. That is the whole plan.', coin: true, big: true },
  vault:    { name: 'Royal Vault Group', tag: 'RYVG', colour: '#33416E', price: 3200, drift: 0.028, swing: 0.06, jump: 0.04, risk: 'Low risk', blurb: 'Old money. It smells of leather.', big: true },
  titan:    { name: 'Titan Robotics', tag: 'TITN', colour: '#B8321F', price: 6500, drift: 0.034, swing: 0.13, jump: 0.1, risk: 'Medium risk', blurb: 'The robots are friendly. They asked us to say that.', big: true },
};
const JUMP = [0.12, 0.28];
const CROWD = 0.08; // any coin but the calm one jumps this much if two or more players buy it in the same week, and drops if they sell
// Stock tips about next week's prices. Players are never told these numbers: they have to judge the tip.
// Sensible news is right 75% of the time, silly gossip only 25%.
const GOSSIP = {
  smart: 0.75,
  silly: 0.25,
  move: [0.1, 0.22],       // how far the price goes when the tip is right
  flop: [0.05, 0.14],      // how far it goes the other way when sensible news turns out wrong. Wrong gossip does nothing.
  up: ['Your barber dreamed about {x}. It was a good dream.', 'A pigeon landed on a {x} poster. Everyone says that is lucky.', 'The group chat thinks {x} "has nice vibes".', 'Your aunt likes the colour of the {x} logo.', 'A fortune cookie said "buy {x}". It was a very specific cookie.', 'A man on the bus whispered "{x}" and winked.'],
  down: ['Your barber dreamed about {x}. He woke up screaming.', 'A goose hissed at a {x} sign. People are worried.', 'The group chat thinks {x} "feels off".', 'Your aunt says Mercury is bad for {x}.', 'Someone spilled soup on a {x} brochure. A clear omen.', 'A toddler pointed at {x} and cried.'],
};
// Sensible news for each stock: the kind of thing that really moves a price.
const NEWS = {
  klondike: { up: ['Klondike Mining reports a rich gold find in its new tunnel.', 'Gold prices hit a record high, good news for Klondike Mining.'], down: ['Klondike Mining halts work after its permit is refused.', 'Klondike Mining is running out of cash, its accounts show.'] },
  goose:    { up: ['Fuel prices fall sharply, a big saving for Goose Air.', 'Goose Air reports its busiest holiday season ever.'], down: ['Goose Air pilots vote to strike.', 'Safety inspectors ground half the Goose Air fleet.'] },
  moose:    { up: ['Moose Motors wins a contract to supply every city truck.', 'Moose Motors sales are up by a third this quarter.'], down: ['Moose Motors recalls 40,000 trucks over faulty brakes.', 'Steel prices jump, squeezing profits at Moose Motors.'] },
  syrup:    { up: ['Big Maple signs a deal with a huge pancake chain.', 'A record sap harvest lifts profits at Big Maple.'], down: ['A warm winter ruins the sap harvest at Big Maple.', 'Big Maple loses its largest supermarket customer.'] },
  condo:    { up: ['Interest rates are cut, and CondoCorp sales are picking up.', 'The city approves four new CondoCorp towers.'], down: ['Interest rates rise, and CondoCorp buyers are backing out.', 'CondoCorp is sued over leaking balconies.'] },
  rail:     { up: ['Northern Rail wins a ten-year freight contract.', 'Northern Rail raises its dividend after strong profits.'], down: ['Floods close the main Northern Rail line for weeks.', 'Northern Rail is fined for running late. Again.'] },
  beaver:   { up: ['BeaverTech AI signs a deal with a giant phone maker.', 'BeaverTech AI doubles its profit and beats every forecast.'], down: ['Regulators open an investigation into BeaverTech AI.', 'The chief engineer of BeaverTech AI quits for a rival.'] },
  quantum:  { up: ['Quantum Labs is granted a key patent.', 'The government awards Quantum Labs a large research grant.'], down: ['Quantum Labs delays its first product by a year.', 'A flagship test at Quantum Labs fails.'] },
  pancake:  { up: ['A breakfast chain starts accepting PancakeCoin.', 'A famous streamer shows off a huge pile of PancakeCoin.'], down: ['The founder of PancakeCoin has moved without telling anyone.', 'A PancakeCoin update deletes the wrong button.'] },
  ether:    { up: ['Etherealm finishes a big upgrade without breaking anything.', 'Large banks start building on Etherealm.'], down: ['Etherealm fees triple overnight.', 'A bug freezes thousands of Etherealm accounts.'] },
  moonmoose: { up: ['MoonMoose is trending in eleven countries.', 'A billionaire posts a single moose emoji. MoonMoose fans go wild.'], down: ['Half of all MoonMoose is sold by one person named Kevin.', 'The MoonMoose rocket turns out to be clip art.'] },
  crypto:   { up: ['A major bank starts accepting Bitloonie.', 'Regulators approve the first Bitloonie fund.'], down: ['A big Bitloonie exchange is hacked.', 'Several countries plan to ban Bitloonie payments.'] },
  vault:    { up: ['Royal Vault Group reports record profits from its funds.', 'Royal Vault Group buys back a tenth of its own shares.'], down: ['Royal Vault Group warns of heavy losses on bad loans.', 'Large clients are leaving Royal Vault Group, filings show.'] },
  titan:    { up: ['Titan Robotics lands its largest factory order ever.', 'Titan Robotics cuts the cost of its robots in half.'], down: ['Titan Robotics recalls a robot that will not stop hugging.', 'A chip shortage halts production at Titan Robotics.'] },
};

// How strong each perk is. If you change one, change its perkText below to match.
const PERKS = {
  walmartPrice: 0.55,      // Penny pays this share of Wallet-Mart prices
  voltPrice: 0.75,         // and this share at Watts Up
  studySessions: 2,        // how many study sessions a week are 1 h shorter for Paige and Ivy
  tuition: 0.6,            // and the share of the fee they pay for basic courses
  extraCash: { bill: 750, penny: 300 }, // added to starting cash
  shortcut: 3,             // Joy saves 1 h on trips at least this long
  calmWb: 4,               // Wellbeing Kam and Sunny keep each week
  freeShifts: 1,           // Manny's shifts each week that cost no Wellbeing
  hustlePay: 1.6,          // Chad's side hustle pay
};

// perk is what the rules check. perkText is what players read.
const CHARACTERS = {
  penny: { name: 'Penny Pinchalot', perk: 'groceries', perkText: '45% off at Wallet-Mart, 25% off at Watts Up, and starts with $300 more', bio: 'Once haggled with a parking meter. Won.' },
  bill:  { name: 'Bill Von Broke', perk: 'credit', perkText: 'Starts with $750 more and pays half the card interest', bio: 'Hums the bank\'s hold music. In harmony.' },
  paige: { name: 'Paige McBookface', perk: 'study', perkText: 'The first 2 study sessions each week take 1 h less, and basic courses are 40% off', bio: 'Cried at the end of the terms and conditions.' },
  manny: { name: 'Manny Yawnington', perk: 'overtime', perkText: 'Overtime never costs extra Wellbeing, and the first shift each week costs 1 less', bio: 'Has not seen a Saturday since March.' },
  joy:   { name: 'Joy Vroomsworth', perk: 'travel', perkText: 'Trips of 3 h or more take 1 h less', bio: 'Knows a shortcut. It is through your garden.' },
  kam:   { name: 'Kam Omile', perk: 'calm', perkText: 'Loses 4 less Wellbeing a week', bio: 'Tried to meditate a bill away. Still trying.' },
  chad:  { name: 'Chad McGrindset', perk: 'hustle', perkText: 'Side hustles pay 60% more', bio: 'Wakes up at 4 a.m. to tell people about it.', rival: true, goals: { money: 60, career: 40, education: 40, wellbeing: 60 } },
  ivy:   { name: 'Ivy Smartypants', perk: 'study', perkText: 'The first 2 study sessions each week take 1 h less, and basic courses are 40% off', bio: 'Raises a hand before speaking. At parties.', rival: true, goals: { money: 40, career: 60, education: 60, wellbeing: 40 } },
  sunny: { name: 'Sunny Sideup', perk: 'calm', perkText: 'Loses 4 less Wellbeing a week', bio: 'No plan. No stress. No idea where the shoes went.', rival: true, goals: { money: 65, career: 45, education: 40, wellbeing: 50 } },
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
  { id: 'rentHike', title: 'Rents jump 10%', rumour: 'Landlords are "reviewing the market". Signing a lease at Rent-a-Hovel would help.', text: 'Landlords cite "vibes". Anyone who locked in a lease is smug and protected.', sure: 0.85, rent: 1.1 },
  { id: 'groceries', title: 'Groceries up 40%', rumour: 'Grocery prices look ready to climb. Stock up at Wallet-Mart.', text: 'Cauliflower is now a financial asset. Lasts 3 weeks.', sure: 0.85, weeks: 3 },
  { id: 'aiWave', title: 'AI comes for the office', rumour: 'Office bosses have discovered chatbots. The online certificate protects your pay.', text: 'Office pay drops 25% for 4 weeks. Anyone with the online certificate now "manages the AI" and keeps full pay.', sure: 0.85, weeks: 4 },
  { id: 'minWage', title: 'Minimum wage goes up', rumour: 'Politicians are being nice to baristas. An election may be near.', text: 'All entry-level jobs pay $2 more per hour, for good.', sure: 0.9, entryWage: 2 },
  { id: 'crash', title: 'Markets drop 15%', rumour: 'Analysts are "cautiously screaming". Every stock could dip.', text: 'Every stock and fund falls 15%. An expert on TV says this was obvious.', sure: 0.7, market: 0.85 },
  { id: 'moon', title: 'Crypto jumps 40%', rumour: 'Your cousin says crypto is about to go "parabolic".', text: 'Your cousin was right. This will be unbearable.', sure: 0.55, crypto: 1.4, dud: { title: 'Crypto drops 25%', text: 'Your cousin has stopped replying.', crypto: 0.75 } },
  { id: 'strike', title: 'Transit strike', rumour: 'Bus drivers are drafting signs. Any kind of bike looks smart.', text: 'Every trip takes 1 h longer this week, unless you have your own ride.', sure: 0.85, weeks: 1 },
  { id: 'tuition', title: 'Tuition sale', rumour: 'The college may cut fees to fill empty seats.', text: 'All courses are 30% off for 2 weeks. Dignity sold separately.', sure: 0.85, weeks: 2 },
  { id: 'surge', title: 'Gig surge', rumour: 'A big festival is coming. Drivers could clean up.', text: 'Gig driving pays 60% more for 2 weeks. Bring air freshener.', sure: 0.85, weeks: 2 },
  { id: 'flu', title: 'Flu season', rumour: 'Everyone at the gym is coughing. Flu shots are free at the hospital.', text: 'Everyone without a flu shot loses 10 Wellbeing and sounds like a seal.', sure: 0.85, flu: 10 },
  { id: 'rates', title: 'Card interest climbs', rumour: 'The central bank is frowning. Pay down your card.', text: 'Card interest is 5% a week for 4 weeks. The bank sends its thoughts.', sure: 0.85, weeks: 4 },
  { id: 'refund', title: 'Surprise tax refund', rumour: 'The tax office found a box labelled "oops".', text: 'Everyone gets $150. Nobody asks questions.', sure: 0.9, cash: 150 },
];
const QUIET_WEEKS = [
  'Local goose blocks intersection. Goose declines to comment.',
  'City council meets for six hours, names a bench.',
  'Man says he will "just have one Snortbit". Investigation ongoing.',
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
    { label: 'Take the call', hours: -4, chance: 0.6, win: { network: 4, text: 'You learned three names and one secret.' }, lose: { wb: -2, text: 'It was a webinar.' } },
    { label: 'Leave it on read', wb: 2, text: 'Power move.' } ] },
  { id: 'viral', title: 'You went viral', text: 'Your video of a raccoon using a door has two million views.', choices: [
    { label: 'Sell raccoon merch', hours: -6, hustle: 2, text: 'Your side hustle takes off. The raccoon gets nothing.' },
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
    a: { label: 'Hit the patio', hint: '$40. Better with company', get: n => n > 1 ? { cash: -40, wb: 14, text: 'Loud, sunny, slightly burnt.' } : { cash: -40, wb: 3, text: 'You had a table for six. Alone.' } },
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

// ---------- POP-UPS: offers that get better over time, dares, the lottery, taxes and more ----------

// At most one surprise pop-up per turn. chance = how often one turns up, offers = the share that are offers instead of personal events,
// again = weeks before the same kind of offer comes back.
const POPUPS = { chance: 0.8, offers: 0.55, again: 4 };
const OFFER_PACE = { medium: 1, long: 1.7, unlimited: 1.7 }; // better offers turn up later in longer games

// Each kind has levels, worst to best. Players are always offered the best one that is out, and it replaces their old one.
// from = the first week it can turn up in a medium game. price = dollars a week, added to the bills. once = paid a single time.
// who = whose picture is on the pop-up. gives = what the player gets, in plain words.
const OFFERS = {
  // Sold at the bank instead of turning up. back = the share of a drop you get back, cap = the most it pays in a week.
  news: { shop: 'bank', tiers: [
    { name: 'The Daily Fail', price: 6, back: 0.15, cap: 60, pitch: 'Mostly horoscopes. One of them was about bonds.' },
    { name: 'The New Yolk Times', price: 15, back: 0.25, cap: 200, pitch: 'All the news that is fit to scramble.' },
    { name: 'The Financial Crimes', price: 35, back: 0.4, cap: 600, pitch: 'It names names. Most of them are advertisers.' },
    { name: 'The Wall Street Gerbil', price: 80, back: 0.55, cap: 2000, pitch: 'Small, nervous, and always running from something.' },
    { name: 'Gloomberg', price: 250, back: 0.6, cap: 8000, pitch: 'Every headline is just the word "yikes".', big: true },
    { name: 'Forbidden', price: 2000, back: 0.65, cap: 50000, pitch: 'A list of the richest people, and which of them bit the reporter.', big: true },
  ] },
  // limit = how much you can borrow, loan = how much at a time, interest = per week. Both amounts double in longer games.
  card: { who: 'bankcaller', yes: 'Upgrade', no: 'Hang up', done: 'It arrives in a very small box with a very long contract. You can borrow more at the bank now.', tiers: [
    { name: 'Silver card', from: 3, price: 4, limit: 1500, loan: 500, interest: 0.028, title: 'The bank is calling', pitch: '"Great news! You were chosen by a computer that chooses everyone."', gives: 'Borrow up to {limit} at the bank, with a little less interest.' },
    { name: 'Gold card', from: 7, price: 14, limit: 3000, loan: 1000, interest: 0.026, title: 'You qualify for Gold', pitch: '"It is the same card, but heavier. People notice heavier."', gives: 'Borrow up to {limit} at the bank, with less interest.' },
    { name: 'Black card', from: 12, price: 40, limit: 6000, loan: 2000, interest: 0.024, wb: 2, title: 'We do not speak of this card', pitch: '"There is no form to fill in. There is only a nod."', gives: 'Borrow up to {limit} at the lowest interest, and +2 Wellbeing a week from pure smugness.' },
  ] },
  // price = food for a week. guard = robbers stay away.
  pet: { yes: 'Keep it', no: 'Not today', food: true, done: 'It lives with you now. There was no vote.', tiers: [
    { name: 'Goldfish', who: 'goldfish', from: 2, price: 5, wb: 1, title: 'You won a goldfish', pitch: 'You did not enter a contest. It looks at you with total trust.', gives: '+1 Wellbeing a week.' },
    { name: 'Cat', who: 'cat', from: 5, price: 15, wb: 3, title: 'A cat followed you home', pitch: 'It sat on your paperwork and closed its eyes. That was the interview. You passed.', gives: '+3 Wellbeing a week.' },
    { name: 'Dog', who: 'dog', from: 9, price: 30, wb: 5, title: 'A dog followed you home', pitch: 'It has already forgiven you for everything you will ever do.', gives: '+5 Wellbeing a week.' },
    { name: 'Guard goose', who: 'goose', from: 13, price: 45, wb: 5, guard: true, title: 'There is a goose in your hallway', pitch: 'It does not want food. It wants a purpose.', gives: '+5 Wellbeing a week, and robbers stay far away from you.' },
  ] },
  // stolen, bills = the share of robberies and surprise bills that gets paid back.
  insurance: { who: 'insurer', yes: 'Sign here', no: 'Close the door', done: 'You are covered. He seems disappointed that nothing is on fire.', tiers: [
    { name: 'Basic cover', from: 3, price: 8, stolen: 0.5, bills: 0, title: 'Have you thought about disaster?', pitch: '"I have. All day. I made a chart."', gives: 'Pays back half of anything stolen from you.' },
    { name: 'Plus cover', from: 7, price: 18, stolen: 1, bills: 0.5, title: 'What if a piano falls on you?', pitch: '"What if two do? Nobody ever plans for the second piano."', gives: 'Pays back everything stolen from you, and half of surprise bills.' },
    { name: 'Total cover', from: 11, price: 32, stolen: 1, bills: 1, title: 'Cover for everything', pitch: '"Meteors. Moose. Marriage. You simply never know."', gives: 'Pays back everything stolen from you, and every surprise bill.' },
  ] },
};
// Asking for a raise costs hours. A yes means working another workFirst hours before the next one, a no only means waiting for next week. works = how often they say yes (players are never told).
// early is for the first half of a game and late for the second half, when raises are bigger. most = no more raises in one job after this many dollars an hour.
const RAISE = {
  works: 0.65, workFirst: 60, most: 6,
  early: { pay: 2, hours: 3 }, late: { pay: 3, hours: 4 },
  no: ['"Not this quarter." You got a branded mug.', '"We are a family." Families, it turns out, are unpaid.', '"Great question." It was not answered.', '"Let us revisit this." They have already left the room.'],
};
// Things to race for. The first player to get there wins the prize, and everyone who gets there later gets LATE_PRIZE.
// need and prize = [medium game, longer games]. what = which number counts, see AWARD_COUNTS in awards.js. {n} is the number needed. For homes the number is their place in HOMES, and {home} is its name. weekEnd = only checked once everybody has paid their bills.
const LATE_PRIZE = { wb: 2 };
const AWARDS = {
  nestegg:  { name: 'Nest egg', text: 'Be worth {n}', what: 'worth', money: true, need: [3000, 15000], prize: [{ cash: 200 }, { cash: 1000 }] },
  serious:  { name: 'Serious money', text: 'Be worth {n}', what: 'worth', money: true, need: [8000, 40000], prize: [{ cash: 400 }, { cash: 2500 }] },
  million:  { name: 'Millionaire', text: 'Be worth {n}', what: 'worth', money: true, need: [0, 1000000], prize: [{}, { cash: 50000 }], endless: true },
  trader:   { name: 'Sharp trader', text: 'Make {n} in total from selling stocks and crypto', what: 'profit', money: true, need: [500, 5000], prize: [{ cash: 150 }, { cash: 1000 }] },
  ladder:   { name: 'On the ladder', text: 'Reach {n} Career', what: 'career', need: [30, 60], prize: [{ cash: 100 }, { cash: 500 }] },
  bigjob:   { name: 'Big deal', text: 'Reach {n} Career', what: 'career', need: [50, 100], prize: [{ cash: 250 }, { cash: 1500 }] },
  raises:   { name: 'Worth every penny', text: 'Get {n} raises', what: 'raises', need: [2, 4], prize: [{ wb: 6 }, { wb: 8 }] },
  worker:   { name: 'Workhorse', text: 'Work {n} hours', what: 'worked', need: [250, 600], prize: [{ cash: 150 }, { cash: 700 }] },
  graduate: { name: 'Cap and gown', text: 'Finish {n} courses', what: 'courses', need: [2, 4], prize: [{ cash: 200 }, { cash: 800 }] },
  bookworm: { name: 'Bookworm', text: 'Study for {n} hours', what: 'studied', need: [100, 250], prize: [{ wb: 6 }, { wb: 8 }] },
  happy:    { name: 'Living the dream', text: 'End a week with {n} Wellbeing', what: 'wellbeing', weekEnd: true, need: [75, 90], prize: [{ cash: 150 }, { cash: 500 }] },
  films:    { name: 'Film buff', text: 'See {n} movies at the theater', what: 'movies', need: [5, 12], prize: [{ wb: 8 }, { wb: 10 }] },
  comforts: { name: 'Home comforts', text: 'Own {n} things for your home', what: 'things', need: [4, 8], prize: [{ cash: 150 }, { cash: 600 }] },
  movingup: { name: 'Moving up', text: 'Live in a {home} or somewhere better', what: 'home', need: [3, 6], prize: [{ wb: 6 }, { wb: 8 }] },
  explorer: { name: 'Seen it all', text: 'Visit all {n} places in town', what: 'places', need: [17, 17], prize: [{ cash: 150 }, { cash: 250 }] },
  collector:{ name: 'Collector', text: 'Own {n} absurd treasures', what: 'treasures', need: [0, 3], prize: [{}, { cash: 25000 }], endless: true },
};

const NO_THANKS = ['They nod, as if this was the plan all along.', 'You close the door. The door was already closed.', 'They say they will be back. They always say that.', 'You walk away feeling taller.', 'They look at your shoes and say nothing.'];

// The jackpot grows every week nobody wins: by grow, plus half of what was spent on tickets.
const LOTTERY = {
  price: 10, most: 5, chance: 0.008, biggest: 5000000,
  start: { medium: 400, long: 1200, unlimited: 1200 },
  grow: { medium: [90, 220], long: [300, 700], unlimited: [400, 1100] },
};

// Every few weeks the tax office wants a share of what you earned. Being "creative" is cheaper, unless they check.
const TAX = { every: 8, rate: 0.1, bluff: 0.35, works: 0.6, fine: 1.8, wb: 6 };

// Your cousin asks for more each time he pays you back. honest = how often he does.
const COUSIN = { ask: [100, 250, 600, 1500, 4000, 10000, 25000, 60000], weeks: 3, back: 2, honest: 0.55 };

// Mystery boxes. what = [kind, how likely compared to the others].
const BOXES = [{ from: 2, price: 60 }, { from: 7, price: 140 }, { from: 12, price: 320 }, { from: 18, price: 1200, big: true }];
const BOX_PRIZES = { junk: 48, cash: 19, item: 19, suit: 6, food: 5, jackpot: 3 };
const JUNK = ['Forty-one left gloves.', 'One enormous spoon.', 'A smaller box. It is also empty.', 'Sand. Just sand.', 'A signed photo of the man who sold you the box.', 'Eleven kilos of old glitter. You will find it forever.', 'A map to this exact box.'];

// Dares between players. The growth over a few full weeks is what counts, so a rich player has no head start.
const DARE = { weeks: 3, share: 0.25, least: 20, most: 400, chicken: 2 };
const DARES = {
  worth:   { brag: 'My fortune will grow more than yours', unit: 'fortune', money: true },
  earned:  { brag: 'I will earn more at work than you', unit: 'pay', money: true },
  studied: { brag: 'I will study more hours than you', unit: 'hours of study' },
  fun:     { brag: 'I will have more fun than you', unit: 'hours of fun' },
};

// Prices in every shop, rents and wages move a little each week. Now and then a wave of inflation or deflation rolls through.
// weeks = how long it lasts, rate = the change per week, shares = what it adds to every stock each week.
const ECONOMY = {
  steady:    { weeks: [3, 5], rate: [-0.002, 0.007], shares: 0 },
  inflation: { weeks: [3, 5], rate: [0.02, 0.04], shares: 0.008, title: 'Inflation', hint: 'Shops are printing new price tags. In pencil.', text: 'Your cash buys less every week. Buy what you need early, or invest.' },
  deflation: { weeks: [3, 4], rate: [-0.035, -0.015], shares: -0.012, title: 'Deflation', hint: 'Shops are adding the word "please" to their sale signs.', text: 'Shops get cheaper every week, but pay and shares sink too. Waiting pays off.' },
};
const PRICE_LEVEL = { low: 0.75, high: 1.6, wagesFollow: 0.25 }; // wages close a quarter of the gap to prices each week

// The front page makes fun of what players did last week. weight = how newsworthy it is.
// {p} = the player, {n} = an amount, {x} = a thing, {q} = the other player.
const FRONT_PAGE = {
  treasure: { weight: 12, title: '{p} buys {x}', text: ['Experts have one question: why?', 'The seller was last seen laughing on a boat.'] },
  lottery:  { weight: 12, title: '{p} wins {n} in the lottery', text: ['Eleven new cousins have already called.', 'Plans to stay humble lasted four minutes.'] },
  dareWon:  { weight: 9, title: '{p} wins the bet, {q} pays {n}', text: ['"I am not even mad," says loser, mad.', 'A rematch is planned. So is some light bragging.'] },
  chicken:  { weight: 6, title: '{q} chickens out of a bet with {p}', text: ['Neighbours report clucking.', 'A local goose has offered to step in.'] },
  audited:  { weight: 9, title: '{p} caught "being creative" with taxes', text: ['A goose was listed as a dependant.', 'The tax office called it "imaginative". It was not a compliment.'] },
  caught:   { weight: 8, title: '{p} busted in the alley', text: ['Police describe the disguise as "a moustache, technically".', 'The getaway was described as "brisk".'] },
  crime:    { weight: 6, title: 'Mystery thief makes off with {n}', text: ['Witnesses describe someone who looks exactly like {p}.', '{p} "was definitely at home", says {p}.'] },
  lost:     { weight: 7, title: '{p} loses {n} at the casino', text: ['The casino has named a chair after them.', '"I was due," they told a slot machine.'] },
  won:      { weight: 7, title: '{p} beats the casino for {n}', text: ['Staff are now checking under every table.', 'The house always wins. The house would like a word.'] },
  robbed:   { weight: 6, title: 'Thief takes {n} from {p}', text: ['A thank-you note was left at the scene.', 'Police are looking for someone with {n} and no shame.'] },
  robe:     { weight: 8, title: '{p} spotted in public in a bathrobe', text: ['Colleagues call it "brave".', 'Fashion experts are treating it as a cry for help.'] },
  box:      { weight: 7, title: '{p} pays {n} for a mystery box', text: ['Contents: regret.', 'The man in the van has bought a second van.'] },
  boxwin:   { weight: 7, title: '{p} strikes it lucky with a mystery box', text: ['The man in the van is "furious, honestly".', 'Scientists say this should not have happened.'] },
  cousin:   { weight: 7, title: 'Cousin vanishes with {n}', text: ['{p} is "sure he is just busy".', 'He was last seen buying a jet ski.'] },
  pet:      { weight: 6, title: '{p} adopts a {x}', text: ['The {x} is said to be in charge already.', 'The {x} declined to comment.'] },
  hired:    { weight: 5, title: '{p} lands a job: {x}', text: ['The last person to hold the job was seen running.', 'References "sounded a lot like {p} with a cold".'] },
  moved:    { weight: 5, title: '{p} moves: {x}', text: ['Something already leaks.', 'The neighbours have started a group chat about it.'] },
  graduated: { weight: 6, title: '{p} graduates: {x}', text: ['The diploma has been framed. Twice.', 'Has mentioned it in every conversation since.'] },
  overwork: { weight: 5, count: true, title: '{p} works {n} shifts in one week', text: ['Has not blinked since Tuesday.', 'Coffee now legally counts as a colleague.'] },
  lazy:     { weight: 4, title: '{p} does nothing all week', text: ['Witnesses say it was "quite impressive, actually".', 'The couch has asked for a day off.'] },
  takeout:  { weight: 4, title: '{p} keeps the delivery apps alive', text: ['Shares in soup are up.', 'The driver knows their middle name now.'] },
  debt:     { weight: 5, title: '{p} owes the bank {n}', text: ['The bank sent flowers, and an invoice for the flowers.', 'The card has asked for some space.'] },
  fun:      { weight: 4, count: true, title: '{p} relaxes for {n} hours', text: ['Doctors confirm: "very relaxed".', 'Rent remains unimpressed.'] },
  books:    { weight: 4, count: true, title: '{p} studies for {n} hours', text: ['Librarians have asked them to please go home.', 'Now corrects strangers on the bus.'] },
};
