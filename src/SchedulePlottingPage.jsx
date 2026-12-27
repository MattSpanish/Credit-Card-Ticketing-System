// src/SchedulePlottingPage.jsx
import React, { useState, useMemo, useEffect, useRef } from 'react';
import MonthlySchedule from './MonthlySchedule';
import {
  fetchScheduleFromCloud,
  STORAGE_ROSTER_KEY,
  STORAGE_WEEKS_KEY,
  STORAGE_SCHEDULE_META_KEY,
} from './supabaseSchedule';
import {
  getMonday,
  getRosterMonthStart,
  getTimeGroup,
  pickRosterMonth,
  readSavedSheetSchedule,
  refreshSheetSchedule,
  toDateISO,
} from './scheduleSheet';

// Standard Master Roster from user spreadsheet
export const MASTER_SHIFT_GROUPS = [
  {
    id: 'night',
    name: 'Night Shift',
    hours: '9:00 PM – 6:00 AM',
    inTime: '9:00 PM',
    outTime: '6:00 AM',
    colorClass: 'shift-group-night',
    accentColor: '#a855f7',
    badgeText: '9PM – 6AM',
    icon: 'bi-moon-stars-fill',
    members: [
      {
        id: 'member_hanz',
        name: 'HANZ',
        shifts: {
          mon: { type: 'day-off' },
          tue: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          wed: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          thu: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          fri: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          sat: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          sun: { type: 'day-off' },
        },
      },
      {
        id: 'member_adi',
        name: 'ADI',
        shifts: {
          mon: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          tue: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          wed: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          thu: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          fri: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          sat: { type: 'day-off' },
          sun: { type: 'day-off' },
        },
      },
      {
        id: 'member_yas',
        name: 'YAS',
        shifts: {
          mon: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          tue: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          wed: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          thu: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          fri: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          sat: { type: 'day-off' },
          sun: { type: 'day-off' },
        },
      },
      {
        id: 'member_ronie',
        name: 'RONIE',
        shifts: {
          mon: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          tue: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          wed: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          thu: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          fri: { type: 'day-off' },
          sat: { type: 'day-off' },
          sun: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
        },
      },
      {
        id: 'member_zel',
        name: 'ZEL',
        shifts: {
          mon: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          tue: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          wed: { type: 'day-off' },
          thu: { type: 'day-off' },
          fri: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          sat: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          sun: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
        },
      },
      {
        id: 'member_gab',
        name: 'GAB',
        shifts: {
          mon: { type: 'day-off' },
          tue: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          wed: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          thu: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          fri: { type: 'day-off' },
          sat: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
          sun: { type: 'shift', in: '9:00 PM', out: '6:00 AM' },
        },
      },
    ],
  },
  {
    id: 'morning',
    name: 'Morning Shift',
    hours: '5:00 AM – 2:00 PM',
    inTime: '5:00 AM',
    outTime: '2:00 PM',
    colorClass: 'shift-group-morning',
    accentColor: '#f97316',
    badgeText: '5AM – 2PM',
    icon: 'bi-sun-fill',
    members: [
      {
        id: 'member_charles',
        name: 'CHARLES',
        shifts: {
          mon: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          tue: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          wed: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          thu: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          fri: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          sat: { type: 'day-off' },
          sun: { type: 'day-off' },
        },
      },
      {
        id: 'member_sean',
        name: 'SEAN',
        shifts: {
          mon: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          tue: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          wed: { type: 'day-off' },
          thu: { type: 'day-off' },
          fri: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          sat: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          sun: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
        },
      },
      {
        id: 'member_nics',
        name: 'NICS',
        shifts: {
          mon: { type: 'day-off' },
          tue: { type: 'day-off' },
          wed: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          thu: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          fri: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          sat: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
          sun: { type: 'shift', in: '5:00 AM', out: '2:00 PM' },
        },
      },
    ],
  },
  {
    id: 'afternoon',
    name: 'Afternoon Shift',
    hours: '2:00 PM – 11:00 PM',
    inTime: '2:00 PM',
    outTime: '11:00 PM',
    colorClass: 'shift-group-afternoon',
    accentColor: '#0284c7',
    badgeText: '2PM – 11PM',
    icon: 'bi-sunset-fill',
    members: [
      {
        id: 'member_ej',
        name: 'EJ',
        shifts: {
          mon: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          tue: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          wed: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          thu: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          fri: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          sat: { type: 'day-off' },
          sun: { type: 'day-off' },
        },
      },
      {
        id: 'member_jr',
        name: 'JR',
        shifts: {
          mon: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          tue: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          wed: { type: 'day-off' },
          thu: { type: 'day-off' },
          fri: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          sat: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          sun: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
        },
      },
      {
        id: 'member_mat',
        name: 'MAT',
        shifts: {
          mon: { type: 'day-off' },
          tue: { type: 'day-off' },
          wed: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          thu: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          fri: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          sat: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
          sun: { type: 'shift', in: '2:00 PM', out: '11:00 PM' },
        },
      },
    ],
  },
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHEET_SHIFT_GROUPS = [
  ...MASTER_SHIFT_GROUPS.map(({ id, name, colorClass, icon }) => ({ id, name, colorClass, icon })),
  { id: 'unassigned', name: 'Unassigned', colorClass: '', icon: 'bi-calendar-minus' },
];
const SHEET_REFRESH_MS = 5 * 60 * 1000;

function generateWeekDays(mondayDate) {
  const days = [];
  const dayNames = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  const dayIds = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

  for (let i = 0; i < 7; i++) {
    const cur = new Date(mondayDate);
    cur.setDate(mondayDate.getDate() + i);
    const dayNum = cur.getDate();
    const monthIndex = cur.getMonth();
    const fullDate = `${cur.toLocaleString('en-US', { month: 'long' })} ${dayNum}, ${cur.getFullYear()}`;
    const isNov2Holiday = (cur.getFullYear() === 2026 && monthIndex === 10 && dayNum === 2);

    days.push({
      id: dayIds[i],
      dayNum,
      dayName: dayNames[i],
      fullDate,
      isHoliday: isNov2Holiday,
      isoDate: toDateISO(cur),
    });
  }
  return days;
}

function getShiftColorClass(shift, fallbackClass) {
  if (!shift || shift.type !== 'shift') return fallbackClass;

  const shiftText = `${shift.in || ''} ${shift.out || ''} ${shift.label || ''}`.toLowerCase();
  if (shiftText.includes('9:00 pm') || shiftText.includes('night')) return 'shift-group-night';
  if (shiftText.includes('5:00 am') || shiftText.includes('morning')) return 'shift-group-morning';
  if (shiftText.includes('2:00 pm') || shiftText.includes('afternoon')) return 'shift-group-afternoon';
  return fallbackClass;
}

export default function SchedulePlottingPage({ onBackToDashboard, currentUserName = '', isActive = true }) {
  const [monthDate, setMonthDate] = useState(() => new Date());
  const [weekDate, setWeekDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState('month');
  const selectedDate = viewMode === 'month' ? monthDate : weekDate;
  const setSelectedDate = viewMode === 'month' ? setMonthDate : setWeekDate;
  const selectedMonthIndex = selectedDate.getMonth();
  const selectedYear = selectedDate.getFullYear();
  const selectYears = [...new Set([2025, 2026, 2027, 2028, selectedYear])].sort((a, b) => a - b);
  const dateDrag = useRef(null);
  const [sheetSchedule, setSheetSchedule] = useState(readSavedSheetSchedule);
  const sheetScheduleRef = useRef(sheetSchedule);

  const selectMonth = (month) => {
    setSelectedDate((date) => pickRosterMonth(date, month, sheetSchedule));
  };

  const selectYear = (year) => {
    setSelectedDate((date) => getRosterMonthStart(year, date.getMonth(), sheetSchedule));
  };

  // Base roster groups
  const [rosterGroups, setRosterGroups] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ROSTER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return MASTER_SHIFT_GROUPS;
  });

  // Multi-week custom schedules store: { [weekISO]: { [memberId]: { mon: shift, tue: shift, ... } } }
  const [weeksStore, setWeeksStore] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WEEKS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  });

  const [isLoadingCloud, setIsLoadingCloud] = useState(true);
  const [refreshCount, setRefreshCount] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [cloudMeta, setCloudMeta] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SCHEDULE_META_KEY);
      return saved ? JSON.parse(saved) : { updatedAt: null, updatedBy: null };
    } catch {
      return { updatedAt: null, updatedBy: null };
    }
  });

  // UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedShiftFilter, setSelectedShiftFilter] = useState('all');
  const [monthAgent, setMonthAgent] = useState(null);
  const [highlightedDay, setHighlightedDay] = useState(null);
  const [myAgentName, setMyAgentName] = useState(() => {
    return (currentUserName || localStorage.getItem('user_name_creditcard') || '').trim();
  });

  useEffect(() => {
    if (!isActive) return;
    let request = null;

    async function loadSchedule() {
      if (request || document.hidden) return;
      const controller = new AbortController();
      request = controller;
      setIsLoadingCloud(true);

      try {
        const snapshot = await refreshSheetSchedule(sheetScheduleRef.current, controller.signal);
        if (controller.signal.aborted) return;
        sheetScheduleRef.current = snapshot;
        setSheetSchedule(snapshot);
        setLoadFailed(false);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Failed to read schedule from Google Sheets:', error);
        setLoadFailed(true);

        if (!sheetScheduleRef.current) {
          const result = await fetchScheduleFromCloud();
          if (controller.signal.aborted) return;
          if (result.rosterGroups?.length) setRosterGroups(result.rosterGroups);
          if (result.weeksStore) setWeeksStore(result.weeksStore);
          if (result.meta) setCloudMeta(result.meta);
        }
      } finally {
        if (!controller.signal.aborted) setIsLoadingCloud(false);
        request = null;
      }
    }

    loadSchedule();
    const timer = window.setInterval(loadSchedule, SHEET_REFRESH_MS);
    document.addEventListener('visibilitychange', loadSchedule);
    return () => {
      request?.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', loadSchedule);
    };
  }, [isActive, refreshCount]);

  const movePeriod = (direction) => {
    setSelectedDate((date) => {
      if (viewMode === 'month') {
        return getRosterMonthStart(date.getFullYear(), date.getMonth() + direction, sheetSchedule);
      }
      const next = new Date(date);
      next.setDate(next.getDate() + 7 * direction);
      return next;
    });
  };

  const dateDragHandlers = {
    onPointerDown(event) {
      if (!event.isPrimary || event.button !== 0) return;
      dateDrag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerUp(event) {
      const start = dateDrag.current;
      if (start?.pointerId !== event.pointerId) return;
      const deltaX = event.clientX - start.x;
      const deltaY = event.clientY - start.y;
      const didDrag = Math.abs(deltaX) >= 40 && Math.abs(deltaX) > Math.abs(deltaY);
      dateDrag.current = { didDrag };
      if (didDrag) movePeriod(deltaX < 0 ? 1 : -1);
    },
    onPointerCancel(event) {
      if (dateDrag.current?.pointerId === event.pointerId) dateDrag.current = null;
    },
  };
  // Include the weeks that overlap the selected month.
  const monthWeeks = useMemo(() => {
    const weeks = [];
    const lastDay = new Date(selectedYear, selectedMonthIndex + 1, 0);
    const curMonday = getMonday(new Date(selectedYear, selectedMonthIndex, 1));
    while (curMonday <= lastDay) {
      const days = generateWeekDays(curMonday);
      const weekKey = toDateISO(curMonday);
      weeks.push({
        weekKey,
        days,
      });
      curMonday.setDate(curMonday.getDate() + 7);
    }
    return weeks;
  }, [selectedYear, selectedMonthIndex]);

  // Current days for single week mode
  const currentWeekDays = useMemo(() => generateWeekDays(getMonday(selectedDate)), [selectedDate]);
  const currentWeekKey = currentWeekDays[0].isoDate;

  // Get active shift for an agent on a specific day in a specific week
  const getMemberShift = (member, dayId, targetWeekKey = currentWeekKey) => {
    if (sheetSchedule) return member.shifts[dayId];
    const weekData = weeksStore[targetWeekKey];
    if (weekData && weekData[member.id] && weekData[member.id][dayId]) {
      return weekData[member.id][dayId];
    }
    if (member.shifts && member.shifts[dayId]) {
      return member.shifts[dayId];
    }
    if (dayId === 'sat' || dayId === 'sun') {
      return { type: 'day-off' };
    }
    const group = rosterGroups.find((g) => (g.members || []).some((m) => m.id === member.id));
    return { type: 'shift', in: group?.inTime || '9:00 PM', out: group?.outTime || '6:00 AM' };
  };

  const getMemberName = (member, targetWeekKey = currentWeekKey) => {
    if (sheetSchedule) return member.name;
    return weeksStore[targetWeekKey]?.__names?.[member.id] || member.name;
  };

  const getMonthlyMembersForWeek = (weekKey) => {
    if (sheetSchedule) return sheetSchedule.weeks[weekKey] || [];
    return rosterGroups.flatMap((group) => (group.members || []).map((member) => ({ ...member, groupId: group.id })));
  };

  const getGroupsForWeek = (weekKey) => {
    if (!sheetSchedule) return rosterGroups;
    const members = sheetSchedule.weeks[weekKey] || [];
    return SHEET_SHIFT_GROUPS.map((group) => ({
      ...group,
      members: members.filter((member) => member.groupId === group.id),
    })).filter((group) => group.members.length > 0);
  };

  const summaryGroups = getGroupsForWeek(currentWeekKey);
  const allMembers = summaryGroups.flatMap((group) => group.members || []);
  const nightCount = summaryGroups.find((group) => group.id === 'night')?.members?.length || 0;
  const morningCount = summaryGroups.find((group) => group.id === 'morning')?.members?.length || 0;
  const afternoonCount = summaryGroups.find((group) => group.id === 'afternoon')?.members?.length || 0;
  const summaryDate = getMonday(selectedDate).toLocaleDateString([], { month: 'short', day: 'numeric' });
  const filterGroups = sheetSchedule ? SHEET_SHIFT_GROUPS : rosterGroups;

  /* ============================================================
     REUSABLE WEEKLY SHIFT MATRIX TABLE (Matches user spreadsheet)
     ============================================================ */
  const renderWeeklyTable = (days, weekKey, weekLabel = '') => {
    const groups = getGroupsForWeek(weekKey);
    const filterText = searchQuery.trim().toLowerCase();
    const filteredGroups = groups
      .filter((group) => selectedShiftFilter === 'all' || group.id === selectedShiftFilter)
      .map((group) => ({
        ...group,
        members: (group.members || []).filter((member) => getMemberName(member, weekKey).toLowerCase().includes(filterText)),
      }))
      .filter((group) => group.members.length > 0);

    return (
      <div className="table-responsive-wrapper">
        <table className="schedule-matrix-table spreadsheet-styled" aria-label={`Schedule Matrix for ${weekLabel}`}>
          <thead>
            {/* Row 1: Day Numbers (Centered, large numbers as in screenshot) */}
            <tr className="table-header-day-numbers">
              <th rowSpan="3" className="col-names-header sticky-col">
                <div className="col-names-title">NAMES</div>
              </th>
              {days.map((day) => (
                <th
                  key={`num-${day.id}-${weekKey}`}
                  colSpan="2"
                  className={`col-day-num-th ${day.isHoliday && !sheetSchedule ? 'day-holiday-header' : ''} ${highlightedDay === day.isoDate ? 'day-highlighted' : ''}`}
                >
                  <button
                    type="button"
                    className="spreadsheet-day-number schedule-date-button schedule-date-drag"
                    aria-label={day.fullDate}
                    aria-pressed={highlightedDay === day.isoDate}
                    onClick={(event) => {
                      if (event.detail > 0 && dateDrag.current?.didDrag) return;
                      setHighlightedDay((date) => date === day.isoDate ? null : day.isoDate);
                    }}
                    {...dateDragHandlers}
                  >
                    {day.dayNum}
                  </button>
                </th>
              ))}
            </tr>

            {/* Row 2: Day Names (Monday, Tuesday...) */}
            <tr className="table-header-day-names">
              {days.map((day) => (
                <th
                  key={`name-${day.id}-${weekKey}`}
                  colSpan="2"
                  className={`col-day-name-th ${day.isHoliday && !sheetSchedule ? 'day-holiday-header' : ''} ${highlightedDay === day.isoDate ? 'day-highlighted' : ''}`}
                >
                  <span className="spreadsheet-day-name">{day.dayName}</span>
                  {day.isHoliday && !sheetSchedule && <span className="spreadsheet-holiday-tag">HOLIDAY</span>}
                </th>
              ))}
            </tr>

            {/* Row 3: IN / OUT Subheaders */}
            <tr className="table-header-sub">
              {days.map((day) => (
                <React.Fragment key={`sub-${day.id}-${weekKey}`}>
                  <th className={`col-time-sub col-in ${highlightedDay === day.isoDate ? 'day-highlighted' : ''}`}>IN</th>
                  <th className={`col-time-sub col-out ${highlightedDay === day.isoDate ? 'day-highlighted' : ''}`}>OUT</th>
                </React.Fragment>
              ))}
            </tr>
          </thead>

          <tbody>
            {filteredGroups.length === 0 ? (
              <tr>
                <td colSpan="15" className="no-results-cell">
                  {groups.length === 0 ? 'No roster entries for this week.' : 'No agents match the current filters.'}
                </td>
              </tr>
            ) : (
              filteredGroups.map((group) => {
                return (
                  <React.Fragment key={`group-${group.id}-${weekKey}`}>
                    <tr className={`shift-group-header-row ${group.colorClass}`}>
                      <td colSpan="15">
                        <div className="shift-group-banner">
                          <div className="banner-left">
                            <i className={`bi ${group.icon} me-2`}></i>
                            <span className="group-name">{group.name.toUpperCase()}</span>
                            {group.hours && <span className="group-hours">({group.hours})</span>}
                          </div>
                          <div className="banner-right">
                            <span className="group-badge">{group.members.length} {group.members.length === 1 ? 'Agent' : 'Agents'}</span>
                          </div>
                        </div>
                      </td>
                    </tr>

                    {/* Member rows */}
                    {group.members.map((member) => {
                      const displayName = getMemberName(member, weekKey);
                      const isMe = myAgentName && displayName.toUpperCase() === myAgentName.toUpperCase();

                      return (
                        <tr
                          key={`row-${member.id}-${weekKey}`}
                          className={`schedule-row ${group.colorClass} ${isMe ? 'is-my-row' : ''}`}
                        >
                          <td className={`member-name-cell sticky-col ${group.colorClass}`}>
                            <div className="member-name-wrap">
                              <div className="schedule-member-badge">
                                <span className="member-avatar">{displayName.charAt(0)}</span>
                                <span className="member-name-text">{displayName}</span>
                                {isMe && <span className="my-row-badge" title="You">YOU</span>}
                              </div>
                            </div>
                          </td>

                          {/* 7 Days of In / Out Cells */}
                          {days.map((day) => {
                            const shiftInfo = getMemberShift(member, day.id, weekKey);
                            const isDayHighlighted = highlightedDay === day.isoDate;
                            const sheetShiftGroup = sheetSchedule && getTimeGroup(shiftInfo.in);
                            const shiftColorClass = sheetShiftGroup
                              ? `shift-group-${sheetShiftGroup}`
                              : getShiftColorClass(shiftInfo, group.colorClass);

                            if (shiftInfo.type === 'shift') {
                              return (
                                <React.Fragment key={`cell-${member.id}-${day.id}-${weekKey}`}>
                                  <td
                                    className={`cell-shift-time cell-in ${shiftColorClass} ${isDayHighlighted ? 'col-highlighted' : ''}`}
                                  >
                                    <span className="time-badge">{shiftInfo.in}</span>
                                  </td>
                                  <td
                                    className={`cell-shift-time cell-out ${shiftColorClass} ${isDayHighlighted ? 'col-highlighted' : ''}`}
                                  >
                                    <span className="time-badge">{shiftInfo.out}</span>
                                  </td>
                                </React.Fragment>
                              );
                            }

                            if (shiftInfo.type === 'day-off') {
                              return (
                                <td
                                  key={`cell-${member.id}-${day.id}-${weekKey}`}
                                  colSpan="2"
                                  className={`cell-status cell-day-off ${isDayHighlighted ? 'col-highlighted' : ''}`}
                                >
                                  <span className="status-pill status-pill-dayoff">{shiftInfo.label || 'DAY-OFF'}</span>
                                </td>
                              );
                            }

                            if (shiftInfo.type === 'holiday') {
                              return (
                                <td
                                  key={`cell-${member.id}-${day.id}-${weekKey}`}
                                  colSpan="2"
                                  className={`cell-status cell-holiday ${isDayHighlighted ? 'col-highlighted' : ''}`}
                                >
                                  <span className="status-pill status-pill-holiday">{shiftInfo.label || 'HOLIDAY'}</span>
                                </td>
                              );
                            }

                            if (shiftInfo.type === 'ot-rd') {
                              return (
                                <td
                                  key={`cell-${member.id}-${day.id}-${weekKey}`}
                                  colSpan="2"
                                  className={`cell-status cell-ot-rd ${isDayHighlighted ? 'col-highlighted' : ''}`}
                                >
                                  <span className="status-pill status-pill-otrd">{shiftInfo.label || 'OT/RD'}</span>
                                </td>
                              );
                            }

                            return (
                              <td
                                key={`cell-${member.id}-${day.id}-${weekKey}`}
                                colSpan="2"
                                className={`cell-status ${isDayHighlighted ? 'col-highlighted' : ''}`}
                              >
                                <span className="status-pill status-pill-custom">{shiftInfo.label || 'CUSTOM'}</span>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    );
  };

  let scheduleStatus = 'Synced from Google Sheets';
  if (loadFailed) {
    if (sheetSchedule) {
      const savedAt = new Date(sheetSchedule.savedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
      scheduleStatus = `Google Sheets unavailable. Showing the copy from ${savedAt}.`;
    } else {
      scheduleStatus = cloudMeta?.updatedAt
        ? 'Google Sheets unavailable. Showing the previous team schedule.'
        : 'Google Sheets unavailable. Showing the default roster.';
    }
  }

  return (
    <div className={`schedule-plotting-container animate__animated animate__fadeIn ${viewMode === 'month' ? 'schedule-month-mode' : ''}`}>
      {/* Top Header Card */}
      <div className="schedule-page-header-card">
        <div className="header-left">
          <div className="header-icon-box">
            <i className="bi bi-calendar-check-fill"></i>
          </div>
          <div>
            <h1 className="schedule-page-title">Team Shift Schedule</h1>
            <p className="schedule-page-subtitle">
              View only. Drag a date left to go forward or right to go back.
            </p>
          </div>
        </div>

        {onBackToDashboard && (
          <div className="header-actions">
            <button
              type="button"
              className="btn-schedule-action primary"
              onClick={onBackToDashboard}
              title="Return to main ticketing dashboard"
            >
              <i className="bi bi-speedometer2 me-1"></i> Dashboard
            </button>
          </div>
        )}
      </div>

      {viewMode === 'week' && (
        <div className="schedule-month-tabs-bar">
          <div className="month-tabs-header-label">
            <i className="bi bi-calendar3 me-1"></i> SELECT MONTH:
          </div>
          <div className="month-tabs-scroll">
            {MONTH_NAMES.map((name, idx) => {
              const isActive = selectedMonthIndex === idx;
              return (
                <button
                  key={name}
                  type="button"
                  className={`month-tab-btn ${isActive ? 'active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => selectMonth(idx)}
                >
                  {name.toUpperCase()}
                </button>
              );
            })}
          </div>

          <div className="month-year-select-wrap">
            <label htmlFor="schedule-year-select" className="visually-hidden">Year</label>
            <select
              id="schedule-year-select"
              value={selectedYear}
              onChange={(event) => selectYear(Number(event.target.value))}
              className="schedule-year-select"
            >
              {selectYears.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </div>
        </div>
      )}

      <div className="schedule-save-publish-bar">
        <div className="save-bar-left">
          <button
            type="button"
            className="btn-refresh-cloud-schedule"
            onClick={() => {
              setIsLoadingCloud(true);
              setRefreshCount((count) => count + 1);
            }}
            disabled={isLoadingCloud}
          >
            <i className={`bi bi-arrow-clockwise me-1 ${isLoadingCloud ? 'spin-icon' : ''}`}></i>
            Refresh Schedule
          </button>
          <div className="cloud-sync-status-badge" role="status">
            {isLoadingCloud ? 'Checking Google Sheets…' : scheduleStatus}
          </div>
        </div>

        <div className="save-bar-right">
          <div className="view-mode-pill-toggle">
            <button
              type="button"
              className={`view-mode-btn ${viewMode === 'month' ? 'active' : ''}`}
              aria-pressed={viewMode === 'month'}
              onClick={() => setViewMode('month')}
            >
              <i className="bi bi-calendar3-range me-1"></i> Month View
            </button>
            <button
              type="button"
              className={`view-mode-btn ${viewMode === 'week' ? 'active' : ''}`}
              aria-pressed={viewMode === 'week'}
              onClick={() => {
                setWeekDate(new Date());
                setViewMode('week');
              }}
              title="Open the current week"
            >
              <i className="bi bi-calendar-week me-1"></i> Week View
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'week' && (
        <>
          {/* Quick Shift Summary Cards */}
          <div className="schedule-stats-row">
            <div className="schedule-stat-card total-card">
              <div className="stat-icon-wrap total">
                <i className="bi bi-people-fill"></i>
              </div>
              <div className="stat-content">
                <span className="stat-label">TOTAL TEAM MEMBERS</span>
                <span className="stat-value">{allMembers.length} Agents</span>
                <span className="stat-note">Week of {summaryDate}</span>
              </div>
            </div>

            <div className="schedule-stat-card night-card">
              <div className="stat-icon-wrap night">
                <i className="bi bi-moon-stars-fill"></i>
              </div>
              <div className="stat-content">
                <span className="stat-label">NIGHT SHIFT</span>
                <span className="stat-value">{nightCount} Agents</span>
                {!sheetSchedule && <span className="stat-note">9:00 PM – 6:00 AM</span>}
              </div>
            </div>

            <div className="schedule-stat-card morning-card">
              <div className="stat-icon-wrap morning">
                <i className="bi bi-sun-fill"></i>
              </div>
              <div className="stat-content">
                <span className="stat-label">MORNING SHIFT</span>
                <span className="stat-value">{morningCount} Agents</span>
                {!sheetSchedule && <span className="stat-note">5:00 AM – 2:00 PM</span>}
              </div>
            </div>

            <div className="schedule-stat-card afternoon-card">
              <div className="stat-icon-wrap afternoon">
                <i className="bi bi-sunset-fill"></i>
              </div>
              <div className="stat-content">
                <span className="stat-label">AFTERNOON SHIFT</span>
                <span className="stat-value">{afternoonCount} Agents</span>
                {!sheetSchedule && <span className="stat-note">2:00 PM – 11:00 PM</span>}
              </div>
            </div>
          </div>

          {/* Filter and Search Bar */}
          <div className="schedule-toolbar-card">
            <div className="toolbar-left">
              <div className="schedule-search-box">
                <i className="bi bi-search"></i>
                <input
                  type="text"
                  placeholder="Search agent name (e.g., Hanz, Ronie, Sean)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search agent"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => setSearchQuery('')}
                    title="Clear search"
                  >
                    <i className="bi bi-x-circle-fill"></i>
                  </button>
                )}
              </div>

              <div className="shift-filter-tabs">
                <button
                  type="button"
                  className={`shift-filter-btn ${selectedShiftFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setSelectedShiftFilter('all')}
                >
                  All Shifts
                </button>
                {filterGroups.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    className={`shift-filter-btn shift-filter-${group.id} ${selectedShiftFilter === group.id ? 'active' : ''}`}
                    onClick={() => setSelectedShiftFilter(group.id)}
                  >
                    <i className={`bi ${group.icon} me-1`} aria-hidden="true"></i> {group.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="toolbar-right">
              {myAgentName ? (
                <div className="my-shift-indicator" title={`Showing highlights for ${myAgentName}`}>
                  <i className="bi bi-person-check-fill me-1"></i> Logged in: <strong>{myAgentName}</strong>
                </div>
              ) : (
                <div className="my-name-prompt">
                  <input
                    type="text"
                    placeholder="Highlight my name..."
                    value={myAgentName}
                    onChange={(e) => setMyAgentName(e.target.value)}
                    className="my-name-input"
                  />
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {viewMode === 'month' ? (
        <MonthlySchedule
          loading={isLoadingCloud && !sheetSchedule && !loadFailed}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          selectMonth={selectMonth}
          selectYear={selectYear}
          usesSheet={Boolean(sheetSchedule)}
          years={selectYears}
          months={MONTH_NAMES}
          weeks={monthWeeks}
          getMembersForWeek={getMonthlyMembersForWeek}
          getMemberName={getMemberName}
          getMemberShift={getMemberShift}
          viewerName={currentUserName || myAgentName}
          selection={monthAgent}
          setSelection={setMonthAgent}
          shiftGroups={filterGroups}
          shiftFilter={selectedShiftFilter}
          setShiftFilter={setSelectedShiftFilter}
          search={searchQuery}
          setSearch={setSearchQuery}
          movePeriod={movePeriod}
          dateDragHandlers={dateDragHandlers}
          didDragDate={() => dateDrag.current?.didDrag}
        />
      ) : (
        /* Single Week Focus View */
        <div className="single-week-container">
          <div className="schedule-table-card">
            <div className="week-navigation-toolbar">
              <button
                type="button"
                className="week-nav-step-btn"
                onClick={() => movePeriod(-1)}
              >
                <i className="bi bi-chevron-left me-1"></i> Previous Week
              </button>
              <div className="week-nav-title schedule-date-drag" aria-live="polite" {...dateDragHandlers}>
                {currentWeekDays[0].fullDate} – {currentWeekDays[6].fullDate}
              </div>
              <button
                type="button"
                className="week-nav-step-btn"
                onClick={() => movePeriod(1)}
              >
                Next Week <i className="bi bi-chevron-right ms-1"></i>
              </button>
            </div>

            {renderWeeklyTable(currentWeekDays, currentWeekKey, 'Single Week')}
          </div>
        </div>
      )}

    </div>
  );
}
