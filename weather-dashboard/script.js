
const form = document.getElementById("form");
const cityInput = document.getElementById("city");
const searchBtn = document.getElementById("searchBtn");
const statusArea = document.getElementById("status");
const currentWeather = document.getElementById("currentWeather");
const forecastArea = document.getElementById("forecast");

const weatherDescriptions = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Cloudy",
    45: "Foggy",
    48: "Rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    56: "Freezing drizzle",
    57: "Heavy freezing drizzle",
    61: "Light rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Freezing rain",
    67: "Heavy freezing rain",
    71: "Light snowfall",
    73: "Moderate snowfall",
    75: "Heavy snowfall",
    77: "Snow grains",
    80: "Light rain showers",
    81: "Moderate rain showers",
    82: "Heavy rain showers",
    85: "Snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Heavy thunderstorm with hail"
};

function getWeatherDescription(code) {
    return weatherDescriptions[code] || "Weather conditions unavailable";
}

async function findCity(name) {
    const url =
        "https://geocoding-api.open-meteo.com/v1/search?count=1&name=" +
        encodeURIComponent(name);

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("The city search service is unavailable.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please try another city.");
    }

    const city = data.results[0];

    return {
        name: city.name,
        country: city.country || "",
        latitude: city.latitude,
        longitude: city.longitude
    };
}

async function getWeather(latitude, longitude) {
    const url =
        "https://api.open-meteo.com/v1/forecast" +
        "?latitude=" + latitude +
        "&longitude=" + longitude +
        "&current=temperature_2m,weather_code" +
        "&daily=temperature_2m_max,temperature_2m_min,weather_code" +
        "&forecast_days=5&timezone=auto";

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Could not load the weather forecast.");
    }

    return await response.json();
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function renderCurrentWeather(city, weather) {
    currentWeather.replaceChildren();

    const card = createElement("div", "weather-card");
    const heading = createElement(
        "h2",
        "",
        city.name + (city.country ? ", " + city.country : "")
    );

    const temperature = createElement(
        "p",
        "temperature",
        Math.round(weather.current.temperature_2m) + "°C"
    );

    const description = createElement(
        "p",
        "weather-description",
        getWeatherDescription(weather.current.weather_code)
    );

    card.append(heading, temperature, description);
    currentWeather.appendChild(card);
}

function renderForecast(weather) {
    forecastArea.replaceChildren();

    weather.daily.time.forEach((date, index) => {
        const card = createElement("article", "forecast-card");

        const formattedDate = new Date(date + "T12:00:00")
            .toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short"
            });

        const heading = createElement("h3", "", formattedDate);
        const condition = createElement(
            "p",
            "",
            getWeatherDescription(weather.daily.weather_code[index])
        );

        const maximum = createElement(
            "p",
            "",
            "High: " +
                Math.round(weather.daily.temperature_2m_max[index]) + "°C"
        );

        const minimum = createElement(
            "p",
            "",
            "Low: " +
                Math.round(weather.daily.temperature_2m_min[index]) + "°C"
        );

        card.append(heading, condition, maximum, minimum);
        forecastArea.appendChild(card);
    });
}

async function searchWeather(cityName) {
    const name = cityName.trim();

    if (!name) {
        statusArea.textContent = "Please enter a city name.";
        cityInput.focus();
        return;
    }

    searchBtn.disabled = true;
    statusArea.textContent = "Loading weather...";
    currentWeather.replaceChildren();
    forecastArea.replaceChildren();

    try {
        const city = await findCity(name);
        const weather = await getWeather(
            city.latitude,
            city.longitude
        );

        renderCurrentWeather(city, weather);
        renderForecast(weather);

        statusArea.textContent = "Weather updated successfully.";
        localStorage.setItem("lastCity", city.name);
    } catch (error) {
        statusArea.textContent =
            error instanceof TypeError
                ? "Network problem. Check your internet connection and try again."
                : error.message;
    } finally {
        searchBtn.disabled = false;
    }
}

form.addEventListener("submit", function (event) {
    event.preventDefault();
    searchWeather(cityInput.value);
});

let debounceTimer;

cityInput.addEventListener("input", function () {
    clearTimeout(debounceTimer);

    if (cityInput.value.trim() === "") {
        statusArea.textContent = "";
        return;
    }

    debounceTimer = setTimeout(function () {
        // Wait for the user to finish typing before any optional search.
        // The actual weather request starts when Search is clicked.
    }, 300);
});

const lastCity = localStorage.getItem("lastCity");
cityInput.value = lastCity || "Coimbatore";
searchWeather(cityInput.value);
