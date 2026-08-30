/**
 * Coordinate transformations between Screen, Canvas viewport, and Original Image Pixels
 */

export function screenToImageCoords(screenX, screenY, canvasRect, panX, panY, scale) {
  const canvasX = screenX - canvasRect.left;
  const canvasY = screenY - canvasRect.top;

  const imgX = (canvasX - panX) / scale;
  const imgY = (canvasY - panY) / scale;

  return { x: imgX, y: imgY };
}

export function imageToScreenCoords(imgX, imgY, panX, panY, scale) {
  const canvasX = imgX * scale + panX;
  const canvasY = imgY * scale + panY;
  return { x: canvasX, y: canvasY };
}

export function isPointInsideBox(px, py, box) {
  const minX = Math.min(box.x1, box.x2);
  const maxX = Math.max(box.x1, box.x2);
  const minY = Math.min(box.y1, box.y2);
  const maxY = Math.max(box.y1, box.y2);

  return px >= minX && px <= maxX && py >= minY && py <= maxY;
}

export function isBoxIntersectingRect(box, rect) {
  const bMinX = Math.min(box.x1, box.x2);
  const bMaxX = Math.max(box.x1, box.x2);
  const bMinY = Math.min(box.y1, box.y2);
  const bMaxY = Math.max(box.y1, box.y2);

  const rMinX = Math.min(rect.x1, rect.x2);
  const rMaxX = Math.max(rect.x1, rect.x2);
  const rMinY = Math.min(rect.y1, rect.y2);
  const rMaxY = Math.max(rect.y1, rect.y2);

  return (bMinX <= rMaxX && bMaxX >= rMinX && bMinY <= rMaxY && bMaxY >= rMinY);
}

export const RESIZE_HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

export function getBoxHandlePositions(box) {
  const minX = Math.min(box.x1, box.x2);
  const maxX = Math.max(box.x1, box.x2);
  const minY = Math.min(box.y1, box.y2);
  const maxY = Math.max(box.y1, box.y2);
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  return {
    nw: { x: minX, y: minY },
    n:  { x: midX, y: minY },
    ne: { x: maxX, y: minY },
    e:  { x: maxX, y: midY },
    se: { x: maxX, y: maxY },
    s:  { x: midX, y: maxY },
    sw: { x: minX, y: maxY },
    w:  { x: minX, y: midY },
  };
}

export function hitTestResizeHandle(imgX, imgY, box, scale, handleRadiusPx = 8) {
  if (!box) return null;
  const handles = getBoxHandlePositions(box);
  const radiusInImgCoords = handleRadiusPx / scale;

  for (const [handle, pos] of Object.entries(handles)) {
    const dist = Math.hypot(imgX - pos.x, imgY - pos.y);
    if (dist <= radiusInImgCoords) {
      return handle;
    }
  }
  return null;
}
