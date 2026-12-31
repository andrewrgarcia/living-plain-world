# Privy

A narrow outhouse of logs on a stone footing under a sloping sod roof, the
late snow lying on it: a plank door with a diamond vent cut high in it and a
wooden handle, a log lintel over the doorway and a flat stone before it.
`w` is the side of its square log walls (1.6 m), `h` their height (2.8 m),
`dw` × `dh` the door (0.96 × 2.16 m, so the visitor goes in without
stooping). The door hangs on its hinge: walk into it and it swings; left
alone it falls shut, with `Open`/`Close` clips.

Placed by its `floor` anchor, under the sill, where the stone footing begins
(it reaches 0.4 m down): set it on ground that falls little under its
footprint, as `view.mjs spots` shows. Its door is in its own front
(`facing=` turns it toward the house it serves). A household puts it a short
walk from the door and downwind of its well.

First built in chunk 0_1 on day 51, west of the croft's garden; made a
library part on day 63, so the farm, the mill and every home the plain grows
can have one without writing it again.

```moxi
material Stone { color = "#7d7a74" }
material Bark  { color = "#6b4a2f" }
material Plank { color = "#9c7a54" }
material Sod   { color = "#5d6b3a" }
material Snow  { color = "#eef1f2" }
material Soot  { color = "#2b2622" }

thing Privy(w=1.6, h=2.8, dw=0.96, dh=2.16) {
    part Footing  { shape = box(width=w + 0.2, height=0.4, depth=w + 0.2), material = Stone }
    part Sill     { shape = box(width=w + 0.1, height=0.15, depth=w + 0.1), material = Bark }
    part Walls    {
        shape = difference(
            box(width=w, height=h, depth=w),
            at(box(width=w - 0.24, height=h + 0.1, depth=w - 0.24), y=0.1),
            at(box(width=dw + 0.04, height=dh + 0.04, depth=0.6), y=(dh + 0.04) / 2 - h / 2, z=w / 2)
        ),
        material = Bark
    }
    part Roof     { shape = box(width=w + 0.5, height=0.16, depth=w + 0.6), material = Sod }
    part RoofSnow { shape = box(width=w + 0.3, height=0.08, depth=w + 0.4), material = Snow }
    part Lintel   { shape = box(width=dw + 0.34, height=0.18, depth=0.24), material = Bark }
    # the door hung on its hinge (as the storehouse's): a point at its bottom
    # hinge corner, set in the doorway, so `twist` turns it about that upright
    part Door     { shape = box(width=dw, height=dh, depth=0.06), material = Plank }
    part Handle   { shape = cylinder(height=0.12, radius=0.025), material = Bark }
    part Vent     { mark = rect(width=0.14, height=0.14), material = Soot }
    part Step     { shape = box(width=dw + 0.14, height=0.16, depth=0.5), material = Stone }
    anchor floor = Sill.bottom
    relation {
        Footing.top on Sill.bottom
        Walls.bottom on Sill.top
        Roof.bottom on Walls.top lean=(0, -9)
        RoofSnow.bottom on Roof.top
        Lintel.bottom on Sill.top shift=(0, w / 2 - 0.06) gap=dh + 0.04
        Door.point(x=-dw / 2, y=-dh / 2, z=0, nx=0, ny=-1, nz=0)
            on Sill.point(x=-dw / 2, y=0.075, z=w / 2 - 0.04, nx=0, ny=1, nz=0)
        Handle.bottom on Door.north shift=(0, dw / 2 - 0.14)
        Vent on Door.north shift=(dh / 2 - 0.28, 0) twist=45
        Step.south on Footing.north shift=(0.1, 0)
    }

    # the door opens (walk into it and it swings; left alone it falls shut)
    joint Door { twist=-110..110 }
    pose Opened { Door twist=-95 }
    animate Open  { 0 rest  1.4 Opened }
    animate Close { 0 Opened  1.4 rest }
    resolve grain = 0.05
}

print Privy detail=low
```
