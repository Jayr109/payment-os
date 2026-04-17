// hooks/useWeather.ts
import { useState, useEffect } from "react";
import type { WeatherState } from "../app/api/type/weather";

export function useWeather(lat: number, lon: number): WeatherState {
  const [state, setState] = useState<WeatherState>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
        );
        if (!res.ok) throw new Error("Failed to fetch weather");
        const json = await res.json();
        setState({ data: json.current_weather, loading: false, error: null });
      } catch (err) {
        setState({ data: null, loading: false, error: (err as Error).message });
      }
    };
    fetchWeather();
  }, [lat, lon]);

  return state;
}