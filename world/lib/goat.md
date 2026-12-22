# Goat

A goat, about 0.7 m at the shoulder. What stands here is only a stand-in, to
say where one lives: the viewer takes it away and puts a living goat in its
place, which grazes by day, wanders, gets curious about a quiet visitor, bolts
from a hurrying one, and walks back to this spot at dusk to lie down.

Name the instance `…Goat` (`NannyGoat`, `BrownGoat`): that is how the viewer
knows it. `size` makes it bigger or smaller (a kid is about 0.55). Its coat is
drawn from its name. Placed inside a fence (a thing named `…Pen`), at least
0.6 m from its rails, it stays inside; anywhere else it keeps within about 11 m
of its spot, in its own chunk. Give it a spot with open ground around it, 0.6 m
clear of anything built, and a reason to be there (a shed, a pen, hay).

```moxi
material Coat { color = "#cbbfa8" }

thing Goat(size=1) {
    part Body { shape = box(width=0.3 * size, height=0.4 * size, depth=0.85 * size), material = Coat }
    part LegFE { shape = box(width=0.08 * size, height=0.42 * size, depth=0.08 * size), material = Coat }
    part LegFW { shape = box(width=0.08 * size, height=0.42 * size, depth=0.08 * size), material = Coat }
    part LegBE { shape = box(width=0.08 * size, height=0.42 * size, depth=0.08 * size), material = Coat }
    part LegBW { shape = box(width=0.08 * size, height=0.42 * size, depth=0.08 * size), material = Coat }
    part Neck { shape = box(width=0.14 * size, height=0.3 * size, depth=0.18 * size), material = Coat }
    part Head { shape = box(width=0.14 * size, height=0.15 * size, depth=0.3 * size), material = Coat }
    relation {
        LegFE.top on Body.bottom shift=(0.09 * size, 0.33 * size)
        LegFW.top on Body.bottom shift=(-0.09 * size, 0.33 * size)
        LegBE.top on Body.bottom shift=(0.09 * size, -0.33 * size)
        LegBW.top on Body.bottom shift=(-0.09 * size, -0.33 * size)
        Neck.bottom on Body.top shift=(0, 0.33 * size)
        Head.bottom on Neck.top shift=(0, 0.08 * size)
    }
    anchor floor = Body.point(x=0, y=-0.62 * size, z=0, nx=0, ny=-1, nz=0)
    resolve grain = 0.03
}

print Goat detail=low
```
