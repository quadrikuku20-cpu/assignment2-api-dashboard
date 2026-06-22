/*
 * CALGARY WEATHER & CURRENCY DASHBOARD
 * Author: AbdulQuadri Kuku
 * Description:
 * Displays weather information for any city and
 * provides real-time currency conversion.
 * Features: city search, geocoding, localStorage
 * caching, rate limiting.
 * ===============================================
 */

/*
 * DOM ELEMENTS
 */

const weatherResult = document.getElementById("weatherResult");
const weatherStatus = document.getElementById("weatherStatus");
const refreshWeatherBtn = document.getElementById("refreshWeather");
const cityInput = document.getElementById("cityInput");
const searchCityBtn = document.getElementById("searchCityBtn");

const amountInput = document.getElementById("amount");
const fromCurrency = document.getElementById("fromCurrency");
const toCurrency = document.getElementById("toCurrency");
const convertBtn = document.getElementById("convertBtn");
const swapBtn = document.getElementById("swapBtn");
const exchangeRate = document.getElementById("exchangeRate");
const conversionResult = document.getElementById("conversionResult");
const currencyStatus = document.getElementById("currencyStatus");

/*
 * SUPPORTED CURRENCIES
 */

const currencies = [
    "CAD",
    "USD",
    "EUR",
    "GBP",
    "JPY",
    "AUD",
    "CHF",
    "CNY",
    "INR",
    "NGN"
];

/*
 * RATE LIMITING
 * Tracks the last time each API was called.
 * Prevents repeated calls within RATE_LIMIT_DELAY ms.
 */

let lastWeatherCall = 0;
let lastCurrencyCall = 0;

/*
 * ACTIVE LOCATION
 * Stores the currently displayed city's coordinates.
 * Defaults to Calgary on load.
 */

let activeLocation = {
    city: CONFIG.CITY,
    latitude: CONFIG.LATITUDE,
    longitude: CONFIG.LONGITUDE
};

/*
 * POPULATE CURRENCY DROPDOWNS
 */

function populateCurrencies() {
    currencies.forEach(currency => {
        const option1 = document.createElement("option");
        option1.value = currency;
        option1.textContent = currency;
        fromCurrency.appendChild(option1);

        const option2 = document.createElement("option");
        option2.value = currency;
        option2.textContent = currency;
        toCurrency.appendChild(option2);
    });

    fromCurrency.value = "CAD";
    toCurrency.value = "USD";
}

/*
 * WEATHER ICONS
 * Maps WMO weather codes to emoji icons.
 */

function getWeatherIcon(code) {
    if (code === 0) return "☀️";
    if (code <= 3) return "⛅";
    if (code <= 67) return "🌧️";
    if (code <= 77) return "❄️";
    return "🌥️";
}

/*
 * WEATHER DESCRIPTIONS
 * Maps WMO weather codes to human-readable text.
 */

function getWeatherDescription(code) {
    if (code === 0) return "Clear Sky";
    if (code === 1) return "Mainly Clear";
    if (code === 2) return "Partly Cloudy";
    if (code === 3) return "Overcast";
    if (code <= 9) return "Foggy";
    if (code <= 19) return "Drizzle";
    if (code <= 29) return "Rain";
    if (code <= 39) return "Snow";
    if (code <= 49) return "Fog";
    if (code <= 59) return "Drizzle";
    if (code <= 67) return "Rain";
    if (code <= 77) return "Snow";
    if (code <= 82) return "Rain Showers";
    if (code <= 86) return "Snow Showers";
    if (code <= 99) return "Thunderstorm";
    return "Unknown";
}

/*
 * DISPLAY WEATHER
 * Renders weather data into the DOM.
 */

function displayWeather(data, cityName) {
    const weather = data.current_weather;
    const icon = getWeatherIcon(weather.weathercode);
    const description = getWeatherDescription(weather.weathercode);

    weatherResult.innerHTML = `
    <div class="weather-card">
      <div class="weather-icon">${icon}</div>
      <h3>${cityName}</h3>
      <p><strong>Temperature:</strong> ${weather.temperature}°C</p>
      <p><strong>Condition:</strong> ${description}</p>
      <p><strong>Wind Speed:</strong> ${weather.windspeed} km/h</p>
      <p><strong>Recorded:</strong> ${weather.time}</p>
    </div>
  `;
}

