import { describe, expect, it } from "vitest";
import { LobbyRide, guests, shuffleRooms, stops, tick } from "./lobbyRide";

describe("Lobby showcase", () => {
  it("changes the upper rooms without moving the Lobby or duplicating a room", () => {
    let current = stops;
    for (const choice of [0, .999, .5, .15]) {
      const next = shuffleRooms(current, () => choice);
      expect(next[0]).toBe(stops[0]);
      expect(new Set(next.map((room) => room.id)).size).toBe(stops.length);
      expect(next.slice(1).every((room) => !current.includes(room))).toBe(true);
      current = next;
    }
    expect(stops[3].id).toBe("F06");
  });

  it("rotates guests and never sends a rider to their starting floor", () => {
    const ride = new LobbyRide(() => 0.5);
    expect(guests.length).toBeGreaterThan(stops.length);
    expect(new Set(ride.waiting.map((p) => p.guest)).size).toBe(stops.length);
    ride.waiting.forEach(({ to }, floor) => expect(to).not.toBe(floor));
    const first = ride.passenger;
    ride.advance(4);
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
        ride.advance(tick);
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

  it("uses the same timeline across frame rates and does not jump after pausing", () => {
    const sample = (fps: number) => {
      const ride = new LobbyRide(() => 0.99);
      for (let i = 0; i < fps * 3; i++) ride.advance(1 / fps);
      const y = ride.position;
      expect(ride.phase).toBe("riding");
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(ride.passenger.to);
      ride.advance(0);
      expect(ride.position).toBe(y);
      return y;
    };
    const baseline = sample(60);
    for (const fps of [30, 90, 120, 144]) expect(sample(fps)).toBeCloseTo(baseline, 6);
  });

  it("renders between physics steps without changing the lift simulation", () => {
    const ride = new LobbyRide(() => 0.99);
    ride.advance(tick * 360.1);
    const y = ride.position;
    const simulated = ride.lift.pos;
    ride.advance(tick / 2);
    expect(ride.lift.pos).toBe(simulated);
    expect(ride.position).toBeGreaterThan(y);
    expect(ride.position).toBeLessThan(simulated);
  });

  it("fades announcements at handoffs and never crosses a closed door", () => {
    const ride = new LobbyRide(() => 0.2);
    let exchanges = 0;
    for (let frame = 0; frame < 900; frame++) {
      const before = ride.phase;
      const opacity = ride.announcement.opacity;
      ride.advance(1 / 60);
      if (ride.phase === "boarding" || ride.phase === "leaving") expect(ride.door).toBe(1);
      if (ride.phase === "riding") expect(ride.announcement.opacity).toBe(0);
      if (before === "leaving" && ride.phase === "request") {
        exchanges++;
        expect(opacity).toBeLessThan(0.02);
        expect(ride.announcement.opacity).toBeLessThan(0.05);
      }
    }
    expect(exchanges).toBeGreaterThanOrEqual(2);
  });
});
