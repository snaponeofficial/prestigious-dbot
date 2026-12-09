export function hasAnyRole(member, roleIds = []) {
  if (!member || !roleIds.length) {
    return false;
  }

  return roleIds.some((roleId) => member.roles.cache.has(roleId));
}

export function isGuildAdmin(member) {
  return member?.permissions?.has('Administrator') ?? false;
}
