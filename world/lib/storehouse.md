# Storehouse

A small log storehouse up on four posts and stone feet, to keep dried fish,
grain and the winter's food off the damp ground and out of reach of animals:
a plank deck, log walls `w` × `d` and `h` high under a sod roof, a plank
door `dw` × `dh` hung on its hinge (walk into it and it swings; left alone it
falls shut, with `Open`/`Close` clips), and three stone steps up to it. The
defaults (3.6 m square, 2.8 m walls, a 0.95 × 2.1 m door) are a storehouse
for one household; keep them at or above that human scale.

Placed by its `floor` anchor, 1.1 m under the deck's middle, at the ground
its foot stones sit in (they reach only 0.1 m below it): set it on ground
that falls little under its footprint, as `view.mjs spots` shows. Its door is in its own front (`facing=` turns it toward the house it
serves); the steps run out from that side.

First built in chunk 0_0 on day 9, behind the cabin, for the fish and the
food; made a library part on day 42, so the croft and the farm can each keep
their own stores off the ground.

```moxi
material Plank { color = "#9c7a54" }
material Bark  { color = "#6b4a2f" }
material Stone { color = "#7c7a74" }
material Sod   { color = "#5d7a3a" }

thing Storehouse(w=3.6, h=2.8, d=3.6, wall=0.2, dw=0.95, dh=2.1) {
    part Deck { shape = box(width=w + 0.2, height=0.2, depth=d + 0.2), material = Plank }
    part Body {
        shape = difference(
            box(width=w, height=h, depth=d),
            box(width=w - 2 * wall, height=h - 0.3, depth=d - 2 * wall),
            at(box(width=dw, height=dh, depth=wall * 3), y=-h / 2 + 0.15 + dh / 2, z=d / 2)
        ),
        material = Bark
    }
    let r = w * 0.92
    part Roof {
        shape = intersect(
            at(box(width=r * 2, height=r, depth=d + 1), y=r / 2),
            scale(spin(box(width=r, height=r, depth=d + 0.8), axis=z, degrees=45), y=0.5)
        ),
        material = Sod
    }
    # the door hung on its hinge (as the cabin's): a point at its bottom hinge
    # corner, set in the doorway, so `twist` turns it about that upright
    part Door    { shape = box(width=dw, height=dh, depth=0.08), material = Plank }
    part StepHi  { shape = box(width=1.2, height=1.2, depth=0.4), material = Stone }
    part StepMid { shape = box(width=1.2, height=0.8, depth=0.4), material = Stone }
    part StepLo  { shape = box(width=1.2, height=0.4, depth=0.4), material = Stone }
    relation {
        Body.bottom    on Deck.top
        Roof.bottom    on Body.top
        Door.point(x=-dw / 2, y=-dh / 2, z=0, nx=0, ny=-1, nz=0)
            on Body.point(x=-dw / 2, y=-h / 2 + 0.15, z=d / 2 - wall / 2, nx=0, ny=1, nz=0)
        StepHi.south   on Deck.north shift=(-0.5, 0)
        StepMid.south  on StepHi.north shift=(-0.2, 0)
        StepLo.south   on StepMid.north shift=(-0.2, 0)
    }
    for k in 0..4 {
        let sx = if k < 2 { -1 } else { 1 }
        let sz = if k - floor(k / 2) * 2 == 0 { -1 } else { 1 }
        part Post[k] { shape = cylinder(height=0.7, radius=0.15), material = Bark }
        part Foot[k] { shape = box(width=0.5, height=0.4, depth=0.5), material = Stone }
        relation {
            Post[k].top on Deck.bottom shift=(sx * (w / 2 - 0.2), sz * (d / 2 - 0.2))
            Foot[k].top on Post[k].bottom
        }
    }
    anchor floor = Deck.point(x=0, y=-1.1, z=0, nx=0, ny=-1, nz=0)

    # the Architect: the door opens (walk into it and it swings; left alone it
    # falls shut), the same hinge and clips as the cabin's
    joint Door { twist=-110..110 }
    pose Opened { Door twist=-95 }
    animate Open  { 0 rest  1.4 Opened }
    animate Close { 0 Opened  1.4 rest }

    resolve grain = 0.05
}

print Storehouse detail=low
```
