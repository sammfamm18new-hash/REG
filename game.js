"use strict";

const STARTING_CASH = 50_000;
const STARTING_CREDIT_SCORE = 640;
const CREDIT_MIN = 300;
const CREDIT_MAX = 850;
const LOAN_REPAY_CHUNK = 50_000;

const PROPERTY_COUNT = 10_000;
const STORAGE_KEY = "ahmads-realestate-game-v2";
const SAVE_VERSION = 4;

const PAYOUT_INTERVAL_MINUTES = 10;
const SECONDS_PER_PAYOUT_CYCLE = PAYOUT_INTERVAL_MINUTES * 60;
const PAYOUT_TICK_SECONDS = 1;
const PAYOUT_INTERVAL_MS = PAYOUT_TICK_SECONDS * 1000;
const SAVE_HEARTBEAT_MS = 30_000;
const SELLBACK_RATE = 1;
const MIN_INTEREST_PER_CYCLE = 25;
const MIN_PRINCIPAL_PER_CYCLE = 100;
const MIN_PROPERTY_PRICE = 10_000;
const MAX_PROPERTY_PRICE = 12_000_000_000;
const INCOME_EASE_MULTIPLIER = 1.4;
const CLOSING_COST_EASE_MULTIPLIER = 0.85;
const MARKET_CHUNK_SIZE = 72;
const MARKET_SCROLL_THRESHOLD_PX = 520;
const SEARCH_DEBOUNCE_MS = 140;
const EVENT_DURATION_MS = 7 * 60 * 1000;
const EVENT_COOLDOWN_MIN_MS = 3 * 60 * 1000;
const EVENT_COOLDOWN_MAX_MS = 8 * 60 * 1000;
const MAX_ACTIVITY_LOG = 18;

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const currencyFormatterPrecise = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const gameCanvas = document.getElementById("bg-canvas");
const ctx = gameCanvas.getContext("2d");

const ui = {
  cashValue: document.getElementById("cash-value"),
  worthValue: document.getElementById("worth-value"),
  creditValue: document.getElementById("credit-value"),
  debtValue: document.getElementById("debt-value"),
  ownedValue: document.getElementById("owned-value"),
  incomeValue: document.getElementById("income-value"),
  inventoryValue: document.getElementById("inventory-value"),
  clockValue: document.getElementById("clock-value"),

  marketList: document.getElementById("market-list"),
  marketCount: document.getElementById("market-count"),
  portfolioList: document.getElementById("portfolio-list"),
  portfolioSummary: document.getElementById("portfolio-summary"),

  searchInput: document.getElementById("search-input"),
  countryFilter: document.getElementById("country-filter"),
  sortFilter: document.getElementById("sort-filter"),
  affordableToggle: document.getElementById("affordable-toggle"),

  offlineBanner: document.getElementById("offline-banner"),
  resetDataBtn: document.getElementById("reset-data-btn"),
  eventName: document.getElementById("event-name"),
  eventEffect: document.getElementById("event-effect"),
  eventTimer: document.getElementById("event-timer"),
  watchlistCount: document.getElementById("watchlist-count"),
  achievementCount: document.getElementById("achievement-count"),
  activityFeed: document.getElementById("activity-feed"),
  achievementList: document.getElementById("achievement-list"),
  activityClearBtn: document.getElementById("activity-clear-btn"),

  marketTemplate: document.getElementById("market-card-template"),
  portfolioTemplate: document.getElementById("portfolio-card-template"),

  bankSummary: document.getElementById("bank-summary"),
  bankCapacity: document.getElementById("bank-capacity"),
  bankRate: document.getElementById("bank-rate"),
  loanOfferCount: document.getElementById("loan-offer-count"),
  loanActiveCount: document.getElementById("loan-active-count"),
  loanOfferList: document.getElementById("loan-offer-list"),
  loanList: document.getElementById("loan-list"),
  loanOfferTemplate: document.getElementById("loan-offer-template"),
  loanTemplate: document.getElementById("loan-template"),
};

