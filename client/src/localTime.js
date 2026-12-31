import { useEffect, useState } from "react";

export function timeGreeting(date = new Date()) {
  return date.getHours() < 12 ? "Good morning" : "Good evening";
}

export function useLocalTime() {
  const [date, setDate] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = new Date();
      setDate(previous => Math.floor(previous.getTime() / 60000) === Math.floor(current.getTime() / 60000) ? previous : current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);
  return date;
}

export function localTimeDetails(date) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Local";
  const city = zone.split("/").at(-1).replaceAll("_", " ");
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit", minute: "2-digit", hour12: true
  }).format(date);
  const offset = new Intl.DateTimeFormat("en-US", { timeZoneName: "shortOffset" })
    .formatToParts(date).find(part => part.type === "timeZoneName")?.value || "Local time";
  return { city, time, offset };
}
