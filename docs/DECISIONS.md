# Decisions

**Every load is compared with driving home empty.** The truck has to come home anyway, and that costs money too. So a trip that earns $792 after costs is $1,286 better than an empty trip that burns $494.

**A missed next load is a cost.** If the truck is not home an hour before its next load leaves, the trip pays for what that load would have earned. This line is why the highest rate often loses.

**Only the truck is assumed to turn around.** The yard gives it a rested driver. The returning driver's rest is not counted against the next load.

**The driver may rest at a dock.** A plain planner lets the driver wait a few hours for a dock to open. That wait uses up the 14-hour window and forces a full rest later. We try four ways to rest and keep the one that gets home first.

**Money is rounded once per line, to whole dollars.** The lines on the screen then always add up to the total.

**One load, one truck.** Two trucks can reach the same pickup. "Today" gives the load to the truck that gains more. The database has a unique index for the same rule.

**The gain is always worked out again.** Bookings store which load and which truck, not the gain. If diesel changes, every screen follows. Closed trips are different: they keep the gain of their own month.

**The map of a trip shows one route and little else.** Streets stay pale and only large cities have names. A road with a load is a blue line, an empty one is dashed. Only the stops of the open trip have labels of ours. On the return loads page the other ways home stay gray until one is chosen.

**The clock stands still.** Every figure can be checked again tomorrow. The cost is that trucks do not move.
