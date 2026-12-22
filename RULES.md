# Growth rules — draft

Working title: **the living plain**. A world written in Moxi that a scheduled
job edits once a day. Nobody hand-edits the world; people edit these rules.

Status: draft, 2026-10-29 (character added 2026-11-01, paint 2026-11-15, the Kodomata world 2026-11-22, human space hardware there 2026-12-05, the kinds of day 2026-12-22). Every rule here is open to change by Andrew.

## The world

- **Character.** Green, open, clean: pastures, a frozen river, pines, late
  snow. The first homes are rustic cabins in a Nordic spirit (log walls, sod
  roofs, stone chimneys). Not a modern city, not SimCity: no grids, no
  zoning, no skyscrapers by default. The engine may grow it into much more
  over time (a village, a market, a mill, a harbor, odder things) as long as
  each step grows out of what is already there.
- Day 0: the plain, the river, the snow, the pines, one cabin. Units are
  meters.
- **Human scale.** Everything is built for its visitor, who stands 1.85 m:
  doors at least 2.1 m, walls at least 2.8 m, a house 6–9 m on a side.
- The world is endless and built in chunks (see "The ground and the
  chunks"). Built things live in `world/chunks/X_Z.md`; the things they
  are made of live in `world/lib/` as reusable parts (a wall, a roof, a
  door, a window) and are imported, not copied.

## The ground and the chunks

- **Nature is endless and generated; built things are authored.** The
  ground, the hills, the frozen river, the snow on its banks and the pines
  are generated from one frozen function (`lib/terrain.mjs`), the same
  everywhere, forever. They are never edited and never in a chunk file.
  Everything the engine or The Architect adds is a built thing, in a chunk,
  with a day in the chronicle. The world never fills itself with buildings.
- **One height.** There is exactly one function for the height of the ground
  (`lib/terrain.mjs`); everything set on the ground asks it. It is frozen
  (`TERRAIN_VERSION`): changing it is an Architect intervention that
  re-checks every chunk.
- **Chunks.** The world is a grid of 64 m squares, keyed `X_Z` (chunk `0_0`
  is centered on day 0). Only chunks with something built in them exist as
  files; `world/index.json` lists them. Inside a chunk, coordinates are
  local to its center: +x east, +z south, y up.
- **How a thing is set down.** Each built thing hangs off the chunk's
  `Plot` by its `floor` anchor at y = 0. The viewer sets it on the highest
  ground under its footprint. So every building has a plinth (stone, logs)
  reaching down at least 1.5 m below its floor, and the gate rejects a spot
  whose ground varies more than 1.5 m under the footprint.
- **A thing belongs to the chunk its origin is in** and must fit inside that
  chunk, at least 1 m from its edges. It never stands on the ice, on another
  thing, or on a reserved spot (where the visitor arrives, the Drafting
  Stone, the Kodomata ship: `lib/places.mjs`).
- **Nature yields to building.** No pine grows inside a built thing's
  footprint (plus 3 m).
- **Where the engine builds.** On an ordinary day, in a chunk that already
  has something built, or in its neighbor. Opening a chunk that touches no
  built chunk is a seventh-day move. The settlement grows outward; it does
  not scatter.
- **A full chunk takes no new things.** A chunk with 12 or more built things
  is full (what is dug under the ground and the animals do not count). It can still be
  furnished, improved and set in motion, but a new thing goes to a neighbor
  that is not full, opening that chunk if it has to. The first thing in a
  fresh chunk is a reason to go there (a home, a mill, a bridge, a
  landing), never a yard's small gear.
- **Under the ground.** A thing dug from a well's doorway (a tunnel,
  `world/lib/tunnel.md`) hangs from the well, not from the Plot, and goes
  where nothing on the surface is in its way. Its far end must meet
  something: another well's doorway, or, on the chunk's edge, the end of a
  tunnel dug from the neighboring chunk. A tunnel that crosses the edge is
  one edit made in both chunks the same day, a half on each side; the gate
  checks the halves meet.
- **What the planner reads.** The index, the chunk it is editing and that
  chunk's neighbors, never the whole world: its view stays the same size on
  day 900 as on day 1.

## The kinds of day

The plain has plenty of things. What it lacks is life in them. So every
ordinary day is one of these kinds, and the planner picks the kind first:

