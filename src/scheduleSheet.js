import { parseCSV } from './csv.js';

const SCHEDULE_CSV_URL = 'https://docs.google.com/spreadsheets/d/1TQli19NKEgpUV87V0tsChzP_ZEMOJiFb7sISLigxUUw/export?format=csv&gid=108665446';
const CACHE_KEY = 'team_schedule_google_sheet_v1';
const FIRST_SCHEDULE_YEAR = 2026;
const MONTH_NAMES = [
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
  'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
];
const DAY_IDS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const TIME = /^(\d{1,2}):[0-5]\d\s*(AM|PM)$/i;

export function getMonday(value) {
  const date = new Date(value);
  date.setDate(date.getDate() - (date.getDay() + 6) % 7);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function toDateISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(value, days) {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date;
}

export function getRosterMonthStart(year, month, schedule) {
  const first = new Date(year, month, 1);
  if (!schedule) return first;

  const monthKey = toDateISO(first).slice(0, 7);
  const headingDate = schedule.monthStarts?.[monthKey];
  if (headingDate) {
    const start = new Date(`${headingDate}T00:00:00`);
    if (schedule.weeks[toDateISO(getMonday(start))]?.length) return start;
  }

  if (schedule.monthStarts && schedule.weeks[toDateISO(getMonday(first))]?.length) return first;

  const firstRosterWeek = Object.keys(schedule.weeks).sort().find((weekKey) => (
    weekKey.startsWith(monthKey) && schedule.weeks[weekKey].length > 0
  ));
  return firstRosterWeek ? new Date(`${firstRosterWeek}T00:00:00`) : first;
}

export function pickRosterMonth(currentDate, month, schedule) {
  const currentYear = currentDate.getFullYear();
  const years = new Set();

  for (const [weekKey, members] of Object.entries(schedule?.weeks || {})) {
    if (!members.length) continue;
    const monday = new Date(`${weekKey}T00:00:00`);
    const sunday = addDays(monday, 6);
    if (monday.getMonth() === month) years.add(monday.getFullYear());
    if (sunday.getMonth() === month) years.add(sunday.getFullYear());
  }

  if (years.size === 0 || years.has(currentYear)) return getRosterMonthStart(currentYear, month, schedule);

  const nearest = [...years].map((year) => new Date(year, month, 1)).sort((a, b) => (
    Math.abs(a - currentDate) - Math.abs(b - currentDate) || b - a
  ));
  return getRosterMonthStart(nearest[0].getFullYear(), month, schedule);
}

export function getTimeGroup(time) {
  const match = time?.match(TIME);
  if (!match) return null;
  const hour = Number(match[1]) % 12 + (match[2].toUpperCase() === 'PM' ? 12 : 0);
  if (hour < 5 || hour >= 18) return 'night';
  if (hour < 12) return 'morning';
  return 'afternoon';
}

function readShift(start = '', end = '') {
  if (TIME.test(start) || TIME.test(end)) return { type: 'shift', in: start, out: end };
  const label = [...new Set([start, end].filter(Boolean))].join(' / ');
  const type = { 'DAY-OFF': 'day-off', HOLIDAY: 'holiday', 'OT/RD': 'ot-rd' }[label.toUpperCase()];
  return { type: type || 'custom', label: label || '—' };
}

function readMonthHeading(value) {
  const heading = value?.trim().match(/^([a-z]+)(?:\s+(\d{4}))?$/i);
  const month = MONTH_NAMES.indexOf(heading?.[1].toUpperCase());
  return month === -1 ? null : { month, year: heading[2] ? Number(heading[2]) : undefined };
}

function readWeekStart(dateRow, previous, section) {
  let first = previous ? addDays(previous, 7) : null;
  let last = first ? addDays(first, 35) : null;

  if (section) {
    const previousYear = previous?.getFullYear() ?? FIRST_SCHEDULE_YEAR;
    const year = section.year ?? (previous && section.month < previous.getMonth() ? previousYear + 1 : previousYear);
    const firstMonday = getMonday(new Date(year, section.month, 1));
    if (!first || firstMonday > first) first = firstMonday;
    last = new Date(year, section.month + 1, 0);
  }

  for (let start = first; start && start <= last; start = addDays(start, 7)) {
    if (DAY_IDS.every((_, index) => Number(dateRow?.[3 + index * 2]) === addDays(start, index).getDate())) {
      return start;
    }
  }
  throw new Error('A roster week could not be matched to its calendar dates.');
}

export function parseScheduleSheet(csv) {
  const weeks = {};
  const monthStarts = {};
  const defaultGroups = new Map();
  let previous = null;
  let section = null;
  let members = null;
  const rows = parseCSV(csv.replace(/^\uFEFF/, ''));

  rows.forEach((row, index) => {
    const name = row[2];
    const nextWeekStarts = rows[index + 2]?.[2]?.toUpperCase() === 'NAMES';
    const heading = !row.slice(3).some(Boolean) && (!name || nextWeekStarts)
      ? readMonthHeading(name || row[1])
      : null;
    if (heading) {
      section = heading;
      members = null;
      return;
    }

    if (name?.toUpperCase() === 'NAMES') {
      previous = readWeekStart(rows[index - 1], previous, section);
      if (section) {
        const firstDate = DAY_IDS.map((_, offset) => addDays(previous, offset)).find((date) => date.getMonth() === section.month);
        if (firstDate) {
          const dateKey = toDateISO(firstDate);
          monthStarts[dateKey.slice(0, 7)] = dateKey;
        }
      }
      section = null;
      members = [];
      weeks[toDateISO(previous)] = members;
      return;
    }
    if (!members || !name) return;

    const id = name.toUpperCase();
    const shifts = Object.fromEntries(DAY_IDS.map((day, offset) => [
      day, readShift(row[3 + offset * 2], row[4 + offset * 2]),
    ]));
    const counts = new Map();
    Object.values(shifts).forEach((shift) => {
      const group = getTimeGroup(shift.in);
      if (group) counts.set(group, (counts.get(group) || 0) + 1);
    });
    const groupId = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (groupId && !defaultGroups.has(id)) defaultGroups.set(id, groupId);
    members.push({ id, name, shifts, groupId });
  });

  if (!Object.values(weeks).some((membersForWeek) => membersForWeek.length > 0)) {
    throw new Error('No roster entries were found in the Google Sheet.');
  }

  Object.values(weeks).forEach((membersForWeek) => {
    const seenNames = new Set();
    membersForWeek.forEach((member, index) => {
      member.groupId ??= defaultGroups.get(member.id) || 'unassigned';
      if (seenNames.has(member.id)) member.id = `${member.id} (${index + 1})`;
      seenNames.add(member.id);
    });
  });
  return { weeks, monthStarts };
}

export function readSavedSheetSchedule() {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (saved?.savedAt && Object.values(saved.weeks || {}).some((week) => Array.isArray(week) && week.length > 0)) {
      const weeks = Object.fromEntries(Object.entries(saved.weeks).map(([week, members]) => [
        week,
        Array.isArray(members) ? members.filter((member) => (
          !readMonthHeading(member.name) || Object.values(member.shifts || {}).some((shift) => shift.label !== '—')
        )) : [],
      ]));
      return { ...saved, weeks };
    }
  } catch {}
  return null;
}

export async function refreshSheetSchedule(previous, signal) {
  const response = await fetch(SCHEDULE_CSV_URL, {
    cache: 'no-store',
    credentials: 'omit',
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!response.ok) throw new Error(`Google Sheets returned HTTP ${response.status}.`);

  const { weeks, monthStarts } = parseScheduleSheet(await response.text());
  signal.throwIfAborted();
  if (previous && JSON.stringify(previous.weeks) === JSON.stringify(weeks) &&
      JSON.stringify(previous.monthStarts) === JSON.stringify(monthStarts)) return previous;

  const snapshot = { weeks, monthStarts, savedAt: new Date().toISOString() };
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
  } catch {}
  return snapshot;
}
