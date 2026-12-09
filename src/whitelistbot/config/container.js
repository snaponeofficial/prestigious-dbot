import { config } from './index.js';
import { WhitelistApplicationRepository } from '../modules/whitelist/repositories/WhitelistApplicationRepository.js';
import { WhitelistLogService } from '../modules/whitelist/services/WhitelistLogService.js';
import { WhitelistService } from '../modules/whitelist/services/WhitelistService.js';

export function buildContainer({ client, database }) {
  const applicationRepository = new WhitelistApplicationRepository(database);
  const whitelistLogService = new WhitelistLogService(client, config);
  const whitelistService = new WhitelistService({
    client,
    config,
    applicationRepository,
    whitelistLogService
  });

  return {
    config,
    database,
    repositories: {
      applicationRepository
    },
    services: {
      whitelistService,
      whitelistLogService
    },
    commands: null,
    components: null
  };
}
