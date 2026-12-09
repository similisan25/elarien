import floorUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetFloor.png';
import reliefUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetRelief.png';
import waterUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetWater.png';
import interiorUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/Interior/TilesetInteriorFloor.png';
import houseUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetHouse.png';

// Which tile (column, row) of which tileset is used for each terrain part.
export const TILESETS = {
  floor: { url: floorUrl, width: 352, height: 417 },
  relief: { url: reliefUrl, width: 320, height: 192 },
  water: { url: waterUrl, width: 448, height: 272 },
  interior: { url: interiorUrl, width: 352, height: 272 },
  house: { url: houseUrl, width: 528, height: 368 },
};

// Top faces, per ground type of the map. Several grass tiles for variety.
export const GROUND_TILES = {
  g: [...Array(12).fill([11, 12]), [12, 12], [13, 12], [14, 12], [15, 12]],
  p: [[17, 11]],
  w: [[17, 11]], // floor under the water
  f: [[5, 13], [6, 13], [7, 13], [6, 14], [7, 14]], // stone floor inside houses (tileset "interior")
  m: [[23, 13]], // top of a wooden house wall (tileset "house")
};
// Ground types whose tiles come from another tileset than "floor".
export const GROUND_TILESET = { f: 'interior', m: 'house' };

export const CLIFF_TILE = [5, 6]; // earth cliff wall, used on the side faces
export const WALL_TILE = [23, 13]; // wooden planks: side faces of house walls (ground "m", tileset "house")
export const WATER_TILE = [11, 2];