/*
 * GEOCODE CITY
 * Uses the Open-Meteo geocoding API to convert
 * a city name into latitude and longitude.
 * Returns an object with { city, latitude, longitude }
 * or null if the city was not found.
 */

async function geocodeCity(cityName) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;

    const response = await fetch(url);
    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        return null;
    }

    const result = data.results[0];

    return {
        city: `${result.name}, ${result.country}`,
        latitude: result.latitude,
        longitude: result.longitude
    };
}

/*
 * SEARCH CITY
 * Called when the user clicks the Search button
 * or presses Enter in the city input.
 * Geocodes the input, then fetches weather for that city.
 */

async function searchCity() {
    const query = cityInput.value.trim();

    if (!query) {
        weatherStatus.textContent = "Please enter a city name.";
        return;
    }

    try {
        searchCityBtn.disabled = true;
        searchCityBtn.textContent = "Searching...";
        weatherStatus.textContent = `Looking up "${query}"...`;

        const location = await geocodeCity(query);

        if (!location) {
            weatherStatus.textContent = `City "${query}" not found. Please try another name.`;
            searchCityBtn.disabled = false;
            searchCityBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> Search';
            return;
        }

        /* Update active location and force a fresh fetch */
        activeLocation = location;
        lastWeatherCall = 0;

        /* Clear cache for new location so fresh data loads */
        localStorage.removeItem("weatherData");
        localStorage.removeItem("weatherTimestamp");

        searchCityBtn.disabled = false;
        searchCityBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> Search';

        await fetchWeather();

    } catch (error) {
        weatherStatus.textContent = "City search failed. Please try again.";
        searchCityBtn.disabled = false;
        searchCityBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> Search';
        console.error(error);
    }
}

/*
 * FETCH WEATHER DATA
 * Checks localStorage cache first.
 * Only calls the API if cache is missing or expired.
 * Rate limiting prevents calls within RATE_LIMIT_DELAY ms.
 */

