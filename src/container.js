// Composition root: единственное место, где слои собираются вместе.
import { createRepository } from './repository/bookingRepository.js';
import { createBookingService } from './services/bookingService.js';
import { createController } from './controller/bookingController.js';

const STORAGE_KEY = 'roombook.v1';

// Доступ к localStorage может бросить исключение (приватный режим, запрет cookies)
function getStorage() {
  try {
    return window.localStorage;
  } catch {
    const blocked = () => {
      throw new Error('storage blocked');
    };
    return { getItem: blocked, setItem: blocked };
  }
}

export const controller = createController(
  createBookingService({ repo: createRepository(getStorage(), STORAGE_KEY) })
);
