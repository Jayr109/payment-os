// components/WeatherWidget.tsx
import { useWeather } from "../hooks/useWeather";

// Example: New York City coordinates
const WeatherWidget = () => {
  const { data, loading, error } = useWeather(40.71, -74.01);

  if (loading) return <p>Loading weather...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
      <h2>Current Weather</h2>
      <p>Temperature: {data?.temperature}°C</p>
      <p>Wind speed: {data?.windspeed} km/h</p>
    </div>
  );
};

export default WeatherWidget;