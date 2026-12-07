import floorUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetFloor.png';
import reliefUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetRelief.png';
import waterUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetWater.png';

// Which tile (column, row) of which tileset is used for each terrain part.
export const TILESETS = {
  floor: { url: floorUrl, width: 352, height: 417 },
  relief: { url: reliefUrl, width: 320, height: 192 },
  water: { url: waterUrl, width: 448, height: 272 },
};

// Top faces, per ground type of the map. Several grass tiles for variety.
export const GROUND_TILES = {
  g: [...Array(12).fill([11, 12]), [12, 12], [13, 12], [14, 12], [15, 12]],
  p: [[17, 11]],
  w: [[17, 11]], // floor under the water
};

export const CLIFF_TILE = [5, 6]; // earth cliff wall, used on all side faces
export const WATER_TILE = [11, 2];
