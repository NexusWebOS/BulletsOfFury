# Tidal Sovereign

Five combat studies pair a new water jet silhouette with the Stage 9 starfield, Maverick's space fighter and water ordnance from the current game.

| Study | What changes when a module breaks |
| --- | --- |
| [Twin Keel](01-twin-keel.png) | A pressure nacelle loses its water gun, upward jet and grenade fan. The corresponding side opens. |
| [Breakwater](02-breakwater.png) | Losing one floodgate leaves a dry channel in the sequence of advancing crests. |
| [Needlefish](03-needlefish.png) | Breaking an inner lance opens the center of a four-rail pattern. |
| [Vortex Crown](04-vortex-crown.png) | Breaking a turbine ring removes one source of drifting water spheres. |
| [Undertow](05-undertow.png) | Destroying a flank pump cancels the delayed downpour it called. |

Twin Keel is the playable design. Its two nacelles each hold one quarter of the native difficulty-adjusted miniboss HP. Both must break before the central half is exposed. Water already committed to a broken launcher loses its source, and the surviving side keeps fighting. Once exposed, the core alternates merging water spheres, Stage 2 wave fronts and a marked ram. The player can dismantle the ship with space fire or Retina missiles while dodging its water ordnance.

Easy fires a single lane from each muzzle at 0.50-second intervals. Normal and Hard use three lanes at 0.38 and 0.28 seconds. Furious and Insanity use five at 0.23 and 0.20 seconds. The release and warning use the same socket and spread. The three-stage water-wall warning retains its authored timing on every setting.

The six lossless images in `masters` were generated with ImageGen. The common brief used the existing Tidal hull as a reference, a south-facing overhead view, crisp cobalt and gunmetal armor, bright water reservoirs, and a complete transparent silhouette. The individual briefs specified twin detachable nacelles, three wave shutters, four long hydro-lances, two annular turbines, or a central rain pump. The sixth master contains four water-pressure rupture poses with a shared emission point.

The production exporter in `_BUILD_SOURCE/tidal_jet_1202/build.py` cuts Twin Keel at its engine joints, registers the three 320 × 256 plates around a common pivot, bakes turbine rotation and white hit frames, and exports the four 96 × 96 rupture cells. Its companion Chromium probe checks actual space-shot contact, transparent misses, individual Retina locks, hit pixels and expiry, emitter loss, core attacks, and final defeat.
