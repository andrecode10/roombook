// Ссылки для добавления брони в Google Календарь и Outlook.
import { toDate } from '../domain/time.js';
import { icsDate, describe, placeOf } from './ics.js';

export const googleUrl = (b, r) => 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
  '&text=' + encodeURIComponent(b.title) +
  '&dates=' + icsDate(toDate(b.date, b.start)) + '/' + icsDate(toDate(b.date, b.end)) +
  '&location=' + encodeURIComponent(placeOf(r)) + '&details=' + encodeURIComponent(describe(b));
export const outlookUrl = (b, r) => 'https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent' +
  '&subject=' + encodeURIComponent(b.title) +
  '&startdt=' + encodeURIComponent(toDate(b.date, b.start).toISOString()) +
  '&enddt=' + encodeURIComponent(toDate(b.date, b.end).toISOString()) +
  '&location=' + encodeURIComponent(placeOf(r)) + '&body=' + encodeURIComponent(describe(b));
