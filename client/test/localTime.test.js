import test from "node:test";
import assert from "node:assert/strict";
import { timeGreeting, localTimeDetails } from "../src/localTime.js";

test("greetings use local hours and never say good night", () => {
  for (let hour = 0; hour < 24; hour++) {
    assert.equal(timeGreeting(new Date(2026, 0, 1, hour)), hour < 12 ? "Good morning" : "Good evening");
  }
});

test("local clock includes a city, time and offset", () => {
  const { city, time, offset } = localTimeDetails(new Date(2026, 0, 1, 9, 30));
  assert.ok(city && time && offset);
});