const countryCatalog = [
  { country: "Palestine", region: "Middle East", baseFactor: 0.96, cities: ["Jerusalem", "Ramallah", "Nablus", "Gaza City", "Hebron", "Bethlehem"] },
  { country: "Jordan", region: "Middle East", baseFactor: 0.95, cities: ["Amman", "Aqaba", "Irbid", "Zarqa"] },
  { country: "Saudi Arabia", region: "Middle East", baseFactor: 1.15, cities: ["Riyadh", "Jeddah", "Dammam", "Medina", "Mecca"] },
  { country: "United Arab Emirates", region: "Middle East", baseFactor: 1.38, cities: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah"] },
  { country: "Qatar", region: "Middle East", baseFactor: 1.22, cities: ["Doha", "Lusail", "Al Wakrah"] },
  { country: "Kuwait", region: "Middle East", baseFactor: 1.16, cities: ["Kuwait City", "Hawalli", "Salmiya"] },
  { country: "Oman", region: "Middle East", baseFactor: 1.0, cities: ["Muscat", "Salalah", "Sohar"] },
  { country: "Bahrain", region: "Middle East", baseFactor: 1.08, cities: ["Manama", "Muharraq"] },
  { country: "Lebanon", region: "Middle East", baseFactor: 0.9, cities: ["Beirut", "Tripoli", "Sidon"] },
  { country: "Egypt", region: "Middle East", baseFactor: 0.9, cities: ["Cairo", "Alexandria", "Giza", "Sharm El Sheikh"] },
  { country: "Iraq", region: "Middle East", baseFactor: 0.8, cities: ["Baghdad", "Basra", "Erbil"] },
  { country: "Turkey", region: "Middle East", baseFactor: 1.04, cities: ["Istanbul", "Ankara", "Izmir", "Bursa"] },
  { country: "Syria", region: "Middle East", baseFactor: 0.72, cities: ["Damascus", "Aleppo"] },
  { country: "Yemen", region: "Middle East", baseFactor: 0.68, cities: ["Sanaa", "Aden"] },
  { country: "Iran", region: "Middle East", baseFactor: 0.9, cities: ["Tehran", "Mashhad", "Shiraz"] },
  { country: "Israel", region: "Middle East", baseFactor: 1.24, cities: ["Tel Aviv", "Haifa", "Eilat"] },

  { country: "United States", region: "Americas", baseFactor: 1.2, cities: ["New York", "Los Angeles", "Chicago", "Austin", "Miami", "San Francisco", "Seattle", "Denver", "Atlanta", "Houston", "Boston", "Phoenix"] },
  { country: "Canada", region: "Americas", baseFactor: 1.12, cities: ["Toronto", "Vancouver", "Montreal", "Calgary", "Ottawa", "Edmonton"] },
  { country: "Mexico", region: "Americas", baseFactor: 0.88, cities: ["Mexico City", "Monterrey", "Guadalajara", "Cancun"] },
  { country: "Brazil", region: "Americas", baseFactor: 0.94, cities: ["Sao Paulo", "Rio de Janeiro", "Brasilia", "Belo Horizonte"] },
  { country: "Argentina", region: "Americas", baseFactor: 0.82, cities: ["Buenos Aires", "Cordoba", "Rosario"] },
  { country: "Chile", region: "Americas", baseFactor: 0.95, cities: ["Santiago", "Valparaiso"] },
  { country: "Peru", region: "Americas", baseFactor: 0.83, cities: ["Lima", "Arequipa"] },
  { country: "Colombia", region: "Americas", baseFactor: 0.87, cities: ["Bogota", "Medellin", "Cartagena"] },
  { country: "Panama", region: "Americas", baseFactor: 0.92, cities: ["Panama City"] },
  { country: "Dominican Republic", region: "Americas", baseFactor: 0.82, cities: ["Santo Domingo"] },
  { country: "Uruguay", region: "Americas", baseFactor: 0.9, cities: ["Montevideo"] },

  { country: "United Kingdom", region: "Europe", baseFactor: 1.22, cities: ["London", "Manchester", "Birmingham", "Edinburgh", "Glasgow"] },
  { country: "France", region: "Europe", baseFactor: 1.15, cities: ["Paris", "Lyon", "Marseille", "Toulouse", "Nice"] },
  { country: "Germany", region: "Europe", baseFactor: 1.08, cities: ["Berlin", "Munich", "Hamburg", "Frankfurt", "Cologne"] },
  { country: "Spain", region: "Europe", baseFactor: 1.0, cities: ["Madrid", "Barcelona", "Valencia", "Seville", "Malaga"] },
  { country: "Italy", region: "Europe", baseFactor: 1.01, cities: ["Milan", "Rome", "Naples", "Turin", "Florence"] },
  { country: "Netherlands", region: "Europe", baseFactor: 1.14, cities: ["Amsterdam", "Rotterdam", "The Hague", "Utrecht"] },
  { country: "Belgium", region: "Europe", baseFactor: 1.06, cities: ["Brussels", "Antwerp"] },
  { country: "Switzerland", region: "Europe", baseFactor: 1.25, cities: ["Zurich", "Geneva", "Basel"] },
  { country: "Sweden", region: "Europe", baseFactor: 1.09, cities: ["Stockholm", "Gothenburg"] },
  { country: "Norway", region: "Europe", baseFactor: 1.11, cities: ["Oslo", "Bergen"] },
  { country: "Denmark", region: "Europe", baseFactor: 1.1, cities: ["Copenhagen", "Aarhus"] },
  { country: "Poland", region: "Europe", baseFactor: 0.9, cities: ["Warsaw", "Krakow", "Wroclaw"] },
  { country: "Greece", region: "Europe", baseFactor: 0.86, cities: ["Athens", "Thessaloniki"] },
  { country: "Portugal", region: "Europe", baseFactor: 0.94, cities: ["Lisbon", "Porto"] },
  { country: "Austria", region: "Europe", baseFactor: 1.07, cities: ["Vienna"] },
  { country: "Czech Republic", region: "Europe", baseFactor: 0.95, cities: ["Prague"] },
  { country: "Romania", region: "Europe", baseFactor: 0.84, cities: ["Bucharest", "Cluj-Napoca"] },
  { country: "Hungary", region: "Europe", baseFactor: 0.89, cities: ["Budapest"] },
  { country: "Ireland", region: "Europe", baseFactor: 1.12, cities: ["Dublin", "Cork"] },

  { country: "India", region: "Asia", baseFactor: 0.92, cities: ["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Chennai", "Pune", "Kolkata", "Ahmedabad"] },
  { country: "Pakistan", region: "Asia", baseFactor: 0.82, cities: ["Karachi", "Lahore", "Islamabad"] },
  { country: "Bangladesh", region: "Asia", baseFactor: 0.76, cities: ["Dhaka", "Chittagong"] },
  { country: "China", region: "Asia", baseFactor: 1.07, cities: ["Shanghai", "Shenzhen", "Beijing", "Guangzhou", "Chengdu", "Hangzhou"] },
  { country: "Japan", region: "Asia", baseFactor: 1.2, cities: ["Tokyo", "Osaka", "Yokohama", "Nagoya"] },
  { country: "South Korea", region: "Asia", baseFactor: 1.09, cities: ["Seoul", "Busan", "Incheon"] },
  { country: "Singapore", region: "Asia", baseFactor: 1.3, cities: ["Singapore"] },
  { country: "Malaysia", region: "Asia", baseFactor: 0.94, cities: ["Kuala Lumpur", "Penang", "Johor Bahru"] },
  { country: "Thailand", region: "Asia", baseFactor: 0.9, cities: ["Bangkok", "Phuket", "Chiang Mai"] },
  { country: "Indonesia", region: "Asia", baseFactor: 0.86, cities: ["Jakarta", "Surabaya", "Bali"] },
  { country: "Vietnam", region: "Asia", baseFactor: 0.85, cities: ["Ho Chi Minh City", "Hanoi", "Da Nang"] },
  { country: "Philippines", region: "Asia", baseFactor: 0.82, cities: ["Manila", "Cebu", "Davao"] },
  { country: "Sri Lanka", region: "Asia", baseFactor: 0.79, cities: ["Colombo"] },
  { country: "Nepal", region: "Asia", baseFactor: 0.74, cities: ["Kathmandu"] },
  { country: "Kazakhstan", region: "Asia", baseFactor: 0.86, cities: ["Almaty", "Astana"] },
  { country: "Hong Kong", region: "Asia", baseFactor: 1.32, cities: ["Hong Kong"] },
  { country: "Taiwan", region: "Asia", baseFactor: 1.03, cities: ["Taipei", "Kaohsiung"] },

  { country: "South Africa", region: "Africa", baseFactor: 0.88, cities: ["Johannesburg", "Cape Town", "Durban", "Pretoria"] },
  { country: "Nigeria", region: "Africa", baseFactor: 0.79, cities: ["Lagos", "Abuja", "Port Harcourt"] },
  { country: "Kenya", region: "Africa", baseFactor: 0.82, cities: ["Nairobi", "Mombasa"] },
  { country: "Morocco", region: "Africa", baseFactor: 0.84, cities: ["Casablanca", "Rabat", "Marrakech"] },
  { country: "Algeria", region: "Africa", baseFactor: 0.78, cities: ["Algiers", "Oran"] },
  { country: "Tunisia", region: "Africa", baseFactor: 0.77, cities: ["Tunis", "Sfax"] },
  { country: "Ethiopia", region: "Africa", baseFactor: 0.72, cities: ["Addis Ababa"] },
  { country: "Ghana", region: "Africa", baseFactor: 0.75, cities: ["Accra", "Kumasi"] },
  { country: "Senegal", region: "Africa", baseFactor: 0.74, cities: ["Dakar"] },
  { country: "Ivory Coast", region: "Africa", baseFactor: 0.73, cities: ["Abidjan"] },
  { country: "Rwanda", region: "Africa", baseFactor: 0.72, cities: ["Kigali"] },
  { country: "Uganda", region: "Africa", baseFactor: 0.71, cities: ["Kampala"] },
  { country: "Tanzania", region: "Africa", baseFactor: 0.72, cities: ["Dar es Salaam"] },
  { country: "Angola", region: "Africa", baseFactor: 0.74, cities: ["Luanda"] },
  { country: "Namibia", region: "Africa", baseFactor: 0.76, cities: ["Windhoek"] },
  { country: "Botswana", region: "Africa", baseFactor: 0.78, cities: ["Gaborone"] },

  { country: "Australia", region: "Oceania", baseFactor: 1.16, cities: ["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide", "Canberra", "Gold Coast"] },
  { country: "New Zealand", region: "Oceania", baseFactor: 1.08, cities: ["Auckland", "Wellington", "Christchurch"] },
  { country: "Fiji", region: "Oceania", baseFactor: 0.78, cities: ["Suva"] },
  { country: "Papua New Guinea", region: "Oceania", baseFactor: 0.7, cities: ["Port Moresby"] },
  { country: "Samoa", region: "Oceania", baseFactor: 0.69, cities: ["Apia"] },
];

function buildCityPool() {
  const rows = [];

  countryCatalog.forEach((countryRow, countryIndex) => {
    countryRow.cities.forEach((city, cityIndex) => {
      const cityJitter = ((cityIndex % 5) - 2) * 0.028;
      const countryJitter = ((countryIndex % 4) - 1.5) * 0.012;
      const factor = Math.max(0.62, Math.min(1.55, Number((countryRow.baseFactor + cityJitter + countryJitter).toFixed(2))));

      rows.push({
        city,
        country: countryRow.country,
        region: countryRow.region,
        factor,
      });
    });
  });

  return rows;
}

const cityPool = buildCityPool();

const archetypes = [
  {
    type: "Dorm Room",
    tier: "Starter",
    group: "starter",
    min: 10_000,
    max: 40_000,
    grossMin: 0.0045,
    grossMax: 0.0105,
    opMin: 0.18,
    opMax: 0.36,
  },
  {
    type: "Micro Studio",
    tier: "Starter",
    group: "starter",
    min: 22_000,
    max: 90_000,
    grossMin: 0.0042,
    grossMax: 0.0096,
    opMin: 0.22,
    opMax: 0.38,
  },
  {
    type: "Shared Flat",
    tier: "Starter",
    group: "starter",
    min: 30_000,
    max: 130_000,
    grossMin: 0.0037,
    grossMax: 0.0088,
    opMin: 0.23,
    opMax: 0.42,
  },
  {
    type: "Townhouse",
    tier: "Growth",
    group: "growth",
    min: 120_000,
    max: 1_100_000,
    grossMin: 0.0029,
    grossMax: 0.0069,
    opMin: 0.25,
    opMax: 0.42,
  },
  {
    type: "Midrise Apartments",
    tier: "Growth",
    group: "growth",
    min: 250_000,
    max: 3_500_000,
    grossMin: 0.0027,
    grossMax: 0.0062,
    opMin: 0.26,
    opMax: 0.44,
  },
  {
    type: "Retail Strip",
    tier: "Growth",
    group: "growth",
    min: 500_000,
    max: 8_500_000,
    grossMin: 0.0025,
    grossMax: 0.0057,
    opMin: 0.28,
    opMax: 0.46,
  },
  {
    type: "Business Tower",
    tier: "Prime",
    group: "prime",
    min: 7_000_000,
    max: 85_000_000,
    grossMin: 0.002,
    grossMax: 0.0049,
    opMin: 0.3,
    opMax: 0.49,
  },
  {
    type: "Luxury Resort",
    tier: "Prime",
    group: "prime",
    min: 15_000_000,
    max: 210_000_000,
    grossMin: 0.0018,
    grossMax: 0.0046,
    opMin: 0.33,
    opMax: 0.52,
  },
  {
    type: "Data Center Campus",
    tier: "Prime",
    group: "prime",
    min: 25_000_000,
    max: 360_000_000,
    grossMin: 0.0019,
    grossMax: 0.0048,
    opMin: 0.27,
    opMax: 0.45,
  },
  {
    type: "Sovereign Mega Complex",
    tier: "Ultra",
    group: "ultra",
    min: 120_000_000,
    max: 6_500_000_000,
    grossMin: 0.0013,
    grossMax: 0.0036,
    opMin: 0.35,
    opMax: 0.56,
  },
  {
    type: "National Infrastructure District",
    tier: "Legend",
    group: "legend",
    min: 800_000_000,
    max: 12_000_000_000,
    grossMin: 0.0011,
    grossMax: 0.0032,
    opMin: 0.36,
    opMax: 0.58,
  },
];

const namePrefixes = [
  "Apex",
  "Atlas",
  "Vertex",
  "Nova",
  "Crest",
  "Keystone",
  "Meridian",
  "Nexus",
  "Prime",
  "Summit",
  "Skyline",
  "Harbor",
  "Mosaic",
  "Orion",
];

const state = {
  cash: STARTING_CASH,
  creditScore: STARTING_CREDIT_SCORE,
  gameMinutes: 0,
  owned: new Set(),
  properties: generateProperties(PROPERTY_COUNT),
  activeLoans: [],
  nextLoanId: 1,

  searchTerm: "",
  selectedCountry: "All",
  sortBy: "roi-desc",
  affordableOnly: false,

  accumulatorMs: 0,
  offlineGain: 0,
  offlineTicks: 0,
  totalEarned: 0,
  totalInterestPaid: 0,
  totalLoanPaid: 0,

  marketRows: [],
  marketVisibleCount: 0,
  watchlist: new Set(),
  activityLog: [],
  achievements: {},
  activeEvent: null,
  nextEventAt: Date.now() + 120_000,
};

const marketEvents = [
  { id: "me-tech", name: "Middle East Tech Corridor", region: "Middle East", multiplier: 1.2 },
  { id: "eu-cap", name: "Europe Capital Inflows", region: "Europe", multiplier: 1.16 },
  { id: "asia-build", name: "Asia Construction Boom", region: "Asia", multiplier: 1.18 },
  { id: "americas-demand", name: "Americas Demand Surge", region: "Americas", multiplier: 1.14 },
  { id: "africa-upgrade", name: "Africa Infrastructure Upgrade", region: "Africa", multiplier: 1.22 },
  { id: "oceania-trade", name: "Oceania Trade Expansion", region: "Oceania", multiplier: 1.17 },
];

const achievementDefs = [
  { id: "first-key", name: "First Key", description: "Buy your first property.", check: () => state.owned.size >= 1 },
  { id: "collector-10", name: "Portfolio x10", description: "Own at least 10 properties.", check: () => state.owned.size >= 10 },
  { id: "global-5", name: "Global Five", description: "Own properties in 5+ countries.", check: () => new Set(getOwnedList().map((item) => item.country)).size >= 5 },
  { id: "millionaire", name: "Millionaire", description: "Reach $1,000,000 net worth.", check: () => getNetWorth() >= 1_000_000 },
  { id: "mogul", name: "Mogul", description: "Reach $100,000,000 net worth.", check: () => getNetWorth() >= 100_000_000 },
  { id: "credit-elite", name: "Credit Elite", description: "Reach 800+ credit score.", check: () => state.creditScore >= 800 },
];

const blobs = createBlobs();
let saveTimeoutId = null;
let saveHeartbeatId = null;
let lastFrame = performance.now();
let searchDebounceId = null;
let marketScrollRafId = null;

function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), t | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function roundToTen(value) {
  return Math.round(value / 10) * 10;
}

