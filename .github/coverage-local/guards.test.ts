import { describe, expect, it } from 'vitest';
import { activeVehicle, claimNearestVehicle, collectPackage, completeDeliveryRun,
  createInitialState, deliverPackage, exitVehicle, startDeliveryRun,
  populateCityLife, updateCityLife, updateOnFootPlayer, updateVehicleDriving } from '../../src/gameState';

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