- **inside** — furnish a building that is there: a table and benches, a bed,
  a stove, shelves, hay and a stall in the byre, tools on the shed's wall.
  One day furnishes one building, or adds to one already begun. The
  furniture is part of the building's own thing, stands on its floor, leaves
  1.2 m clear inside the door and a way through for the visitor.
- **motion** — give one thing that is there a way to act that a real one
  has: hang its door, let its lid or shutter swing, light its lamp at night,
  put it on wheels or runners so the visitor can pull it. Only the ways
  listed in "What the visitor can do with things"; the engine writes no code.
- **better** — take one thing that is there and make it right: a shape that
  does not read as what it is, a missing part, a wrong size, bare paint, a
  thing in the wrong place, something that should come down. Start from what
  earlier days saw and left (`tools/view.mjs` lists it); otherwise look at
  two or three things with `tools/look.mjs` before choosing. The intent says
  what was wrong with it.
- **new** — add one thing. Not a second of what already stands in the chunk,
  and not another small prop beside a house: a place to go, or something
  that does something.
- **animal** — bring one animal, or change the life of one that is there
  (its home, its size, the fence it lives in, a trough or a shed that is
  its). See "Animals".

Two limits keep the kinds in balance, counted from the `Kind:` line of past
days (`tools/view.mjs` counts and says what is open today):

- at most **two new days** and **one animal day in any seven**;
- never the same kind two days running.

A skipped day counts as no kind. The seventh day is free of both limits.

## One day

1. **Planner** reads the index, the `moxi report` of the chunk it means to
   edit and of its neighbors, and the last 30 lines of the chronicle. It picks one of the kinds of day
   open today and writes one sentence of intent: what the place needs next,
   and why. Example: "The farmhouse is an empty shell: a table, a bench and a
   stove, so someone could live in it."
2. **Builder** makes one edit that serves that sentence. One edit means one building furnished,
   one thing set in motion, one thing made better, or one thing added; on the
   seventh day only, a structural move instead (see below).
3. **Gate.** The edited chunk must compile, every built thing in it must be
   one whole piece in `moxi report` (the `Plot` itself is a separate piece),
   it must stand on the ground as the rules above say, and the viewer must
   load it. The checks are `tools/gate.mjs` (`makers gate`), the same for the
   engine and The Architect; `tools/faults.mjs` (`makers faults`) proves they
   still say no to each kind of bad edit. If it fails: one retry with the error. If it fails again,
   the day is skipped and the chronicle says so. A skipped day is kept.
