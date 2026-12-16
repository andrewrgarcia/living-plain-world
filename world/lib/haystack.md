# Haystack

The summer's hay built up round a pole on a plank deck, the deck on a stone
footing to keep the hay off the wet ground, two hay ropes bound round it
against the wind, and a pitchfork left leaning at its foot: a household's
winter feed for its animals, stacked a few steps from the door it is carried
to. `rad` is the stack's radius at its widest (1.5 m, a stack 3 m across),
`tall` its height above the deck (4 m) and `pole` the pole's (5 m, so it
stands out of the crown).

Placed by its `floor` anchor, under the deck, where the stone footing begins
(it reaches 0.6 m down): set it on ground that falls little under its
footprint, as `view.mjs spots` shows. The pitchfork leans on its east side.

First built in chunk 1_0 on day 23, north of the byre; made a library part on
day 49, so every farm and croft that keeps animals can stack its own hay
without writing one again.

```moxi
material Plank { color = "#8a5f3a" }
material Stone { color = "#7c7a74" }
material Log   { color = "#6b4a2f" }
material Iron  { color = "#3a3a3a" }
material Hay   { color = "#b89a55" }
material Twine { color = "#7d6a3e" }

thing Haystack(rad=1.5, tall=4.0, pole=5.0) {
    part Deck    { shape = box(width=2 * rad + 0.9, height=0.12, depth=2 * rad + 0.9), material = Plank }
    part Footing { shape = box(width=2 * rad + 0.6, height=0.6, depth=2 * rad + 0.6, round=0.1), material = Stone }
    part Pole    { shape = cylinder(height=pole, radius=0.08), material = Log }
    part Stack   {
        shape = lathe(profile=[[rad - 0.2, 0], [rad, 0.6], [rad + 0.05, 1.4], [rad - 0.15, 2.4], [rad * 0.6, 3.2], [rad * 0.25, 3.75], [0.1, tall]]),
        material = Hay
    }
    part RopeLow  { mark = band(width=0.12), material = Twine }
    part RopeHigh { mark = band(width=0.12), material = Twine }
    part Shaft   { shape = cylinder(height=1.6, radius=0.03), material = Plank }
    part Head    { shape = box(width=0.32, height=0.06, depth=0.06), material = Iron }
    for i in 0..3 {
        part Tine[i] { shape = cylinder(height=0.32, radius=0.025), material = Iron }
        relation { Tine[i].bottom on Head.top shift=((i - 1) * 0.13, 0) }
    }
    relation {
        Footing.top   on Deck.bottom
        Pole.bottom   on Deck.top
        Stack.bottom  on Deck.top
        RopeLow       on Stack.side(t=0.35)
        RopeHigh      on Stack.side(t=0.6)
        Shaft.bottom  on Deck.top shift=(rad + 0.3, 0) lean=(-6, 0)
        Head.bottom   on Shaft.top twist=90
    }
    anchor floor = Deck.bottom
    resolve grain = 0.04
}

print Haystack detail=low
```
