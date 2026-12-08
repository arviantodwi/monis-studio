import { describe, expect, it } from 'vite-plus/test';
import { deskCutouts } from '@/config/studio/desk-cutouts';
import { createRoomFloor, createWallPlacement } from './desk-placement';

// The wall/floor seam in the updated photos at half native resolution.
const floor = { left: 504.5, right: 1097, top: 586, step: 676.5 };

for (const [name, art] of Object.entries(deskCutouts)) {
  describe(`${name} along the shared wall`, () => {
    const wall = createWallPlacement(art, { width: 1376, height: 768 }, true)!;

    it('keeps its calibrated width and rear-foot anchor on the photograph from 1024px to ultrawide', () => {
      for (const [width, height] of [
        [1024, 768],
        [1024, 900],
        [1280, 720],
        [1440, 900],
        [1920, 1080],
        [2560, 1080],
        [3440, 1440],
      ]) {
        const room = { width: width - 40, height: height - 108 };
        const scale = Math.max(room.width / 1376, room.height / 768);
        const cropped = createWallPlacement(art, room, true)!;
        for (const t of [0.4, 0.5, 0.65]) {
          const reference = wall.geometry(t);
          const pose = cropped.geometry(t);
          expect(pose.width).toBeCloseTo(reference.width * scale);
          expect(pose.height).toBeCloseTo(reference.height * scale);
          expect(pose.left).toBeCloseTo(reference.left * scale + (room.width - 1376 * scale) / 2);
          expect(pose.top).toBeCloseTo(reference.top * scale + room.height - 768 * scale);
        }
      }
    });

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
          const fraction = (padX - floor.left) / (floor.right - floor.left);
          expect(padY).toBeCloseTo(floor.top + fraction * (floor.step - floor.top));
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

it('projects saved chair coordinates and the ottoman through the same crop as the new photos', () => {
  const saved = { x: 229 / 1352, y: 656 / 760 };
  for (const room of [
    { width: 1024, height: 850 },
    { width: 1920, height: 700 },
  ]) {
    const cover = Math.max(room.width / 2752, room.height / 1536);
    const left = (room.width - 2752 * cover) / 2;
    const top = room.height - 1536 * cover;
    const floor = createRoomFloor(room, true);
    const contact = floor.fromPhoto(saved);
    // An old save keeps its position; the remeasured crest has its own native vertex.
    expect(contact.x).toBeCloseTo(left + 466.1 * cover, 0);
    expect(contact.y).toBeCloseTo(top + 1329.8 * cover, 0);
    expect(floor.foreground).toContainEqual({ x: left + 475 * cover, y: top + 1330 * cover });
    expect(floor.toPhoto(contact).x).toBeCloseTo(saved.x);
    expect(floor.toPhoto(contact).y).toBeCloseTo(saved.y);
    expect(floor.bottom).toBeLessThanOrEqual(room.height);
  }
});
