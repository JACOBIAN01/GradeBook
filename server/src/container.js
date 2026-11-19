import { env } from './config/env.js';
import { SUBJECT_TABS } from './config/subjects.js';
import { WORKBOOK } from './config/workbook.js';
import { SheetsClient } from './infra/SheetsClient.js';
import { CacheService } from './infra/CacheService.js';
import { UserRepository } from './repositories/UserRepository.js';
import { MarksRepository } from './repositories/MarksRepository.js';
import { GrievanceRepository } from './repositories/GrievanceRepository.js';
import { WorkbookRepository } from './repositories/WorkbookRepository.js';
import { AuthService } from './services/AuthService.js';
import { MarksService } from './services/MarksService.js';
import { GrievanceService } from './services/GrievanceService.js';
import { ComponentsService } from './services/ComponentsService.js';
import { AuthController } from './controllers/AuthController.js';
import { MarksController } from './controllers/MarksController.js';
import { GrievanceController } from './controllers/GrievanceController.js';
import { ComponentsController } from './controllers/ComponentsController.js';

/**
 * Composition root: the only place objects are created and wired together
 * (Dependency Injection / Dependency Inversion).
 */
export function buildContainer() {
  const cache = new CacheService({ ttlMs: 60_000 });

  // Two spreadsheets, one SheetsClient class: the main marks sheet and the optional AISD workbook.
  const sheetsClient = new SheetsClient({ ...env.google, spreadsheetId: env.spreadsheetId });
  const workbookClient = env.workbookSpreadsheetId
    ? new SheetsClient({ ...env.google, spreadsheetId: env.workbookSpreadsheetId })
    : null;

  const userRepository = new UserRepository({ sheetsClient, cache });
  const marksRepository = new MarksRepository({ sheetsClient, cache, subjectTabs: SUBJECT_TABS });
  const grievanceRepository = new GrievanceRepository({ sheetsClient, cache });
  const workbookRepository = workbookClient
    ? new WorkbookRepository({ sheetsClient: workbookClient, cache, config: WORKBOOK })
    : null;

  const authService = new AuthService({ userRepository, jwtSecret: env.jwtSecret });
  const marksService = new MarksService({
    marksRepository,
    detailSubjects: workbookRepository ? [WORKBOOK.subject] : [],
  });
  const grievanceService = new GrievanceService({ grievanceRepository, marksService });
  const componentsService = new ComponentsService({ workbookRepository, marksService, config: WORKBOOK });

  return {
    authService,
    authController: new AuthController({ authService, isProduction: env.isProduction }),
    marksController: new MarksController({ marksService }),
    grievanceController: new GrievanceController({ grievanceService }),
    componentsController: new ComponentsController({ componentsService }),
  };
}
