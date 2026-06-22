# API Services Dashboard

A responsive web application that displays real-time Calgary weather and provides
live currency conversion — built as a portfolio project using vanilla JavaScript
and two free external APIs.

---

## Features

- **Live Calgary weather** — temperature, condition, wind speed, and timestamp
- **Currency converter** — supports 10 currencies with live exchange rates
- **localStorage caching** — API responses are cached for 10 minutes, so the page
  loads instantly on repeat visits without making unnecessary requests
- **Rate limiting** — prevents rapid consecutive API calls (3-second cooldown)
- **Responsive design** — works on desktop and mobile

---

## Technologies

| Layer      | Technology                  |
|------------|-----------------------------|
| Markup     | HTML5                       |
| Styling    | CSS3                        |
| Logic      | JavaScript (ES6+)           |
| Icons      | Font Awesome 6              |
| Weather    | Open-Meteo API              |
| Currency   | open.er-api.com             |

---

## APIs Used

### Open-Meteo (Weather)
- **URL:** https://api.open-meteo.com/v1/forecast
- **Auth:** No API key required
- **Docs:** https://open-meteo.com/en/docs
- Returns current weather for a given latitude/longitude including temperature,
  wind speed, and WMO weather code.

### open.er-api.com (Currency)
- **URL:** https://open.er-api.com/v6/latest/{base}
- **Auth:** No API key required for the free tier
- **Docs:** https://www.exchangerate-api.com/docs/free
- Returns exchange rates for a base currency against all supported currencies.

---

## Project Structure

```
assignment-2/
├── index.html       # Main HTML page
├── style.css        # Stylesheet
├── script.js        # Application logic
├── config.js        # Configuration constants (city, coordinates, cache settings)
├── .env             # Environment variables — not committed to GitHub
├── .gitignore       # Excludes .env and other sensitive files
└── README.md        # Project documentation
```

---

## Setup & Usage

1. Clone or download this repository.
2. Open `index.html` in any modern browser — no build tools or server required.
3. The dashboard will automatically load Calgary weather and a default CAD → USD
   conversion on startup.

> **Note:** The `.env` file is included locally for documentation purposes and to
> demonstrate best practices for API key protection. Since both APIs used in this
> project have free tiers that require no key, no sensitive credentials are at risk.
> If a key-based API were used, those values would be stored in `.env` and loaded
> via a backend or build tool — never hard-coded in client-side JavaScript.

---

## Caching & Rate Limiting

| Setting                 | Value       | Configured in |
|-------------------------|-------------|---------------|
| Weather cache duration  | 10 minutes  | `config.js`   |
| Currency cache duration | 10 minutes  | `config.js`   |
| Rate limit delay        | 3 seconds   | `config.js`   |

Cached data is stored in `localStorage` under the following keys:

- `weatherData` / `weatherTimestamp`
- `currencyData_{FROM}` / `currencyTimestamp_{FROM}`

---

## Supported Currencies

CAD · USD · EUR · GBP · JPY · AUD · CHF · CNY · INR · NZD

---