function roundToHundred(value) {
  return Math.round(value / 100) * 100;
}

function roundToCent(value) {
  return Math.round(value * 100) / 100;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function clampCredit(value) {
  return clamp(value, CREDIT_MIN, CREDIT_MAX);
}

function formatMoney(value) {
  return currencyFormatter.format(value);
}

function formatMoneyPrecise(value) {
  return currencyFormatterPrecise.format(value);
}

function chooseArchetype(index, rng) {
  const ratio = index / PROPERTY_COUNT;
  const group =
    ratio < 0.34 ? "starter" : ratio < 0.72 ? "growth" : ratio < 0.93 ? "prime" : ratio < 0.985 ? "ultra" : "legend";
  const options = archetypes.filter((item) => item.group === group);
  return options[Math.floor(rng() * options.length)];
}

function generateProperties(count) {
  const rng = mulberry32(936_214);
  const properties = [];

  for (let i = 0; i < count; i += 1) {
    const place = cityPool[i % cityPool.length];
    const archetype = chooseArchetype(i, rng);
    const prefix = namePrefixes[Math.floor(rng() * namePrefixes.length)];
    const cityToken = place.city.split(" ")[0];

    const basePrice = archetype.min + (archetype.max - archetype.min) * rng();
    const variation = 0.82 + rng() * 0.45;
    const price = clamp(roundToHundred(basePrice * variation * place.factor), MIN_PROPERTY_PRICE, MAX_PROPERTY_PRICE);

    const closingRate = (0.03 + rng() * (archetype.group === "starter" ? 0.07 : 0.1)) * CLOSING_COST_EASE_MULTIPLIER;
    const upfrontCost = roundToHundred(price * (1 + closingRate));

    const grossYield = archetype.grossMin + (archetype.grossMax - archetype.grossMin) * rng();
    const grossRent = roundToTen(price * grossYield * INCOME_EASE_MULTIPLIER);

    const operatingRate = archetype.opMin + (archetype.opMax - archetype.opMin) * rng();
    const operatingCost = roundToTen(grossRent * operatingRate);

    const netIncome = roundToTen(Math.max(25, grossRent - operatingCost));
    const roi = netIncome / price;

    const riskScore = clamp(Math.round(1 + operatingRate * 7 + closingRate * 12), 1, 5);

    properties.push({
      id: i + 1,
      name: `${prefix} ${cityToken} ${archetype.type} #${String(i + 1).padStart(5, "0")}`,
      type: archetype.type,
      tier: archetype.tier,
      city: place.city,
      country: place.country,
      region: place.region,
      price,
      closingRate,
      upfrontCost,
      grossRent,
      operatingCost,
      netIncome,
      roi,
      riskScore,
      searchText: "",
    });
  }

  properties.forEach((item) => {
    item.searchText = `${item.name} ${item.type} ${item.city} ${item.country} ${item.region}`.toLowerCase();
  });

  return properties;
}

function propertyById(id) {
  if (!Number.isInteger(id) || id < 1 || id > state.properties.length) {
    return undefined;
  }
  return state.properties[id - 1];
}

function getOwnedList() {
  return Array.from(state.owned)
    .map((id) => propertyById(id))
    .filter(Boolean)
    .sort((a, b) => b.price - a.price);
}

function getIncomePerTick() {
  let total = 0;
  state.owned.forEach((id) => {
    const property = propertyById(id);
    if (property) {
      total += getPropertyNetIncomePerTick(property);
    }
  });
  return total;
}

function getIncomePerSecond() {
  return getIncomePerTick() / SECONDS_PER_PAYOUT_CYCLE;
}

function getPortfolioValue() {
  let total = 0;
  state.owned.forEach((id) => {
    const property = propertyById(id);
    if (property) {
      total += property.price;
    }
  });
  return total;
}

function getTotalDebt() {
  return roundToCent(
    state.activeLoans.reduce((sum, loan) => {
      return sum + Math.max(0, loan.balance);
    }, 0),
  );
}

function getNetWorth() {
  return state.cash + getPortfolioValue() - getTotalDebt();
}

function adjustCredit(delta) {
  state.creditScore = clampCredit(state.creditScore + delta);
}

function getCreditTier(score) {
  if (score < 580) {
    return "Subprime";
  }
  if (score < 670) {
    return "Fair";
  }
  if (score < 740) {
    return "Good";
  }
  if (score < 800) {
    return "Very Good";
  }
  return "Elite";
}

function getBaseLoanRatePerTick(score) {
  const normalized = (clamp(score, CREDIT_MIN, CREDIT_MAX) - CREDIT_MIN) / (CREDIT_MAX - CREDIT_MIN);
  return clamp(0.04 - normalized * 0.034, 0.006, 0.04);
}

function getCreditLimit() {
  const score = state.creditScore;
  let base = 75_000;

  if (score >= 800) {
    base = 10_000_000;
  } else if (score >= 750) {
    base = 4_000_000;
  } else if (score >= 700) {
    base = 1_200_000;
  } else if (score >= 650) {
    base = 400_000;
  } else if (score >= 580) {
    base = 150_000;
  }

  const growthFromNetWorth = Math.max(0, getNetWorth()) * 0.35;
  const growthFromIncome = getIncomePerTick() * 16;
  const limit = base + growthFromNetWorth + growthFromIncome;
  return clamp(roundToHundred(limit), 50_000, 300_000_000);
}

function getBorrowCapacity() {
  return Math.max(0, getCreditLimit() - getTotalDebt());
}

function estimateLoanDuePerSecond(principal, termSeconds, ratePerTick) {
  const secondsLeft = Math.max(1, Math.floor(termSeconds));
  const interestDue = Math.max(MIN_INTEREST_PER_CYCLE / SECONDS_PER_PAYOUT_CYCLE, (principal * ratePerTick) / SECONDS_PER_PAYOUT_CYCLE);
  const principalDue = Math.min(principal, Math.max(MIN_PRINCIPAL_PER_CYCLE / SECONDS_PER_PAYOUT_CYCLE, principal / secondsLeft));
  return roundToCent(interestDue + principalDue);
}

function getLoanOffers() {
  const capacity = getBorrowCapacity();
  if (capacity < 25_000) {
    return [];
  }

  const baseRate = getBaseLoanRatePerTick(state.creditScore);
  const tier = getCreditTier(state.creditScore);
  const offerConfigs = [
    { name: "Bridge Loan", fraction: 0.25, termPayments: 24, rateAdj: -0.0015 },
    { name: "Growth Loan", fraction: 0.5, termPayments: 72, rateAdj: 0 },
    { name: "Expansion Loan", fraction: 0.85, termPayments: 180, rateAdj: 0.0018 },
  ];

  const offers = [];
  const seen = new Set();

  offerConfigs.forEach((config) => {
    let amount = roundToHundred(Math.max(25_000, capacity * config.fraction));
    amount = Math.min(amount, roundToHundred(capacity));
    if (amount < 25_000) {
      return;
    }

    const termSeconds = config.termPayments * SECONDS_PER_PAYOUT_CYCLE;
    const key = `${amount}-${termSeconds}`;
    if (seen.has(key)) {
      return;
    }
    seen.add(key);

    const ratePerTick = clamp(baseRate + config.rateAdj, 0.004, 0.065);
    offers.push({
      id: key,
      name: config.name,
      tier,
      amount,
      termSeconds,
      ratePerTick,
      estimatedDue: estimateLoanDuePerSecond(amount, termSeconds, ratePerTick),
    });
  });

  return offers;
}

function getMarketList() {
  const query = state.searchTerm.trim().toLowerCase();
  let rows = state.properties.filter((item) => !state.owned.has(item.id));

  if (state.selectedCountry !== "All") {
    rows = rows.filter((item) => item.country === state.selectedCountry);
  }

  if (query) {
    rows = rows.filter((item) => item.searchText.includes(query));
  }

  if (state.affordableOnly) {
    rows = rows.filter((item) => item.upfrontCost <= state.cash);
  }

  const sorters = {
    "roi-desc": (a, b) => b.roi - a.roi,
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    "income-desc": (a, b) => getPropertyNetIncomePerTick(b) - getPropertyNetIncomePerTick(a),
  };

  rows.sort(sorters[state.sortBy] || sorters["roi-desc"]);
  return rows;
}

function populateCountryFilter() {
  if (!ui.countryFilter) {
    return;
  }

  const countries = [...new Set(state.properties.map((item) => item.country))].sort((a, b) => a.localeCompare(b));

  ui.countryFilter.innerHTML = "";
  const all = document.createElement("option");
  all.value = "All";
  all.textContent = "All Countries";
  ui.countryFilter.appendChild(all);

  countries.forEach((country) => {
    const option = document.createElement("option");
    option.value = country;
    option.textContent = country;
    ui.countryFilter.appendChild(option);
  });
}

function formatClock() {
  const totalMinutes = Math.max(0, Math.floor(state.gameMinutes));
  const day = Math.floor(totalMinutes / 1440) + 1;
  const dayMinutes = totalMinutes % 1440;
  const hours = String(Math.floor(dayMinutes / 60)).padStart(2, "0");
  const minutes = String(dayMinutes % 60).padStart(2, "0");
  return `Day ${day}, ${hours}:${minutes}`;
}

function formatDurationLong(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function formatDuration(seconds) {
  const safeSeconds = Math.max(0, Math.ceil(seconds));
  if (safeSeconds >= 3600) {
    return `${(safeSeconds / 3600).toFixed(1)}h`;
  }
  if (safeSeconds >= 60) {
    return `${(safeSeconds / 60).toFixed(1)}m`;
  }
  return `${safeSeconds}s`;
}

function isEventActive() {
  return !!(state.activeEvent && state.activeEvent.endsAt > Date.now());
}

function getEventIncomeMultiplierForRegion(region) {
  if (!isEventActive()) {
    return 1;
  }
  return state.activeEvent.region === region ? state.activeEvent.multiplier : 1;
}

function getPropertyNetIncomePerTick(property) {
  return property.netIncome * getEventIncomeMultiplierForRegion(property.region);
}

function addActivity(message, tone = "info") {
  state.activityLog.unshift({
    id: `${Date.now()}-${Math.floor(Math.random() * 10_000)}`,
    at: Date.now(),
    message,
    tone,
  });
  if (state.activityLog.length > MAX_ACTIVITY_LOG) {
    state.activityLog.length = MAX_ACTIVITY_LOG;
  }
}

function scheduleNextEvent(baseMs = Date.now()) {
  const rng = mulberry32((Math.floor(baseMs / 1000) ^ 0x9a7f33) >>> 0);
  const gap = EVENT_COOLDOWN_MIN_MS + Math.floor(rng() * (EVENT_COOLDOWN_MAX_MS - EVENT_COOLDOWN_MIN_MS));
  state.nextEventAt = baseMs + gap;
}

function startRandomMarketEvent(now = Date.now()) {
  if (isEventActive()) {
    return;
  }

  const event = marketEvents[Math.floor(Math.random() * marketEvents.length)];
  state.activeEvent = {
    id: event.id,
    name: event.name,
    region: event.region,
    multiplier: event.multiplier,
    startedAt: now,
    endsAt: now + EVENT_DURATION_MS,
  };
  addActivity(`Live Event: ${event.name} (${event.region}) x${event.multiplier.toFixed(2)} income`, "boost");
}

function tickMarketEvent(now = Date.now()) {
  if (state.activeEvent && now >= state.activeEvent.endsAt) {
    addActivity(`Event ended: ${state.activeEvent.name}`, "warn");
    state.activeEvent = null;
    scheduleNextEvent(now);
  }

  if (!state.activeEvent && now >= state.nextEventAt) {
    startRandomMarketEvent(now);
  }
}

function evaluateAchievements() {
  let unlocked = 0;
  achievementDefs.forEach((achievement) => {
    if (!state.achievements[achievement.id] && achievement.check()) {
      state.achievements[achievement.id] = Date.now();
      unlocked += 1;
      addActivity(`Achievement unlocked: ${achievement.name}`, "success");
    }
  });
  return unlocked;
}

function toggleWatchlist(id) {
  if (!Number.isInteger(id)) {
    return;
  }
  if (state.watchlist.has(id)) {
    state.watchlist.delete(id);
  } else {
    state.watchlist.add(id);
  }
  queueSave();
  renderMarket();
  renderCommandCenter();
}

function getLoanById(id) {
  return state.activeLoans.find((loan) => loan.id === id);
}

function createLoan(name, amount, termSeconds, ratePerTick) {
  const safeTermSeconds = Math.max(1, Math.floor(termSeconds));
  return {
    id: `L${state.nextLoanId++}`,
    name: String(name),
    principal: roundToCent(amount),
    balance: roundToCent(amount),
    termSeconds: safeTermSeconds,
    remainingSeconds: safeTermSeconds,
    ratePerTick,
    createdAtMinute: state.gameMinutes,
    missedSeconds: 0,
    paidSeconds: 0,
    interestPaid: 0,
  };
}

function takeLoan(name, amount, termSeconds, ratePerTick) {
  const safeAmount = roundToHundred(Number(amount));
  const safeTermSeconds = Math.max(1, Math.floor(Number(termSeconds)));
  const safeRate = clamp(Number(ratePerTick), 0.004, 0.065);

  if (!Number.isFinite(safeAmount) || safeAmount < 25_000) {
    return;
  }

  if (safeAmount > getBorrowCapacity()) {
    return;
  }

  const loan = createLoan(name, safeAmount, safeTermSeconds, safeRate);
  state.activeLoans.push(loan);
  state.cash += safeAmount;
  adjustCredit(-2);
  addActivity(`Loan funded: ${name} ${formatMoney(safeAmount)}`, "info");
  evaluateAchievements();

  syncUi();
  queueSave();
}

function computeLoanDuePerSecond(loan) {
  const balance = Math.max(0, loan.balance);
  const secondsLeft = Math.max(1, Math.floor(loan.remainingSeconds));
  const interestDue = Math.max(
    MIN_INTEREST_PER_CYCLE / SECONDS_PER_PAYOUT_CYCLE,
    (balance * loan.ratePerTick) / SECONDS_PER_PAYOUT_CYCLE,
  );
  const principalDue = Math.min(
    balance,
    Math.max(MIN_PRINCIPAL_PER_CYCLE / SECONDS_PER_PAYOUT_CYCLE, balance / secondsLeft),
  );

  return {
    interestDue,
    principalDue,
    totalDue: interestDue + principalDue,
  };
}

function pruneClosedLoans() {
  const before = state.activeLoans.length;
  state.activeLoans = state.activeLoans.filter((loan) => loan.balance > 0.01);
  const closed = before - state.activeLoans.length;

  if (closed > 0) {
    adjustCredit(closed * 3);
  }
}

function processLoansForSecond() {
  if (state.activeLoans.length === 0) {
    return { paid: 0, interest: 0, missed: 0 };
  }

  let totalPaid = 0;
  let totalInterest = 0;
  let missed = 0;

  state.activeLoans.forEach((loan) => {
    if (loan.balance <= 0) {
      return;
    }

    const due = computeLoanDuePerSecond(loan);
    if (state.cash + 1e-9 >= due.totalDue) {
      state.cash -= due.totalDue;
      loan.balance = Math.max(0, loan.balance - due.principalDue);
      if (loan.balance < 0.01) {
        loan.balance = 0;
      }
      loan.remainingSeconds = Math.max(0, loan.remainingSeconds - 1);
      loan.paidSeconds += 1;
      loan.interestPaid += due.interestDue;

      totalPaid += due.totalDue;
      totalInterest += due.interestDue;
      adjustCredit(0.3 / SECONDS_PER_PAYOUT_CYCLE);
    } else {
      loan.balance += due.interestDue;
      loan.remainingSeconds = Math.min(360 * SECONDS_PER_PAYOUT_CYCLE, loan.remainingSeconds + 1);
      loan.missedSeconds += 1;
      totalInterest += due.interestDue;
      missed += 1;
      adjustCredit(-8 / SECONDS_PER_PAYOUT_CYCLE);
    }
  });

  state.totalLoanPaid += totalPaid;
  state.totalInterestPaid += totalInterest;
  pruneClosedLoans();

  return { paid: totalPaid, interest: totalInterest, missed };
}

function applySecondTicks(seconds, source) {
  const wholeSeconds = Math.floor(seconds);
  if (wholeSeconds <= 0) {
    return;
  }

  const incomePerSecond = getIncomePerSecond();
  let grossIncome = 0;
  let totalLoanPaid = 0;

  if (state.activeLoans.length === 0) {
    grossIncome = incomePerSecond * wholeSeconds;
    if (grossIncome !== 0) {
      state.cash += grossIncome;
      state.totalEarned += grossIncome;
    }
  } else {
    for (let i = 0; i < wholeSeconds; i += 1) {
      if (incomePerSecond !== 0) {
        state.cash += incomePerSecond;
        state.totalEarned += incomePerSecond;
        grossIncome += incomePerSecond;
      }

      const loanTick = processLoansForSecond();
      totalLoanPaid += loanTick.paid;
    }
  }

  state.gameMinutes += wholeSeconds / 60;
  const netDelta = grossIncome - totalLoanPaid;

  if (source === "offline") {
    state.offlineGain = roundToCent(netDelta);
    state.offlineTicks = wholeSeconds;
  }
}

function buyProperty(id) {
  const property = propertyById(id);
  if (!property || state.owned.has(id)) {
    return;
  }

  if (state.cash < property.upfrontCost) {
    if (ui.offlineBanner) {
      ui.offlineBanner.textContent = `Need ${formatMoneyPrecise(property.upfrontCost - state.cash)} more cash to buy ${property.name}.`;
      ui.offlineBanner.classList.remove("hidden");
    }
    return;
  }

  state.cash -= property.upfrontCost;
  state.owned.add(property.id);
  adjustCredit(0.5);
  addActivity(`Bought ${property.name} for ${formatMoney(property.upfrontCost)}`, "success");
  evaluateAchievements();
  syncUi();
  queueSave();
}

function sellProperty(id) {
  const property = propertyById(id);
  if (!property || !state.owned.has(id)) {
    return;
  }

  state.owned.delete(id);
  state.cash += roundToHundred(property.upfrontCost * SELLBACK_RATE);
  addActivity(`Sold ${property.name} for ${formatMoney(roundToHundred(property.upfrontCost * SELLBACK_RATE))}`, "warn");
  evaluateAchievements();
  syncUi();
  queueSave();
}

function repayLoanChunk(id) {
  const loan = getLoanById(id);
  if (!loan) {
    return;
  }

  const amount = Math.min(LOAN_REPAY_CHUNK, state.cash, loan.balance);
  if (amount <= 0) {
    return;
  }

  const secondsReduction = Math.max(
    1,
    Math.floor((amount / Math.max(loan.principal, 1)) * Math.max(1, loan.termSeconds)),
  );

  state.cash -= amount;
  loan.balance = Math.max(0, loan.balance - amount);
  loan.remainingSeconds = Math.max(0, loan.remainingSeconds - secondsReduction);
  adjustCredit(0.8);
  pruneClosedLoans();
  addActivity(`Repayment made: ${formatMoney(amount)} to ${loan.name}`, "info");
  evaluateAchievements();

  syncUi();
  queueSave();
}

function payOffLoan(id) {
  const loan = getLoanById(id);
  if (!loan) {
    return;
  }

  if (state.cash < loan.balance) {
    return;
  }

  state.cash -= loan.balance;
  const payoffAmount = loan.balance;
  loan.balance = 0;
  loan.remainingSeconds = 0;
  adjustCredit(4);
  pruneClosedLoans();
  addActivity(`Loan paid off: ${loan.name} (${formatMoney(payoffAmount)})`, "success");
  evaluateAchievements();

  syncUi();
  queueSave();
}

function renderStats() {
  const owned = getOwnedList();
  const portfolioValue = getPortfolioValue();
  const totalDebt = getTotalDebt();
  const countriesOwned = new Set(owned.map((item) => item.country)).size;

  if (ui.cashValue) {
    ui.cashValue.textContent = formatMoneyPrecise(state.cash);
  }
  if (ui.worthValue) {
    ui.worthValue.textContent = formatMoneyPrecise(state.cash + portfolioValue - totalDebt);
  }
  if (ui.creditValue) {
    ui.creditValue.textContent = String(Math.round(state.creditScore));
  }
  if (ui.debtValue) {
    ui.debtValue.textContent = formatMoneyPrecise(totalDebt);
  }
  if (ui.ownedValue) {
    ui.ownedValue.textContent = String(owned.length);
  }
  if (ui.incomeValue) {
    ui.incomeValue.textContent = formatMoneyPrecise(getIncomePerSecond());
  }
  if (ui.inventoryValue) {
    ui.inventoryValue.textContent = (state.properties.length - owned.length).toLocaleString("en-US");
  }
  if (ui.clockValue) {
    ui.clockValue.textContent = formatClock();
  }
  if (ui.portfolioSummary) {
    ui.portfolioSummary.textContent = owned.length === 0 ? "0 holdings" : `${owned.length} holdings • ${countriesOwned} countries`;
  }
}

function updateMarketCountLabel() {
  if (!ui.marketCount) {
    return;
  }

  const total = state.marketRows.length;
  const loaded = state.marketVisibleCount;
  if (total === 0) {
    ui.marketCount.textContent = "Showing 0 properties";
    return;
  }

  if (loaded < total) {
    ui.marketCount.textContent = `Showing ${total.toLocaleString("en-US")} properties • Loaded ${loaded.toLocaleString("en-US")}`;
    return;
  }

  ui.marketCount.textContent = `Showing ${total.toLocaleString("en-US")} properties`;
}

function buildMarketCard(property) {
  const node = ui.marketTemplate.content.firstElementChild.cloneNode(true);
  const canBuy = state.cash >= property.upfrontCost;
  const watchlisted = state.watchlist.has(property.id);
  const eventMultiplier = getEventIncomeMultiplierForRegion(property.region);
  const displayIncomePerSecond = (property.netIncome * eventMultiplier) / SECONDS_PER_PAYOUT_CYCLE;

  node.querySelector(".property-name").textContent = property.name;
  node.querySelector(".property-type").textContent = `${property.type} • ${property.region}`;
  node.querySelector(".property-tag").textContent = `${property.tier} • R${property.riskScore}`;
  node.querySelector(".property-location").textContent = `${property.city}, ${property.country}`;

  node.querySelector(".property-price").textContent = formatMoney(property.price);
  node.querySelector(".property-upfront").textContent = formatMoney(property.upfrontCost);
  node.querySelector(".property-gross").textContent = formatMoneyPrecise(property.grossRent / SECONDS_PER_PAYOUT_CYCLE);
  node.querySelector(".property-cost").textContent = formatMoneyPrecise(property.operatingCost / SECONDS_PER_PAYOUT_CYCLE);
  node.querySelector(".property-income").textContent = formatMoneyPrecise(displayIncomePerSecond);
  node.querySelector(".property-roi").textContent = `${(property.roi * 100).toFixed(2)}%`;
  node.querySelector(".property-risk").textContent = `${property.riskScore}/5`;

  const buyBtn = node.querySelector(".buy-btn");
  buyBtn.dataset.id = String(property.id);
  buyBtn.disabled = false;
  buyBtn.textContent = canBuy ? "Buy Property" : `Need ${formatMoney(property.upfrontCost - state.cash)}`;

  const watchBtn = node.querySelector(".watch-btn");
  if (watchBtn) {
    watchBtn.dataset.id = String(property.id);
    watchBtn.textContent = watchlisted ? "Watched" : "Watch";
    if (watchlisted) {
      watchBtn.classList.add("watching");
    } else {
      watchBtn.classList.remove("watching");
    }
  }

  const boostEl = node.querySelector(".property-boost");
  if (boostEl) {
    if (eventMultiplier > 1) {
      boostEl.textContent = `Live Boost x${eventMultiplier.toFixed(2)} (${property.region})`;
      boostEl.classList.remove("hidden");
    } else {
      boostEl.classList.add("hidden");
    }
  }

  return node;
}

function appendMarketChunk() {
  if (!ui.marketList || !ui.marketTemplate) {
    return;
  }

  const start = state.marketVisibleCount;
  if (start >= state.marketRows.length) {
    updateMarketCountLabel();
    return;
  }

  const end = Math.min(start + MARKET_CHUNK_SIZE, state.marketRows.length);
  const fragment = document.createDocumentFragment();

  for (let i = start; i < end; i += 1) {
    fragment.appendChild(buildMarketCard(state.marketRows[i]));
  }

  ui.marketList.appendChild(fragment);
  state.marketVisibleCount = end;
  updateMarketCountLabel();
}

function maybeLoadMoreMarket() {
  if (!ui.marketList || state.marketVisibleCount >= state.marketRows.length) {
    return;
  }

  while (state.marketVisibleCount < state.marketRows.length) {
    const remaining = ui.marketList.scrollHeight - ui.marketList.clientHeight - ui.marketList.scrollTop;
    if (remaining > MARKET_SCROLL_THRESHOLD_PX) {
      break;
    }
    appendMarketChunk();
  }
}

function queueMarketLoadOnScroll() {
  if (marketScrollRafId !== null) {
    return;
  }

  marketScrollRafId = window.requestAnimationFrame(() => {
    marketScrollRafId = null;
    maybeLoadMoreMarket();
  });
}

function renderMarket() {
  if (!ui.marketList || !ui.marketCount || !ui.marketTemplate) {
    return;
  }

  state.marketRows = getMarketList();
  state.marketVisibleCount = 0;
  ui.marketList.innerHTML = "";
  ui.marketList.scrollTop = 0;
  updateMarketCountLabel();

  if (state.marketRows.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No listings match the current filters.";
    ui.marketList.appendChild(empty);
    return;
  }

  appendMarketChunk();
  while (state.marketVisibleCount < state.marketRows.length && ui.marketList.scrollHeight <= ui.marketList.clientHeight + 20) {
    appendMarketChunk();
  }

  maybeLoadMoreMarket();
}

function renderPortfolio() {
  if (!ui.portfolioList || !ui.portfolioTemplate) {
    return;
  }

  const owned = getOwnedList();
  ui.portfolioList.innerHTML = "";

  if (owned.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No properties owned yet. Start by buying an affordable listing.";
    ui.portfolioList.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  owned.forEach((property) => {
    const node = ui.portfolioTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".portfolio-name").textContent = property.name;
    node.querySelector(".portfolio-location").textContent = `${property.city}, ${property.country}`;
    node.querySelector(".portfolio-price").textContent = formatMoney(property.price);
    node.querySelector(".portfolio-upfront").textContent = formatMoney(property.upfrontCost);
    node.querySelector(".portfolio-income").textContent = formatMoneyPrecise(
      getPropertyNetIncomePerTick(property) / SECONDS_PER_PAYOUT_CYCLE,
    );
    node.querySelector(".portfolio-roi").textContent = `${(property.roi * 100).toFixed(2)}%`;
    node.querySelector(".sell-btn").dataset.id = String(property.id);
    fragment.appendChild(node);
  });

  ui.portfolioList.appendChild(fragment);
}

function renderBankSummary() {
  const roundedScore = Math.round(state.creditScore);
  if (ui.bankSummary) {
    ui.bankSummary.textContent = `Credit Tier: ${getCreditTier(state.creditScore)} (${roundedScore}) • Active Loans: ${state.activeLoans.length}`;
  }

  if (ui.bankCapacity) {
    ui.bankCapacity.textContent = `Credit Limit: ${formatMoney(getCreditLimit())} • Available to Borrow: ${formatMoney(getBorrowCapacity())}`;
  }

  if (ui.bankRate) {
    const ratePerSecond = (getBaseLoanRatePerTick(state.creditScore) * 100) / SECONDS_PER_PAYOUT_CYCLE;
    ui.bankRate.textContent = `Base Interest Rate: ${ratePerSecond.toFixed(4)}% per second`;
  }
}

function renderLoanOffers() {
  if (!ui.loanOfferList || !ui.loanOfferTemplate || !ui.loanOfferCount) {
    return;
  }

  const offers = getLoanOffers();
  ui.loanOfferCount.textContent = `${offers.length} offers`;
  ui.loanOfferList.innerHTML = "";

  if (offers.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No loan offers right now. Reduce debt or improve credit score.";
    ui.loanOfferList.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  offers.forEach((offer) => {
    const node = ui.loanOfferTemplate.content.firstElementChild.cloneNode(true);
    const termMinutes = Math.max(1, Math.round(offer.termSeconds / 60));

    node.querySelector(".offer-name").textContent = offer.name;
    node.querySelector(".offer-tier").textContent = `${offer.tier} Credit Offer`;
    node.querySelector(".offer-score").textContent = `CS ${Math.round(state.creditScore)}`;
    node.querySelector(".offer-amount").textContent = formatMoney(offer.amount);
    node.querySelector(".offer-term").textContent = `${termMinutes} min`;
    node.querySelector(".offer-rate").textContent = `${((offer.ratePerTick * 100) / SECONDS_PER_PAYOUT_CYCLE).toFixed(4)}%`;
    node.querySelector(".offer-due").textContent = formatMoneyPrecise(offer.estimatedDue);

    const button = node.querySelector(".take-loan-btn");
    button.dataset.name = offer.name;
    button.dataset.amount = String(offer.amount);
    button.dataset.term = String(offer.termSeconds);
    button.dataset.rate = String(offer.ratePerTick);

    fragment.appendChild(node);
  });

  ui.loanOfferList.appendChild(fragment);
}

function renderActiveLoans() {
  if (!ui.loanList || !ui.loanTemplate || !ui.loanActiveCount) {
    return;
  }

  ui.loanActiveCount.textContent = `${state.activeLoans.length} loans`;
  ui.loanList.innerHTML = "";

  if (state.activeLoans.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No active loans. Use offers above to borrow expansion capital.";
    ui.loanList.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  state.activeLoans
    .slice()
    .sort((a, b) => b.balance - a.balance)
    .forEach((loan) => {
      const node = ui.loanTemplate.content.firstElementChild.cloneNode(true);
      const due = computeLoanDuePerSecond(loan);

      node.querySelector(".loan-name").textContent = loan.name;
      node.querySelector(".loan-meta").textContent = `Loan ${loan.id}`;
      node.querySelector(".loan-status").textContent = loan.missedSeconds > 0 ? "At Risk" : "Current";
      node.querySelector(".loan-balance").textContent = formatMoney(loan.balance);
      node.querySelector(".loan-principal").textContent = formatMoney(loan.principal);
      node.querySelector(".loan-rate").textContent = `${((loan.ratePerTick * 100) / SECONDS_PER_PAYOUT_CYCLE).toFixed(4)}%`;
      node.querySelector(".loan-due").textContent = formatMoneyPrecise(due.totalDue);
      node.querySelector(".loan-remaining").textContent = formatDuration(loan.remainingSeconds);
      node.querySelector(".loan-missed").textContent = String(Math.max(0, Math.floor(loan.missedSeconds)));

      const repayBtn = node.querySelector(".repay-btn");
      repayBtn.dataset.id = loan.id;

      const payoffBtn = node.querySelector(".payoff-btn");
      payoffBtn.dataset.id = loan.id;
      payoffBtn.disabled = state.cash < loan.balance;
      payoffBtn.textContent = state.cash < loan.balance ? `Need ${formatMoney(loan.balance - state.cash)}` : "Pay Off";

      fragment.appendChild(node);
    });

  ui.loanList.appendChild(fragment);
}

function renderOfflineBanner() {
  if (!ui.offlineBanner) {
    return;
  }

  if (state.offlineTicks > 0) {
    const offlineSeconds = state.offlineTicks;
    const offlineMinutes = Math.max(0, offlineSeconds / 60);
    if (state.offlineGain >= 0) {
      ui.offlineBanner.textContent = `Offline net earnings: ${formatMoney(state.offlineGain)} over ${offlineMinutes.toFixed(1)} minutes.`;
    } else {
      ui.offlineBanner.textContent = `Offline net change: -${formatMoney(Math.abs(state.offlineGain))} over ${offlineMinutes.toFixed(1)} minutes (loan payments exceeded income).`;
    }
    ui.offlineBanner.classList.remove("hidden");
  } else {
    ui.offlineBanner.textContent = "Payouts run every real second and continue while offline.";
    ui.offlineBanner.classList.remove("hidden");
  }
}

function renderCommandCenter() {
  if (ui.watchlistCount) {
    ui.watchlistCount.textContent = String(state.watchlist.size);
  }

  const unlockedCount = achievementDefs.filter((item) => !!state.achievements[item.id]).length;
  if (ui.achievementCount) {
    ui.achievementCount.textContent = String(unlockedCount);
  }

  if (ui.eventName && ui.eventEffect && ui.eventTimer) {
    if (isEventActive()) {
      const remaining = Math.max(0, state.activeEvent.endsAt - Date.now());
      ui.eventName.textContent = state.activeEvent.name;
      ui.eventEffect.textContent = `${state.activeEvent.region} income x${state.activeEvent.multiplier.toFixed(2)}`;
      ui.eventTimer.textContent = `Time left ${formatDurationLong(remaining)}`;
    } else {
      const untilNext = Math.max(0, state.nextEventAt - Date.now());
      ui.eventName.textContent = "No active market event";
      ui.eventEffect.textContent = "Stand by for next regional catalyst.";
      ui.eventTimer.textContent = `Next in ${formatDurationLong(untilNext)}`;
    }
  }

  if (ui.activityFeed) {
    ui.activityFeed.innerHTML = "";
    if (state.activityLog.length === 0) {
      const empty = document.createElement("li");
      empty.className = "activity-item muted";
      empty.textContent = "No activity yet.";
      ui.activityFeed.appendChild(empty);
    } else {
      state.activityLog.slice(0, 10).forEach((entry) => {
        const li = document.createElement("li");
        li.className = `activity-item activity-${entry.tone || "info"}`;
        const time = new Date(entry.at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
        li.textContent = `${time} • ${entry.message}`;
        ui.activityFeed.appendChild(li);
      });
    }
  }

  if (ui.achievementList) {
    ui.achievementList.innerHTML = "";
    achievementDefs.forEach((achievement) => {
      const li = document.createElement("li");
      const unlocked = !!state.achievements[achievement.id];
      li.className = `achievement-item ${unlocked ? "unlocked" : ""}`;
      li.textContent = `${unlocked ? "Unlocked" : "Locked"} • ${achievement.name}`;
      ui.achievementList.appendChild(li);
    });
  }
}

function syncUi(options = {}) {
  const includeLists = options.includeLists !== false;
  renderStats();
  if (includeLists) {
    renderMarket();
    renderPortfolio();
  }
  renderBankSummary();
  renderLoanOffers();
  renderActiveLoans();
  renderOfflineBanner();
  renderCommandCenter();
}

function queueSave() {
  if (saveTimeoutId !== null) {
    window.clearTimeout(saveTimeoutId);
  }

  saveTimeoutId = window.setTimeout(() => {
    saveState();
    saveTimeoutId = null;
  }, 150);
}

function serializeLoan(loan) {
  const termSeconds = Math.max(1, Math.floor(Number(loan.termSeconds) || 1));
  const remainingSeconds = Math.max(0, Math.floor(Number(loan.remainingSeconds) || 0));
  const missedSeconds = Math.max(0, Math.floor(Number(loan.missedSeconds) || 0));
  const paidSeconds = Math.max(0, Math.floor(Number(loan.paidSeconds) || 0));
  return {
    id: loan.id,
    name: loan.name,
    principal: loan.principal,
    balance: loan.balance,
    termSeconds,
    remainingSeconds,
    termPayments: Math.max(1, Math.round(termSeconds / SECONDS_PER_PAYOUT_CYCLE)),
    remainingPayments: remainingSeconds / SECONDS_PER_PAYOUT_CYCLE,
    ratePerTick: loan.ratePerTick,
    createdAtMinute: loan.createdAtMinute,
    missedSeconds,
    paidSeconds,
    missedPayments: missedSeconds / SECONDS_PER_PAYOUT_CYCLE,
    paidPayments: paidSeconds / SECONDS_PER_PAYOUT_CYCLE,
    interestPaid: loan.interestPaid,
  };
}

function saveState() {
  const payload = {
    version: SAVE_VERSION,
    cash: state.cash,
    creditScore: state.creditScore,
    gameMinutes: state.gameMinutes,
    owned: Array.from(state.owned),
    activeLoans: state.activeLoans.map(serializeLoan),
    nextLoanId: state.nextLoanId,
    totalEarned: state.totalEarned,
    totalInterestPaid: state.totalInterestPaid,
    totalLoanPaid: state.totalLoanPaid,
    watchlist: Array.from(state.watchlist),
    activityLog: state.activityLog.slice(0, MAX_ACTIVITY_LOG),
    achievements: state.achievements,
    activeEvent: state.activeEvent,
    nextEventAt: state.nextEventAt,
    lastSeenAt: Date.now(),
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function resetStateToDefaults() {
  state.cash = STARTING_CASH;
  state.creditScore = STARTING_CREDIT_SCORE;
  state.gameMinutes = 0;
  state.owned = new Set();
  state.activeLoans = [];
  state.nextLoanId = 1;

  state.searchTerm = "";
  state.selectedCountry = "All";
  state.sortBy = "roi-desc";
  state.affordableOnly = false;

  state.accumulatorMs = 0;
  state.offlineGain = 0;
  state.offlineTicks = 0;
  state.totalEarned = 0;
  state.totalInterestPaid = 0;
  state.totalLoanPaid = 0;
  state.marketRows = [];
  state.marketVisibleCount = 0;
  state.watchlist = new Set();
  state.activityLog = [];
  state.achievements = {};
  state.activeEvent = null;
  state.nextEventAt = Date.now() + 120_000;

  if (ui.searchInput) {
    ui.searchInput.value = "";
  }
  if (ui.countryFilter) {
    ui.countryFilter.value = "All";
  }
  if (ui.sortFilter) {
    ui.sortFilter.value = "roi-desc";
  }
  if (ui.affordableToggle) {
    ui.affordableToggle.checked = false;
  }
}

function requestResetGameData() {
  const typed = window.prompt("Type confirm to reset all saved game data.");
  if (typed === null) {
    return;
  }

  if (typed.trim().toLowerCase() !== "confirm") {
    if (ui.offlineBanner) {
      ui.offlineBanner.textContent = "Reset canceled. You must type confirm.";
      ui.offlineBanner.classList.remove("hidden");
    }
    return;
  }

  resetStateToDefaults();
  localStorage.removeItem(STORAGE_KEY);
  saveState();
  syncUi();
}

function hydrateLoan(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const principal = Number(raw.principal);
  const balance = Number(raw.balance);
  const termPayments = Math.max(1, Number(raw.termPayments) || 1);
  const remainingPayments = Math.max(0, Number(raw.remainingPayments) || 0);
  const termSeconds = Math.max(
    1,
    Math.floor(
      Number.isFinite(Number(raw.termSeconds))
        ? Number(raw.termSeconds)
        : termPayments * SECONDS_PER_PAYOUT_CYCLE,
    ),
  );
  const remainingSeconds = Math.max(
    0,
    Math.floor(
      Number.isFinite(Number(raw.remainingSeconds))
        ? Number(raw.remainingSeconds)
        : remainingPayments * SECONDS_PER_PAYOUT_CYCLE,
    ),
  );
  const ratePerTick = clamp(Number(raw.ratePerTick), 0.004, 0.065);

  if (!Number.isFinite(principal) || principal <= 0 || !Number.isFinite(balance) || balance <= 0) {
    return null;
  }

  return {
    id: String(raw.id || `L${state.nextLoanId++}`),
    name: String(raw.name || "Loan"),
    principal: roundToCent(principal),
    balance: roundToCent(balance),
    termSeconds,
    remainingSeconds,
    ratePerTick,
    createdAtMinute: Number.isFinite(Number(raw.createdAtMinute)) ? Number(raw.createdAtMinute) : 0,
    missedSeconds: Math.max(
      0,
      Math.floor(
        Number.isFinite(Number(raw.missedSeconds))
          ? Number(raw.missedSeconds)
          : (Number(raw.missedPayments) || 0) * SECONDS_PER_PAYOUT_CYCLE,
      ),
    ),
    paidSeconds: Math.max(
      0,
      Math.floor(
        Number.isFinite(Number(raw.paidSeconds))
          ? Number(raw.paidSeconds)
          : (Number(raw.paidPayments) || 0) * SECONDS_PER_PAYOUT_CYCLE,
      ),
    ),
    interestPaid: Math.max(0, Number(raw.interestPaid) || 0),
  };
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return;
  }

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return;
  }

  if (!payload || (payload.version !== 2 && payload.version !== 3 && payload.version !== 4)) {
    return;
  }

  state.cash = typeof payload.cash === "number" ? payload.cash : STARTING_CASH;
  state.creditScore = clampCredit(typeof payload.creditScore === "number" ? payload.creditScore : STARTING_CREDIT_SCORE);
  state.gameMinutes = typeof payload.gameMinutes === "number" ? payload.gameMinutes : 0;
  state.totalEarned = typeof payload.totalEarned === "number" ? payload.totalEarned : 0;
  state.totalInterestPaid = typeof payload.totalInterestPaid === "number" ? payload.totalInterestPaid : 0;
  state.totalLoanPaid = typeof payload.totalLoanPaid === "number" ? payload.totalLoanPaid : 0;
  state.watchlist = new Set(
    Array.isArray(payload.watchlist)
      ? payload.watchlist
          .map((value) => Number(value))
          .filter((value) => Number.isInteger(value) && value >= 1 && value <= state.properties.length)
      : [],
  );
  state.activityLog = Array.isArray(payload.activityLog)
    ? payload.activityLog
        .filter((entry) => entry && typeof entry.message === "string")
        .slice(0, MAX_ACTIVITY_LOG)
        .map((entry) => ({
          id: String(entry.id || `${Date.now()}-${Math.floor(Math.random() * 10_000)}`),
          at: Number.isFinite(Number(entry.at)) ? Number(entry.at) : Date.now(),
          message: String(entry.message),
          tone: String(entry.tone || "info"),
        }))
    : [];
  state.achievements = payload.achievements && typeof payload.achievements === "object" ? payload.achievements : {};
  state.activeEvent = payload.activeEvent && typeof payload.activeEvent === "object" ? payload.activeEvent : null;
  state.nextEventAt = Number.isFinite(Number(payload.nextEventAt)) ? Number(payload.nextEventAt) : Date.now() + 120_000;
  state.nextLoanId = Number.isFinite(Number(payload.nextLoanId)) ? Math.max(1, Number(payload.nextLoanId)) : 1;

  if (Array.isArray(payload.owned)) {
    const validOwned = payload.owned
      .map((value) => Number(value))
      .filter((value) => Number.isInteger(value) && value >= 1 && value <= state.properties.length);
    state.owned = new Set(validOwned);
  }

  if (Array.isArray(payload.activeLoans)) {
    const hydrated = payload.activeLoans.map(hydrateLoan).filter(Boolean);
    state.activeLoans = hydrated;
    const maxLoanId = hydrated.reduce((max, loan) => {
      const parsed = Number.parseInt(String(loan.id).replace(/^L/, ""), 10);
      return Number.isFinite(parsed) ? Math.max(max, parsed) : max;
    }, 0);
    state.nextLoanId = Math.max(state.nextLoanId, maxLoanId + 1);
  }

  const lastSeenAt = typeof payload.lastSeenAt === "number" ? payload.lastSeenAt : Date.now();
  const elapsed = Math.max(0, Date.now() - lastSeenAt);
  const offlineSeconds = Math.floor(elapsed / PAYOUT_INTERVAL_MS);

  if (offlineSeconds > 0) {
    applySecondTicks(offlineSeconds, "offline");
  }
  tickMarketEvent();
  evaluateAchievements();
}

function setupUiEvents() {
  if (ui.searchInput) {
    ui.searchInput.addEventListener("input", (event) => {
      state.searchTerm = event.target.value;
      if (searchDebounceId !== null) {
        window.clearTimeout(searchDebounceId);
      }
      searchDebounceId = window.setTimeout(() => {
        renderMarket();
        searchDebounceId = null;
      }, SEARCH_DEBOUNCE_MS);
    });
  }

  if (ui.countryFilter) {
    ui.countryFilter.addEventListener("change", (event) => {
      state.selectedCountry = event.target.value;
      renderMarket();
    });
  }

  if (ui.sortFilter) {
    ui.sortFilter.addEventListener("change", (event) => {
      state.sortBy = event.target.value;
      renderMarket();
    });
  }

  if (ui.affordableToggle) {
    ui.affordableToggle.addEventListener("change", (event) => {
      state.affordableOnly = event.target.checked;
      renderMarket();
    });
  }

  if (ui.marketList) {
    ui.marketList.addEventListener("scroll", queueMarketLoadOnScroll, { passive: true });
    ui.marketList.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      const watchButton = target.closest(".watch-btn");
      if (watchButton) {
        const watchId = Number(watchButton.dataset.id);
        if (Number.isInteger(watchId)) {
          toggleWatchlist(watchId);
        }
        return;
      }

      const button = target.closest(".buy-btn");
      if (!button) {
        return;
      }

      const id = Number(button.dataset.id);
      if (Number.isInteger(id)) {
        buyProperty(id);
      }
    });
  }

  if (ui.portfolioList) {
    ui.portfolioList.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      const button = target.closest(".sell-btn");
      if (!button) {
        return;
      }

      const id = Number(button.dataset.id);
      if (Number.isInteger(id)) {
        sellProperty(id);
      }
    });
  }

  if (ui.loanOfferList) {
    ui.loanOfferList.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      const button = target.closest(".take-loan-btn");
      if (!button) {
        return;
      }

      takeLoan(
        String(button.dataset.name || "Loan"),
        Number(button.dataset.amount),
        Number(button.dataset.term),
        Number(button.dataset.rate),
      );
    });
  }

  if (ui.loanList) {
    ui.loanList.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      const repayButton = target.closest(".repay-btn");
      if (repayButton) {
        repayLoanChunk(String(repayButton.dataset.id || ""));
        return;
      }

      const payoffButton = target.closest(".payoff-btn");
      if (payoffButton) {
        payOffLoan(String(payoffButton.dataset.id || ""));
      }
    });
  }

  if (ui.resetDataBtn) {
    ui.resetDataBtn.addEventListener("click", requestResetGameData);
  }

  if (ui.activityClearBtn) {
    ui.activityClearBtn.addEventListener("click", () => {
      state.activityLog = [];
      renderCommandCenter();
      queueSave();
    });
  }

  window.addEventListener("beforeunload", saveState);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      saveState();
    }
  });

  window.addEventListener("resize", resizeCanvas);
}

