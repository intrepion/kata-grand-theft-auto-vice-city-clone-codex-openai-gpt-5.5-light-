import { describe, expect, it, vi } from 'vitest';
import { createNeonHarborApp } from '../../src/neonHarborApp';
import { activeVehicle, claimNearestVehicle, collectPackage, completeDeliveryRun,
  createInitialState, deliverPackage, exitVehicle, startDeliveryRun,
  populateCityLife, updateCityLife, updateOnFootPlayer, updatePursuitClear, updateVehicleDriving } from '../../src/gameState';

const forward={forward:true,backward:false,left:false,right:false,sprint:false};
describe('state guards and bounds',()=>{
  it('keeps delivery sequential and requires transport at pickup',()=>{
    const idle=createInitialState();
    expect(collectPackage(idle)).toEqual(idle);
    expect(deliverPackage(idle)).toEqual(idle);
    expect(completeDeliveryRun(idle)).toEqual(idle);
    const started=startDeliveryRun(idle);
    expect(startDeliveryRun(started)).toEqual(started);
    expect(collectPackage(started)).toEqual(started);
    expect(updateVehicleDriving(idle,forward,1)).toEqual(idle);
    expect(exitVehicle(idle)).toEqual(idle);
  });
  it('blocks claiming a distant or already occupied vehicle',()=>{
    const idle=createInitialState();
    const far=structuredClone(idle);
    far.player.position.x=60;
    expect(claimNearestVehicle(far).player.inVehicleId).toBeNull();
    const driving=claimNearestVehicle(idle);
    expect(driving.player.inVehicleId).toBe('sunray');
    expect(claimNearestVehicle(driving)).toEqual(driving);
    expect(updateOnFootPlayer(driving,forward,1)).toEqual(driving);
  });
  it('clamps driving impacts to city bounds and records damage',()=>{
    const driving=claimNearestVehicle(createInitialState());
    const car=activeVehicle(driving)!;
    car.position.z=7.49;car.heading=0;car.speed=12;
    const updated=updateVehicleDriving(driving,forward,0.1);
    const bounced=activeVehicle(updated)!;
    expect(bounced.position.z).toBe(7.5);
    expect(bounced.damage).toBeGreaterThan(0);
    expect(bounced.speed).toBeLessThan(0);
    expect(car.damage).toBe(0);
  });
  it('wraps traffic to the far end without growing the city fleet',()=>{
    const city=populateCityLife(createInitialState());
    const traffic=city.vehicles.find(car=>car.kind==='traffic')!;
    traffic.position.z=6.99;traffic.heading=0;traffic.speed=2;
    const next=updateCityLife(city,0.1);
    expect(next.vehicles.find(car=>car.id===traffic.id)!.position.z).toBe(-7);
    expect(next.vehicles).toHaveLength(city.vehicles.length);
  });
});

describe('alternatives and lifecycle', () => {
  it('selects the nearest available vehicle without changing the original fleet', () => {
    const initial = createInitialState();
    const [car] = initial.vehicles;
    initial.vehicles.push(
      { ...car, id: 'unavailable', occupied: true, position: {x:0.1,y:0.35,z:0} },
      { ...car, id: 'nearer', position: {x:0.8,y:0.35,z:0} }
    );
    const claimed = claimNearestVehicle(initial);
    expect(claimed.player.inVehicleId).toBe('nearer');
    expect(initial.player.inVehicleId).toBeNull();
    expect(initial.vehicles.find(entry => entry.id === 'nearer')!.occupied).toBe(false);
  });

  it('preserves an unrelated objective when pursuit expires and grants the reward once', () => {
    const state = startDeliveryRun(createInitialState());
    Object.assign(state.heat, {pursuing:true, level:1, distanceFromPolice:65, hasLineOfSight:false});
    const cooled = updatePursuitClear(state, 8);
    expect(cooled.heat.pursuing).toBe(false);
    expect(cooled.mission).toEqual(state.mission);
    cooled.mission.stage = 'delivered';
    const rewarded = completeDeliveryRun(cooled);
    const alreadyOwned = completeDeliveryRun({...rewarded, mission:cooled.mission});
    expect(alreadyOwned.vehicles.filter(car=>car.id==='bayside')).toHaveLength(1);
    expect(alreadyOwned.progression.safehouseUpgrade).toBe(true);
    expect(alreadyOwned.mission.stage).toBe('complete');
  });

  it('explains a missing page root and a missing mounted canvas', async () => {
    const old = document.getElementById('app');
    old?.remove();
    try {
      await expect(import('../../src/main')).rejects.toThrow('requires an #app root');
    } finally {
      if (old) document.body.append(old);
    }
    const original = HTMLElement.prototype.querySelector;
    const spy = vi.spyOn(HTMLElement.prototype, 'querySelector').mockImplementation(function (selector) {
      return selector === '.game-canvas' ? null : original.call(this, selector);
    });
    try {
      expect(() => createNeonHarborApp(document.createElement('div'))).toThrow('canvas failed to mount');
    } finally {
      spy.mockRestore();
    }
  });

  it('still updates without optional readouts and stops scheduled frames after disposal', () => {
    const root = document.createElement('div');
    const selectors = new Set(['player-readout','vehicle-readout','city-readout','objective'].map(id => `[data-testid='${id}']`));
    const original = HTMLElement.prototype.querySelector;
    const queries = vi.spyOn(HTMLElement.prototype, 'querySelector').mockImplementation(function (selector) {
      return selectors.has(selector) ? null : original.call(this, selector);
    });
    const frames: FrameRequestCallback[] = [];
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => frames.push(callback));
    const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const app = createNeonHarborApp(root);
      expect(root.firstElementChild).toHaveProperty('dataset.renderer','unavailable');
      frames.shift()!(0);
      expect(frames).toHaveLength(1);
      app.dispose();
      expect(root.childElementCount).toBe(0);
      frames.shift()!(0);
      expect(frames).toHaveLength(0);
    } finally {
      queries.mockRestore();
      raf.mockRestore();
      context.mockRestore();
      errors.mockRestore();
    }
  });
});
