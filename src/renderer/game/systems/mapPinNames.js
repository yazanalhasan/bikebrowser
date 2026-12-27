/**
 * A map pin's name is only worth showing while it reads as that pin's.
 *
 * The neighborhood map scrolls under a DOM HUD, and the shared HUD dodge
 * moves names out from under it wherever their pin has got to. That left
 * names on open ground with no place near them (card #1061). So a name is
 * shown only when the whole pin and the whole name are on screen and the
 * name, wherever the dodge put it, is still against the pin. The scene
 * also hides it while the player stands where it is drawn. Otherwise it
 * would read as nothing, or print across his face.
 *
 * No scene imports; pure geometry so it can be tested.
 */

/**
 * Is the whole box inside the camera's view? A pin or a name cut by the
 * edge of the screen cannot be read.
 *
 * @param {{x:number,y:number,width:number,height:number}} box world, top-left
 * @param {{width:number,height:number,zoom:number,scrollX:number,scrollY:number}} cam
 */
export function boxOnScreen(box, cam) {
  const sx = (x) => (x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2;
  const sy = (y) => (y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2;
  return sx(box.x) >= 0 && sx(box.x + box.width) <= cam.width
    && sy(box.y) >= 0 && sy(box.y + box.height) <= cam.height;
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
