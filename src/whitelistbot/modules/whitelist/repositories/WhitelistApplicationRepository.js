export class WhitelistApplicationRepository {
  constructor(database) {
    this.database = database;
  }

  async create(application) {
    await this.database.execute(
      `INSERT INTO whitelist_applications (
        id, guild_id, applicant_id, applicant_tag, in_game_name, extra_info, voucher_id, voucher_accepted, status,
        reviewer_id, reviewer_notes, deny_reason, message_id, channel_id,
        created_at, updated_at, approved_at, denied_at
      ) VALUES (
        :id, :guildId, :applicantId, :applicantTag, :inGameName, :extraInfo, :voucherId, :voucherAccepted, :status,
        :reviewerId, :reviewerNotes, :denyReason, :messageId, :channelId,
        :createdAt, :updatedAt, :approvedAt, :deniedAt
      )`,
      application
    );

    return this.toEntity({
      id: application.id,
      guild_id: application.guildId,
      applicant_id: application.applicantId,
      applicant_tag: application.applicantTag,
      in_game_name: application.inGameName,
      extra_info: application.extraInfo,
      voucher_id: application.voucherId,
      voucher_accepted: application.voucherAccepted ? 1 : 0,
      status: application.status,
      reviewer_id: application.reviewerId,
      reviewer_notes: application.reviewerNotes,
      deny_reason: application.denyReason,
      message_id: application.messageId,
      channel_id: application.channelId,
      created_at: application.createdAt,
      updated_at: application.updatedAt,
      approved_at: application.approvedAt,
      denied_at: application.deniedAt
    });
  }

  async findById(id) {
    const [rows] = await this.database.execute('SELECT * FROM whitelist_applications WHERE id = :id LIMIT 1', { id });
    return rows[0] ? this.toEntity(rows[0]) : null;
  }

  async findLatestByApplicant(guildId, applicantId) {
    const [rows] = await this.database.execute(
      `SELECT * FROM whitelist_applications
       WHERE guild_id = :guildId AND applicant_id = :applicantId
       ORDER BY created_at DESC LIMIT 1`,
      { guildId, applicantId }
    );

    return rows[0] ? this.toEntity(rows[0]) : null;
  }

  async countByApplicant(guildId, applicantId) {
    const [rows] = await this.database.execute(
      `SELECT COUNT(*) AS total FROM whitelist_applications
       WHERE guild_id = :guildId AND applicant_id = :applicantId`,
      { guildId, applicantId }
    );

    return Number(rows[0]?.total ?? 0);
  }

  async update(id, patch) {
    const keys = Object.keys(patch);
    const assignments = keys.map((key) => `${this.toColumn(key)} = :${key}`).join(', ');

    await this.database.execute(`UPDATE whitelist_applications SET ${assignments} WHERE id = :id`, { id, ...patch });
    return this.findById(id);
  }

  toColumn(key) {
    return key.replace(/[A-Z]/g, (value) => `_${value.toLowerCase()}`);
  }

  toEntity(row) {
    return {
      id: row.id,
      guildId: row.guild_id,
      applicantId: row.applicant_id,
      applicantTag: row.applicant_tag,
      inGameName: row.in_game_name,
      extraInfo: row.extra_info,
      voucherId: row.voucher_id,
      voucherAccepted: Boolean(row.voucher_accepted),
      status: row.status,
      reviewerId: row.reviewer_id,
      reviewerNotes: row.reviewer_notes,
      denyReason: row.deny_reason,
      messageId: row.message_id,
      channelId: row.channel_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      approvedAt: row.approved_at,
      deniedAt: row.denied_at
    };
  }
}
