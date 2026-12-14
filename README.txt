VOXEL PARTY
===========

CrazyGames build
----------------
  1. npm install
  2. npm run package:crazygames

Upload the folder release/crazygames on the CrazyGames developer portal
(index.html is at the root of that folder). The portal rejects zip files.
release/voxel-party-crazygames.zip is only a backup, with index.html at the
root of the archive.

The production build:
- loads the CrazyGames SDK and reports loading and gameplay
- requests a midgame ad on each match-results screen
- respects the portal mute setting
- uses relative paths and ships three.js and the fonts inside the build
- opens straight into a match, which is what CrazyGames asks for
- leaves fullscreen to the CrazyGames button

Local development
-----------------
  1. npm install
  2. npm run dev
  3. Open http://localhost:3000

`npm run dev` keeps the title screen. The portal build is the one produced
by `npm run build`.