function startSaveHeartbeat() {
  if (saveHeartbeatId !== null) {
    return;
  }

  saveHeartbeatId = window.setInterval(() => {
    saveState();
  }, SAVE_HEARTBEAT_MS);
}

function update(deltaMs) {
  state.accumulatorMs += deltaMs;
  const secondTicks = Math.floor(state.accumulatorMs / PAYOUT_INTERVAL_MS);

  if (secondTicks > 0) {
    const hadActiveEvent = isEventActive();
    const prevEventId = state.activeEvent ? state.activeEvent.id : "";
    state.accumulatorMs -= secondTicks * PAYOUT_INTERVAL_MS;
    applySecondTicks(secondTicks, "live");
    tickMarketEvent();
    evaluateAchievements();
    syncUi({ includeLists: false });
    const hasActiveEvent = isEventActive();
    const nextEventId = state.activeEvent ? state.activeEvent.id : "";
    if (hadActiveEvent !== hasActiveEvent || prevEventId !== nextEventId) {
      renderMarket();
    }
    queueSave();
  }
}

function createBlobs() {
  const rng = mulberry32(91_827);
  const accents = [
    "rgba(59, 106, 237, 0.14)",
    "rgba(103, 219, 255, 0.12)",
    "rgba(115, 96, 255, 0.11)",
    "rgba(32, 187, 245, 0.08)",
  ];

  return Array.from({ length: 8 }).map(() => ({
    x: rng(),
    y: rng(),
    r: 110 + rng() * 220,
    vx: (rng() - 0.5) * 0.03,
    vy: (rng() - 0.5) * 0.03,
    fill: accents[Math.floor(rng() * accents.length)],
  }));
}

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.floor(window.innerWidth * ratio);
  const height = Math.floor(window.innerHeight * ratio);

  if (gameCanvas.width !== width || gameCanvas.height !== height) {
    gameCanvas.width = width;
    gameCanvas.height = height;
  }
}

