const WEATHER_API_KEY = "2f9faa120263d72852c67058e02b1631";

async function getWeather(lat, lon){

    try{

        const response = await fetch(
`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric`
        );

        const data = await response.json();

        console.log("Weather Data:", data);

        if(data.cod !== 200){
            throw new Error(data.message);
        }

        const temp =
        Math.round(data.main.temp);

        const condition =
        data.weather[0].main;

        const humidity =
        data.main.humidity;

        document.getElementById("weather")
        .innerHTML =
        `
        🌡 ${temp}°C<br>
        ☁ ${condition}<br>
        💧 ${humidity}% Humidity
        `;
    }
    catch(error){

        console.error(
            "Weather Error:",
            error
        );

        document.getElementById("weather")
        .innerText =
        "Weather unavailable";
    }
}