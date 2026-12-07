import { deskCutouts } from './desk-placement';

export const desks = [
  {
    id: 'oak-sit-stand',
    name: 'Oak Sit-Stand',
    spec: `Electric · ${deskCutouts.oak.catalogWidthsCm.join('–')} cm`,
    weeklyCents: 3400,
    image: '/studio/desks/sit-stand-oak.png',
    art: deskCutouts.oak,
    available: true,
  },
  {
    id: 'chalk-sit-stand',
    name: 'Chalk Sit-Stand',
    spec: `Electric · ${deskCutouts.chalk.catalogWidthsCm.join('–')} cm`,
    weeklyCents: 1900,
    image: '/studio/desks/sit-stand-birch.png',
    art: deskCutouts.chalk,
    available: true,
  },
  {
    id: 'walnut-corner',
    name: 'Walnut Corner',
    spec: 'Electric · 160 cm',
    weeklyCents: 4600,
    image: '/studio/desks/walnut-corner.png',
    available: false,
  },
  {
    id: 'slate-fixed',
    name: 'Slate Fixed',
    spec: 'Fixed height · 160 cm',
    weeklyCents: 2200,
    image: '/studio/desks/slate-fixed.png',
    available: false,
  },
] as const;

export type Desk = (typeof desks)[number];
export type AvailableDesk = Extract<Desk, { available: true }>;
export const availableDeskCutouts = desks.flatMap((desk) => (desk.available ? [desk.art] : []));

export function availableDesk(id: unknown) {
  return desks.find((desk): desk is AvailableDesk => desk.available && desk.id === id);
}
