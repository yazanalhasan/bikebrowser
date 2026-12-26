/**
 * A map pin's name is only worth showing while it reads as that pin's.
 *
 * The neighborhood map scrolls under a DOM HUD, and the shared HUD dodge
 * moves names out from under it wherever their pin has got to. That left
 * names on open ground with no place near them (card #1061). So a name is
 * shown only when its pin is on screen and the name, wherever the dodge
 * put it, is still against the pin. Otherwise it is hidden.
 *
 * No scene imports; pure geometry so it can be tested.
 */

/**
 * Is the pin's centre inside the camera's view?
 *
 * @param {{x:number,y:number}} pin world position
 * @param {{width:number,height:number,zoom:number,scrollX:number,scrollY:number}} cam
 */
export function pinOnScreen(pin, cam) {
  const x = (pin.x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2;
  const y = (pin.y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2;
  return x >= 0 && x <= cam.width && y >= 0 && y <= cam.height;
}

/**
 * Does the name still sit against its pin? It must span the pin's x, and
 * be no further above or below than the layout puts it.
 *
 * @param {{x:number,y:number,displayWidth:number}} name centred text
 * @param {{x:number,y:number}} pin world position
 * @param {number} yOffset the layout's pin-to-name distance
 */
export function nameOnPin(name, pin, yOffset) {
  return Math.abs(name.x - pin.x) <= name.displayWidth / 2
    && Math.abs(name.y - pin.y) <= Math.abs(yOffset);
}
