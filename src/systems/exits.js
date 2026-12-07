// Area exits (design.md, section 10): rectangles at the edge of a map or in a door.
// Walking into one leads to another area. Right after arriving the exits stay quiet
// until the hero has stepped out of all of them, so nobody bounces back and forth.
// An exit with conditions (flag / notFlag) is closed while they fail: blockedText says why.
export function createExits(map) {
  const exits = map.exits ?? [];
  let armed = false;

  const inside = (exit, p) => p.x >= exit.x && p.x <= exit.x + exit.w && p.z >= exit.z && p.z <= exit.z + exit.h;

  return {
    list: exits,
    // The exit the hero just walked into, or null.
    check(player) {
      const hit = exits.find((exit) => inside(exit, player.position)) ?? null;
      if (!armed) {
        armed = hit === null;
        return null;
      }
      return hit;
    },
    // A closed exit: it reacts again only after the hero has stepped out.
    disarm() {
      armed = false;
    },
  };
}
