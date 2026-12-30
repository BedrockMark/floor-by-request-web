import { describe, expect, it } from "vitest";
import { LobbyRide, guests, stops, tick } from "./lobbyRide";

describe("Lobby showcase", () => {
  it("rotates guests and never sends a rider to their starting floor", () => {
    const ride = new LobbyRide(() => 0.5);
    expect(guests.length).toBeGreaterThan(stops.length);
    expect(new Set(ride.waiting.map((p) => p.guest)).size).toBe(stops.length);
    ride.waiting.forEach(({ to }, floor) => expect(to).not.toBe(floor));
    const first = ride.passenger;
    for (let i = 0; i < 4 / tick; i++) ride.step();
    expect(ride.waiting[0].guest).not.toBe(first.guest);
    expect(ride.passenger).toBe(first);
  });

  it.each([0.1, 0.5, 0.99])("coasts and reopens at the requested stop over repeated trips (%s)", (choice) => {
    const ride = new LobbyRide(() => choice);
    for (let trip = 0; trip < 6; trip++) {
      const { lift, passenger } = ride;
      let coasted = false;
      let sawArrival = false;
      for (let step = 0; step < 10 / tick; step++) {
        const speed = Math.abs(lift.vel);
        ride.step();
        if (lift.state === "MOVING" && Math.abs(lift.vel) < speed) coasted = true;
        if (!sawArrival && ride.phase === "arrival") {
          sawArrival = true;
          expect(lift.floorIndex).toBe(passenger.to);
          expect(lift.door).toBe(1);
          expect(lift.lastPerfect).toBe(choice >= 0.25);
        }
        if (sawArrival && ride.phase === "request") break;
      }
      expect(coasted).toBe(true);
      expect(sawArrival).toBe(true);
      expect(ride.phase).toBe("request");
      expect(ride.from).toBe(passenger.to);
      expect(ride.passenger.guest).not.toBe(passenger.guest);
    }
  });
});
