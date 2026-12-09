# Crowned Bear at Pulaski

[Orbit the bear](https://lowrezlab.github.io/crowned-bear-animation-test/) · [Play Pulaski](https://lowrezlab.github.io/crowned-bear-animation-test/pulaski/demo/) · [Download the offline game](https://lowrezlab.github.io/crowned-bear-animation-test/pulaski/Pulaski-play.zip)

Switch among Idle, Walk and Run with the buttons or focus the viewer and press I, W or R. Drag to orbit, scroll to zoom, pause to study a pose. Deep links accept `?clip=walk` and `?clip=run`. Reduced-motion preferences pause initial playback.

At Pulaski, move with WASD, arrows, touch or a right-click destination. Toggle Walk to run. Board through either open doorway, ride the train back into the dawn fog and leave the Night Owl transfer. Drag to orbit and scroll to zoom. The game runs without recordings. With your own cleared local pair, click **Add local radio** and select **twista.mp3** and **host.m4a** together. They play from the device for that session. The host leads into the looping music bed. No recordings are uploaded.

## Run and build

Serve this repository with `python3 -m http.server 8000`. Open the root for the viewer or `/pulaski/demo/` for the game. For offline play, unzip the download and open Play Pulaski.html. All models, textures and JavaScript in the standalone page are embedded. Rebuild with Python 3 and esbuild on PATH using `python3 pulaski/build.py`. Package from pulaski with `zip -j Pulaski-play.zip 'Play Pulaski.html'`. The optional extract-assets.py recovers missing GLBs from the HTML.

## December 9 checkpoint

The viewer, loose game and offline package share bear-run.glb (Run v4, SHA-256 2245e1827614386f418f82841c48a248b934b25152691e8548c036116cec8c1b). The preceding local HTML and ZIP shipped Run v1 (95e0d96348b6c4721daf9b8d42e1155d5afaacb34f4aa32dea8912ce8c954050). An intervening art snapshot recorded v3. The current game integrates v4 with the silver chain, raised knit collar and three animation clips. Station v4 (9984ccdd5a0669a95ae09572b69d57e17e64321bef95baf235073e4d80f2b7a4) supplies the platform and train exterior. JavaScript builds the cabin, moving doors, service, brake sparks and radio reception.

The editable Blender 5.3 scenes in sources contain the current Run rig, the earlier look/idle/walk branch and the station. The runtime GLBs are the reference for appearance. Sources/maps contains their embedded image payloads. Station lettering in the GLB retains its exported outlines. Editable station text uses the Blender font. Proofs document the run, platform, doorway, paint wear and train. The silent Fieldwork video is a project proof.

The public package omits the Twista recording and host audio, original audio-bearing packages, vendor font binaries (Arial Bold, Arial Narrow Bold Italic and Brush Script MT Italic), private reference decks and handoff, work backups and superseded builds. Game-use clearance does not grant standalone master redistribution. Three.js and its loaders ship under the bundled MIT licenses.