4. **Look.** Once the gate passes, the builder looks at what it made:
   `node tools/look.mjs <chunk> <Thing>` draws a sheet of pictures (its front,
   behind, from above, cut open, inside, from a visitor's eyes) and prints the
   file's path; open that image and judge it as a visitor would. Does it read
   as what it is, without being told? Is anything floating, sunk, hidden, the
   wrong size beside the visitor, in the way of a door? Up to **two
   touch-ups** to the same thing, each followed by the gate and another look.
   Then commit it, and say honestly what still looks wrong in the `Look:`
   line: tomorrow's planner reads it. If it still cannot be told what it is,
   or it blocks a door, throw it away and skip the day.
5. **Chronicle.** The commit message is one line of the world's history, in
   plain words: "Day 41: a footbridge across the east bank, for the mill."
   Under it, after the `Intent:` line, a line `Kind: <inside | motion |
   better | animal | new>` records the kind of day (a structural move is `better`, or
   `new` if it opens a new area); the next planner counts these. Then
   `Look: fine`, or `Look: <what still looks wrong, in a few words>`, or
   `Look: not seen` if the picture could not be drawn or opened (that alone
   never skips a day). A day that puts right what an earlier day's `Look:`
   line complained of adds `Fixes: Day <N>`.

## Paint

A thing can be painted. Since Moxi 0.9 a **mark** is flat paint lying on
one face of a part: an outline (`oval`, `rect`, `poly`, or a `band` around
it) in a material, with no depth of its own. It goes where it is placed and
moves with its part (a mark on a door swings with the door).

- **Paint what is painted, build what has depth.** A barn door's white X, a
  falu-red trim, the dark glass of a window, a ring of color around a post,
  lichen on a stone: marks. A step, a handle, a beam, a shutter: shapes.
- **On the face people see.** A part's `north` anchor is its own front, which
  is not the plain's north: the byre's door side is its `Body.north`, and it
  faces south on the map. Put the paint on the face the door, the wall or the
  stone shows to the visitor, and check which way that is in
  `moxi report --json`: the host part's `front` is the direction its `north`
  face points; on the map, +z is south, −z north, +x east, −x west.
- **A few, not dozens.** Paint is a detail. A thing gets a handful of marks;
  a pattern made of thirty marks is a shape trying to be paint.
- **No words, no pictures.** Paint is shapes and color: no letters, numbers or
  signs that read, no images (Moxi can lay a picture as a mark; the plain does
  not), nothing that names or imitates a real place, brand or person.
- Colors are the world's palette, as for shapes: chalk, falu red, ochre, soot,
  moss. No neon.
- Painting a thing that is there (adding or changing its marks) is a
  **better** day.

## Motion is earned

- A thing moves only if a real one would: doors, gates, windmills, water
  wheels, lamps, flags, water. Walls, benches, rocks, roofs and most of a
  house stay still.
- Most of the world is still at any moment. Stillness is what makes motion
  readable.
- **No chains by default.** One thing does one thing. Rarely, the planner may
  link two things (a bell rings, the gate opens) and only when a real place
  would have that link. A link that only exists to be clever is rejected.
- **No Rube Goldberg machines.** If explaining why something moves needs more
  than one sentence, it doesn't move.

## Animals

An animal is a thing whose instance is named `…Goat` or `…Hen`, made by the
library's `Goat` or `Hen`. The script says only where its home is and how big
it is; the viewer gives it its body and its day. It grazes or pecks, wanders,
looks about; a goat gets curious about a visitor who stands still and walks
along with one who goes slowly; both run from one who hurries; at dusk each
walks home and sleeps till dawn.

- **A home with a reason.** By the shed, in the pen, near the henhouse: somewhere
  a farmer would keep it, on open ground, 0.6 m clear of what is built.
- **Fences hold.** One placed inside a thing named `…Pen` stays inside. A fence
  meant for animals takes such a name.
- **A few.** At most 6 in a chunk. A flock is three or four, not twenty.
- Give each a plain name of its own (`BrownGoat`, `OldHen`): its coat comes from
  its name, so two names look different.
- Other kinds of animal are The Architect's to add: each needs a body and a
  nature in the viewer.

## The clock

- The viewer plays a day: dawn, noon, dusk, night, in a few minutes.
- Behaviors are tied to the hour (doors open at dawn, lamps light at dusk), so
  the world looks alive because things happen at the right time, not because
  many things happen at once.

## The seventh day

Once a week the planner may make one structural move instead of a normal edit:

- start a new area of the plain (a district, a farm, a park, a harbor)
- add a new reusable part to `world/lib/`
- **demolish** something to make room for something better

Demolition is what stops the world from becoming a pile. Growth only, and it
becomes a heap; a world that tears down its granary for an aqueduct is alive.

## The Kodomata world

Draft, 2026-11-22. The Architect's defaults; open to change by Andrew.

- **A second world.** The Kodomata's ship lies crashed on the plain; it flies
  the visitor to the Kodomata's own world and back. That world has its own
  ground, sky and coordinates (the ship's pad at the origin) and its own
  inhabitants, the Kodomata, whom the viewer keeps alive as a swarm. It is
  described in `world/kodomata/README.md`.
- **Its nature is frozen**, like the plain's: the ground, and where the range
  and the trees stand, are `lib/kodomata.mjs`; the range, the grove, the lone
  tree, the planet's rings and the creature are Moxi scripts in
  `world/kodomata/`. They are The Architect's; the engine never edits them
  (it may import their parts: `lib/rock.md`'s mountain components, the
  grove's `Tree` and `Nerve`).
- **Character.** Alien, not storybook and not human. Smooth, carved,
  repeated forms (blended unions, cut caves, parametric repetition: what
  Moxi does well), never low-poly. The palette is the world's own: rust,
  deep purple, magenta, mauve, snow, indigo, khaki; the forest is bone and
  magenta. No cabins, no fences, nothing from Earth's towns (no Nordic,
  rustic or modern city building). What stands there is the Kodomata's:
  mounds and dens dug into the dunes, nerve bridges, standing stones,
  beacons, shelters under the roots.
- **Human space hardware** is the one exception: what a crew would land on a
  far world and bolt together (a dome, an airlock, a mast, a landed camp),
  never a house. Only The Architect places it. The first is **the hub**
  (`HUB` and its plan `HUB_PLAN` in `lib/kodomata.mjs`; drawn by the
  viewer), his research station between
  the pad and the range's arch, three domes in one building, where visitors
  come to watch the creatures. The Kodomata may walk its floors.
  The Architect's own mark (the logo of his site) appears on his gear in
  the hub, over the airlock and on his suit; it is his signature, not a
  brand, and nothing else in either world carries it.
- **Scale.** A Kodomata stands about 1.2 m. Anything meant to be entered
  still admits the visitor (1.85 m): a way in at least 2.1 m high.
- **Room to live.** The Kodomata walk freely around the pad and among the
  groves. Nothing built stands on the pad, on the hub or on the spot kept
  clear beside the pad (`RESERVED` in `lib/kodomata.mjs`), on the range, or on a
  trunk, and nothing fences them in (they walk around the hub, `HUB_POSTS`). The trees may
  become their food; nothing built may cut them down.
- **Building there** (not open yet: the gate, the planner's view and the
  viewer's chunk streamer read only the plain). Once open, the day's rules
  hold for both worlds together: one edit a day, in one world. The planner
  names the world in its sentence of intent and leans toward the one that
  has gone longer without an edit. The Kodomata world's chunks are
  `world/kodomata/chunks/X_Z.md` (64 m squares centered on the pad), listed
  in `world/kodomata/index.json`; the gate judges them on that world's
  ground, with the same checks. The seventh day may make its structural
  move in either world.

## The Architect

The engine builds the plain, but it is not alone. **The Architect** (the
plain's owner) may intervene at any time, sporadically or by season: to
correct a mistake, straighten what drifted, or add what he sees fit.

- An intervention is an ordinary commit to the world, authored by him. It
  passes the same gate as any day (compile, report, the viewer loads).
- **An intervention does not make a day.** Its title never starts with
  "Day N:"; it belongs to the day it was made on, and the chronicle lists it
  under that day, credited to The Architect. Only the engine's daily commit
  (built or skipped) advances the count. This keeps provenance: every day
  number is one engine day, and what The Architect touched is visible within
  it.
- The engine never pauses for him and never undoes him: tomorrow's planner
  reads his change like any other and builds on it.
- Nothing is hidden. Every change, his or the engine's, is in the chronicle.

## The chronicle

Who built what is derived from git, never written by hand.
`tools/chronicle.mjs` reads the history of `world/` and writes
`public/chronicle.json`: a commit by the engine's identity is credited to
**the Actions**, any other author to **The Architect**, and each is numbered
by the calendar day since the first commit. The engine regenerates it on
every run, so an intervention made by hand shows up, labeled, the next
morning.

In the world, the chronicle is read at **the Drafting Stone**: a block of
marble with a square, a compass, papers and a pen on it, standing where day
0 began. In the Kodomata world it is read on a computer in the hub's lab, at
the bench left of its door. The census of the Kodomata is
read in the hub's lab, at a bench by its door, and the lab's holographic
table shows them live. These belong to the viewer, not the world: the
planner cannot move, copy or build on them.

## What the visitor can do with things

Four ways a thing in the world can act, so a new thing works without
touching the viewer:

- **Pushable:** a part named `…Door` with a Moxi `joint` swings when the
  visitor walks into it, within the joint's range, and creaks shut.
- **Usable:** Enter within reach, or a click. (The Drafting Stone is the
  first. The builder's `Use…` actions will go through the same door.)
- **Timed:** states named `….Lit` turn on at night.
- **Haulable:** a thing whose instance is named `…Sledge` or `…Cart` (the
  hay sledge's `Sledge`) can be taken by either end of its length with
  Space and pulled along behind the visitor; Space again lets go and it
  stays there. Only for that visit: the world's files never change.

## What the planner must never do

- name or imitate a real place, brand or person
- edit these rules, the gate, or the workflow
- move, copy or build on the Drafting Stone or the hub, or touch the visitor (the pill)
- make more than one edit in a day
- rewrite history (no force-push, no amending past days)

## Open questions for Andrew

- Which model runs the daily job, on the Max subscription (no paid API)
- Day-clock length in the viewer
