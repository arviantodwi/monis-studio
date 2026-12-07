import { describe, expect, it } from 'vite-plus/test';
import { createWallPlacement, deskCutouts } from './desk-placement';

const rooms = {
  day: { left: 495.5, right: 1078, back: [493.5, 578], step: 667 },
  night: { left: 499, right: 1086, back: [498.5, 579.5], step: 670 },
} as const;

for (const [name, art] of Object.entries(deskCutouts)) {
  for (const theme of ['day', 'night'] as const) {
    describe(`${name} in the ${theme} room`, () => {
      const floor = rooms[theme];
      const wall = createWallPlacement(art, { width: 1352, height: 760 }, theme, true)!;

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
        expect(wall.containsFloor({ x: 800, y: 627 })).toBe(true);
        expect(wall.containsFloor({ x: 800, y: 755 })).toBe(true);
        expect(wall.containsFloor({ x: 800, y: 220 })).toBe(false);
        expect(wall.containsFloor({ x: 1100, y: 685 })).toBe(false);
        expect(wall.containsFloor({ x: 1100, y: 740 })).toBe(true);
      });
    });
  }
}
