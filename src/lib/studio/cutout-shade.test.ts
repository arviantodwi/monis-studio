import { expect, it } from 'vite-plus/test';
import { cutoutLightColors, lightStops } from './cutout-shade';

it('bakes each photographed room light into the cutout gradient', () => {
  expect(lightStops(0)).toEqual(['rgb(255 255 255)', 'rgb(255 255 255)', 'rgb(255 255 255)']);
  expect(lightStops(1)).toEqual(['rgb(59 108 130)', 'rgb(71 57 41)', 'rgb(214 156 96)']);
  const midpoint = lightStops(0.5);
  expect(midpoint[0]).toBe('rgb(157 182 193)');
  expect(midpoint[1]).toBe('rgb(163 156 148)');
  expect(midpoint[2]).toBe('rgb(235 206 176)');
});

it('keeps the monitor lighter than every furniture piece', () => {
  expect(cutoutLightColors('monitor')).toEqual(lightStops(0.28));
  for (const category of ['desk', 'chair', 'lamp'] as const) {
    expect(cutoutLightColors(category)).toEqual(lightStops(0.85));
  }
});
