import { PermissionFlagsBits } from 'discord.js';
import { config } from '../../../config/index.js';
import { PermissionError, ValidationError } from '../../../utils/errors.js';
import { hasAnyRole, isGuildAdmin } from '../../../utils/permissions.js';

export function assertStaff(member) {
  const authorized =
    isGuildAdmin(member) ||
    member.permissions.has(PermissionFlagsBits.ManageGuild) ||
    hasAnyRole(member, config.whitelist.staffRoleIds);

  if (!authorized) {
    throw new PermissionError('You are not allowed to review whitelist applications.');
  }
}

export function assertVoucherActor(member) {
  if (
    !isGuildAdmin(member) &&
    !member.permissions.has(PermissionFlagsBits.ManageGuild) &&
    !hasAnyRole(member, config.whitelist.staffRoleIds)
  ) {
    throw new PermissionError('You are not allowed to set or change voucher data.');
  }
}

export function assertManageableRole(guild, roleId) {
  const role = guild.roles.cache.get(roleId);
  const botMember = guild.members.me;

  if (!role) {
    throw new ValidationError(`Configured role ${roleId} could not be found in this guild.`);
  }

  if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
    throw new PermissionError('The bot needs the Manage Roles permission to finish whitelist actions.');
  }

  if (botMember.roles.highest.comparePositionTo(role) <= 0) {
    throw new PermissionError('The bot role must be above the whitelist role to assign it.');
  }
}
