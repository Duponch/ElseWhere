/** Options → Interface: Core `Prefs.EdgeScreenScroll` (on by default) and
 * `Prefs.ZoomToMouse` (off by default). Browser preference only, never in a
 * save or the World. */
export interface CameraControlsPreference {edgeScroll:boolean;zoomToMouse:boolean}
export const CAMERA_CONTROLS_PREFERENCE_KEY='elsewhere.camera-controls.v1';
export const DEFAULT_CAMERA_CONTROLS:Readonly<CameraControlsPreference>=Object.freeze({edgeScroll:true,zoomToMouse:false});
export function parseCameraControls(text:string|null):CameraControlsPreference {
  try{
    const value=text?JSON.parse(text) as Partial<CameraControlsPreference>:undefined;
    return {edgeScroll:typeof value?.edgeScroll==='boolean'?value.edgeScroll:DEFAULT_CAMERA_CONTROLS.edgeScroll,
      zoomToMouse:typeof value?.zoomToMouse==='boolean'?value.zoomToMouse:DEFAULT_CAMERA_CONTROLS.zoomToMouse};
  }catch{return {...DEFAULT_CAMERA_CONTROLS};}
}
