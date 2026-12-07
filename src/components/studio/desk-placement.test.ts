import { describe, expect, it } from 'vite-plus/test';
import { createRoomFloor, createWallPlacement, deskCutouts } from './desk-placement';

// Pencil's two surveyed wall segments in the replacement JPEGs' native frame.
const rooms = {
  day: { left: 504.296, right: 1097.136, back: [502.26, 585.515], step: 676.095 },
  night: { left: 507.858, right: 1105.278, back: [507.349, 587.041], step: 679.148 },
} as const;

for (const [name, art] of Object.entries(deskCutouts)) {
  for (const theme of ['day', 'night'] as const) {
    describe(`${name} in the ${theme} room`, () => {
      const floor = rooms[theme];
      const wall = createWallPlacement(art, { width: 1376, height: 768 }, theme, true)!;

      it('keeps both rear feet on the wall, including at both stops', () => {
        const left = wall.geometry(-1);
        const right = wall.geometry(2);
        expect(left.left + (art.leftRearFoot.x / art.width) * left.width).toBeCloseTo(floor.left);
        const frontFootX = name === 'oak' ? 48 : 99;
        expect(left.left + (frontFootX / art.width) * left.width).toBeLessThan(floor.left);
        expect(right.left + right.width).toBeCloseTo(floor.right);
        for (const pose of [left, wall.geometry(0.5), right]) {
          const scale = pose.width / art.width;
          for (const foot of [art.leftRearFoot, art.rightRearFoot]) {
            const padX = pose.left + foot.x * scale;
            const padY = pose.top + (foot.y + pose.shear * foot.x) * scale;
            const fraction = (padX - floor.back[0]) / (floor.right - floor.back[0]);
            expect(padY).toBeCloseTo(floor.back[1] + fraction * (floor.step - floor.back[1]));
          }
        }
      });

      it('tracks the grabbed tabletop pixel horizontally and stops at the wall ends', () => {
        const initial = wall.geometry(0.5);
        const fraction = 0.46;
        const imageX = fraction * art.width;
        for (const dx of [0, 10]) {
          const x = initial.left + fraction * initial.width + dx;
          const pose = wall.geometry(wall.positionAtX(x, imageX));
          expect(pose.left + fraction * pose.width).toBeCloseTo(x);
          if (dx === 0) expect(pose.t).toBeCloseTo(initial.t);
        }
        expect(wall.positionAtX(-1000, imageX)).toBe(wall.geometry(0).t);
        expect(wall.positionAtX(2000, imageX)).toBe(wall.geometry(1).t);
      });

      it('recognizes the floor and the step for catalog drops', () => {
        expect(wall.containsFloor({ x: 814, y: 630 })).toBe(false);
        expect(wall.containsFloor({ x: 814, y: 636 })).toBe(true);
        expect(wall.containsFloor({ x: 814, y: 765 })).toBe(true);
        expect(wall.containsFloor({ x: 814, y: 770 })).toBe(false);
        expect(wall.containsFloor({ x: 1120, y: 695 })).toBe(false);
        expect(wall.containsFloor({ x: 1120, y: 750 })).toBe(true);
      });
    });
  }
}

it('projects saved chair coordinates and the ottoman through the same crop as the new photos', () => {
  const saved = { x: 229 / 1352, y: 656 / 760 };
  for (const room of [
    { width: 1024, height: 850 },
    { width: 1920, height: 700 },
  ]) {
    const cover = Math.max(room.width / 1376, room.height / 768);
    const floor = createRoomFloor(room, 'day', true);
    const contact = floor.fromPhoto(saved);
    // The corner of the throw measured on the new photograph is (233.1, 664.9).
    expect(contact.x).toBeCloseTo((room.width - 1376 * cover) / 2 + 233.1 * cover, 0);
    expect(contact.y).toBeCloseTo(room.height - 768 * cover + 664.9 * cover, 0);
    expect(floor.foreground).toContainEqual(contact);
    expect(floor.toPhoto(contact).y).toBeCloseTo(saved.y);
    expect(floor.bottom).toBeLessThanOrEqual(room.height);
  }
});
