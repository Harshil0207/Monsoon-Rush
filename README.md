# Monsoon Rush

Run `npm start` with Node 20+ and open http://127.0.0.1:5174/. No package installation or build step is required. Use a WebGL 2 browser with hardware acceleration. Opening index.html directly as a file can block JavaScript modules.

## Rescue run

Deliver ten people in 90 seconds. Drive through a yellow pickup zone, then through a turquoise shelter. The arrow suggests a route to a shelter once anyone boards. You can still collect up to three riders before delivering. One, two and three passengers earn 100, 400 and 900 points respectively. A clean near miss earns 50 points. The best score and sound preference are saved for this browser origin.

Use arrows or WASD to steer, accelerate and brake or reverse. Hold Space to drift or Shift to boost. Press Escape to pause or R to restart.

## Two-thumb driving

Steer with the left thumb. Slide between the arrows to change direction or slide up to drift while turning. Hold Gas with the right thumb. Slide up to Boost for extra acceleration or left from Gas to Brake. Braking overrides acceleration and becomes reverse once stopped. Boost provides its own throttle and lasts 2.4 seconds at full charge. Release Boost to refill over six seconds. After depletion it needs a quarter charge to activate again. How to play offers auto-acceleration. Pause offers restart.

Use a recent WebGL 2 browser with Pointer Events. On phones the game uses the visible viewport, with room for safe-area insets where the browser exposes them. Changing orientation clears held inputs. Losing browser focus pauses the game.

## Publish

Extract MonsoonRush-static.zip into the web root or a subdirectory of a static host. Keep the vendor directory and serve JavaScript with a JavaScript MIME type. All game assets are generated locally or bundled. The preview server is only for local development.

## Development

- game.js holds the arcade vehicle and rescue simulation. pad.js handles concurrent pointers.
- main.js connects the scene, UI, cameras and frame loop.
- art.js and finish.js build the auto, paint, chrome, vinyl, trim and reflection probe. Static parts are merged by material.
- city.js assembles street blocks using frontage.js for shop illustrations and market.js for stalls, planting, paving and tanks.
- weather.js renders the rain, water, projected lights and reflections. audio.js synthesizes sound effects.
- Open /preview.html?layout to inspect gameplay in a 390 × 844 frame.
- Run `npm test` for simulation and input tests. Open /preview.html on the local server for the keyboard smoke test.
- Three.js and its RoundedBoxGeometry helper are bundled under the MIT license in vendor/THREE-LICENSE.txt. The helper uses a relative module import.

## Mobile profiling

The mobile path batches shopfronts in one texture atlas, shares mesh data, uses contact shadows and skips minor detail in the reflection pass. It uses a noise texture and a single reflection sample for the road. Four mobile quality levels and an additional desktop level control pixel budgets, reflection resolution and cadence, draw distances, rain and spray. During driving, 1.15-second windows of animation frame intervals trigger a downgrade after sustained slow frames or one very slow window. Five fast windows restore one level. The menu targets 30 frames per second on phones. Distant traffic moves analytically until it approaches the player or needs collision response. Physics stays at 120 Hz.

Run `node check-mobile.cjs` to generate meter.html and meter.js from the game entry point, then open /mobile.html on the preview server with that tab in focus. Regenerate after editing main.js or index.html. The test excludes 30 warmup frames and reports 120 frames from the stationary starting position at 390 × 844, including reflections. It sends concurrent synthetic Pointer Events and checks 13 viewport sizes with simulated safe areas. Open /mobile.html?844 for a landscape view or /mobile.html?home390 for the portrait menu. These are desktop browser checks. For device validation, serve the static build on HTTPS, then check sustained frame times, two-thumb slides, edge gestures, orientation changes, interruptions and audio resume in Android Chrome and iPhone Safari.

## Vehicle physics

The simulation runs at 120 Hz. Rapier 3D handles planar collision impulses, dynamic vehicle mass, street boundaries and continuous collision detection. The arcade controller computes longitudinal speed, speed-dependent steering and a bounded tyre slip angle. Three damped springs sample the road under each wheel, with rear anti-roll coupling and weight transfer under braking, acceleration and cornering. The upright constraint deliberately rules out free tumbling.

The base mass is 365 kg and each rider adds 64 kg. Water drag depends on the local depth above the road. Two 36 m raised spans on the north-south streets one block east and west of the centre use the same profile for rendering, suspension and traffic. Both stay above the peak flood at their crests.

Hold the accelerator without steering for 2.6 seconds when pinned to rejoin an open lane. Recovery preserves riders, time and points. On touch devices, slide between steering buttons while continuing to press the accelerator.

Run npm test for handling and gameplay regressions. To review rendered test poses, run node check-drive.cjs in this directory and open /drive-check.html?span or /drive-check.html?corner on the preview server. This script generates test-only copies of the entry point. The release excludes them.

Rapier 3D compatibility build 0.21.0 is bundled as vendor/rapier.js under the Apache 2.0 license in vendor/RAPIER-LICENSE.txt. The WebAssembly module is embedded. Serve over HTTP with JavaScript modules and WebAssembly enabled.