async function fetchWeather() {
    const now = Date.now();

    /* --- Rate limiting check --- */
    if (now - lastWeatherCall < CONFIG.RATE_LIMIT_DELAY) {
        weatherStatus.textContent = "Please wait a moment before refreshing.";
        return;
    }

    /* --- Load from cache if still valid --- */
    const cachedData = localStorage.getItem("weatherData");
    const cachedTimestamp = localStorage.getItem("weatherTimestamp");
    const cachedCity = localStorage.getItem("weatherCity");
    const cacheAge = now - Number(cachedTimestamp);

    if (
        cachedData &&
        cachedTimestamp &&
        cachedCity === activeLocation.city &&
        cacheAge < CONFIG.WEATHER_CACHE_DURATION
    ) {
        displayWeather(JSON.parse(cachedData), cachedCity);
        weatherStatus.textContent = `Loaded from cache — updated at ${new Date(Number(cachedTimestamp)).toLocaleTimeString()}`;
        return;
    }

    /* --- Fetch fresh data from API --- */
    try {
        refreshWeatherBtn.disabled = true;
        refreshWeatherBtn.textContent = "Loading...";
        weatherStatus.textContent = `Retrieving weather for ${activeLocation.city}...`;

        lastWeatherCall = now;

        const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${activeLocation.latitude}&longitude=${activeLocation.longitude}&current_weather=true`
        );

        const data = await response.json();

        localStorage.setItem("weatherData", JSON.stringify(data));
        localStorage.setItem("weatherTimestamp", Date.now());
        localStorage.setItem("weatherCity", activeLocation.city);

        displayWeather(data, activeLocation.city);

        weatherStatus.textContent = `Updated at ${new Date().toLocaleTimeString()}`;
        refreshWeatherBtn.disabled = false;
        refreshWeatherBtn.textContent = "↻ Refresh";

    } catch (error) {
        weatherStatus.textContent = "Unable to load weather information.";
        refreshWeatherBtn.disabled = false;
        refreshWeatherBtn.textContent = "↻ Refresh";
        console.error(error);
    }
}

/*
 * CURRENCY CONVERSION
 * Checks localStorage cache first (keyed by "from" currency).
 * Only calls the API if cache is missing or expired.
 * Rate limiting prevents calls within RATE_LIMIT_DELAY ms.
 */

async function convertCurrency() {
    const now = Date.now();
    const amount = Number(amountInput.value);
    const from = fromCurrency.value;
    const to = toCurrency.value;

    /* --- Same currency check --- */
    if (from === to) {
        currencyStatus.textContent = "Please select different currencies.";
        return;
    }

    /* --- Rate limiting check --- */
    if (now - lastCurrencyCall < CONFIG.RATE_LIMIT_DELAY) {
        currencyStatus.textContent = "Please wait a moment before converting again.";
        return;
    }

    /* --- Load from cache if still valid --- */
    const cacheKey = `currencyData_${from}`;
    const cachedRates = localStorage.getItem(cacheKey);
    const cachedTimestamp = localStorage.getItem(`currencyTimestamp_${from}`);
    const cacheAge = now - Number(cachedTimestamp);

    if (cachedRates && cachedTimestamp && cacheAge < CONFIG.CURRENCY_CACHE_DURATION) {
        const rates = JSON.parse(cachedRates);
        const rate = rates[to];
        const convertedAmount = amount * rate;

        renderCurrencyResult(from, to, amount, rate, convertedAmount);
        currencyStatus.textContent = `Loaded from cache — updated at ${new Date(Number(cachedTimestamp)).toLocaleTimeString()}`;
        return;
    }

    /* --- Fetch fresh data from API --- */
    try {
        convertBtn.disabled = true;
        convertBtn.textContent = "Converting...";
        currencyStatus.textContent = "Fetching latest exchange rate...";

        lastCurrencyCall = now;

        const response = await fetch(`https://open.er-api.com/v6/latest/${from}`);
        const data = await response.json();

        localStorage.setItem(cacheKey, JSON.stringify(data.rates));
        localStorage.setItem(`currencyTimestamp_${from}`, Date.now());

        const rate = data.rates[to];
        const convertedAmount = amount * rate;

        renderCurrencyResult(from, to, amount, rate, convertedAmount);

        currencyStatus.textContent = `Updated at ${new Date().toLocaleTimeString()}`;
        convertBtn.disabled = false;
        convertBtn.textContent = "Convert Currency";

    } catch (error) {
        currencyStatus.textContent = "Currency conversion failed.";
        convertBtn.disabled = false;
        convertBtn.textContent = "Convert Currency";
        console.error(error);
    }
}

/*
 * RENDER CURRENCY RESULT
 * Separates display logic from fetch logic.
 */

function renderCurrencyResult(from, to, amount, rate, convertedAmount) {
    exchangeRate.innerHTML = `
    <div class="rate-box">
      <strong>Exchange Rate:</strong>
      1 ${from} = ${rate.toFixed(4)} ${to}
    </div>
  `;

    conversionResult.innerHTML = `
    <div class="result-box">
      <strong>Conversion Result:</strong><br>
      ${amount} ${from} = ${convertedAmount.toFixed(2)} ${to}
    </div>
  `;
}

/*
 * SWAP CURRENCIES
 */

function swapCurrencies() {
    const temp = fromCurrency.value;
    fromCurrency.value = toCurrency.value;
    toCurrency.value = temp;
    convertCurrency();
}

/*
 * EVENT LISTENERS
 */

refreshWeatherBtn.addEventListener("click", fetchWeather);
convertBtn.addEventListener("click", convertCurrency);
swapBtn.addEventListener("click", swapCurrencies);
searchCityBtn.addEventListener("click", searchCity);

/* Allow pressing Enter in the city input to trigger search */
cityInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        searchCity();
    }
});

/*
 * APPLICATION STARTUP
 */

populateCurrencies();
convertCurrency();