function drawBackground(nowMs) {
  const width = gameCanvas.width;
  const height = gameCanvas.height;

  ctx.clearRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#070b18");
  gradient.addColorStop(0.5, "#081229");
  gradient.addColorStop(1, "#050811");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const time = nowMs * 0.00035;
  for (let i = 0; i < blobs.length; i += 1) {
    const blob = blobs[i];
    blob.x += blob.vx;
    blob.y += blob.vy;

    if (blob.x < -0.15 || blob.x > 1.15) {
      blob.vx *= -1;
    }
    if (blob.y < -0.15 || blob.y > 1.15) {
      blob.vy *= -1;
    }

    const pulse = 0.78 + (Math.sin(time + i * 1.7) + 1) * 0.14;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.fillStyle = blob.fill;
    ctx.arc(blob.x * width, blob.y * height, blob.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = "rgba(145, 193, 255, 0.05)";
  ctx.lineWidth = 1;
  const spacing = Math.max(60, Math.floor(width / 22));

  for (let x = 0; x <= width; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let y = 0; y <= height; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}

function frame(nowMs) {
  const deltaMs = nowMs - lastFrame;
  lastFrame = nowMs;

  update(deltaMs);
  drawBackground(nowMs);
  window.requestAnimationFrame(frame);
}

function renderGameToText() {
  const market = state.marketRows.length > 0 ? state.marketRows : getMarketList();
  const owned = getOwnedList();

  const payload = {
    mode: "portfolio-management",
    coordinate_system: "N/A (management simulation UI)",
    cash: state.cash,
    netWorth: getNetWorth(),
    creditScore: Math.round(state.creditScore),
    totalDebt: getTotalDebt(),
    incomePerSecond: getIncomePerSecond(),
    incomePer10m: getIncomePerTick(),
    ownedCount: owned.length,
    activeLoans: state.activeLoans.length,
    watchlistCount: state.watchlist.size,
    achievementsUnlocked: achievementDefs.filter((item) => !!state.achievements[item.id]).length,
    activeEvent: state.activeEvent
      ? {
          id: state.activeEvent.id,
          name: state.activeEvent.name,
          region: state.activeEvent.region,
          multiplier: state.activeEvent.multiplier,
          secondsRemaining: Math.max(0, Math.ceil((state.activeEvent.endsAt - Date.now()) / 1000)),
        }
      : null,
    marketVisibleCount: state.marketVisibleCount,
    marketTotalCount: market.length,
    inGameClock: formatClock(),
    payoutIntervalMinutes: PAYOUT_INTERVAL_MINUTES,
    payoutIntervalSeconds: PAYOUT_TICK_SECONDS,
    loanPaymentIntervalSeconds: PAYOUT_TICK_SECONDS,
    offlinePayoutsEnabled: true,
    lastOfflineGain: state.offlineGain,
    topMarket: market.slice(0, 5).map((item) => ({
      id: item.id,
      name: item.name,
      country: item.country,
      price: item.price,
      upfrontCost: item.upfrontCost,
      netIncome: item.netIncome,
      roiPct: Number((item.roi * 100).toFixed(2)),
      canAfford: item.upfrontCost <= state.cash,
    })),
  };

  return JSON.stringify(payload);
}

window.render_game_to_text = renderGameToText;
window.advanceTime = (ms) => {
  const safeMs = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  update(safeMs);
  drawBackground(performance.now());
  syncUi({ includeLists: false });
};

function init() {
  loadState();
  tickMarketEvent();
  evaluateAchievements();
  populateCountryFilter();
  setupUiEvents();
  startSaveHeartbeat();
  resizeCanvas();
  syncUi();
  saveState();
  window.requestAnimationFrame(frame);
}

init();
