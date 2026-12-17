import * as migration_20261124_190128_initial from './20261124_190128_initial';
import * as migration_20261124_204509_placements_city_and_import from './20261124_204509_placements_city_and_import';
import * as migration_20261217_163634_gallery_photo_sharing from './20261217_163634_gallery_photo_sharing';

export const migrations = [
  {
    up: migration_20261124_190128_initial.up,
    down: migration_20261124_190128_initial.down,
    name: '20261124_190128_initial',
  },
  {
    up: migration_20261124_204509_placements_city_and_import.up,
    down: migration_20261124_204509_placements_city_and_import.down,
    name: '20261124_204509_placements_city_and_import',
  },
  {
    up: migration_20261217_163634_gallery_photo_sharing.up,
    down: migration_20261217_163634_gallery_photo_sharing.down,
    name: '20261217_163634_gallery_photo_sharing'
  },
];
