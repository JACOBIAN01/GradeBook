import { env } from './config/env.js';
import { SUBJECT_TABS } from './config/subjects.js';
import { SheetsClient } from './infra/SheetsClient.js';
import { CacheService } from './infra/CacheService.js';
import { UserRepository } from './repositories/UserRepository.js';
import { MarksRepository } from './repositories/MarksRepository.js';
import { GrievanceRepository } from './repositories/GrievanceRepository.js';
import { AuthService } from './services/AuthService.js';
import { MarksService } from './services/MarksService.js';
import { GrievanceService } from './services/GrievanceService.js';
import { AuthController } from './controllers/AuthController.js';
import { MarksController } from './controllers/MarksController.js';
import { GrievanceController } from './controllers/GrievanceController.js';

/**
 * Composition root: the only place objects are created and wired together
 * (Dependency Injection / Dependency Inversion).
 */
export function buildContainer() {
  const sheetsClient = new SheetsClient({ keyFile: env.googleKeyFile, spreadsheetId: env.spreadsheetId });
  const cache = new CacheService({ ttlMs: 60_000 });

  const userRepository = new UserRepository({ sheetsClient, cache });
  const marksRepository = new MarksRepository({ sheetsClient, cache, subjectTabs: SUBJECT_TABS });
  const grievanceRepository = new GrievanceRepository({ sheetsClient });

  const authService = new AuthService({ userRepository, jwtSecret: env.jwtSecret });
  const marksService = new MarksService({ marksRepository });
  const grievanceService = new GrievanceService({ grievanceRepository, marksService });

  return {
    authService,
    authController: new AuthController({ authService, isProduction: env.isProduction }),
    marksController: new MarksController({ marksService }),
    grievanceController: new GrievanceController({ grievanceService }),
  };
}
