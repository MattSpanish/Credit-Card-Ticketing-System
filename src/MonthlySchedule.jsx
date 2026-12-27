import React, { useEffect, useRef } from 'react';
import { getMonday, getTimeGroup, toDateISO } from './scheduleSheet';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function rosterForMonth(weeks, monthKey, selectedWeek, getMembersForWeek, getMemberName, getMemberShift) {
  const byPerson = new Map();
  const selectedWeekOrder = new Set();
  const days = [];
  const rosterDays = [];

  weeks.forEach(({ weekKey, days: weekDays }) => {
    const monthDays = weekDays.filter((day) => day.isoDate.startsWith(monthKey));
    days.push(...monthDays);
    const occurrences = new Map();
    const members = getMembersForWeek(weekKey);
    if (members.length > 0) rosterDays.push(...monthDays);

    members.forEach((member) => {
      const name = getMemberName(member, weekKey);
      const normalizedName = name.trim().toLowerCase();
      const occurrence = (occurrences.get(normalizedName) || 0) + 1;
      occurrences.set(normalizedName, occurrence);
      const id = `${normalizedName}:${occurrence}`;
      if (weekKey === selectedWeek) selectedWeekOrder.add(id);
      if (!byPerson.has(id)) {
        byPerson.set(id, { id, name, occurrence, shifts: {}, groups: new Set(), weeklyGroups: {} });
      }
      const person = byPerson.get(id);
      person.groups.add(member.groupId);
      person.weeklyGroups[weekKey] = member.groupId;
      monthDays.forEach((day) => {
        person.shifts[day.isoDate] = getMemberShift(member, day.id, weekKey);
      });
    });
  });

  const people = [
    ...Array.from(selectedWeekOrder, (id) => byPerson.get(id)),
    ...Array.from(byPerson.values()).filter((person) => !selectedWeekOrder.has(person.id)),
  ];
  return { days, rosterDays, people };
}

function groupTeamRoster(people, shiftGroups, date, weekKey) {
  const sections = new Map(shiftGroups.map(({ id, name }) => [id, { id, name, members: [] }]));
  if (!sections.has('unassigned')) {
    sections.set('unassigned', { id: 'unassigned', name: 'Unassigned', members: [] });
  }
  const otherWeeks = { id: 'other-weeks', name: 'Other weeks', members: [] };

  people.forEach((person) => {
    const shift = person.shifts[date];
    const dailyGroup = shift?.type === 'shift' ? getTimeGroup(shift.in) : null;
    const weeklyGroup = person.weeklyGroups[weekKey];
    const section = sections.get(dailyGroup) || sections.get(weeklyGroup) ||
      (weeklyGroup ? sections.get('unassigned') : otherWeeks);
    section.members.push(person);
  });

  return [...sections.values(), otherWeeks].filter((section) => section.members.length > 0);
}

function shiftMinutes(time) {
  const match = /^(\d{1,2}):(\d{2})(?:\s*([AP]M))?$/i.exec(time || '');
  if (!match) return null;
  let hour = Number(match[1]);
  if (match[3]) hour = hour % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  return hour * 60 + Number(match[2]);
}

function ShiftDetails({ shift, compact = false }) {
  if (!shift || shift.label === '—') {
    return <span className="month-shift-empty" title={compact ? 'No entry' : undefined}>{compact ? '—' : 'No entry'}</span>;
  }
  if (shift.type === 'shift') {
    const start = shiftMinutes(shift.in);
    const end = shiftMinutes(shift.out);
    const overnight = start !== null && end !== null && end < start;
    const group = getTimeGroup(shift.in) || 'regular';

    return (
      <span className={`month-shift-time month-shift-${group}`}>
        <span>{shift.in || '—'}</span>
        {!compact && <span className="month-shift-dash" aria-hidden="true">–</span>}
        <span className="month-shift-end">
          {shift.out || '—'}
          {overnight && <sup title="Ends the next day" aria-label="the next day">+1</sup>}
        </span>
      </span>
    );
  }

  const label = {
    'day-off': shift.label === 'DAY-OFF' || !shift.label ? 'Day off' : shift.label,
    holiday: 'Holiday',
    'ot-rd': 'OT/RD',
  }[shift.type];
  return <span className={`month-shift-status month-status-${shift.type}`}>{label || shift.label || 'Other'}</span>;
}

