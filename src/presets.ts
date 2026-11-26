export type Village = 'saffron' | 'tern'
export type Lighting = 'day' | 'dusk' | 'night'
export type XYZ = [number, number, number]
export interface CameraShot {
  scene: Village
  time: Lighting
  eye: XYZ
  target: XYZ
  gather?: [number, number]
  traveler: [number, number]
}
function shot(scene: Village, time: Lighting, eye: XYZ, target: XYZ, traveler: [number,number]): CameraShot {
  return {scene, time, eye, target, traveler}
}
const saffron = (eye: XYZ, target: XYZ, time: Lighting='day') => ({...shot('saffron',time,eye,target,[0,6.8]),gather:[3.85,11.28] as [number,number]})
const tern = (eye: XYZ, target: XYZ, traveler: [number,number], gather?:[number,number]) => ({...shot('tern','day',eye,target,traveler),gather})
export const presets: Record<string, CameraShot> = {
  saffron_t00: saffron([5.2,15.8,41.8],[.55,3.05,2.25]),
  saffron_t03: saffron([2.9,10.9,20.7],[.5,3.16,4.1]),
  saffron_t06: saffron([-4.1,10.6,28.55],[-1.51,.55,7.85]),
  saffron_t09: saffron([-20.5,17.7,33.5],[-.5,2.9,1.9]),
  saffron_t12: saffron([5.75,13.65,35.3],[.5,2.78,2.65]),
  saffron_t15: saffron([5.75,13.2,35.3],[.5,2.78,2.65],'dusk'),
  saffron_t18: saffron([13.95,16.6,31.8],[1.75,2.0,3.15],'night'),
  saffron_t21: saffron([5.9,10.65,36.75],[.25,3.25,2.25],'night'),
  saffron_t24: saffron([-4.35,14.3,35.6],[.0,2.6,2.66],'night'),
  tern_t00: tern([-9.0,10.8,28.6],[-.1,2.75,4.7],[1.6,7.9],[6.3,10.05]),
  tern_t02: tern([9.4,7.9,26.3],[-1.2,2.65,4.7],[3,8.2],[6.8,10.0]),
  tern_t04: tern([17.6,5.26,15.05],[2.95,3.12,8.95],[5.8,8.2],[8.8,9.7]),
  tern_t06: tern([21.1,3.7,16.5],[3.45,3.1,8.9],[7.2,8.3],[8.85,9.3]),
  tern_t08: tern([8.7,7.05,26.2],[2.8,2.15,5.4],[8.2,8.3]),
  tern_t10: tern([6.0,10.3,37.4],[4.55,1.8,4.55],[7.2,8.5]),
  tern_t12: tern([.8,12,33.4],[3.5,1.8,4.85],[5.9,8.5])
}
