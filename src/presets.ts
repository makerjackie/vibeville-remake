export type Village = 'saffron' | 'tern'
export type Lighting = 'day' | 'dusk' | 'night'
export type XYZ = [number, number, number]
export interface CameraShot {
  scene: Village
  time: Lighting
  eye: XYZ
  target: XYZ
  traveler: [number, number]
}
function shot(scene: Village, time: Lighting, eye: XYZ, target: XYZ, traveler: [number,number]): CameraShot {
  return {scene, time, eye, target, traveler}
}
const saffron = (eye: XYZ, target: XYZ, time: Lighting='day') => shot('saffron',time,eye,target,[0,6.8])
const tern = (eye: XYZ, target: XYZ, traveler: [number,number]) => shot('tern','day',eye,target,traveler)
export const presets: Record<string, CameraShot> = {
  saffron_t00: saffron([12,18.2,38.5],[.8,2.5,1.8]),
  saffron_t03: saffron([9.2,11.6,23.2],[.1,2.8,3.7]),
  saffron_t06: saffron([-1.8,7.1,25.2],[-1,2,6.8]),
  saffron_t09: saffron([-18,15.6,29.8],[-.5,2.7,1.2]),
  saffron_t12: saffron([9.5,14,34],[.9,2.7,1.5]),
  saffron_t15: saffron([9.5,13.4,33.6],[.9,2.7,1.5],'dusk'),
  saffron_t18: saffron([17.6,16.5,28.9],[2.1,2.1,2.1],'night'),
  saffron_t21: saffron([10,10,30.9],[.5,3.5,1.6],'night'),
  saffron_t24: saffron([-2.5,13.9,33.3],[.3,2.6,1.8],'night'),
  tern_t00: tern([-8.7,9.5,24.3],[-.1,1.8,4.6],[1.6,7.9]),
  tern_t02: tern([10.4,6.8,23.6],[.3,2.7,4.4],[3,8.2]),
  tern_t04: tern([13.4,4.3,12.8],[3.3,2.25,7.1],[5.8,8.2]),
  tern_t06: tern([17.7,3.2,14.3],[3.8,2.1,7.7],[7.2,8.3]),
  tern_t08: tern([10.4,6.6,24.6],[4.6,2.3,5.5],[8.2,8.3]),
  tern_t10: tern([5.4,9.3,34],[4.8,2.1,4.5],[7.2,8.5]),
  tern_t12: tern([1,10.8,30],[3.1,1.9,5],[5.9,8.5])
}
