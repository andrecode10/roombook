// Константы предметной области: рабочие часы, шаг сетки, справочник переговорных.
export const DAY_START = 8 * 60; // начало рабочего дня, минуты от полуночи
export const DAY_END = 20 * 60;
export const STEP = 30; // шаг выбора времени, минуты
export const MAX_DURATION = 240; // максимальная длительность брони, минуты

export const ROOMS = [
  { id: 'zr', name: 'Золотой Рог', cap: 14, floor: 5, equip: 'Проектор, видеосвязь, маркерная доска' },
  { id: 'eg', name: 'Эгершельд', cap: 8, floor: 4, equip: 'ТВ-панель, видеосвязь' },
  { id: 'rs', name: 'Русский', cap: 6, floor: 4, equip: 'ТВ-панель, маркерная доска' },
  { id: 'as', name: 'Аскольд', cap: 4, floor: 3, equip: 'Телефон для созвонов' },
  { id: 'tk', name: 'Токаревский', cap: 20, floor: 2, equip: 'Проектор, звук, сцена для докладов' }
];

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