export default function MonthlySchedule({
  selectedDate, setSelectedDate, selectMonth, selectYear, usesSheet, years, months, weeks, getMembersForWeek, getMemberName, getMemberShift,
  viewerName, selection, setSelection, shiftGroups, shiftFilter, setShiftFilter,
  search, setSearch, movePeriod, dateDragHandlers, didDragDate, loading,
}) {
  const today = new Date();
  const todayKey = toDateISO(today);
  const monthKey = toDateISO(selectedDate).slice(0, 7);
  const isCurrentMonth = todayKey.startsWith(monthKey);
  const monthName = months[selectedDate.getMonth()];
  const year = selectedDate.getFullYear();
  const monthLabel = `${monthName} ${year}`;
  const selectedWeek = toDateISO(getMonday(selectedDate));
  const { days, rosterDays, people } = rosterForMonth(loading ? [] : weeks, monthKey, selectedWeek, getMembersForWeek, getMemberName, getMemberShift);
  let sheetCoverage = '';
  if (usesSheet && rosterDays.length > 0 && rosterDays.length < days.length) {
    const firstDay = rosterDays[0].dayNum;
    const lastDay = rosterDays.at(-1).dayNum;
    sheetCoverage = lastDay - firstDay + 1 === rosterDays.length
      ? `Google Sheets covers ${monthName} ${firstDay}–${lastDay}.`
      : `Google Sheets has entries for ${rosterDays.length} days this month.`;
  }
  const matches = viewerName
    ? people.filter((person) => person.name.trim().toLowerCase() === viewerName.trim().toLowerCase())
    : [];
  const choice = selection ?? (matches.length === 1 ? matches[0] : null);
  const showingPerson = Boolean(choice?.id);
  const person = showingPerson ? people.find(({ id }) => id === choice.id) : null;
  const visiblePeople = people.filter((entry) => (
    (shiftFilter === 'all' || entry.groups.has(shiftFilter)) && entry.name.toLowerCase().includes(search.trim().toLowerCase())
  ));
  const teamScrollRef = useRef(null);
  const rosterRef = useRef(null);
  const jumpToToday = useRef(false);
  const currentDate = toDateISO(selectedDate);
  const rosterDate = selectedDate.toLocaleDateString([], { month: 'short', day: 'numeric' });
  const showShiftGroups = shiftFilter === 'all';
  const rosterSections = showShiftGroups
    ? groupTeamRoster(visiblePeople, shiftGroups, currentDate, selectedWeek)
    : [{ id: shiftFilter, members: visiblePeople }];

  useEffect(() => {
    if (teamScrollRef.current) teamScrollRef.current.scrollLeft = 0;
  }, [monthKey, showingPerson]);

  useEffect(() => {
    if (!jumpToToday.current || currentDate !== todayKey) return;
    jumpToToday.current = false;
    rosterRef.current?.querySelector(`[data-roster-date="${todayKey}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [currentDate, todayKey]);

  function showToday() {
    if (currentDate === todayKey) {
      rosterRef.current?.querySelector(`[data-roster-date="${todayKey}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
      return;
    }
    jumpToToday.current = true;
    setSelectedDate(today);
  }

  function dateButton(day) {
    return (
      <button
        type="button"
        className="month-date-button schedule-date-drag"
        aria-label={day.fullDate}
        aria-pressed={day.isoDate === currentDate}
        aria-current={day.isoDate === todayKey ? 'date' : undefined}
        onClick={(event) => {
          if (event.detail > 0 && didDragDate()) return;
          setSelectedDate(new Date(`${day.isoDate}T00:00:00`));
        }}
        {...dateDragHandlers}
      >
        <span>{day.dayName.slice(0, 3)}</span>
        <strong>{day.dayNum}</strong>
      </button>
    );
  }

  const todayShift = person?.shifts[todayKey];
  const nextShiftDay = isCurrentMonth && person
    ? days.find((day) => day.isoDate > todayKey && person.shifts[day.isoDate]?.type === 'shift')
    : null;

  return (
    <section className="monthly-roster" aria-label="Monthly schedule" aria-busy={loading} ref={rosterRef}>
      <div className="month-controls">
        <div className="month-navigation">
          <button type="button" className="month-control-button" aria-label="Previous month" onClick={() => movePeriod(-1)}>
            <i className="bi bi-chevron-left" aria-hidden="true"></i>
          </button>
          <h2 className="monthly-roster-title schedule-date-drag" aria-live="polite" {...dateDragHandlers}>{monthLabel}</h2>
          <button type="button" className="month-control-button" aria-label="Next month" onClick={() => movePeriod(1)}>
            <i className="bi bi-chevron-right" aria-hidden="true"></i>
          </button>
          <button type="button" className="month-control-button month-today-button" onClick={showToday}>Today</button>
        </div>
        <div className="month-quick-jump">
          <select aria-label="Month" value={selectedDate.getMonth()} onChange={(event) => selectMonth(Number(event.target.value))}>
            {months.map((name, index) => <option key={name} value={index}>{name}</option>)}
          </select>
          <select aria-label="Year" value={year} onChange={(event) => selectYear(Number(event.target.value))}>
            {years.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
      </div>

      <div className="month-people-controls">
        <label className="month-agent-field">
          <span>View schedule for</span>
          <select
            value={choice?.id || ''}
            disabled={loading}
            onChange={(event) => {
              const next = people.find(({ id }) => id === event.target.value);
              setSelection(next ? { id: next.id, name: next.name } : { id: '', name: 'All team' });
            }}
          >
            <option value="">All team</option>
            {showingPerson && !person && <option value={choice.id}>{choice.name}</option>}
            {people.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}{entry.occurrence > 1 ? ` (${entry.occurrence})` : ''}{matches.length === 1 && matches[0].id === entry.id ? ' (you)' : ''}
              </option>
            ))}
          </select>
        </label>
        {!showingPerson && (
          <div className="month-team-filters">
            <input type="search" aria-label="Search agents" placeholder="Search agents" value={search} onChange={(event) => setSearch(event.target.value)} />
            <select aria-label="Filter by shift" value={shiftFilter} onChange={(event) => setShiftFilter(event.target.value)}>
              <option value="all">All shifts</option>
              {shiftGroups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select>
          </div>
        )}
        {sheetCoverage && <p className="month-roster-coverage">{sheetCoverage}</p>}
      </div>

      {loading ? (
        <p className="month-empty">Loading monthly schedule…</p>
      ) : showingPerson && !person ? (
        <p className="month-empty">No roster entries for {choice.name} in {monthLabel}.</p>
      ) : showingPerson ? (
        <div className="month-person-view" aria-label={`${person.name}'s schedule for ${monthLabel}`}>
          {isCurrentMonth && (
            <div className="month-shift-summary">
              <div><span>Today</span><ShiftDetails shift={todayShift} /></div>
              <div>
                <span>Next scheduled day</span>
                {nextShiftDay
                  ? <><strong>{nextShiftDay.dayName.slice(0, 3)} {nextShiftDay.dayNum} {monthName.slice(0, 3)}</strong><ShiftDetails shift={person.shifts[nextShiftDay.isoDate]} /></>
                  : <span>No later shift this month</span>}
              </div>
            </div>
          )}
          <div className="month-calendar-weekdays" aria-hidden="true">{WEEKDAYS.map((day) => <span key={day}>{day}</span>)}</div>
          <ol className="month-calendar" style={{ '--month-start': WEEKDAYS.findIndex((day) => days[0]?.id === day.toLowerCase()) + 1 }}>
            {days.map((day) => (
              <li key={day.isoDate} data-roster-date={day.isoDate} className={day.isoDate === currentDate ? 'month-calendar-selected' : ''}>
                {dateButton(day)}
                <ShiftDetails shift={person.shifts[day.isoDate]} />
              </li>
            ))}
          </ol>
        </div>
      ) : visiblePeople.length === 0 ? (
        <p className="month-empty">{people.length ? 'No agents match the current filters.' : `No roster entries for ${monthLabel}.`}</p>
      ) : (
        <div className="month-team-view">
          <div className="month-team-caption">
            <strong>{visiblePeople.length} {visiblePeople.length === 1 ? 'agent' : 'agents'}</strong>
            {showShiftGroups && <span aria-live="polite" title="Days off follow the agent’s weekly shift group.">Shift groups for {rosterDate}</span>}
            <span>{showShiftGroups ? 'Choose a date to regroup or a name to open their calendar.' : 'Select a name to open their calendar.'}</span>
          </div>
          <div className="month-team-scroll" role="region" aria-label="Scrollable monthly team schedule" tabIndex={0} ref={teamScrollRef}>
            <table className="month-team-table" aria-label={`Team schedule for ${monthLabel}`}>
              <thead>
                <tr>
                  <th scope="col" className="month-team-name">Agent</th>
                  {days.map((day) => (
                    <th key={day.isoDate} scope="col" data-roster-date={day.isoDate} className={day.isoDate === currentDate ? 'month-team-selected' : ''}>
                      {dateButton(day)}
                    </th>
                  ))}
                </tr>
              </thead>
              {rosterSections.map((group) => (
                <tbody key={group.id}>
                  {group.name && (
                    <tr className={`month-team-group month-team-group-${group.id}`}>
                      <th scope="rowgroup" className="month-team-name">
                        {group.name}
                      </th>
                      <td colSpan={days.length}></td>
                    </tr>
                  )}
                  {group.members.map((entry) => (
                    <tr key={entry.id}>
                      <th scope="row" className="month-team-name">
                        <button type="button" onClick={() => setSelection({ id: entry.id, name: entry.name })}>{entry.name}</button>
                      </th>
                      {days.map((day) => (
                        <td key={day.isoDate} className={`${day.id === 'mon' ? 'month-team-week-start' : ''} ${day.isoDate === currentDate ? 'month-team-selected' : ''}`}>
                          <ShiftDetails shift={entry.shifts[day.isoDate]} compact />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
