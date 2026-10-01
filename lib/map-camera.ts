import { WIDTH, HEIGHT, type Point } from './board';

export function mapCameraSize(aspect: number, zoom: number, expanded: boolean, overview = false) {
  const ratio = Number.isFinite(aspect) && aspect > 0 ? aspect : WIDTH / HEIGHT;
  const scale = Number.isFinite(zoom) ? Math.max(1, Math.min(4, zoom)) : 1;
  let width = WIDTH, height = HEIGHT;
  if (expanded) {
    if ((ratio < WIDTH / HEIGHT) !== overview) width = HEIGHT * ratio;
    else height = WIDTH / ratio;
  }
  return { width: width / scale, height: height / scale };
}

export function mapCameraOrigin(center: Point, width: number, height: number) {
  return {
    x: width >= WIDTH ? (WIDTH - width) / 2 : Math.max(0, Math.min(WIDTH - width, center.x - width / 2)),
    y: height >= HEIGHT ? (HEIGHT - height) / 2 : Math.max(0, Math.min(HEIGHT - height, center.y - height / 2)),
  };
}
