# Hen

A hen, about 0.4 m tall. What stands here is only a stand-in, to say where one
lives: the viewer takes it away and puts a living hen in its place, which
pecks and struts by day, scatters from anyone hurrying, and is back on this
spot at dusk to sleep.

Name the instance `…Hen` (`RedHen`, `OldHen`): that is how the viewer knows
it. `size` makes it bigger or smaller (a pullet is about 0.7). Its feathers are
drawn from its name. Placed inside a fence (a thing named `…Pen`) it stays
inside; anywhere else it keeps within about 11 m of its spot, in its own
chunk. Put it 0.3 m clear of anything built, by a henhouse or a yard.

```moxi
material Feather { color = "#a8532b" }

thing Hen(size=1) {
    part Body { shape = box(width=0.18 * size, height=0.17 * size, depth=0.3 * size), material = Feather }
    part LegE { shape = box(width=0.04 * size, height=0.14 * size, depth=0.04 * size), material = Feather }
    part LegW { shape = box(width=0.04 * size, height=0.14 * size, depth=0.04 * size), material = Feather }
    part Head { shape = box(width=0.07 * size, height=0.14 * size, depth=0.08 * size), material = Feather }
    relation {
        LegE.top on Body.bottom shift=(0.045 * size, 0)
        LegW.top on Body.bottom shift=(-0.045 * size, 0)
        Head.bottom on Body.top shift=(0, 0.1 * size)
    }
    anchor floor = Body.point(x=0, y=-0.225 * size, z=0, nx=0, ny=-1, nz=0)
    resolve grain = 0.02
}

print Hen detail=low
```
