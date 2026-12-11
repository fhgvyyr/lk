import { useCallback, useEffect, useState } from "react";
import { fetchLiveWeather } from "../services/api";
import type { UserSettings, WeatherData } from "../types/humu";

export function useLiveTimeAndWeather(settings: UserSettings) {
  const [now, setNow] = useState(() => new Date());
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Live system clock every second
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const loadWeather = useCallback(async () => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      if (settings.manualWeatherCity) {
        const data = await fetchLiveWeather({
          lat: settings.manualWeatherCity.latitude,
          lon: settings.manualWeatherCity.longitude,
          location: settings.manualWeatherCity.label,
        });
        setWeather(data);
        setWeatherLoading(false);
        return;
      }

      // Try browser Geolocation first for accurate local weather
      const coords = await new Promise<{ lat: number; lon: number } | null>((resolve) => {
        if (!("geolocation" in navigator)) {
          resolve(null);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) =>
            resolve({
              lat: pos.coords.latitude,
              lon: pos.coords.longitude,
            }),
          () => resolve(null),
          { timeout: 5500, maximumAge: 300000 }
        );
      });

      const data = coords
        ? await fetchLiveWeather({ lat: coords.lat, lon: coords.lon })
        : await fetchLiveWeather();
      setWeather(data);
    } catch (err) {
      const msg =
        !navigator.onLine
          ? "ইন্টারনেট সংযোগ বন্ধ থাকায় লাইভ আবহাওয়া আপডেট করা যাচ্ছে না।"
          : err instanceof Error
          ? err.message
          : "আবহাওয়া তথ্য পাওয়া যাচ্ছে না — Settings > Permissions থেকে Location চালু করুন অথবা শহর বেছে নিন।";
      setWeatherError(msg);
    } finally {
      setWeatherLoading(false);
    }
  }, [settings.manualWeatherCity]);

  useEffect(() => {
    loadWeather();
    const interval = window.setInterval(loadWeather, 15 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [loadWeather]);

  const formattedTime = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: !settings.clock24h,
  }).format(now);

  const formattedDate = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(now);

  const displayTemp =
    weather !== null
      ? settings.tempUnit === "F"
        ? `${Math.round((weather.temperatureC * 9) / 5 + 32)}°F`
        : `${weather.temperatureC}°C`
      : null;

  return {
    now,
    formattedTime,
    formattedDate,
    weather,
    displayTemp,
    weatherLoading,
    weatherError,
    refreshWeather: loadWeather,
  };
}
