// What the hero can use with E right now: the closest villager or closed chest in reach.
export function createInteractions({ npcs, chests }) {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // Returns { position, use() } or null.
  function nearest(player) {
    const npc = npcs.nearest(player);
    const chest = chests.nearest(player);
    const pickChest = chest && (!npc || distance(chest.position, player.position) < distance(npc.position, player.position));
    if (pickChest) return { position: chest.position, use: () => chests.open(chest, player) };
    if (npc) return { position: npc.position, use: () => npcs.talk(npc, player) };
    return null;
  }

  return { nearest, blockers: () => [...npcs.list, ...chests.list] };
}
