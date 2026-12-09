export default {
  id: 'apply-start',
  async execute({ client, interaction }) {
    const modal = client.container.services.whitelistService.createApplicationModal();
    await interaction.showModal(modal);
  }
};
