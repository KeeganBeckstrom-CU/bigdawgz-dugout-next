# Home Run Derby 3D

The game is written in Blood: ball flight, bat-on-ball contact, the players' motion, the ballpark, cameras, fireworks and the rules.
`test/assets/arcade/derby3d/draw.js` paints it (WebGL2) and `derby.js` is the screen around it: touch, words, sound, the tournament.

Test: `blood test` here. Build:

    blood build derby3d.root --target wasm32-unknown-unknown --emit cdylib -o ../../test/assets/arcade/derby3d/derby.wasm

`players.bin` holds the two players and their recorded swing and pitch (gzip). It is made by the scripts in `art/`
(run `bake.py` with numpy, from a folder holding the two downloads under `assets/mh` and `assets/cmu`):
- Body: MakeHuman base mesh and rig, CC0.
- Motion: Carnegie Mellon Graphics Lab Motion Capture Database, subject 124 (baseball swing and pitch), free to use.
  The data was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
