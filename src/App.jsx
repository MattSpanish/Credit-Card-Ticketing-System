import React, { useEffect, useState, useRef, useMemo } from 'react';
import { initCreditcardApp } from './creditcardController';
import hierarchyImg from './hierarchy.png';
import teamBanner from './groupcc.jpeg';
import tatiBanner from './tati2.png';
import anthonyBanner from './anthony-welcome.jpeg';
import jahzielBirthdayBanner from './jahziel-birthday.jpeg';
import appLogo from './logo2.png';
import ShiftReportPage from './ShiftReportPage';
import ToolsPage from './ToolsPage';
import KnowledgeBasePage from './KnowledgeBasePage';
import YouTubePage from './YouTubePage';
import PendingTasksPage from './PendingTasksPage';
import SchedulePlottingPage from './SchedulePlottingPage';
import { getPendingTasksSummary } from './pendingTasksStorage';
import {
  fetchReminders,
  addReminder,
  updateReminder,
  deleteReminder,
  getLocalReminders,
} from './supabaseReminders';
import {
  UserNamePromptModal,
  ReminderAcknowledgeButton,
} from './ReminderAcknowledgeComponents';
import {
  getCurrentUserName,
  hasSavedUserName,
  fetchAcknowledgmentsFromDb,
  startRealtimeLikesSubscription,
  stopRealtimeLikesSubscription,
} from './reminderLikesStorage';

// ✅ GLOBAL DATA
const BREAK_SCHEDULE = {
  "Monday": [
    { person: "YASMINE", time: "1:00–2:00 AM" },
    { person: "MAT", time: "1:30–2:30 AM" },
    { person: "ERNEST", time: "2:00–3:00 AM" },
    { person: "SEAN", time: "2:30–3:30 AM" },
    { person: "CHARLES", time: "3:30–4:30 AM" },
    { person: "KENNETH", time: "NO SCHEDULE" },
    { person: "RONIE", time: "4:45–5:45 AM" }
  ],
  "Tuesday": [
    { person: "MAT", time: "1:00–2:00 AM" },
    { person: "ERNEST", time: "1:30–2:30 AM" },
    { person: "SEAN", time: "2:00–3:00 AM" },
    { person: "CHARLES", time: "3:30–4:30 AM" },
    { person: "KENNETH", time: "NO SCHEDULE" },
    { person: "RONIE / ADI", time: "4:45–5:45 AM" }
  ],
  "Wednesday": [
    { person: "SEAN", time: "1:30–2:30 AM" },
    { person: "MAT", time: "2:30–3:30 AM" },
    { person: "CHARLES", time: "3:30–4:30 AM" },
    { person: "KENNETH", time: "NO SCHEDULE" },
    { person: "RONIE / ADI", time: "4:45–5:45 AM" }
  ],
  "Thursday": [
    { person: "YASMINE", time: "1:30–2:30 AM" },
    { person: "MAT", time: "2:30–3:30 AM" },
    { person: "CHARLES", time: "3:30–4:30 AM" },
    { person: "KENNETH", time: "NO SCHEDULE" },
    { person: "RONIE / ADI", time: "4:45–5:45 AM" }
  ],
  "Friday": [
    { person: "ERNEST", time: "1:30–2:30 AM" },
    { person: "YASMINE", time: "2:30–3:30 AM" },
    { person: "MAT", time: "3:30–4:30 AM" },
    { person: "KENNETH", time: "NO SCHEDULE" },
    { person: "RONIE / ADI", time: "4:45–5:45 AM" }
  ],
  "Saturday": [
    { person: "ERNEST", time: "1:30–2:30 AM" },
    { person: "YASMINE", time: "2:30–3:30 AM" },
    { person: "SEAN", time: "3:30–4:30 AM" },
    { person: "ADI", time: "4:45–5:45 AM" }
  ],
  "Sunday": [
    { person: "YASMINE", time: "1:30–2:30 AM" },
    { person: "SEAN", time: "2:30–3:30 AM" },
    { person: "ERNEST", time: "3:30–4:30 AM" },
    { person: "CHARLES", time: "4:45–5:45 AM" },
  ]
};

const TID_TEMPLATES = {
  "NEXGO": `(NEXGO)\nStorename / MID\n[Address, City State - Zipcode]\nNexgo MFE V201 DwSrsSs [NASHVILLE]\nNMID# \nTID# \nGROUP ID# 10001`,
  "PAX": `(PAX)\nStorename / MID\n[Address, City State - Zipcode]\nPAX BROADPOS [NASHVILLE]\nNMID#\nTID#\nGROUP ID# 10001`,
  "FD150": `(FD150)\nStorename / MID\n[Address, City State - Zipcode]\nFD150 [NASHVILLE] \tOR \tFD150 W/ RP10 [NASHVILLE]\n(if Terminal Close) AUTO CLOSE - 12:23AM\nNMID -\nTID# , DLID# , RESET KEY:\nAPP: 751UN150\nD/L# 855-641-1001\nD/L IP ADDR: GDSPROD.FIRSTDATA.COM`,
  "VALOR": `(VALOR)\nStorename / MID\n[Address, City State - Zipcode]\nValorPay GTW RC SRS [NASHVILLE]\nNMID#\nTID#\nGROUP ID# 10001`,
  "DEJAVOO": `(DEJAVOO)\nStorename / MID\n[Address, City State - Zipcode]\nDejavooDvCreditRC1.20 [NASHVILLE]\nNMID#\nTID#\nGROUP ID# 10001`,
  "NMI": `(NMI)\nStorename / MID\n[Address, City State - Zipcode]\nNetwork Merchants Gateway\nNMID# \nTID# \nGROUP ID# 30001`,
  "VERIFONE COMMANDER / RUBY": `(VERIFONE COMMANDER / RUBY)\nStorename / MID\n[Address, City State - Zipcode]\nEQUIPMENT: VERIFONE COMMANDER / RUBY 2 / RUBY CI\nBUYPASS ID: RB(State) (BuypassID) 001\nFD Datawire: (800) 704-4202\nFD Buypass: (800) 733-3322`,
  "GILBARCO PASSPORT": `(GILBARCO PASSPORT)\nStorename / MID\n[Address, City State - Zipcode]\nEQUIPMENT: GILBARCO PASSPORT\nBUYPASS ID: L3(State) (BuypassID) 001\nFD Datawire: (800) 704-4202\nFD Buypass: (800) 733-3322`,
  "FD150 W/ RP10 BUYPASS": `(FD150 W/ RP10 BUYPASS)\nStorename / MID\n[Address, City State - Zipcode]\nEQUIPMENT: FD150 W/ RP10 (BUYPASS)\nBUYPASS ID: KS(State) (BuypassID) 001, DLID: [CALL BUYPASS]\nFD Datawire: (800) 704-4202\nFD Buypass: (800) 733-3322`,
  "AUTH.NET": `(AUTH.NET)\nDBA Name:\nFirst Data Merchant ID Number:\n[Address, City State - Zipcode]\nNashville Short MID:\nNetwork: FDC Nashville\nManufacturer: AUTHORIZE.NET\nEquipment Name: AUTHORIZENET(G/W)\nEquipment Type: TSOL\nProduct ID: 815300\nTerminal ID:\nTerminal PW: (LAST 4 OF THE NMID) (YOU CAN SEE ALSO ON THE PROGRAMMING IN FDPOS)\nProgram ID: 000\nFD Datawire: (800) 704-4202`,
  "World Bcard RC GTW": `(World Bcard RC GTW)\nStorename / MID\n[Address, City State - Zipcode]\nWorld Bcard RC GTW [NASHVILLE]\nNMID#\nTID# 4016974\nGROUP ID# 10001`,
  "DATACAP": `(DATACAP)\n[Address, City State - Zipcode]\nDTCP NETePAY 5.05 GTW RC\nNMID#\nTID#\nGROUP ID# 10001`,
  "NCR (RADIANT SYSTEMS)": `NCR (RADIANT SYSTEMS)\nStorename / MID\n[Address, City State - Zipcode]\nEQUIPMENT: NCR (RADIANT SYSTEMS)\nBUYPASS ID: RB(State) (BuypassID) 001\nFD Datawire: (800) 704-4202\nFD Buypass: (800) 733-3322`
};

// ==========================================
// ✅ ANNOUNCEMENTS & SYSTEM CHANGELOG DATA
// ==========================================

// Helper to remove comma immediately following Month Day (e.g. "Oct 3, 2026, 5:54 AM" -> "Oct 3 2026, 5:54 AM")
export function stripMonthDayComma(str) {
  if (!str || typeof str !== 'string') return str;
  return str.replace(/([A-Za-z]+ \d+),/g, '$1');
}

const ANNOUNCEMENTS_DATA = [
  {
    id: "rel-2026-12-27-v2336",
    version: "v2.33.6",
    date: "December 27 2026",
    isLatest: true,
    badge: "BUG FIX",
    title: "Monthly Roster Start and Name Order",
    summary: "Selecting a month opens the first roster under that month’s heading in the spreadsheet.",
    items: [
      {
        type: "ui",
        icon: "bi-calendar-week",
        title: "Names in Spreadsheet Order",
        desc: "The team view follows the selected week’s name order when displaying shift groups.",
        tag: "Schedule Plotting"
      }
    ]
  },
  {
    id: "rel-2026-12-27-v2335",
    version: "v2.33.5",
    date: "December 27 2026",
    isLatest: false,
    badge: "BUG FIX",
    title: "Schedule Month and Year Selection",
    summary: "The month picker uses the year with roster entries when the selected year has none for that month.",
    items: [
      {
        type: "ui",
        icon: "bi-calendar-week",
        title: "Find the Published Roster",
        desc: "January opens the year covered by the spreadsheet, and partial months show the dates available from Google Sheets.",
        tag: "Schedule Plotting"
      }
    ]
  },
  {
    id: "rel-2026-12-27-v2334",
    version: "v2.33.4",
    date: "December 27 2026",
    isLatest: false,
    badge: "IMPROVEMENT",
    title: "Monthly Team Shift Groups",
    summary: "The monthly team roster displays names together by shift.",
    items: [
      {
        type: "ui",
        icon: "bi-people-fill",
        title: "Shift Sections in All Team",
        desc: "Shift sections update as you select dates or refresh assignments from Google Sheets.",
        tag: "Schedule Plotting"
      }
    ]
  },
  {
    id: "rel-2026-12-27-v2333",
    version: "v2.33.3",
    date: "December 27 2026",
    isLatest: false,
    badge: "BUG FIX",
    title: "Schedule Month Headings",
    summary: "Standalone month headings in the spreadsheet are excluded from the team roster.",
    items: [
      {
        type: "ui",
        icon: "bi-calendar-week",
        title: "Accurate Team Names",
        desc: "Fixed spreadsheet headings such as January appearing as team members.",
        tag: "Schedule Plotting"
      }
    ]
  },
  {
    id: "rel-2026-12-27-v2332",
    version: "v2.33.2",
    date: "December 27 2026",
    isLatest: false,
    badge: "IMPROVEMENT",
    title: "Schedule Roster Order and Current Week",
    summary: "All Team follows the spreadsheet roster order, and Week View opens on the current week.",
    items: [
      {
        type: "ui",
        icon: "bi-calendar-week",
        title: "Easier Schedule Navigation",
        desc: "Monthly names follow their order of appearance in the sheet, and clicking Week View jumps to this week's roster.",
        tag: "Schedule Plotting"
      }
    ]
  },
  {
    id: "rel-2026-12-27-v2331",
    version: "v2.33.1",
    date: "December 27 2026",
    isLatest: false,
    badge: "IMPROVEMENT",
    title: "Simpler Schedule Header",
    summary: "Removed the Open Google Sheet shortcut from the schedule header.",
    items: [
      {
        type: "ui",
        icon: "bi-calendar-week",
        title: "Schedule Header Cleanup",
        desc: "The schedule header now shows the Dashboard shortcut alongside the schedule title.",
        tag: "Schedule Plotting"
      }
    ]
  },
  {
    id: "rel-2026-12-27-v2330",
    version: "v2.33.0",
    date: "December 27 2026",
    isLatest: false,
    badge: "SCHEDULE PLOTTING",
    title: "Redesigned Monthly Schedule",
    summary: "Pick an agent to see their monthly shifts and days off in a calendar that adapts to phones.",
    items: [
      {
        type: "ui",
        icon: "bi-calendar3-range",
        title: "Personal Calendars and Team Roster",
        desc: "Scan the team roster with names pinned while scrolling, or open an agent's calendar for their shift times and days off.",
        tag: "Schedule Plotting"
      }
    ]
  },
  {
    id: "rel-2026-12-27-v2320",
    version: "v2.32.0",
    date: "December 27 2026",
    isLatest: false,
    badge: "SCHEDULE PLOTTING",
    title: "Schedule Sync with Google Sheets",
    summary: "Schedule Plotting reads the team roster from Google Sheets and saves the latest copy in the browser.",
    items: [
      {
        type: "feature",
        icon: "bi-file-earmark-spreadsheet",
        title: "Automatic Roster Refresh",
        desc: "The view-only schedule checks for edits while it is open. Use Refresh Schedule to check immediately.",
        tag: "Schedule Plotting"
      }
    ]
  },
  {
    id: "rel-2026-12-27-v2310",
    version: "v2.31.0",
    date: "December 27 2026",
    isLatest: false,
    badge: "SCHEDULE PLOTTING",
    title: "View-Only Schedule with Drag Navigation",
    summary: "Browse team shifts in a view-only schedule by dragging dates left or right.",
    items: [
      {
        type: "ui",
        icon: "bi-calendar-week",
        title: "Drag to Browse Dates",
        desc: "Drag a date left or right to switch months or weeks in the team schedule.",
        tag: "Schedule Plotting"
      }
    ]
  },
  {
    id: "rel-2026-12-27-v2309",
    version: "v2.30.9",
    date: "December 27 2026",
    isLatest: false,
    badge: "BUG FIX",
    title: "Birthday Poster Sizing",
    summary: "Jahziel's birthday poster now fills the dashboard banner edge to edge.",
    items: [
      {
        type: "ui",
        icon: "bi-image",
        title: "Full-Size Birthday Poster",
        desc: "Matched the birthday poster sizing to Anthony's welcome slide.",
        tag: "Visual"
      }
    ]
  },
  {
    id: "rel-2026-12-27-v2308",
    version: "v2.30.8",
    date: "December 27 2026",
    isLatest: false,
    badge: "BIRTHDAY BANNER",
    title: "Happy Birthday, Jahziel Ronan!",
    summary: "Jahziel's birthday poster opens the dashboard slideshow.",
    items: [
      {
        type: "ui",
        icon: "bi-image",
        title: "Jahziel's Birthday Poster",
        desc: "Added Jahziel's birthday greeting to the dashboard slideshow.",
        tag: "Visual"
      }
    ]
  },
  {
    id: "rel-2026-12-26-v2307",
    version: "v2.30.7",
    date: "December 26 2026",
    isLatest: false,
    badge: "IMPROVEMENT",
    title: "Buypass PDF: Streamlined Configuration Section",
    summary: "Removed the redundant Equipment text input from Configuration Information so Equipment is managed cleanly through the top Equipment Type dropdown.",
    items: [
      {
        type: "improvement",
        icon: "bi-sliders",
        title: "Single Equipment Selector",
        desc: "Removed the duplicate Equipment text box while preserving BUYPASS Merchant ID (MID) input and full live PDF preview.",
        tag: "Tools"
      }
    ]
  },
  {
    id: "rel-2026-12-26-v2306",
    version: "v2.30.6",
    date: "December 26 2026",
    isLatest: false,
    badge: "IMPROVEMENT",
    title: "Buypass PDF: Equipment Type Dropdown",
    summary: "Converted the Equipment Type selector at the top of Buypass PDF into a compact dropdown menu.",
    items: [
      {
        type: "improvement",
        icon: "bi-menu-button-wide-fill",
        title: "Compact Equipment Dropdown",
        desc: "Replaced the 5 stacked Equipment Type cards with a dropdown list containing all 5 presets while keeping the Equipment field customizable.",
        tag: "Tools"
      }
    ]
  },
  {
    id: "rel-2026-12-26-v2305",
    version: "v2.30.5",
    date: "December 26 2026",
    isLatest: false,
    badge: "IMPROVEMENT",
    title: "Buypass PDF: Equipment Type Selector",
    summary: "Added an Equipment Type selection card list at the start of Buypass PDF matching the Corvia Contact Person selector, allowing quick selection across all 5 standard equipment options while keeping the Equipment field editable.",
    items: [
      {
        type: "improvement",
        icon: "bi-cpu-fill",
        title: "5 Quick Equipment Type Presets",
        desc: "Added radio selection for VERIFONE COMMANDER / RUBY 2 / RUBY CI, FD150 W/ RP10 [BUYPASS], GILBARCO PASSPORT, PAXBROADPOSPAY1.0SMSDWRC [BUYPASS], and Nexgo MFE V201 DwSrsSs [BUYPASS].",
        tag: "Tools"
      }
    ]
  },
  {
    id: "rel-2026-12-26-v2304",
    version: "v2.30.4",
    date: "December 26 2026",
    isLatest: false,
    badge: "IMPROVEMENT",
    title: "Buypass PDF: Editable Equipment Field Restored",
    summary: "Restored the editable Equipment input field in Buypass PDF while keeping Network (BUYPASS) and BUYPASS Support ((800) 733-3322) locked.",
    items: [
      {
        type: "improvement",
        icon: "bi-pencil-square",
        title: "Editable Equipment Input",
        desc: "Added Equipment back to Configuration Information so users can customize it freely while Network and BUYPASS Support stay locked.",
        tag: "Tools"
      }
    ]
  },
  {
    id: "rel-2026-12-26-v2303",
    version: "v2.30.3",
    date: "December 26 2026",
    isLatest: false,
    badge: "IMPROVEMENT",
    title: "Buypass PDF: Simplified EBT Entitlement Toggle",
    summary: "Kept all standard Buypass entitlements included by default in the table and streamlined the form to a single EBT checkbox that dynamically shows or hides the EBT row below VOYAGER.",
    items: [
      {
        type: "improvement",
        icon: "bi-check2-square",
        title: "Dynamic EBT Table Row",
        desc: "Checking or unchecking EBT automatically adds or removes the EBT row directly beneath VOYAGER in both the live preview and generated PDF.",
        tag: "Tools"
      }
    ]
  },
  {
    id: "rel-2026-12-26-v2302",
    version: "v2.30.2",
    date: "December 26 2026",
    isLatest: false,
    badge: "IMPROVEMENT",
    title: "Buypass PDF: Locked Network, Equipment & Support Fields",
    summary: "Locked Network (BUYPASS) and Equipment (VERIFONE COMMANDER / RUBY 2 / RUBY CI) alongside BUYPASS Support ((800) 733-3322), and hid those locked fields from the form inputs for a cleaner workflow.",
    items: [
      {
        type: "improvement",
        icon: "bi-lock-fill",
        title: "Streamlined Form & Locked Template Values",
        desc: "Automatically populates Network, Equipment, and BUYPASS Support directly on the PDF and live preview without extra form inputs.",
        tag: "Tools"
      }
    ]
  },
  {
    id: "rel-2026-12-26-v2301",
    version: "v2.30.1",
    date: "December 26 2026",
    isLatest: false,
    badge: "IMPROVEMENT",
    title: "Buypass PDF: Removed Input Placeholders",
    summary: "Removed placeholder text from all input fields in the Buypass PDF generator for a cleaner form layout.",
    items: [
      {
        type: "improvement",
        icon: "bi-input-cursor-text",
        title: "Clean Empty Fields",
        desc: "Cleared all placeholder strings across Merchant Information, Configuration Information, and PDF File Name inputs in Buypass PDF.",
        tag: "Tools"
      }
    ]
  },
  {
    id: "rel-2026-12-26-v2300",
    version: "v2.30.0",
    date: "December 26 2026",
    isLatest: false,
    badge: "NEW FEATURE",
    title: "Tools: Buypass PDF Generator",
    summary: "Added the new Buypass PDF tool matching the BUYPASS VAR PROFILE template with live Merchant ID search auto-fill, locked BUYPASS Support contact, and editable Entitlements checkboxes.",
    items: [
      {
        type: "feature",
        icon: "bi-file-earmark-check-fill",
        title: "Buypass PDF Generator",
        desc: "Supports live MID lookup to auto-populate Merchant Information, keeps BUYPASS Support ((800) 733-3322) locked, allows editing all Configuration and Entitlements checkboxes directly in the form or preview, and saves to its own independent folder.",
        tag: "Tools"
      }
    ]
  },
  {
    id: "rel-2026-12-17-v2295",
    version: "v2.29.5",
    date: "December 17 2026",
    isLatest: false,
    badge: "IMPROVEMENT",
    title: "Tools: Renamed PDF Tool Labels",
    summary: "Updated the Tools tab labels from Close Account PDF Generator to Close Account PDF and from Patel Processing PDF to TID Creation PDF.",
    items: [
      {
        type: "improvement",
        icon: "bi-tools",
        title: "Cleaner Tool Names",
        desc: "Renamed Close Account PDF Generator to Close Account PDF and Patel Processing PDF to TID Creation PDF across tool cards, headers, and folder settings.",
        tag: "Tools"
      }
    ]
  },
  {
    id: "rel-2026-12-17-v2294",
    version: "v2.29.4",
    date: "December 17 2026",
    isLatest: false,
    badge: "BUG FIX",
    title: "Knowledge Base: Text & Background Color Pickers Fixed",
    summary: "Fixed the color dropdown stacking order so all rows of text and background colors can be selected freely, fixed text color rendering in the editor, and added options to remove text and background colors.",
    items: [
      {
        type: "fix",
        icon: "bi-palette-fill",
        title: "Full Palette Clickability & Color Removal",
        desc: "Raised toolbar picker z-index above editor content, removed -webkit-text-fill-color override, and added Remove Text Color, Remove Background, and a quick Clear Colors eraser button.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-12-14-v2293",
    version: "v2.29.3",
    date: "December 14 2026",
    isLatest: false,
    badge: "BUG FIX",
    title: "Knowledge Base: Saved View Matches Editor Preview 1:1",
    summary: "Fixed extra spacing and layout discrepancies between the Knowledge Base editor preview and the saved guide view so paragraphs, blank spacer lines, font sizing, and embedded screenshots align identically.",
    items: [
      {
        type: "fix",
        icon: "bi-aspect-ratio",
        title: "Consistent Spacing & Layout",
        desc: "Matched paragraph margins, padding, font size, and line height between the Knowledge Base editor and saved guide viewer, and fixed the image container min-height calculation.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-12-14-v2292",
    version: "v2.29.2",
    date: "December 14 2026",
    isLatest: false,
    badge: "TOOLS FIX",
    title: "PDF Generators: Independent Save Directory Per Tool",
    summary: "Separated Save Folder Settings across Close Account PDF, Corvia Cancellation PDF, and Patel Processing PDF so each tool remembers its own destination folder independently.",
    items: [
      {
        type: "fix",
        icon: "bi-folder-check",
        title: "Isolated Folder Preferences",
        desc: "Each PDF generator stores its own folder name and directory handle in browser storage without overwriting the other tools.",
        tag: "Tools"
      }
    ]
  },
  {
    id: "rel-2026-12-14-v2291",
    version: "v2.29.1",
    date: "December 14 2026",
    isLatest: false,
    badge: "UI REFINEMENT",
    title: "Patel Processing PDF: Streamlined Form Controls",
    summary: "Removed Shipping Address and Billing Information input sections from the Patel Processing PDF form while preserving the full original Order Form PDF template layout and interactive checkboxes.",
    items: [
      {
        type: "ui",
        icon: "bi-sliders",
        title: "Streamlined Form Fields",
        desc: "Simplified the Patel Processing form to Order & Merchant Information, Vars Sheet Details, Sign-Off & Notes, and PDF File Name.",
        tag: "Patel PDF"
      }
    ]
  },
  {
    id: "rel-2026-12-07-v2290",
    version: "v2.29.0",
    date: "December 7 2026",
    isLatest: false,
    badge: "NEW TOOL",
    title: "Tools: Patel Processing PDF Generator",
    summary: "Added the new Patel Processing PDF Generator under the Tools tab matching the official Patel Processing Order Form template with full field editability and live MID merchant lookup.",
    items: [
      {
        type: "feature",
        icon: "bi-file-earmark-text-fill",
        title: "Patel Processing PDF Generator",
        desc: "Fill out Order & Merchant Info, Shipping Address, Billing Information, Vars Sheet Details, Sign-Off, and Notes with live preview and instant PDF generation.",
        tag: "New Tool"
      },
      {
        type: "feature",
        icon: "bi-search",
        title: "Automatic MID Merchant Lookup",
        desc: "Entering or selecting an MID automatically fills DBA Name, DBA Address, and Phone Number at the top of the PDF while keeping all Shipping Address fields independent and editable.",
        tag: "Auto-Fill"
      }
    ]
  },
  {
    id: "rel-2026-12-03-v2280",
    version: "v2.28.0",
    date: "December 3 2026",
    isLatest: false,
    badge: "NEW TOOL",
    title: "Tools: Corvia Cancellation PDF Generator",
    summary: "Added the new Corvia Cancellation PDF Generator under the Tools tab, preserving the original Corvia Cancellation/Seasonal Request template layout with contact presets, locked ISO fields, default Other selection, direct live preview checkbox toggling, and automatic date synchronization.",
    items: [
      {
        type: "feature",
        icon: "bi-file-earmark-x-fill",
        title: "Corvia Cancellation PDF Generator",
        desc: "Select Charles or Adrienne to auto-populate ISO Contact Name & Email, lock Vitreous Alliance & 888-342-1134 in the PDF, enter Merchant DBA & MID, toggle checkboxes directly on the live preview (Other checked by default), and auto-sync all 4 PDF date fields from a single date input.",
        tag: "New Tool"
      }
    ]
  },
  {
    id: "rel-2026-12-02-v22714",
    version: "v2.27.14",
    date: "December 2 2026",
    isLatest: false,
    badge: "HEADER BANNER",
    title: "Welcome to the Team, Anthony!",
    summary: "Anthony's welcome poster is now featured in the dashboard slideshow.",
    items: [
      {
        type: "ui",
        icon: "bi-image",
        title: "Anthony's Welcome Poster",
        desc: "The dashboard opens with the new welcome poster for Anthony.",
        tag: "Visual"
      }
    ]
  },
  {
    id: "rel-2026-11-26-v22713",
    version: "v2.27.13",
    date: "November 26 2026",
    isLatest: false,
    badge: "BUG FIX",
    title: "More Room for Saved Tickets",
    summary: "Ticket history moves to IndexedDB so a full localStorage quota no longer blocks ticket submission.",
    items: [
      {
        type: "fix",
        icon: "bi-floppy-fill",
        title: "Ticket Storage Upgrade",
        desc: "The portal automatically migrates tickets already saved in this browser. Add Entry confirms the save after the new storage commits it.",
        tag: "Data Safety"
      }
    ]
  },
  {
    id: "rel-2026-11-26-v22712",
    version: "v2.27.12",
    date: "November 26 2026",
    isLatest: false,
    badge: "BUG FIX",
    title: "Ticket Save and Reload Reliability",
    summary: "The portal confirms ticket saves after browser storage accepts them and keeps the form open if a save fails.",
    items: [
      {
        type: "fix",
        icon: "bi-floppy-fill",
        title: "Ticket History Stays Up to Date",
        desc: "Tickets appear as soon as they are saved, while AI processing runs in the background. Closing or refreshing another tab preserves the latest saved history.",
        tag: "Data Safety"
      }
    ]
  },
  {
    id: "rel-2026-11-26-v22711",
    version: "v2.27.11",
    date: "November 26 2026",
    isLatest: false,
    badge: "BUG FIX",
    title: "Tickets No Longer Lost on Refresh or Browser Close",
    summary: "Fixed tickets disappearing after page refresh or closing the browser tab. Tickets are now saved to localStorage immediately upon clicking ADD ENTRY — before any AI processing — so no data is ever lost.",
    items: [
      {
        type: "fix",
        icon: "bi-floppy-fill",
        title: "Instant Save on Add Entry",
        desc: "Tickets are now persisted to localStorage immediately when you click ADD ENTRY, before the AI summary is generated. Refreshing or closing the browser mid-process no longer loses the ticket.",
        tag: "Data Safety"
      },
      {
        type: "improvement",
        icon: "bi-shield-lock-fill",
        title: "Browser Close & Tab Switch Protection",
        desc: "Added pagehide and visibilitychange event listeners so tickets and drafts are saved the moment you switch tabs, minimize the browser, or close the window.",
        tag: "Reliability"
      }
    ]
  },
  {
    id: "rel-2026-11-25-v22710",
    version: "v2.27.10",
    date: "November 25 2026",
    isLatest: false,
    badge: "TICKET PROTECTION",
    title: "100% Ticket Preservation & Non-Destructive Cache Optimization",
    summary: "Guaranteed complete preservation of all existing tickets with non-destructive cache cleanup limited strictly to closed draft tabs.",
    items: [
      {
        type: "improvement",
        icon: "bi-shield-fill-check",
        title: "All Existing Tickets Intact",
        desc: "All ticket entries and histories are completely protected and preserved. Optimization only clears temporary closed draft tab keys.",
        tag: "Data Safety"
      }
    ]
  },
  {
    id: "rel-2026-11-25-v2279",
    version: "v2.27.9",
    date: "November 25 2026",
    isLatest: false,
    badge: "STORAGE & FIX",
    title: "Storage Cache Optimizer & Entry Table Visibility Fix",
    summary: "Fixed ticket entries not appearing below upon adding, added automatic browser cache optimization, and eliminated draft storage leaks.",
    items: [
      {
        type: "improvement",
        icon: "bi-database-check",
        title: "Auto Storage Cache Cleanup",
        desc: "Implemented automatic purging of orphaned draft tabs, deleted entries, and safe quota management to prevent localStorage overflow.",
        tag: "Storage"
      },
      {
        type: "fix",
        icon: "bi-table",
        title: "Guaranteed Table Display",
        desc: "Fixed newly added tickets immediately rendering below the form by resetting blocking status filters and aligning the active date view.",
        tag: "Tickets"
      }
    ]
  },
  {
    id: "rel-2026-11-07-v2278",
    version: "v2.27.8",
    date: "November 7 2026",
    isLatest: false,
    badge: "TEAM ROSTER",
    title: "Added Anthony to Support Roster",
    summary: "Added Anthony to the Support Name ticket dropdown, break schedule selection, and shift report author list.",
    items: [
      {
        type: "feature",
        icon: "bi-person-plus-fill",
        title: "Anthony Added to Support",
        desc: "Anthony is now available as a selectable support member in ticket creation and team shift tools.",
        tag: "Support"
      }
    ]
  },
  {
    id: "rel-2026-11-06-v2277",
    version: "v2.27.7",
    date: "November 6 2026",
    isLatest: false,
    badge: "BANNER ALIGNMENT",
    title: "Birthday Banner Alignment Fix",
    summary: "Adjusted Nicholle's birthday banner sizing to 100% 100% edge-to-edge alignment so no text or portraits are clipped.",
    items: [
      {
        type: "ui",
        icon: "bi-aspect-ratio",
        title: "Full-Frame Alignment",
        desc: "Aligned birthday banner edge-to-edge across the header slideshow container to prevent cropping of text and portrait.",
        tag: "Visual"
      }
    ]
  },
  {
    id: "rel-2026-11-06-v2276",
    version: "v2.27.6",
    date: "November 6 2026",
    isLatest: false,
    badge: "BIRTHDAY BANNER",
    title: "Happy Birthday Nicholle Banner Added",
    summary: "Added the new widescreen birthday celebration banner for Nicholle to the header slideshow.",
    items: [
      {
        type: "feature",
        icon: "bi-cake2-fill",
        title: "Nicholle's Birthday Banner",
        desc: "Featured the new high-resolution celebration banner for Nicholle in the header slideshow.",
        tag: "Visual"
      }
    ]
  },
  {
    id: "rel-2026-11-06-v2275",
    version: "v2.27.5",
    date: "November 6 2026",
    isLatest: false,
    badge: "HEADER BANNER",
    title: "Header Slideshow Reset",
    summary: "Removed previous birthday banner slide pending updated picture from the team.",
    items: [
      {
        type: "ui",
        icon: "bi-images",
        title: "Header Slideshow Update",
        desc: "Reset slideshow to team and coworker appreciation slides while awaiting the updated birthday picture.",
        tag: "Visual"
      }
    ]
  },
  {
    id: "rel-2026-11-06-v2274",
    version: "v2.27.4",
    date: "November 6 2026",
    isLatest: false,
    badge: "BANNER LAYOUT",
    title: "Full-Width Birthday Banner Stretch",
    summary: "Updated Nicholle's birthday banner in the header slideshow to stretch edge-to-edge across the entire container.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-angle-expand",
        title: "Edge-to-Edge Banner Stretch",
        desc: "Stretched the celebration banner to span 100% width and height of the dashboard header slideshow.",
        tag: "Visual"
      }
    ]
  },
  {
    id: "rel-2026-11-06-v2273",
    version: "v2.27.3",
    date: "November 6 2026",
    isLatest: false,
    badge: "BIRTHDAY BANNER",
    title: "Happy Birthday Nicholle Banner",
    summary: "Added a celebration banner for Nicholle to the dashboard header slideshow.",
    items: [
      {
        type: "feature",
        icon: "bi-cake2-fill",
        title: "Nicholle's Birthday Banner",
        desc: "Added Happy Birthday celebration banner for Nicholle to the top header slideshow with ambient blur backdrop.",
        tag: "Visual"
      }
    ]
  },
  {
    id: "rel-2026-10-22-v2272",
    version: "v2.27.2",
    date: "October 22 2026",
    isLatest: false,
    badge: "CANCEL EDITING",
    title: "Cancel Roster Editing",
    summary: "Roster editing now includes a Cancel button to restore the schedule from before editing began.",
    items: [
      {
        type: "improvement",
        icon: "bi-arrow-counterclockwise",
        title: "Restore Previous Schedule",
        desc: "Cancel Editing discards roster and schedule changes made during the current edit session.",
        tag: "Schedule"
      }
    ]
  },
  {
    id: "rel-2026-10-22-v2271",
    version: "v2.27.1",
    date: "October 22 2026",
    isLatest: false,
    badge: "ROSTER EDIT MODE",
    title: "Edit Schedule Through Roster Mode",
    summary: "Schedule changes are now grouped under Edit Roster so the normal schedule view stays read-only.",
    items: [
      {
        type: "improvement",
        icon: "bi-pencil-square",
        title: "Single Editing Entry Point",
        desc: "Enter Edit Roster to change shift cells, names, agents, and weekly schedule copies.",
        tag: "Schedule"
      },
      {
        type: "fix",
        icon: "bi-eye",
        title: "Read-only Schedule View",
        desc: "Viewing the schedule no longer opens editing controls accidentally.",
        tag: "Control"
      }
    ]
  },
  {
    id: "rel-2026-10-21-v2270",
    version: "v2.27.0",
    date: "October 21 2026",
    isLatest: false,
    badge: "COPY & PASTE WEEKS",
    title: "Copy and Paste Complete Weeks",
    summary: "Added separate Copy Week and Paste Week controls so a complete schedule can be moved between any weekly blocks.",
    items: [
      {
        type: "fix",
        icon: "bi-check2-circle",
        title: "Two-Step Week Clipboard",
        desc: "Copy a source week once, then paste its shifts and week-specific names into another week.",
        tag: "Schedule"
      },
      {
        type: "fix",
        icon: "bi-window-stack",
        title: "Safe Destination Updates",
        desc: "Only the week receiving Paste Week is replaced; the copied source week and other weeks remain unchanged.",
        tag: "Control"
      },
      {
        type: "improvement",
        icon: "bi-moon-stars",
        title: "Cloud Publishing",
        desc: "Use Save Schedule to publish the automatically plotted period to the shared team schedule.",
        tag: "Cloud Sync"
      }
    ]
  },
  {
    id: "rel-2026-10-18-v2260",
    version: "v2.26.1",
    date: "October 18 2026",
    isLatest: false,
    badge: "WHOLE MONTH VIEW & CLOUD SYNC",
    title: "Whole Month Shift Planner & Global Cloud Save",
    summary: "Introduced a full-month stacked spreadsheet view for schedule plotting, matching the monthly operational roster layout. Added real-time Cloud Save so shifts and employee schedules can be published and synced live for everyone across the team.",
    items: [
      {
        type: "feature",
        icon: "bi-calendar3-range",
        title: "Full Month Stacked Schedule Layout",
        desc: "View all consecutive weekly shift rosters for the entire selected month at a glance with one-click month tabs (Jan–Dec).",
        tag: "Schedule"
      },
      {
        type: "feature",
        icon: "bi-cloud-arrow-up-fill",
        title: "Save Schedule to Cloud for Everyone",
        desc: "Prominent cloud save button instantly publishes schedule updates so all users across the organization see live changes.",
        tag: "Cloud Sync"
      },
      {
        type: "improvement",
        icon: "bi-diagram-3",
        title: "Updated Roster & Shift Groups",
        desc: "Organized team into distinct Night, Morning, and Afternoon shift groups with color coding and merged Day-Off columns.",
        tag: "Roster"
      }
    ]
  },
  {
    id: "rel-2026-10-18-v2253",
    version: "v2.25.3",
    date: "October 18 2026",
    isLatest: false,
    badge: "SYNTAX RESOLUTION",
    title: "Schedule Plotting JSX Syntax Fix",
    summary: "Fixed an unclosed table row tag in SchedulePlottingPage.jsx to ensure clean, instant build transforms with zero oxc parse errors.",
    items: [
      {
        type: "fix",
        icon: "bi-check2-circle",
        title: "JSX Element Syntax Closure",
        desc: "Closed the member table row element cleanly, resolving the Vite oxc parse error.",
        tag: "Stability"
      }
    ]
  },
  {
    id: "rel-2026-10-18-v2252",
    version: "v2.25.2",
    date: "October 18 2026",
    isLatest: false,
    badge: "NAME-ONLY DRAG & DROP",
    title: "Isolated Employee Name Dragging (Zero Schedule Movement)",
    summary: "Refined schedule drag-and-drop so that only employee names move between slots. Shift hours, days off, holiday tags, and schedule details stay strictly fixed in their slots without moving or displacing any other shifts.",
    items: [
      {
        type: "feature",
        icon: "bi-arrow-left-right",
        title: "Name-Only Slot Swapping",
        desc: "Dragging an employee name to another slot swaps only the names. All schedule details (in/out hours, days off) stay in place.",
        tag: "Schedule Plotting"
      },
      {
        type: "ui",
        icon: "bi-cursor-fill",
        title: "Focused Name Drop Indicator",
        desc: "Schedule time cells remain completely unperturbed while dragging. Only target name pills highlight with clear 'Swap Name' indicators.",
        tag: "UI Enhancement"
      }
    ]
  },
  {
    id: "rel-2026-10-18-v2251",
    version: "v2.25.1",
    date: "October 18 2026",
    isLatest: false,
    badge: "COMPACT NAME DRAGGING",
    title: "Isolated Name Pill Dragging & Smooth Slot Reordering",
    summary: "Refined schedule drag-and-drop so that grabbing an employee lifts only their compact name badge instead of the entire table cell, providing clean cursor tracking and effortless slot moving.",
    items: [
      {
        type: "feature",
        icon: "bi-grip-vertical",
        title: "Compact Name Badge Dragging",
        desc: "Dragging an employee now floats only their clean name pill under the cursor, keeping the rest of the schedule table crisp and static.",
        tag: "Drag & Drop"
      }
    ]
  },
  {
    id: "rel-2026-10-18-v2250",
    version: "v2.25.0",
    date: "October 18 2026",
    isLatest: false,
    badge: "DRAG & DROP & SAME-DAY SYNC",
    title: "Drag-and-Drop Employee Slot Moving & Consistent Same-Day Shift Sync",
    summary: "Added native drag-and-drop to easily move employees between schedule slots and shift groups. Implemented automatic same-day clock-in and clock-out consistency that synchronizes working hours across all agents on that date without altering other dates.",
    items: [
      {
        type: "feature",
        icon: "bi-grip-vertical",
        title: "Drag-and-Drop Employee Slots",
        desc: "Grab any employee's grip handle to drag and drop them between slots or move them directly across Night, Morning, and Afternoon shift groups.",
        tag: "Drag & Drop"
      },
      {
        type: "feature",
        icon: "bi-clock-history",
        title: "Same-Day Consistent Clock-In / Clock-Out",
        desc: "Changing a shift's time automatically updates all corresponding working agents for that specific day, keeping duty times consistent without affecting other calendar dates.",
        tag: "Schedule Sync"
      }
    ]
  },
  {
    id: "rel-2026-10-18-v2241",
    version: "v2.24.1",
    date: "October 18 2026",
    isLatest: false,
    badge: "ANNUAL ROSTER & 1-CLICK PLOTTING",
    title: "Full-Year Calendar Navigation, Agent Renaming & 1-Click Shift Switching",
    summary: "Expanded Schedule Plotting with full-year calendar navigation (jump to any week or month of the entire year), instant 1-click shift switching palette, agent renaming, and 1-click week duplication.",
    items: [
      {
        type: "feature",
        icon: "bi-calendar-range-fill",
        title: "Full-Year Navigation & Month Jumper",
        desc: "Browse and plot any week across the whole year with quick month buttons (Jan–Dec), week steppers, and year selector.",
        tag: "Calendar"
      },
      {
        type: "feature",
        icon: "bi-lightning-charge-fill",
        title: "1-Click Shift Selector Palette",
        desc: "Tap any day cell to open a fast 1-click shift palette to set Night, Morning, Afternoon, Day-Off, Holiday, or OT/RD in seconds.",
        tag: "Plotting"
      },
      {
        type: "feature",
        icon: "bi-person-gear",
        title: "Agent Renaming & Week Copying",
        desc: "Rename team members directly on the roster and copy an entire week's schedule to the next week with one click.",
        tag: "Roster"
      }
    ]
  },
  {
    id: "rel-2026-10-18-v2240",
    version: "v2.24.0",
    date: "October 18 2026",
    isLatest: false,
    badge: "SCHEDULE PLOTTING",
    title: "Dedicated Schedule Plotting & Shift Roster Live View",
    summary: "Added a dedicated 'Schedule Plotting' page accessible directly from the sidebar. View weekly shift rosters for November 2–8, 2026 across Night, Morning, and Afternoon shifts with IN/OUT times, DAY-OFF, HOLIDAY, OT/RD statuses, search filtering, and CSV/print export.",
    items: [
      {
        type: "feature",
        icon: "bi-calendar3-range",
        title: "Weekly Shift Matrix & Live Portal View",
        desc: "Displays the complete November 2–8, 2026 schedule for all 13 team members with color-coded shift groups (Night: 9PM–6AM, Morning: 5AM–2PM, Afternoon: 2PM–11PM) and clear rest days & holidays.",
        tag: "Schedule"
      },
      {
        type: "feature",
        icon: "bi-search",
        title: "Agent Search, Shift Filtering & Personal Highlighting",
        desc: "Quickly filter by shift group or search by agent name, with automatic row highlighting for your logged-in username.",
        tag: "Filters"
      },
      {
        type: "feature",
        icon: "bi-file-earmark-spreadsheet",
        title: "Export CSV & Printer-Friendly Roster",
        desc: "One-click export of the full schedule to CSV format, plus dedicated printer-friendly styling for supervisor offline records.",
        tag: "Export"
      }
    ]
  },
  {
    id: "rel-2026-10-18-v2231",
    version: "v2.23.1",
    date: "October 18 2026",
    isLatest: false,
    badge: "AUTO-PLAY & UP NEXT",
    title: "Continuous Auto-Play & Next Video Chaining",
    summary: "Fixed video completion so that instead of pausing on YouTube's 'More videos' grid, the player automatically chains and plays the next video seamlessly with visual 'Up Next' indicators.",
    items: [
      {
        type: "feature",
        icon: "bi-play-circle-fill",
        title: "Continuous Auto-Play Chaining",
        desc: "Upcoming video IDs are now automatically queued directly into the player so it transitions immediately to the next song instead of stopping on recommendations.",
        tag: "Music"
      },
      {
        type: "feature",
        icon: "bi-music-note-list",
        title: "Up Next Visual Badges & Auto-Fetch",
        desc: "Shows an 'Up Next' badge on the upcoming song and automatically fetches more related songs if the current queue reaches the end.",
        tag: "Playback"
      }
    ]
  },
  {
    id: "rel-2026-10-18-v2230",
    version: "v2.23.0",
    date: "October 18 2026",
    isLatest: false,
    badge: "STEALTH & PLAYBACK",
    title: "Sidebar Secret Tab & Music Playback with Auto-Play",
    summary: "Moved Music inside a stealth 'Secret' collapsible sidebar dropdown. Added full Playback controls including Auto-Play next track, speed control (0.5x–2x), repeat/loop modes, and previous/next track navigation.",
    items: [
      {
        type: "feature",
        icon: "bi-shield-lock-fill",
        title: "Sidebar Secret Tab & Dropdown",
        desc: "Music is now discreetly tucked under an expandable Secret tab with stealth status indicators so your music stays completely private.",
        tag: "Sidebar"
      },
      {
        type: "feature",
        icon: "bi-play-circle-fill",
        title: "Auto-Play & Playback Controls",
        desc: "Seamless Auto-Play next song, Playback speed selector (0.5x to 2x), Repeat modes (Repeat 1 / Loop All), and skip/replay buttons.",
        tag: "Playback"
      }
    ]
  },
  {
    id: "rel-2026-10-16-v2221",
    version: "v2.22.1",
    date: "October 16 2026",
    isLatest: false,
    badge: "MUSIC & CONTROLS",
    title: "Music Tab: Volume Slider & Seamless Background Pause",
    summary: "Added a dedicated volume adjustment slider with 1-click mute/unmute to the Music player. Fixed background pause so the player and loaded track remain active and responsive instead of closing.",
    items: [
      {
        type: "feature",
        icon: "bi-volume-up-fill",
        title: "Volume Adjustment Slider",
        desc: "Adjust volume anytime from 0% to 100% on the Now Playing dock, Audio-Only stage, and floating mini player with volume persistence.",
        tag: "Audio"
      },
      {
        type: "fix",
        icon: "bi-pause-circle-fill",
        title: "Seamless Pause & Resume",
        desc: "Fixed track disappearing on pause: the player keeps the track loaded and paused without resetting.",
        tag: "Playback"
      }
    ]
  },
  {
    id: "rel-2026-10-16-v2220",
    version: "v2.22.0",
    date: "October 16 2026",
    isLatest: false,
    badge: "MUSIC & UX",
    title: "Music Tab: Pause Button, Neutral Branding & Renamed to Music",
    summary: "Added a dedicated Pause/Resume button to keep tracks loaded without stopping. Removed all YouTube branding — the tab is now simply called 'Music' with neutral music icons throughout.",
    items: [
      {
        type: "feature",
        icon: "bi-pause-fill",
        title: "Pause / Resume Button",
        desc: "Pause keeps the current track loaded. Hit Resume to continue — distinct from Stop which clears the player.",
        tag: "Playback"
      },
      {
        type: "improvement",
        icon: "bi-music-note-beamed",
        title: "Renamed to 'Music'",
        desc: "Tab, sidebar, header, search card, and all labels updated from 'YouTube Music' to 'Music' with neutral music icons.",
        tag: "Branding"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2219",
    version: "v2.21.9",
    date: "October 15 2026",
    isLatest: false,
    badge: "MEDIA & STEALTH",
    title: "YouTube Music: Picture-in-Picture Stealth & Audio-Only Mode",
    summary: "Added Picture-in-Picture mode with hidden video playback so music streams discreetly in a compact audio pill or audio visualizer without displaying video.",
    items: [
      {
        type: "feature",
        icon: "bi-pip",
        title: "Picture-in-Picture Audio Pill",
        desc: "Minimized floating PiP audio pill keeps video hidden while music streams seamlessly across tabs.",
        tag: "Picture-in-Picture"
      },
      {
        type: "feature",
        icon: "bi-eye-slash",
        title: "Hide Video (Audio Only)",
        desc: "Toggle video visibility on/off anytime. When hidden, the video is completely invisible while audio continues.",
        tag: "Audio Only"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2218",
    version: "v2.21.8",
    date: "October 15 2026",
    isLatest: false,
    badge: "BRANDING & MUSIC",
    title: "YouTube Music: Complete Interface & Sidebar Branding",
    summary: "Renamed and aligned all media dashboard elements, search cards, and sidebar navigation to 'YouTube Music' with uninterrupted background streaming.",
    items: [
      {
        type: "ui",
        icon: "bi-youtube",
        title: "YouTube Music Dashboard & Sidebar",
        desc: "Renamed the sidebar navigation tab, page header, search cards, and floating player to YouTube Music.",
        tag: "Branding"
      },
      {
        type: "feature",
        icon: "bi-music-note-beamed",
        title: "Direct Song & Artist Search",
        desc: "Search and play any song or artist on YouTube Music directly without pasting links, with seamless background playback.",
        tag: "YouTube Music"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2217",
    version: "v2.21.7",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI REFINEMENT",
    title: "Pending Tasks: Clean Minimal Header",
    summary: "Streamlined the Pending Tasks header by removing visible cloud status pills and sync buttons for a clean, distraction-free interface while maintaining silent background real-time sync.",
    items: [
      {
        type: "ui",
        icon: "bi-layout-text-window-reverse",
        title: "Clean Minimalist Header",
        desc: "Removed the 'Cloud Synced' badge and 'Sync' button from the header toolbar.",
        tag: "UI Clean"
      },
      {
        type: "feature",
        icon: "bi-arrow-repeat",
        title: "Silent Real-Time Sync",
        desc: "All Supabase database operations continue to sync automatically and silently in the background.",
        tag: "Background Sync"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2216",
    version: "v2.21.6",
    date: "October 15 2026",
    isLatest: false,
    badge: "DATABASE INTEGRATION",
    title: "Pending Tasks: Supabase Cloud Database Integration & Live Sync",
    summary: "Connected Pending Shift Handover tasks to Supabase cloud database with automatic offline cache fallback, real-time background sync, and an automated table setup assistant.",
    items: [
      {
        type: "feature",
        icon: "bi-database-fill-check",
        title: "Supabase Cloud Database",
        desc: "Integrated Supabase project credentials for shared live handover tracking across all shifts and devices.",
        tag: "Cloud Sync"
      },
      {
        type: "ui",
        icon: "bi-arrow-repeat",
        title: "Live Background Polling & Sync Status",
        desc: "Added live cloud sync indicator pills, manual sync button, and background updates every 8 seconds.",
        tag: "Real-Time"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2215",
    version: "v2.21.5",
    date: "October 15 2026",
    isLatest: false,
    badge: "WORKFLOW FIX",
    title: "Pending Tasks: Deletion Safety Guard & Clean Resolution Prompt",
    summary: "Enforced protection ensuring only resolved tasks can be deleted, preventing accidental deletion of pending tasks, and cleaned up the resolution prompt dialog.",
    items: [
      {
        type: "fix",
        icon: "bi-shield-check",
        title: "Deletion Protection",
        desc: "Pending tasks cannot be deleted while unresolved. The delete action is strictly reserved for completed/resolved tasks.",
        tag: "Data Integrity"
      },
      {
        type: "ui",
        icon: "bi-check2-circle",
        title: "Clean Resolution Modal",
        desc: "Removed redundant audit hint text below the explanation field in the resolution dialog.",
        tag: "UI Refinement"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2214",
    version: "v2.21.4",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI REFINEMENT",
    title: "Pending Tasks: Compact Plus (+) Button in Toolbar",
    summary: "Replaced the text button in the filter toolbar with a sleek, compact plus (+) icon button.",
    items: [
      {
        type: "ui",
        icon: "bi-plus-lg",
        title: "Compact Plus (+) Button",
        desc: "Streamlined the toolbar action into an icon-only plus button matching the search and sort controls.",
        tag: "UI Refinement"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2213",
    version: "v2.21.3",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI REFINEMENT",
    title: "Pending Tasks: Upper-Left Status & Bottom-Right Resolve Button",
    summary: "Moved the status pill and title cleanly to the upper-left corner of the task card, placed the Resolve button on the bottom right, and removed the date icon.",
    items: [
      {
        type: "ui",
        icon: "bi-layout-text-window",
        title: "Upper-Left Title & Status",
        desc: "Fixed status pill positioning to cleanly anchor at the upper left alongside the task title.",
        tag: "Layout"
      },
      {
        type: "ui",
        icon: "bi-check2-circle",
        title: "Bottom-Right Action Placement",
        desc: "Relocated the Resolve button to the bottom-right corner for a natural reading and completion flow.",
        tag: "UX"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2212",
    version: "v2.21.2",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI REFINEMENT",
    title: "Pending Tasks: Relocated Post Task Button to Control Bar",
    summary: "Removed the upper-right header button and placed a clean, compact Post Task action directly inside the search & filters toolbar.",
    items: [
      {
        type: "ui",
        icon: "bi-layout-sidebar",
        title: "Clean Header Bar",
        desc: "Removed the redundant upper-right button from the top banner to declutter the interface.",
        tag: "Header"
      },
      {
        type: "ui",
        icon: "bi-plus-lg",
        title: "Toolbar Integration",
        desc: "Integrated the Post Task button neatly into the filter & search controls bar for immediate access.",
        tag: "Controls"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2211",
    version: "v2.21.1",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI REFINEMENT",
    title: "Pending Tasks: Compact Metrics & Expanded Posting Workspace",
    summary: "Streamlined the metric stat cards to compact dimensions, enlarged the task creation and details fields, and removed the search placeholder.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-angle-expand",
        title: "Expanded Posting Field",
        desc: "Significantly enlarged the description and details field when posting pending tasks.",
        tag: "Pending Tasks"
      },
      {
        type: "ui",
        icon: "bi-card-checklist",
        title: "Compact Metric Stats",
        desc: "Redesigned Active Pending, Resolved, and All Handover stats cards into compact, space-efficient chips.",
        tag: "UI Refinement"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2210",
    version: "v2.21.0",
    date: "October 15 2026",
    isLatest: false,
    badge: "MAJOR FEATURE",
    title: "Pending Tasks: Shift Handover & Unfinished Task Tracking",
    summary: "Introduced a dedicated Pending tab in the sidebar to post, track, resolve, and hand over unfinished tasks between shifts with automatic 14-day data retention.",
    items: [
      {
        type: "feature",
        icon: "bi-hourglass-split",
        title: "Shift Handover Tracking",
        desc: "A centralized board to post pending tasks for upcoming shifts, replacing lost WhatsApp messages.",
        tag: "New Feature"
      },
      {
        type: "feature",
        icon: "bi-check2-circle",
        title: "Resolution Prompt & Audit Trail",
        desc: "Resolving a task requires recording how the issue was fixed and by whom, preserving clear shift documentation.",
        tag: "Workflow"
      },
      {
        type: "feature",
        icon: "bi-calendar-check",
        title: "14-Day Automatic Retention",
        desc: "Old records are automatically pruned after 14 days to keep storage fast and lightweight.",
        tag: "Data Policy"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2204",
    version: "v2.20.4",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI ENHANCEMENT",
    title: "Reminders: Dynamic Box Height & Content Auto-Fitting",
    summary: "Fixed excessive empty space at the bottom of reminder detail views by dynamically adjusting box height to the content.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-angle-contract",
        title: "Dynamic Reminder Height",
        desc: "Each reminder box now automatically sizes to fit its content cleanly without excessive bottom whitespace, supporting natural expansion and scrolling for longer notices.",
        tag: "Reminders"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2203",
    version: "v2.20.3",
    date: "October 15 2026",
    isLatest: false,
    badge: "WORKFLOW FIX",
    title: "Close Account PDF: Enhanced Folder Picker & System File Protection Handling",
    summary: "Configured folder selector to open safely inside Documents, and added helpful guidance on Chromium browser system-file restrictions when saving PDFs.",
    items: [
      {
        type: "fix",
        icon: "bi-folder2-open",
        title: "Safe Directory Selection",
        desc: "Preset directory picker to start inside Documents, preventing accidental drive-root selections that trigger Chromium system-file blocking.",
        tag: "Close Account"
      },
      {
        type: "ui",
        icon: "bi-shield-check",
        title: "Security Guidance Banner",
        desc: "Added clear advisory banner in Save Folder Settings explaining how to choose dedicated non-system folders.",
        tag: "UI Enhancement"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2202",
    version: "v2.20.2",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI REFINEMENT",
    title: "Knowledge Base: Streamlined Form Layout with Bottom 'Created By' Field",
    summary: "Moved the Created By field to the bottom of the guide creation form right below Description, matching the layout of the Team Reminders form.",
    items: [
      {
        type: "ui",
        icon: "bi-layout-text-window-reverse",
        title: "Repositioned 'Created By' Field",
        desc: "Positioned Created By right below the Description editor and above action buttons, aligning seamlessly with the Team Reminders creation pattern.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2201",
    version: "v2.20.1",
    date: "October 15 2026",
    isLatest: false,
    badge: "FEATURE UPDATE",
    title: "Knowledge Base: Created By Field & Author Tracking",
    summary: "Added a dedicated Created By field to the Add Knowledge Base Guide form, enabling seamless author tracking and cloud synchronization across all devices.",
    items: [
      {
        type: "feature",
        icon: "bi-person-fill-add",
        title: "Knowledge Base 'Created By' Field",
        desc: "Added a Created By field in the guide creation and edit modals pre-filled with the active team member's name.",
        tag: "Knowledge Base"
      },
      {
        type: "ui",
        icon: "bi-person-badge",
        title: "Author Badges in Details & List",
        desc: "Displaying the guide author clearly on knowledge base cards and inside the full guide detail header.",
        tag: "UI Enhancement"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2200",
    version: "v2.20.0",
    date: "October 15 2026",
    isLatest: false,
    badge: "FEATURE UPDATE",
    title: "Team Reminders: Created By Field & Expanded Description Editor",
    summary: "Introduced a Created By identification field for reminders, enlarged the description editor to maximize usable form space, and removed input placeholders for a clean creation workflow.",
    items: [
      {
        type: "feature",
        icon: "bi-person-fill-add",
        title: "New 'Created By' Field",
        desc: "Added a dedicated Created By field pre-filled with the active user's name and synced across all devices and team views.",
        tag: "Team Reminders"
      },
      {
        type: "ui",
        icon: "bi-textarea-resize",
        title: "Expanded Description Editor",
        desc: "Enlarged the rich text description editor to 230px+ and eliminated dead bottom spacing for a spacious composition experience.",
        tag: "UI Enhancement"
      },
      {
        type: "ui",
        icon: "bi-input-cursor",
        title: "Clean Placeholder-Free Inputs",
        desc: "Removed placeholder prompt text from Subject and Description fields for an uncluttered, modern appearance.",
        tag: "Form Design"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v21912",
    version: "v2.19.12",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI REFINEMENT",
    title: "Team Reminders: Streamlined Navigation Arrows in Detail View",
    summary: "Streamlined the prev/next reminder controls to clean chevron buttons for a compact, modern navigation pill.",
    items: [
      {
        type: "ui",
        icon: "bi-chevron-compact-right",
        title: "Clean Chevron Navigation Buttons",
        desc: "Removed 'Prev' and 'Next' text labels to present clean, icon-only arrow buttons with the counter.",
        tag: "UI Enhancement"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v21911",
    version: "v2.19.11",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI FIX",
    title: "Team Reminders: Restored Hover Popovers with Zero Clipping",
    summary: "Cleanly resolved the hover popover display by enabling overflow visibility on the cards container, ensuring popovers appear reliably on hover without clipping.",
    items: [
      {
        type: "fix",
        icon: "bi-eye",
        title: "Reliable Popover Display",
        desc: "Restored in-place hover popovers with zero clipping by removing container overflow restrictions, ensuring instant, stable display on mouseover.",
        tag: "UI Fix"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v21910",
    version: "v2.19.10",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI FIX",
    title: "Team Reminders: Portal Popover Prevents Clipping",
    summary: "Rendered the Like acknowledgment popover through a React Portal directly into the document root, guaranteeing it is never clipped by scroll containers.",
    items: [
      {
        type: "fix",
        icon: "bi-layers-half",
        title: "Unclipped Portal Popover",
        desc: "Mounted popover to document.body with fixed positioning so it floats seamlessly over the card list without being cut off by overflow-y boundaries.",
        tag: "UI Fix"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2199",
    version: "v2.19.9",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI OPTIMIZATION",
    title: "Team Reminders: Height Expansion & Hover Stabilization",
    summary: "Adjusted Team Reminders modal to a taller, spacious vertical proportion and eliminated the hover collision glitch on the top reminder cards.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-angle-expand",
        title: "Taller Modal & Generous Card Spacing",
        desc: "Added min-height: 700px and expanded card list to 620px with 14px padding so reminders fill the wide modal with balanced proportions.",
        tag: "UI Enhancement"
      },
      {
        type: "fix",
        icon: "bi-shield-check",
        title: "Hover Glitch & Popover Overlap Fix",
        desc: "Stabilized card hover stacking, restricted downward drop to top card only, and added mutual popover dismissal to eliminate flicker.",
        tag: "Bug Fix"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2198",
    version: "v2.19.8",
    date: "October 15 2026",
    isLatest: false,
    badge: "MODAL EXPANSION",
    title: "Spacious Team Reminders Modal (1340px)",
    summary: "Significantly broadened the Team Reminders modal width to 1340px with multi-layer CSS enforcement, ensuring even the longest reminder subjects never wrap.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-fullscreen",
        title: "1340px Spacious Modal",
        desc: "Enforced 1340px width across all stylesheets, inline attributes, and internal style elements to provide extensive horizontal room for notices and actions.",
        tag: "UI Enhancement"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2197",
    version: "v2.19.7",
    date: "October 15 2026",
    isLatest: false,
    badge: "MODAL EXPANSION",
    title: "Ultra-Wide Team Reminders Modal (1240px)",
    summary: "Overrode CSS constraints and expanded Team Reminders modal to 1240px width, providing generous room for long subjects on high-resolution screens.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-fullscreen",
        title: "1240px Ultra-Wide Modal",
        desc: "Expanded modal width to 1240px and updated CSS specificity so long reminder subjects never feel cramped.",
        tag: "UI Enhancement"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2196",
    version: "v2.19.6",
    date: "October 15 2026",
    isLatest: false,
    badge: "UI EXPANSION",
    title: "Spacious Team Reminders Modal",
    summary: "Expanded the Team Reminders modal width to 1140px and increased vertical height to provide generous space for long subject lines and detailed notices.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-angle-expand",
        title: "Wider Modal Layout",
        desc: "Increased modal width to 1140px and expanded card list height to 540px so long reminder subjects have ample horizontal breathing room.",
        tag: "UI Enhancement"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2195",
    version: "v2.19.5",
    date: "October 15 2026",
    isLatest: false,
    badge: "TEST DATA FILTER",
    title: "Test Like Filtering & Automatic Cleanup",
    summary: "Added automatic filtering across local and cloud storage to strip out test entries (e.g. 'aa', 'test') so only authentic team members appear in reminder likes.",
    items: [
      {
        type: "improvement",
        icon: "bi-funnel-fill",
        title: "Test Like Sanitization",
        desc: "Automatically purges and prevents test names from being displayed, saved locally, or transmitted to Supabase.",
        tag: "Data Quality"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2194",
    version: "v2.19.4",
    date: "October 15 2026",
    isLatest: false,
    badge: "DATABASE AUTHORITATIVE SYNC",
    title: "Database Sync Deletion Persistence",
    summary: "Configured Supabase database as the authoritative source of truth for acknowledgments so removed or test likes remain permanently deleted across all connected browsers.",
    items: [
      {
        type: "improvement",
        icon: "bi-database-fill-check",
        title: "Authoritative Cloud Sync",
        desc: "Ensured database deletions propagate to all clients without obsolete local storage entries resurrecting deleted likes.",
        tag: "Sync"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2193",
    version: "v2.19.3",
    date: "October 15 2026",
    isLatest: false,
    badge: "POSTGREST QUERY FIX",
    title: "Database Retrieval Fix & Instant Likes Loading",
    summary: "Fixed PostgREST query filter syntax error on Supabase GET requests, ensuring all existing team likes load and display immediately across all browsers and Incognito windows.",
    items: [
      {
        type: "fix",
        icon: "bi-check2-all",
        title: "PostgREST Filter Syntax Fix",
        desc: "Removed incompatible query parameter that caused Supabase PostgREST to return HTTP 400 Bad Request on GET requests, restoring full retrieval of saved likes.",
        tag: "Database"
      },
      {
        type: "improvement",
        icon: "bi-arrow-repeat",
        title: "Immediate Modal Load Retrieval",
        desc: "Added automated acknowledgment sync when opening the Team Reminders modal and during manual refresh so existing likes are always up-to-date.",
        tag: "Sync"
      }
    ]
  },
  {
    id: "rel-2026-10-15-v2192",
    version: "v2.19.2",
    date: "October 15 2026",
    isLatest: false,
    badge: "DATABASE & INCOGNITO FIX",
    title: "Supabase Cloud Database Sync Fix & Incognito Support",
    summary: "Fixed Supabase project URL routing in production environment config so reminder likes sync seamlessly across regular browsers, incognito windows, and all team members.",
    items: [
      {
        type: "fix",
        icon: "bi-database-check",
        title: "Cloud Database Routing Fix",
        desc: "Updated production environment config to use the active Supabase project (orfbmclzaprgiywkkiup.supabase.co), resolving 404 schema errors.",
        tag: "Supabase"
      },
      {
        type: "fix",
        icon: "bi-incognito",
        title: "Incognito & Multi-Device Sync",
        desc: "Incognito mode and newly connected devices now instantly fetch and display all existing team likes directly from the cloud database.",
        tag: "Real-Time"
      },
      {
        type: "improvement",
        icon: "bi-shield-fill-check",
        title: "Stale Cache URL Sanitization",
        desc: "Added automatic sanitization to prevent obsolete database URLs stored in browser cache from interfering with live sync.",
        tag: "Reliability"
      }
    ]
  },
  {
    id: "rel-2026-10-14-v2191",
    version: "v2.19.1",
    date: "October 14 2026",
    isLatest: false,
    badge: "UI & REAL-TIME POLISH",
    title: "Sleek Like Button Design & Popover Fix",
    summary: "Redesigned reminder like button to a sleek horizontal badge, resolved hover popover clipping near container tops, and enabled automatic two-way cloud sync.",
    items: [
      {
        type: "ui",
        icon: "bi-hand-thumbs-up-fill",
        title: "Sleek Horizontal Like Button",
        desc: "Redesigned the reminder like button to a modern, balanced horizontal pill badge that perfectly matches adjacent action buttons.",
        tag: "UI Design"
      },
      {
        type: "fix",
        icon: "bi-arrows-angle-expand",
        title: "Popover Drop-Down Collision Detection",
        desc: "Fixed popover clipping on the first reminder so the list of who liked the reminder is always 100% visible and opens downward.",
        tag: "Bug Fix"
      },
      {
        type: "improvement",
        icon: "bi-cloud-arrow-up-fill",
        title: "Two-Way Local & Cloud Reconciliation",
        desc: "Added automatic sync of existing local acknowledgments to Supabase and native BroadcastChannel cross-tab synchronization.",
        tag: "Real-Time"
      }
    ]
  },
  {
    id: "rel-2026-10-14-v2190",
    version: "v2.19.0",
    date: "October 14 2026",
    isLatest: false,
    badge: "REAL-TIME SYNC",
    title: "Instant Real-Time Likes & Acknowledgments Sync",
    summary: "Integrated live WebSocket broadcasting and sub-second multi-user synchronization for reminder likes across team members.",
    items: [
      {
        type: "feature",
        icon: "bi-lightning-charge-fill",
        title: "Sub-Second Real-Time WebSocket Sync",
        desc: "When any team member likes or unlikes a reminder, all active teammates instantly see the updated like count and name badge in real time.",
        tag: "Real-Time"
      },
      {
        type: "improvement",
        icon: "bi-arrow-repeat",
        title: "Active Multi-User Polling & Cache Protection",
        desc: "Added high-frequency 3-second modal synchronization, visibility change triggers, and cache-busting to guarantee 100% up-to-date acknowledgment lists.",
        tag: "Sync Engine"
      }
    ]
  },
  {
    id: "rel-2026-10-14-v2182",
    version: "v2.18.2",
    date: "October 14 2026",
    isLatest: false,
    badge: "MODAL INPUT TWEAK",
    title: "Clean Name Input: Removed Placeholder",
    summary: "Removed the default placeholder text from the user name input modal for an uncluttered and clean typing experience.",
    items: [
      {
        type: "ui",
        icon: "bi-cursor-text",
        title: "Clean Name Input Field",
        desc: "Removed the placeholder text from the 'Enter Your Name' modal input field.",
        tag: "UI Polish"
      }
    ]
  },
  {
    id: "rel-2026-10-14-v2181",
    version: "v2.18.1",
    date: "October 14 2026",
    isLatest: false,
    badge: "USER PROFILE SYNC",
    title: "Sidebar User Profile Sync: Dynamic Logged-in Name",
    summary: "Connected user name from the prompt modal directly to the sidebar footer. 'Logged in as Support' now dynamically shows the user's saved name with 1-click edit.",
    items: [
      {
        type: "feature",
        icon: "bi-person-check-fill",
        title: "Dynamic Sidebar 'Logged in as' Name",
        desc: "The sidebar footer now displays the team member's saved name instead of static 'Support', updating instantly across all views.",
        tag: "User Profile"
      },
      {
        type: "ui",
        icon: "bi-pencil-square",
        title: "Click-to-Edit Name",
        desc: "Clicking the 'Logged in as' name in the sidebar opens the name modal to quickly update or switch names anytime.",
        tag: "User Profile"
      }
    ]
  },
  {
    id: "rel-2026-10-14-v2180",
    version: "v2.18.0",
    date: "October 14 2026",
    isLatest: false,
    badge: "SUPABASE CLOUD SYNC",
    title: "Team Reminders: Live Cloud Database Integration",
    summary: "Integrated a dedicated Supabase cloud database for real-time team-wide reminder acknowledgment and like synchronization across all workstations.",
    items: [
      {
        type: "feature",
        icon: "bi-cloud-check-fill",
        title: "Real-Time Cloud Synchronization",
        desc: "Connected to Supabase (orfbmclzaprgiywkkiup.supabase.co) to automatically persist and broadcast acknowledgments across team members.",
        tag: "Supabase"
      },
      {
        type: "improvement",
        icon: "bi-shield-check",
        title: "Offline-First Fallback",
        desc: "Retained instant local cache so reminder likes remain fast and accessible even if offline or before database tables are created.",
        tag: "Reliability"
      }
    ]
  },
  {
    id: "rel-2026-10-14-v2172",
    version: "v2.17.2",
    date: "October 14 2026",
    isLatest: false,
    badge: "REMINDER LIKE BUTTON",
    title: "Team Reminders: Repositioned Like Button Inside Reminder View",
    summary: "Removed the like button from the dashboard reminder bar and placed a compact, icon-only Like button inside the reminder modal footer alongside Remove from Slideshow.",
    items: [
      {
        type: "ui",
        icon: "bi-hand-thumbs-up-fill",
        title: "Clean Dashboard Reminder Bar",
        desc: "Removed the like button from the dashboard bar for an uncluttered banner view.",
        tag: "Dashboard"
      },
      {
        type: "feature",
        icon: "bi-check2-circle",
        title: "Repositioned Inside Reminder Footer",
        desc: "Moved the like button to the bottom footer of the reminder detail view on the left side of 'Remove from Slideshow' with scaled compact button dimensions.",
        tag: "Team Reminders"
      }
    ]
  },
  {
    id: "rel-2026-10-14-v2170",
    version: "v2.17.0",
    date: "October 14 2026",
    isLatest: false,
    badge: "REMINDER ACKNOWLEDGMENTS",
    title: "Team Reminders: Like & Acknowledgment Tracking",
    summary: "Added a persistent user name prompt and an interactive Like button for reminders. Users can acknowledge notices with their name and hover to view the clean list of team members who confirmed reading.",
    items: [
      {
        type: "feature",
        icon: "bi-person-check-fill",
        title: "Persistent User Name Prompt",
        desc: "New team members are prompted once to enter their name, permanently stored in their browser for seamless reminder acknowledgments.",
        tag: "Team Reminders"
      },
      {
        type: "feature",
        icon: "bi-hand-thumbs-up-fill",
        title: "Reminder Like & Acknowledgment Button",
        desc: "Each reminder features an interactive Like button with duplicate prevention so team members can acknowledge they've read it.",
        tag: "Team Reminders"
      },
      {
        type: "feature",
        icon: "bi-people-fill",
        title: "Hover-to-View Acknowledged Team Members",
        desc: "Hovering over the Like button reveals a clean list of everyone who has acknowledged the notice with timestamps.",
        tag: "Team Reminders"
      }
    ]
  },
  {
    id: "rel-2026-10-13-v2164",
    version: "v2.16.4",
    date: "October 13 2026",
    isLatest: false,
    badge: "KNOWLEDGE BASE",
    title: "Knowledge Base: Bulletproof Tag Search Input Text & Caret",
    summary: "Ensured tag search inputs in the Guide Creator and Category Filter explicitly render high-contrast dark text and caret in light mode across all browsers and caches.",
    items: [
      {
        type: "bugfix",
        icon: "bi-search",
        title: "Bulletproof Tag Input Text & Caret",
        desc: "Added direct element classes, caret-color, and dynamic theme-bound text fill to prevent any CSS cascade or caching conflicts from hiding typed letters.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-13-v2163",
    version: "v2.16.3",
    date: "October 13 2026",
    isLatest: false,
    badge: "KNOWLEDGE BASE",
    title: "Knowledge Base: Tag Search Text Visibility in Light Mode",
    summary: "Fixed an issue in the Knowledge Base guide creation and filter popovers where searched tag text was not visible in light mode due to dark-mode text fill override.",
    items: [
      {
        type: "bugfix",
        icon: "bi-search",
        title: "Visible Tag Search Text in Light Mode",
        desc: "Ensured tag input text and placeholder colors properly switch to high-contrast dark text in light mode while maintaining crisp readability in dark mode.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-13-v2162",
    version: "v2.16.2",
    date: "October 13 2026",
    isLatest: false,
    badge: "PDF RENDERING",
    title: "Close Account PDF: Pure White Checkbox Fill",
    summary: "Ensured generated PDF checkboxes are rendered with 100% clean white background fill and crisp black borders, eliminating any viewer-induced purple or colored shading.",
    items: [
      {
        type: "bugfix",
        icon: "bi-check-square",
        title: "Pure White Checkbox Interior",
        desc: "Removed AcroForm form-field highlighting and rendered clean vector checkboxes filled with solid white.",
        tag: "PDF Generator"
      }
    ]
  },
  {
    id: "rel-2026-10-10-v2161",
    version: "v2.16.1",
    date: "October 10 2026",
    isLatest: false,
    badge: "UI REVERT & REFINEMENT",
    title: "Close Account PDF: Clean Original Layout Restored",
    summary: "Restored the clean original 3-step form layout without the extra checkboxes panel, maintained natural non-bold checkbox weights, and made checkboxes editable directly on the document preview sheet.",
    items: [
      {
        type: "ui",
        icon: "bi-check2-circle",
        title: "Clean Direct-on-Sheet Checkbox Toggling",
        desc: "Checkboxes are editable by clicking directly on the preview paper with normal original weights and line formatting.",
        tag: "PDF Generator"
      }
    ]
  },
  {
    id: "rel-2026-10-10-v2160",
    version: "v2.16.0",
    date: "October 10 2026",
    isLatest: false,
    badge: "WORKFLOW & PDF",
    title: "Close Account PDF: Editable Checkboxes & Updated Template",
    summary: "Updated the Close Account PDF template with the missing Buypass gas station item, added interactive clickable and fillable PDF checkboxes, and implemented processor auto-defaults (NASHVILLE vs TSYS) with live customization.",
    items: [
      {
        type: "feature",
        icon: "bi-check2-square",
        title: "Interactive & Fillable Checkboxes",
        desc: "All checkboxes can now be toggled directly on the preview sheet or form controls, and are generated as fillable AcroForm PDF checkboxes.",
        tag: "PDF Generator"
      },
      {
        type: "feature",
        icon: "bi-cpu",
        title: "Processor Auto-Defaults with Manual Override",
        desc: "Selecting NASHVILLE or TSYS automatically pre-selects the appropriate workflow checkboxes while allowing full manual customization before saving.",
        tag: "Workflow"
      },
      {
        type: "update",
        icon: "bi-file-earmark-check",
        title: "Template Alignment: Buypass Handling",
        desc: "Added Section 5.5 gas station Buypass ID deactivation requirement to page 2 of the workflow document.",
        tag: "Compliance"
      }
    ]
  },
  {
    id: "rel-2026-10-10-v2152",
    version: "v2.15.2",
    date: "October 10 2026",
    isLatest: false,
    badge: "UI REFINEMENT",
    title: "Knowledge Base Purple Theme Harmonization",
    summary: "Harmonized the empty-state 'Add New Guide' button with the signature purple gradient styling matching the main header New Guide action.",
    items: [
      {
        type: "ui",
        icon: "bi-palette2",
        title: "Purple Button Styling Alignment",
        desc: "Updated the empty state guide creation button from standard blue to the cohesive purple gradient style of the + New Guide button.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-10-v2151",
    version: "v2.15.1",
    date: "October 10 2026",
    isLatest: false,
    badge: "BUGFIX & LINKS",
    title: "Safe External Link Protocol Normalization",
    summary: "Fixed relative link routing by automatically prepending https:// to entered domains (e.g. facebook.com -> https://facebook.com) and ensuring all external links open in a new tab.",
    items: [
      {
        type: "bugfix",
        icon: "bi-box-arrow-up-right",
        title: "Link Protocol & Tab Safety",
        desc: "Prevented relative URL routing in single-page navigation and safely open all guide and reminder links in a fresh browser tab.",
        tag: "Rich Text Editor"
      }
    ]
  },
  {
    id: "rel-2026-10-10-v2150",
    version: "v2.15.0",
    date: "October 10 2026",
    isLatest: false,
    badge: "MAJOR UPDATE",
    title: "YouTube Music Player & Knowledge Base Combined",
    summary: "Integrated the YouTube & Background Music Player with direct artist search and floating mini-player alongside the Knowledge Base troubleshooting guides and rich text editor.",
    items: [
      {
        type: "feature",
        icon: "bi-youtube",
        title: "Persistent YouTube & Music Player",
        desc: "Stream study beats, lofi stations, or search any song/artist with background playback and floating PIP mini-player.",
        tag: "Audio / Video"
      },
      {
        type: "feature",
        icon: "bi-journal-bookmark",
        title: "Knowledge Base Troubleshooting Guides",
        desc: "Complete SOP and troubleshooting guide system with cloud Supabase persistence, tag filtering, created timestamps, and Word-style image resizer.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-10-v2149",
    version: "v2.14.9",
    date: "October 10 2026",
    isLatest: false,
    badge: "UI & METADATA",
    title: "Guide Detail Created Date Display",
    summary: "Added the creation date badge to the guide viewer metadata row, positioned gracefully alongside the category tag pills with clean typography and subtle divider line.",
    items: [
      {
        type: "ui",
        icon: "bi-calendar3",
        title: "Creation Date Badge in Guide Viewer",
        desc: "Integrated a refined creation timestamp directly into the guide header metadata row opposite the tag badges for quick visibility.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-10-v2148",
    version: "v2.14.8",
    date: "October 10 2026",
    isLatest: false,
    badge: "BUGFIX",
    title: "Link Tooltip Auto-Hide on Save Fix",
    summary: "Fixed an issue where the link tooltip input field persisted after clicking Save by ensuring proper hidden state priority and cleanly toggling between editing and viewing modes.",
    items: [
      {
        type: "bugfix",
        icon: "bi-check-circle-fill",
        title: "Link Tooltip Auto-Dismiss",
        desc: "Resolved issue preventing the link tooltip from closing on Save or outside click, and restored separate view and edit modes.",
        tag: "Rich Text Editor"
      }
    ]
  },
  {
    id: "rel-2026-10-10-v2147",
    version: "v2.14.7",
    date: "October 10 2026",
    isLatest: false,
    badge: "UI & EDITOR",
    title: "Modern Glassmorphism Link Tooltip Popover",
    summary: "Replaced Quill's stark white link insertion box with a sleek, dark glassmorphism popover featuring rounded input styling, purple gradient Save button, and soft action badges.",
    items: [
      {
        type: "ui",
        icon: "bi-link-45deg",
        title: "Sleek Link Inserter Tooltip",
        desc: "Overhauled the editor link tooltip with dark translucent backdrop, sleek input focus rings, and premium action buttons matching the platform design system.",
        tag: "Rich Text Editor"
      }
    ]
  },
  {
    id: "rel-2026-10-10-v2146",
    version: "v2.14.6",
    date: "October 10 2026",
    isLatest: false,
    badge: "UI TWEAK",
    title: "Guide Description Header Cleanup",
    summary: "Removed the leading file icon from the Description header in the guide viewer for a minimalist, clean section title.",
    items: [
      {
        type: "ui",
        icon: "bi-file-text",
        title: "Clean Description Header",
        desc: "Removed the icon preceding the Description section header for a clean, distraction-free appearance.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2145",
    version: "v2.14.5",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI & ACTIONS",
    title: "Guide Detail Actions Layout Refinement",
    summary: "Moved Delete Guide button to the top-right header row alongside title navigation, placed Edit Guide directly next to Close Guide in the footer, and removed the copy steps button.",
    items: [
      {
        type: "ui",
        icon: "bi-trash3",
        title: "Delete Button in Title Row",
        desc: "Positioned the guide Delete button on the upper right in line with the guide title and navigation controls.",
        tag: "Knowledge Base"
      },
      {
        type: "ui",
        icon: "bi-pencil-square",
        title: "Edit Guide in Modal Footer",
        desc: "Repositioned Edit Guide to the bottom-right footer directly on the left side of Close Guide.",
        tag: "Knowledge Base"
      },
      {
        type: "ui",
        icon: "bi-layout-text-window",
        title: "Cleaner Modal Layout",
        desc: "Removed the intermediate copy steps toolbar for a more streamlined guide viewing experience.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2144",
    version: "v2.14.4",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI & FIXES",
    title: "Description Header & Image Visibility Fix",
    summary: "Added a clean Description header to the guide viewer, fixed image clipping by removing overflow constraints and setting dynamic height, and fixed double bullets.",
    items: [
      {
        type: "ui",
        icon: "bi-file-text",
        title: "Added Description Header",
        desc: "Added a dedicated Description section header above the guide content in the viewer modal.",
        tag: "Knowledge Base"
      },
      {
        type: "bugfix",
        icon: "bi-image",
        title: "Full Image Height Visibility",
        desc: "Removed clipping constraints on the guide canvas so images display fully at their complete height without getting cut off.",
        tag: "Knowledge Base"
      },
      {
        type: "bugfix",
        icon: "bi-list-ul",
        title: "Single Clean Bullet Points",
        desc: "Eliminated duplicate bullet point markers on bulleted lists in guide views.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2143",
    version: "v2.14.3",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI POLISH",
    title: "Clean Guide Detail Layout & Tag Positioning",
    summary: "Moved tags directly under the guide title, removed navigation counter and bottom tip, and simplified the procedure body for an expansive, clean reading experience.",
    items: [
      {
        type: "ui",
        icon: "bi-tags",
        title: "Tags Placed Under Title",
        desc: "Category tag badges now display directly under the guide title instead of the top navigation bar.",
        tag: "Knowledge Base"
      },
      {
        type: "ui",
        icon: "bi-layout-text-window",
        title: "Streamlined Reading Canvas",
        desc: "Removed the 'Guide 1 of 1' counter, redundant inner headings, and the bottom tip text so you can see the entire guide clearly.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2142",
    version: "v2.14.2",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI & FORMATTING",
    title: "Enlarged Guide Viewer Modal & Bullet List Rendering Fix",
    summary: "Expanded the guide viewer modal to match the spacious 1100px creator modal size, and fixed Quill bullet list rendering so bullet points display properly instead of numbers.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-angle-expand",
        title: "Matched 1100px Modal Size",
        desc: "The guide viewer modal is now wide and spacious (1100px max width and 440px+ content body) matching the creator modal.",
        tag: "Knowledge Base"
      },
      {
        type: "bugfix",
        icon: "bi-list-ul",
        title: "Correct Bullet Point Display",
        desc: "Fixed Quill bullet list HTML rendering so bullet points display as true bullet discs rather than numbers.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2141",
    version: "v2.14.1",
    date: "October 9 2026",
    isLatest: false,
    badge: "CLEAN UI",
    title: "Silent Background Cloud Sync for Knowledge Base",
    summary: "Removed all setup modals and database UI elements; cloud persistence to Supabase now operates cleanly and silently in the background.",
    items: [
      {
        type: "ui",
        icon: "bi-shield-check",
        title: "Hardcoded Silent Cloud Sync",
        desc: "Database integration runs automatically in the background without exposing database modals or setup buttons.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2140",
    version: "v2.14.0",
    date: "October 9 2026",
    isLatest: false,
    badge: "DATABASE INTEGRATION",
    title: "Knowledge Base Supabase Cloud Integration & Clean Library",
    summary: "Connected Knowledge Base to a dedicated Supabase PostgreSQL cloud database for multi-user sync across team members, and removed all mock example guides.",
    items: [
      {
        type: "feature",
        icon: "bi-cloud-check-fill",
        title: "Dedicated Supabase Cloud Sync",
        desc: "Troubleshooting guides automatically persist to the new Supabase cloud database instance with real-time updates and offline local caching.",
        tag: "Knowledge Base"
      },
      {
        type: "feature",
        icon: "bi-database",
        title: "Database Modal & SQL Setup",
        desc: "One-click connection testing and SQL table generator directly inside the Knowledge Base interface.",
        tag: "Knowledge Base"
      },
      {
        type: "ui",
        icon: "bi-trash3",
        title: "Clean Knowledge Base Library",
        desc: "Removed all mock/example entries so the team can build custom guides from a pristine slate.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2133",
    version: "v2.13.3",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI CLEANUP",
    title: "Removed Tag Input Placeholder",
    summary: "Cleaned up the Guide Creator tag field by removing the placeholder text and examples for a minimal, streamlined interface.",
    items: [
      {
        type: "ui",
        icon: "bi-tags",
        title: "Clean Tag Input Field",
        desc: "Removed the 'Click to select tags (e.g., Clover, FD150, PAX...)' placeholder in the guide editor modal.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2132",
    version: "v2.13.2",
    date: "October 9 2026",
    isLatest: false,
    badge: "IMAGE CONTROLS",
    title: "Always Behind Text & Horizontal Drag Resizing",
    summary: "Made Behind Text the default mode for all images, added horizontal-only drag resizing on side handles, removed floating toolbars, and enabled keyboard Delete/Backspace removal.",
    items: [
      {
        type: "feature",
        icon: "bi-arrows-expand-vertical",
        title: "Independent Horizontal Image Resizing",
        desc: "Drag the left and right edge handles to stretch or compress images horizontally without affecting height.",
        tag: "Knowledge Base"
      },
      {
        type: "ui",
        icon: "bi-layers-half",
        title: "Always Behind Text by Default",
        desc: "Images are automatically placed behind text and can be moved freely across the canvas without any toolbar buttons.",
        tag: "Knowledge Base"
      },
      {
        type: "feature",
        icon: "bi-backspace",
        title: "Keyboard Delete & Erase",
        desc: "Select an image and tap Delete or Backspace on your keyboard to instantly remove it.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2131",
    version: "v2.13.1",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI POLISH",
    title: "Streamlined Behind Text Image Controls",
    summary: "Simplified the image toolbar to focus solely on 8-point mouse drag resizing and Behind Text free positioning without unnecessary button clutter.",
    items: [
      {
        type: "ui",
        icon: "bi-layers-half",
        title: "Clean Behind Text Toggle",
        desc: "Streamlined the image controls to a single Behind Text toggle and 8-point edge/corner drag handles for pure Word-style simplicity.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2130",
    version: "v2.13.0",
    date: "October 9 2026",
    isLatest: false,
    badge: "MAJOR FEATURE",
    title: "Word/Docs Style 8-Point Image Resizing & Behind Text Wrapping",
    summary: "Added 8-directional drag-to-resize handles on images and MS Word-style 'Behind Text' free positioning, allowing images to move freely anywhere behind your text procedures.",
    items: [
      {
        type: "feature",
        icon: "bi-arrows-angle-expand",
        title: "8-Directional Edge & Corner Drag Handles",
        desc: "Click any image to drag any of the 8 handles (4 corners + 4 edge midpoints) to resize with your mouse just like Microsoft Word and Google Docs.",
        tag: "Knowledge Base"
      },
      {
        type: "feature",
        icon: "bi-layers-half",
        title: "Behind Text Wrapping & Free Move",
        desc: "Choose 'Behind Text' wrapping to drag and position terminal screenshots freely anywhere on the page behind the text without breaking paragraph layout.",
        tag: "Knowledge Base"
      },
      {
        type: "feature",
        icon: "bi-text-wrap",
        title: "Inline & Text Wrap Modes",
        desc: "Switch between Inline, Text Wrap, and Behind Text wrapping with one-click toolbar presets.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2122",
    version: "v2.12.2",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI ENHANCEMENT",
    title: "Expansive Guide Description Canvas",
    summary: "Significantly expanded the guide description text box height (440px+) and modal canvas width (1100px) for a rich, spacious writing and image layout view.",
    items: [
      {
        type: "ui",
        icon: "bi-textarea-resize",
        title: "Large Description Field (440px+)",
        desc: "Expanded the Description editor canvas to 440px+ min-height and 58vh max-height, giving you a huge, unobstructed view for writing detailed procedures and reviewing terminal screenshots.",
        tag: "Knowledge Base"
      },
      {
        type: "ui",
        icon: "bi-window-fullscreen",
        title: "1100px Ultra-Wide Guide Creator Modal",
        desc: "Widen the modal container to 1100px so full-resolution terminal guides and images fit seamlessly without feeling cramped.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2121",
    version: "v2.12.1",
    date: "October 9 2026",
    isLatest: false,
    badge: "FEATURE & POLISH",
    title: "Interactive Image Resizer & Enlarged Guide Editor",
    summary: "Fixed duplicate image pasting, introduced an interactive image resizer with size presets, alignment tools, drag handles, and significantly enlarged the guide creation modal.",
    items: [
      {
        type: "feature",
        icon: "bi-aspect-ratio",
        title: "Interactive Image Resizer & Alignment",
        desc: "Click any pasted screenshot in the editor to resize with 25%, 50%, 75%, 100% presets, alignment controls, or direct corner drag handles.",
        tag: "Knowledge Base"
      },
      {
        type: "fix",
        icon: "bi-check2-circle",
        title: "Single Paste Image De-duplication",
        desc: "Intercepted paste events in capture phase to guarantee exactly one compressed image is inserted per Ctrl+V action.",
        tag: "Knowledge Base"
      },
      {
        type: "ui",
        icon: "bi-arrows-angle-expand",
        title: "Enlarged Guide Creator Modal",
        desc: "Expanded the guide editor modal width to 980px and increased the editor height for a comfortable, spacious authoring experience.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v2120",
    version: "v2.12.0",
    date: "October 9 2026",
    isLatest: false,
    badge: "MAJOR FEATURE",
    title: "Direct Image Pasting & Fresh Knowledge Base Library",
    summary: "Enabled instant Ctrl+V screenshot pasting directly inside the Knowledge Base rich text box, and removed mock examples for a clean start.",
    items: [
      {
        type: "feature",
        icon: "bi-images",
        title: "Inline Ctrl+V Image Pasting & Uploads",
        desc: "Paste screenshots directly from your clipboard (Ctrl + V) or drag & drop images straight into the troubleshooting steps box with auto-compression.",
        tag: "Knowledge Base"
      },
      {
        type: "feature",
        icon: "bi-zoom-in",
        title: "Full-Screen Screenshot Lightbox",
        desc: "Click any terminal image or diagram inside a guide to zoom in full-screen during support calls.",
        tag: "Knowledge Base"
      },
      {
        type: "ui",
        icon: "bi-stars",
        title: "Clean Knowledge Base Starting Slate",
        desc: "Removed default mock example guides so your team can build a custom, real-world troubleshooting library.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21125",
    version: "v2.11.25",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI CLEANUP",
    title: "Simplified Knowledge Base Header",
    summary: "Removed subtitle description text from the Knowledge Base header banner for a cleaner, distraction-free view.",
    items: [
      {
        type: "ui",
        icon: "bi-layout-text-window-reverse",
        title: "Clean Header Banner",
        desc: "Removed the subtitle paragraph from the Knowledge Base header to maximize vertical space and deliver a more concise interface.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21124",
    version: "v2.11.24",
    date: "October 9 2026",
    isLatest: false,
    badge: "FEATURE",
    title: "Universal Tag Deletion with Confirmation",
    summary: "Enabled tag deletion across all tags in the Knowledge Base with persistent storage and confirmation dialogs.",
    items: [
      {
        type: "feature",
        icon: "bi-trash3-fill",
        title: "Delete Any Tag with Safety Modal",
        desc: "All tags in the filter dropdown can now be deleted with a confirmation prompt, updating guide tags and filter lists in real-time.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21123",
    version: "v2.11.23",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI SAFETY",
    title: "Tag Deletion with Confirmation Dialog",
    summary: "Reinstated the custom tag delete button accompanied by a dedicated confirmation modal to prevent accidental deletions.",
    items: [
      {
        type: "ui",
        icon: "bi-trash3-fill",
        title: "Delete Tag Confirmation Modal",
        desc: "Clicking the trash icon on custom tags now opens a frosted confirmation dialog to safely verify deletion before removing the tag.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21122",
    version: "v2.11.22",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI POLISH",
    title: "Streamlined Custom Tags in Filter Menu",
    summary: "Removed the delete button next to newly created tags for a unified, clean tag list appearance.",
    items: [
      {
        type: "ui",
        icon: "bi-tag-fill",
        title: "Clean Custom Tag Rows",
        desc: "Removed the trash delete icon from custom tag entries in the filter dropdown to maintain a clean and uniform list layout.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21121",
    version: "v2.11.21",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI REFINEMENT",
    title: "Relocated Add Tag Button to Filter Menu Footer",
    summary: "Moved the custom tag addition button from the header to replace the footer action button for a decluttered, focused dropdown experience.",
    items: [
      {
        type: "ui",
        icon: "bi-plus-circle-fill",
        title: "Add Tag Button in Footer",
        desc: "Replaced the redundant footer Done button with the Add Tag action and inline creation box, keeping the dropdown header clean and balanced.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21120",
    version: "v2.11.20",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI POLISH",
    title: "Clean Unified Tag Search Bar",
    summary: "Removed dummy placeholder text and nested focus outline rings from the tag filter search box for an ultra-clean, seamless search experience.",
    items: [
      {
        type: "ui",
        icon: "bi-search",
        title: "Clean Tag Search Bar",
        desc: "Eliminated double-border focus artifacts and removed placeholder text so the tag search input feels unified and minimal.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21119",
    version: "v2.11.19",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI POLISH",
    title: "Minimalist Inline Tag Adder in Filter Menu",
    summary: "Refined the inline tag addition box by removing placeholder text, icon clutter, and the redundant X button for an ultra-clean, streamlined look.",
    items: [
      {
        type: "ui",
        icon: "bi-check2-circle",
        title: "Clean Tag Adder Box",
        desc: "Removed leading icon and dummy placeholder text, and consolidated cancel controls using the header Cancel toggle.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21118",
    version: "v2.11.18",
    date: "October 9 2026",
    isLatest: false,
    badge: "NEW FEATURE",
    title: "Compact Tag Filter Button & Add Custom Tags",
    summary: "Streamlined the Tag filter button to a minimal icon + 'Tag' label, and added an inline '+ Add' function to create and persist custom tags on the fly.",
    items: [
      {
        type: "feature",
        icon: "bi-plus-circle",
        title: "Create Custom Tags in Filter Dropdown",
        desc: "Added an inline '+ Add' button and form inside the Filter by Tags menu to create new custom tags that persist in local storage and instantly appear in both the filter and Guide Editor.",
        tag: "Knowledge Base"
      },
      {
        type: "ui",
        icon: "bi-funnel",
        title: "Minimalist Tag Filter Button",
        desc: "Shortened the filter button text to a clean icon and 'Tag' label for a sleek, compact toolbar layout.",
        tag: "UI Polish"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21117",
    version: "v2.11.17",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI ENHANCEMENT",
    title: "Guide Editor Backdrop Lock & Clean Blank Inputs",
    summary: "Removed dummy example placeholders in the Guide Editor for a clean typing surface, and locked the modal background overlay so accidental clicks outside will not close the form.",
    items: [
      {
        type: "feature",
        icon: "bi-shield-check",
        title: "Backdrop Click Lock & Clean Inputs",
        desc: "Prevented accidental loss of guide work by disabling closing when clicking outside the editor modal, and removed distracting title and description placeholders.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21116",
    version: "v2.11.16",
    date: "October 9 2026",
    isLatest: false,
    badge: "UI FIX",
    title: "High-Contrast Input Text in Guide Editor",
    summary: "Fixed text contrast when creating or editing Knowledge Base guides: typed letters and descriptions now display crystal-clear, bright text across dark and light modes.",
    items: [
      {
        type: "bugfix",
        icon: "bi-pencil-square",
        title: "Crystal-Clear Input & Description Text",
        desc: "Overrode Bootstrap dark text styling on guide editor inputs and Quill rich text editor so entered titles, tags, and instructions are sharp, high-contrast, and completely readable.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21115",
    version: "v2.11.15",
    date: "October 6 2026",
    isLatest: false,
    badge: "UI POLISH",
    title: "Refined Active Tags Filter Row",
    summary: "Renamed the active filter bar prefix to TAGS and removed the tag icon inside the active filter chips for a cleaner look.",
    items: [
      {
        type: "feature",
        icon: "bi-tag",
        title: "Clean TAGS Label & Minimalist Filter Chips",
        desc: "Updated the active filters prefix to TAGS: and streamlined the tag chips without leading icons.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21114",
    version: "v2.11.14",
    date: "October 6 2026",
    isLatest: false,
    badge: "UI ENHANCEMENT",
    title: "Single-Column Tag Picker in Guide Editor",
    summary: "Refined the modal tag dropdown options list into a clean, intuitive single-column layout with high-contrast checkboxes and check badges.",
    items: [
      {
        type: "feature",
        icon: "bi-list-check",
        title: "Clean 1-Column Tag Picker",
        desc: "Changed the tag picker options grid from two columns to a single neat vertical list for better readability and easier selection.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21113",
    version: "v2.11.13",
    date: "October 6 2026",
    isLatest: false,
    badge: "UI ENHANCEMENT",
    title: "Sleek Multi-Select Tag Picker in Guide Editor",
    summary: "Replaced the cluttered 12-button pill cluster in the guide creator modal with a modern, interactive tag input box and searchable tag popover.",
    items: [
      {
        type: "feature",
        icon: "bi-tags-fill",
        title: "Modern Tag Input & Dropdown Picker",
        desc: "Selected tags now render as sleek badges with one-click remove buttons inside a dedicated tag field, backed by a searchable popover.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21112",
    version: "v2.11.12",
    date: "October 6 2026",
    isLatest: false,
    badge: "BUG FIX",
    title: "Knowledge Base Filter Hook Resolution",
    summary: "Fixed an undefined hook dependency in KnowledgeBasePage to restore reliable full page rendering.",
    items: [
      {
        type: "fix",
        icon: "bi-check2-circle",
        title: "Hook Dependency Resolved",
        desc: "Updated useMemo dependency array to track selectedTags correctly and prevent runtime render halts.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21111",
    version: "v2.11.11",
    date: "October 6 2026",
    isLatest: false,
    badge: "UI ENHANCEMENT",
    title: "Multi-Tag Knowledge Base Filtering & Refined UI",
    summary: "Enabled multi-tag selection with checkmarks in the filter dropdown, removed the Reset Defaults button, and updated the active filter badge label to FILTER.",
    items: [
      {
        type: "feature",
        icon: "bi-tags-fill",
        title: "Multi-Tag Filter Selection",
        desc: "Users can now select multiple tags simultaneously to filter guides, toggle individual tags, and view individual active filter badges.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21110",
    version: "v2.11.10",
    date: "October 6 2026",
    isLatest: false,
    badge: "UI ENHANCEMENT",
    title: "Clean Knowledge Base Tag Filter Dropdown",
    summary: "Replaced cluttered multi-line tag filter chips with a compact filter dropdown menu featuring search, active filter indicators, and zero wrapping clutter.",
    items: [
      {
        type: "feature",
        icon: "bi-funnel-fill",
        title: "Clean Tag Filter Dropdown",
        desc: "Streamlined the Knowledge Base search bar by replacing messy wrapping tag pills with an inline filter dropdown menu and active tag indicator.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21109",
    version: "v2.11.9",
    date: "October 6 2026",
    isLatest: false,
    badge: "LOCAL CLEANUP",
    title: "Added P98, Valor, Account Maintenance & General Tags",
    summary: "Expanded Knowledge Base tags to include P98, Valor, Account Maintenance, and General across the multi-select guide creator and category filters.",
    items: [
      {
        type: "feature",
        icon: "bi-tags-fill",
        title: "Expanded Knowledge Base Tags",
        desc: "Added P98, Valor, Account Maintenance, and General to the interactive tag selector and filter chips.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21108",
    version: "v2.11.8",
    date: "October 6 2026",
    isLatest: false,
    badge: "LOCAL CLEANUP",
    title: "Rich Text Formatting Toolbar for Knowledge Base",
    summary: "Integrated a rich text editor toolbar into the Knowledge Base guide creator, allowing headers, bold, italics, underline, strikethrough, text/highlight colors, ordered/bullet lists, and links.",
    items: [
      {
        type: "feature",
        icon: "bi-type-bold",
        title: "Full Rich Text Toolbar",
        desc: "Added Quill rich text toolbar with Normal heading picker, B, I, U, S, color, highlight, lists, and links for guide descriptions.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21107",
    version: "v2.11.7",
    date: "October 6 2026",
    isLatest: false,
    badge: "LOCAL CLEANUP",
    title: "Multi-Tag Selection & Compact Guide Creator",
    summary: "Refined the Knowledge Base guide creator with multi-select tag pills for filters, renamed Title and Description labels, removed template buttons, and compacted action buttons.",
    items: [
      {
        type: "ui",
        icon: "bi-tags",
        title: "Multi-Select Filter Tags",
        desc: "Replaced the single category input with interactive tag pills allowing 1 or more tags per guide.",
        tag: "Knowledge Base"
      },
      {
        type: "ui",
        icon: "bi-pencil-square",
        title: "Simplified Form & Compact Actions",
        desc: "Renamed labels to 'Title' and 'Description', removed template insertion helper, and streamlined Cancel and Create Guide buttons.",
        tag: "Knowledge Base UI"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21106",
    version: "v2.11.6",
    date: "October 6 2026",
    isLatest: false,
    badge: "LOCAL CLEANUP",
    title: "Standard Terminal & Processor Categories",
    summary: "Updated the Knowledge Base category filter pills to the standard processor and terminal categories: Clover, Dejavoo, FD150, PAX, Nexgo, Buypass, TSYS, and Nashville.",
    items: [
      {
        type: "ui",
        icon: "bi-tags",
        title: "Standard Category Filter Pills",
        desc: "Aligned category pills and guide types to: Clover, Dejavoo, FD150, PAX, Nexgo, Buypass, TSYS, and Nashville.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21105",
    version: "v2.11.5",
    date: "October 6 2026",
    isLatest: false,
    badge: "LOCAL CLEANUP",
    title: "Content-Driven Search & Removed Keyword Fields",
    summary: "Removed the separate keywords input field. The Knowledge Base search now automatically searches the full content of troubleshooting steps and titles for any matched word (e.g. searching 'EBT' returns all steps mentioning EBT).",
    items: [
      {
        type: "feature",
        icon: "bi-search",
        title: "Full-Content Step Search",
        desc: "Search directly scans the title and complete text of all troubleshooting steps without requiring separate keyword fields.",
        tag: "Knowledge Base Search"
      },
      {
        type: "ui",
        icon: "bi-trash",
        title: "Removed Keywords Field",
        desc: "Simplified the Add/Edit guide form and reading modal by removing redundant keyword tag inputs.",
        tag: "Knowledge Base UI"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21104",
    version: "v2.11.4",
    date: "October 6 2026",
    isLatest: false,
    badge: "LOCAL CLEANUP",
    title: "Knowledge Base Full Page Height (Removed 480px Scroll Constraint)",
    summary: "Removed the modal 480px max-height constraint from the Knowledge Base guides list so all items expand naturally and seamlessly across the page without premature scrollbars or bottom dead space.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-expand",
        title: "Full-Height Guides List",
        desc: "Removed the 480px max-height limitation on the Knowledge Base cards list, allowing all troubleshooting guides to fill the page naturally.",
        tag: "Knowledge Base UI"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21103",
    version: "v2.11.3",
    date: "October 6 2026",
    isLatest: false,
    badge: "LOCAL CLEANUP",
    title: "Compact Knowledge Base Header Layout",
    summary: "Moved the Knowledge Base description to the right side to save vertical space, renamed pill to 'Troubleshooting Steps', and streamlined header height.",
    items: [
      {
        type: "ui",
        icon: "bi-layout-split",
        title: "Side-by-Side Compact Header",
        desc: "Relocated description text to the right side, reduced header height by half, and updated badge label to 'Troubleshooting Steps'.",
        tag: "Knowledge Base UI"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21102",
    version: "v2.11.2",
    date: "October 6 2026",
    isLatest: false,
    badge: "LOCAL CLEANUP",
    title: "Compact Knowledge Base Search & Header",
    summary: "Refined Knowledge Base header controls: made 'Back to Dashboard' and 'New Guide' compact with Back on the left and New Guide on the right, streamlined the search bar, and removed the redundant A-Z count badge.",
    items: [
      {
        type: "ui",
        icon: "bi-search",
        title: "Compact Search Bar & Swapped Action Buttons",
        desc: "Made the search bar sleek and proportional, placed Back to Dashboard on the left and New Guide on the right in compact size, and removed the count badge.",
        tag: "Knowledge Base UI"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21101",
    version: "v2.11.1",
    date: "October 6 2026",
    isLatest: false,
    badge: "LOCAL CLEANUP",
    title: "Knowledge Base Clean Subject-Only Layout",
    summary: "Refined the Knowledge Base list format so that each troubleshooting guide displays only its subject title in a clean, scannable card layout matching the reminders list.",
    items: [
      {
        type: "ui",
        icon: "bi-card-text",
        title: "Clean Subject-Only Guides List",
        desc: "Simplified the Knowledge Base guide cards to display only the subject title and timestamp, keeping the browsing list ultra-clean and easy to scan.",
        tag: "Knowledge Base"
      }
    ]
  },
  {
    id: "rel-2026-10-06-v21100",
    version: "v2.11.0",
    date: "October 6 2026",
    isLatest: false,
    badge: "MAJOR FEATURE",
    title: "Knowledge Base Tab & Troubleshooting Guides",
    summary: "Added a dedicated Knowledge Base tab in the left panel to store, organize, and search troubleshooting guides and terminal procedures with alphabetical (A–Z) sorting, keyword search, guide creation, and complete step-by-step reading view.",
    items: [
      {
        type: "feature",
        icon: "bi-journal-bookmark",
        title: "Knowledge Base Tab",
        desc: "New primary navigation tab in the left panel to store SOPs, error code resolutions, and troubleshooting procedures.",
        tag: "Knowledge Base"
      },
      {
        type: "feature",
        icon: "bi-search",
        title: "Smart Keyword Search & A–Z Sorting",
        desc: "Search guides across titles, error codes, and keywords (e.g. searching 'EBT', 'Settlement', or 'FD150'). All guides stay organized alphabetically from A to Z.",
        tag: "Search & Navigation"
      },
      {
        type: "feature",
        icon: "bi-plus-circle",
        title: "Add & Edit Troubleshooting Guides",
        desc: "Create and update guides with custom titles, categories, keyword tags, and formatted troubleshooting steps with auto-placement in alphabetical order.",
        tag: "Guide Management"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21110",
    version: "v2.11.1",
    date: "October 9 2026",
    isLatest: false,
    badge: "SEARCH UPDATE",
    title: "Direct Song & Artist Search for Music",
    summary: "Search any song, artist, or music track directly without needing to copy-paste YouTube links. Results show thumbnails, duration, channel, and 1-click play.",
    items: [
      {
        type: "feature",
        icon: "bi-search",
        title: "Direct Song & Artist Search",
        desc: "Type any song title, band, or artist (e.g. Taylor Swift, Coldplay, Lofi Girl) to instantly browse and stream YouTube tracks without copying links.",
        tag: "Music Search"
      },
      {
        type: "ui",
        icon: "bi-tags-fill",
        title: "Quick-Search Genre Pills",
        desc: "Added 1-click genre and artist discovery pills under the search bar for fast focus tunes during ticketing shifts.",
        tag: "User Experience"
      }
    ]
  },
  {
    id: "rel-2026-10-09-v21100",
    version: "v2.11.0",
    date: "October 9 2026",
    isLatest: false,
    badge: "PREVIOUS RELEASE",
    title: "YouTube & Background Music Player",
    summary: "Added a dedicated YouTube player tab with seamless background playback and a floating mini-player (PIP) that continues playing while working on tickets and switching tabs.",
    items: [
      {
        type: "feature",
        icon: "bi-youtube",
        title: "Persistent YouTube & Music Player",
        desc: "Play study beats, podcasts, or music without interruption. Playback automatically transitions into a floating mini-player or minimized audio pill when navigating to Dashboard, Shift Report, Tools, or Announcements.",
        tag: "Audio / Video"
      },
      {
        type: "feature",
        icon: "bi-music-note-beamed",
        title: "Curated Work Stations & Custom Favorites",
        desc: "Quick 1-click presets for Lofi Girl, Chillhop, Synthwave, Deep Focus, Coffee Shop Jazz, and Piano, plus custom URL pasting and saved shift favorites.",
        tag: "Productivity"
      },
      {
        type: "ui",
        icon: "bi-layout-sidebar-inset",
        title: "Sidebar Integration with Live Equalizer",
        desc: "New YouTube sidebar navigation tab with animated soundwave equalizer indicator when audio is playing in the background.",
        tag: "Sidebar Navigation"
      }
    ]
  },
  {
    id: "rel-2026-10-04-v21024",
    version: "v2.10.24",
    date: "October 4 2026",
    isLatest: false,
    badge: "PREVIOUS RELEASE",
    title: "Dashboard Tabs Streamlined",
    summary: "Removed the Shift Report and Tools tab buttons from the dashboard top tabs bar, keeping the layout focused on New Ticket.",
    items: [
      {
        type: "ui",
        icon: "bi-layout-text-window-reverse",
        title: "Streamlined Dashboard Tabs",
        desc: "Removed the 'SHIFT REPORT' and 'TOOLS' buttons from the dashboard header tabs, keeping navigation clean while keeping sidebar access intact.",
        tag: "Dashboard UI"
      }
    ]
  },
  {
    id: "rel-2026-10-04-v21023",
    version: "v2.10.23",
    date: "October 4 2026",
    isLatest: false,
    badge: "LOCAL CLEANUP",
    title: "Clean Date Formatting (No Comma Next to Month/Day)",
    summary: "Removed the comma after the day number across the website (e.g., 'Oct 3 2026, 5:54 AM') for a clean, consistent format.",
    items: [
      {
        type: "ui",
        icon: "bi-calendar-event",
        title: "Clean Date Formatting",
        desc: "Removed the comma immediately following the day number across reminder timestamps, headers, shift reports, and announcements.",
        tag: "UI & Typography"
      }
    ]
  },
  {
    id: "rel-2026-10-04-v21022",
    version: "v2.10.22",
    date: "October 4 2026",
    isLatest: false,
    badge: "LOCAL CLEANUP",
    title: "Clean Reminders List Header (No Pin Icon)",
    summary: "Removed the pushpin icons from the reminders list cards for a cleaner, modern typography layout.",
    items: [
      {
        type: "ui",
        icon: "bi-card-text",
        title: "Clean Reminder Cards",
        desc: "Removed the redundant pushpin icons beside reminder titles in the All Reminders list.",
        tag: "Team Reminders"
      }
    ]
  },
  {
    id: "rel-2026-10-04-v21021",
    version: "v2.10.21",
    date: "October 4 2026",
    isLatest: false,
    badge: "RECENT TWEAK",
    title: "Reminder Navigation (Next & Backward)",
    summary: "Added Previous and Next navigation buttons in the reminder detail view so team members can effortlessly browse through reminders.",
    items: [
      {
        type: "feature",
        icon: "bi-arrow-left-right",
        title: "Next & Backward Reminder Navigation",
        desc: "Added Prev and Next buttons with position counter and arrow key support to cycle through reminders while viewing details.",
        tag: "Team Reminders"
      }
    ]
  },
  {
    id: "rel-2026-10-04-v21020",
    version: "v2.10.20",
    date: "October 4 2026",
    isLatest: false,
    badge: "RECENT TWEAK",
    title: "Expanded Team Reminders Modal Width",
    summary: "Further expanded the Team Reminders modal width to 920px to comfortably accommodate long subject titles on all screens.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-angle-expand",
        title: "Extended Modal Width",
        desc: "Increased the modal max-width to 920px to prevent long reminder subjects from wrapping.",
        tag: "UI & Layout"
      }
    ]
  },
  {
    id: "rel-2026-10-04-v21019",
    version: "v2.10.19",
    date: "October 4 2026",
    isLatest: false,
    badge: "RECENT TWEAK",
    title: "Wider Reminders Modal & Star Icon Tag",
    summary: "Expanded the Team Reminders modal width to 780px for better reading comfort and simplified the Important badge to a clean star icon.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-angle-expand",
        title: "Expanded Modal Width",
        desc: "Increased the width of the Team Reminders modal to 780px so long subjects and actions have more breathing room.",
        tag: "UI & Layout"
      },
      {
        type: "ui",
        icon: "bi-star-fill",
        title: "Icon-Only Important Star",
        desc: "Updated the Important indicator tag to display a clean star icon without the text label.",
        tag: "Team Reminders"
      }
    ]
  },
  {
    id: "rel-2026-10-04-v21018",
    version: "v2.10.18",
    date: "October 4 2026",
    isLatest: false,
    badge: "RECENT CLEANUP",
    title: "Reminder Description Label Clean-up",
    summary: "Removed the 'Rich Text Formatting Enabled' helper text from the Description field label in the Team Reminders modal for a cleaner layout.",
    items: [
      {
        type: "ui",
        icon: "bi-card-heading",
        title: "Clean Description Header",
        desc: "Removed the secondary rich text indicator above the reminder description editor.",
        tag: "Team Reminders"
      }
    ]
  },
  {
    id: "rel-2026-10-04-v21017",
    version: "v2.10.17",
    date: "October 4 2026",
    isLatest: false,
    badge: "RECENT TWEAK",
    title: "Reminder Description Formatting Toolbar",
    summary: "Configured the exact rich text toolbar layout (Normal heading picker, Bold, Italic, Underline, Strikethrough, Color, Highlight, Lists, and Link) for the Team Reminders description.",
    items: [
      {
        type: "ui",
        icon: "bi-layout-text-window-reverse",
        title: "Exact Toolbar Layout",
        desc: "Updated the rich text editing toolbar to include the Normal heading picker, B, I, U, S, text color, background highlight, ordered & bullet lists, and link.",
        tag: "Team Reminders"
      }
    ]
  },
  {
    id: "rel-2026-10-04-v21016",
    version: "v2.10.16",
    date: "October 4 2026",
    isLatest: false,
    badge: "RECENT UPDATE",
    title: "Rich Text Editing Toolbar for Team Reminders",
    summary: "Integrated a rich text formatting toolbar (bold, italic, underline, strikethrough, bulleted and numbered lists, font colors, and links) into the Team Reminders description field.",
    items: [
      {
        type: "feature",
        icon: "bi-textarea-t",
        title: "Reminder Rich Text Editing Toolbar",
        desc: "Replaced the plain description textarea with an interactive rich text editor equipped with bold, italic, underline, strikethrough, lists, font colors, and links.",
        tag: "Team Reminders"
      },
      {
        type: "ui",
        icon: "bi-palette2",
        title: "Dark Mode Quill Styling",
        desc: "Optimized Quill toolbar icons, palettes, drop-downs, and rich reminder detail previews for dark mode.",
        tag: "UI & Styling"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v21015",
    version: "v2.10.15",
    date: "October 2 2026",
    isLatest: false,
    badge: "RECENT TWEAK",
    title: "Tools BETA Tag & Clean PDF Download Stream",
    summary: "Updated the Tools tab badge to 'BETA' and upgraded the PDF download handler to prevent Chrome Adobe extension redirect conflicts.",
    items: [
      {
        type: "ui",
        icon: "bi-tag-fill",
        title: "Tools 'BETA' Tag",
        desc: "Updated the badge on the Tools navigation tab from 'NEW' to 'BETA'.",
        tag: "Navigation"
      },
      {
        type: "fix",
        icon: "bi-file-earmark-arrow-down",
        title: "Clean PDF Download Stream",
        desc: "Upgraded PDF file saving to direct native stream download to prevent Chrome extension file URL redirects.",
        tag: "PDF Downloads"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v21014",
    version: "v2.10.14",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "NEW Badge on Tools Navigation Tab",
    summary: "Added a vibrant 'NEW' indicator badge on the Tools navigation tab to highlight the new utility workspace for the support team.",
    items: [
      {
        type: "ui",
        icon: "bi-tag-fill",
        title: "Tools 'NEW' Badge",
        desc: "Added a styled 'NEW' badge next to Tools in the navigation menu to highlight the new productivity hub.",
        tag: "Navigation"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v21013",
    version: "v2.10.13",
    date: "October 2 2026",
    isLatest: false,
    badge: "TODAY'S SUMMARY",
    title: "Close Account PDF Generator & Daily Improvements",
    summary: "Comprehensive group of all updates and features released today: Close Account PDF generator matching original templates, team hierarchy chart, and streamlined UI improvements.",
    items: [
      {
        type: "feature",
        icon: "bi-file-earmark-pdf-fill",
        title: "Close Account PDF Generator",
        desc: "Added dedicated tool for TSYS and NASHVILLE processors with automatic checkbox configuration, custom reason input, and direct Downloads folder export.",
        tag: "Tools Hub"
      },
      {
        type: "ui",
        icon: "bi-file-earmark-check-fill",
        title: "Original PDF Template Fidelity",
        desc: "Restored centered workflow header, embedded genuine Calibri font, corner-to-corner checkbox markers, and refined section indents for 1:1 original fidelity.",
        tag: "PDF Fidelity"
      },
      {
        type: "ui",
        icon: "bi-arrows-angle-contract",
        title: "Proportional Sizing Adjustment",
        desc: "Fine-tuned body font to 10pt and checkbox box to 6.8pt with 0.55pt stroke, providing an exact match to the original template proportions.",
        tag: "PDF Sizing"
      },
      {
        type: "ui",
        icon: "bi-layout-text-window-reverse",
        title: "Streamlined Clean Interface",
        desc: "Removed toast notification banners, redundant preview buttons, cleaned up file name input, and applied high-contrast text tokens.",
        tag: "UI Polish"
      },
      {
        type: "feature",
        icon: "bi-diagram-3-fill",
        title: "Support Team Hierarchy Chart",
        desc: "Integrated the official Credit Card Support organizational chart in the Team modal with a fixed 1200px clean reading layout.",
        tag: "Team Roster"
      },
      {
        type: "improvement",
        icon: "bi-pencil-square",
        title: "Shift Report Enhancements",
        desc: "Graduated Shift Report from beta, streamlined gallery headers, and refined composer action buttons to a compact 'Post' button.",
        tag: "Shift Report"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v21012",
    version: "v2.10.12",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Document Title Restored: Exact Original Template Fidelity",
    summary: "Restored the centered, blue underlined workflow title 'Close Processing Accounts Workflow (First Data & TSYS)' on Page 1 to ensure 100% fidelity to the original template with only Reason dynamic.",
    items: [
      {
        type: "ui",
        icon: "bi-card-heading",
        title: "Workflow Title Restored",
        desc: "Restored the original centered blue underlined header title 'Close Processing Accounts Workflow (First Data & TSYS)' across both the generated PDF and the preview canvas.",
        tag: "PDF Fidelity"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v21011",
    version: "v2.10.11",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "PDF Proportions: Refined Font & Checkbox Sizing",
    summary: "Fine-tuned PDF generator and live preview sizing by reducing the font size and checkbox dimensions slightly for a balanced, crisp look matching the original template.",
    items: [
      {
        type: "ui",
        icon: "bi-arrows-angle-contract",
        title: "Proportional Sizing Adjustment",
        desc: "Decreased font size from 11pt to 10pt and checkbox box size to 6.8pt with a cleaner 0.55pt stroke, providing an exact match to the original template proportions.",
        tag: "PDF Sizing"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v21010",
    version: "v2.10.10",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "PDF Generator Fidelity: Matched Original Template",
    summary: "Refined Close Account PDF typography and checkboxes to faithfully match the original template using Calibri font, removed artificial blue headers, and perfected alignment.",
    items: [
      {
        type: "ui",
        icon: "bi-file-earmark-check-fill",
        title: "Original Template Match",
        desc: "Updated PDF generator and live preview to match the original document: removed blue header, embedded genuine Calibri font, corner-to-corner checkbox markers, and refined section indents.",
        tag: "PDF Fidelity"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2109",
    version: "v2.10.9",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Clean Screen: Removed Notification Banner",
    summary: "Removed the full-width toast notification banner from the Tools page for an uncluttered and completely distraction-free workspace.",
    items: [
      {
        type: "ui",
        icon: "bi-bell-slash",
        title: "Removed Toast Banner",
        desc: "Removed the full-width green status banner from the Tools page to keep the layout clean, quiet, and streamlined.",
        tag: "UI Polish"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2108",
    version: "v2.10.8",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Tool Header Polish & Default Downloads Clarification",
    summary: "Removed the 'READY' badge from the tool selector, removed the external preview button from the document preview header, and made default downloads folder save path explicitly clear.",
    items: [
      {
        type: "ui",
        icon: "bi-check2-circle",
        title: "Clean Tool Header & Default Downloads",
        desc: "Streamlined tool badges and preview controls, and clearly confirmed that without custom folder setup, all generated PDFs save automatically into the computer's Downloads folder.",
        tag: "UI Polish"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2107",
    version: "v2.10.7",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Clean Minimalist PDF File Name Input",
    summary: "Removed the redundant PDF icon and reset button from the file name input in the Close Account generator for a clean, sleek, and professional look.",
    items: [
      {
        type: "ui",
        icon: "bi-file-earmark-text",
        title: "Clean File Name Field",
        desc: "Streamlined the PDF File Name field to a single full-width minimalist text input without cluttered icon addons or awkward reset buttons.",
        tag: "UI Polish"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2106",
    version: "v2.10.6",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "High-Contrast Input Text in Close Account Generator",
    summary: "Fixed text contrast in the Close Account generator form: reason textarea and file name inputs now render bright, sharp, highly readable text when typing in dark mode.",
    items: [
      {
        type: "bugfix",
        icon: "bi-pencil-square",
        title: "Crystal-Clear Input Text",
        desc: "Removed Bootstrap form-control color overrides and added high-contrast text color tokens so typed text and placeholders in the reason and file name fields are crisp and completely readable.",
        tag: "UI Fix"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2105",
    version: "v2.10.5",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Sleek Folder Settings Modal & Cleaned Headers",
    summary: "Refined the Save Folder Settings modal with a modern close button, concise description, polished custom action buttons, and removed unnecessary folder labels from the header.",
    items: [
      {
        type: "ui",
        icon: "bi-sliders",
        title: "Modernized Settings Modal",
        desc: "Upgraded modal close button, shortened folder explanation text, applied clean custom button styling, and removed clutter from the Tools header.",
        tag: "UI Polish"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2104",
    version: "v2.10.4",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Compact Tools & Minimalist Generator UI",
    summary: "Cleaned up the Close Account PDF Generator by compacting navigation and input fields, removing preview-in-tab/reset buttons, and refining to a single sleek Generate PDF action.",
    items: [
      {
        type: "ui",
        icon: "bi-layout-sidebar-inset",
        title: "Compact Form & Minimalist Controls",
        desc: "Optimized processor selectors, reason textarea, and file inputs for desktop view, removed redundant buttons, and simplified document generation.",
        tag: "Tools"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2103",
    version: "v2.10.3",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Clean Document PDF Preview",
    summary: "Removed browser PDF reader toolbars from the Close Account generator preview, presenting a clean continuous 2-page document stream.",
    items: [
      {
        type: "ui",
        icon: "bi-file-earmark-check",
        title: "Toolbar-Free Document Stream",
        desc: "Removed unwanted browser PDF controls and toolbars, providing a clean continuous 2-page document view with Page 1 / Page 2 quick navigation.",
        tag: "PDF Preview"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2102",
    version: "v2.10.2",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Live PDF Preview in Close Account Generator",
    summary: "Transformed the Close Account generator preview into a true PDF view with an embedded live vector PDF viewer and realistic document paper sheet view.",
    items: [
      {
        type: "feature",
        icon: "bi-file-earmark-pdf-fill",
        title: "True PDF Document Preview",
        desc: "The right-side preview now renders the actual live PDF with zoom, scrolling, and page controls, plus an interactive paper sheet mode.",
        tag: "PDF Viewer"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2101",
    version: "v2.10.1",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Streamlined Tools & PDF Generator",
    summary: "Refined the Tools workspace: removed placeholder items, simplified processor selector cards, added sleek top-right folder settings, and improved step number readability.",
    items: [
      {
        type: "ui",
        icon: "bi-layout-text-window",
        title: "Clean Generator Interface",
        desc: "Removed placeholder cards and suggestions, streamlined processor selection to clean NASHVILLE and TSYS options, and placed folder configuration in a top-right settings button.",
        tag: "Tools"
      },
      {
        type: "ui",
        icon: "bi-123",
        title: "Readable Step Numbers",
        desc: "Redesigned form step indicators with high-contrast, modern badges for effortless legibility.",
        tag: "UI Refinement"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2100",
    version: "v2.10.0",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Tools Tab & Close Account PDF Generator",
    summary: "Introduced a dedicated Tools hub under Shift Report featuring the new Close Account PDF Generator supporting TSYS and NASHVILLE workflow variants, folder output configuration, and live template preview.",
    items: [
      {
        type: "feature",
        icon: "bi-tools",
        title: "Dedicated Tools Workspace",
        desc: "Added a dedicated Tools tab to the navigation panel providing productivity utilities and PDF generators designed to streamline support workflows.",
        tag: "Tools"
      },
      {
        type: "feature",
        icon: "bi-file-earmark-pdf-fill",
        title: "Close Account PDF Generator",
        desc: "Easily generate 2-page account closure PDFs for TSYS and NASHVILLE processors with customized reason input, automatic checkbox rule mapping, live mockup preview, and custom download/save directory selection.",
        tag: "PDF Generator"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2922",
    version: "v2.9.22",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Clean Shift Report Gallery Header",
    summary: "Removed secondary instruction text under the Shift Report Attached Screenshots header.",
    items: [
      {
        type: "ui",
        icon: "bi-card-image",
        title: "Clean Gallery Header",
        desc: "Removed 'Click image to preview • Click Copy Image to paste into chat' instruction text for a clean layout.",
        tag: "Shift Report"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2921",
    version: "v2.9.21",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Compact Post Button Sizing",
    summary: "Refined the Shift Report Post button dimensions to match the adjacent Attach Image button.",
    items: [
      {
        type: "ui",
        icon: "bi-aspect-ratio",
        title: "Balanced Button Sizing",
        desc: "Decreased padding and font size of the Post button to perfectly align with secondary composer buttons.",
        tag: "Shift Report"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2920",
    version: "v2.9.20",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Simplified Shift Report Action Button",
    summary: "Shortened the Shift Report composer submit button label to 'Post'.",
    items: [
      {
        type: "ui",
        icon: "bi-send",
        title: "Concise Post Button",
        desc: "Updated the Shift Report submission button to read 'Post' for a cleaner and more compact interface.",
        tag: "Shift Report"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2919",
    version: "v2.9.19",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Updated Team Hierarchy Chart",
    summary: "Updated the Support Team Hierarchy organizational chart with the latest team roster and roles.",
    items: [
      {
        type: "improvement",
        icon: "bi-diagram-3-fill",
        title: "Latest Organization Roster",
        desc: "Loaded the updated Credit Card PH Support organizational chart graphic in the Team modal.",
        tag: "Team"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2918",
    version: "v2.9.18",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Official Shift Report Release",
    summary: "Removed the 'BETA' tag from the Shift Report navigation item, graduating it to a core official feature.",
    items: [
      {
        type: "ui",
        icon: "bi-check2-circle",
        title: "Graduated Shift Report",
        desc: "Removed the 'BETA' badge from the Shift Report sidebar tab for a cleaner, unified menu.",
        tag: "Sidebar"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2917",
    version: "v2.9.17",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Clean Announcements Header",
    summary: "Removed the 'CC Support' secondary tag from the System Announcements kicker header.",
    items: [
      {
        type: "ui",
        icon: "bi-tag",
        title: "Clean Kicker Header",
        desc: "Removed the 'CC Support' tag next to the System News & Updates pill for a clean, minimal header.",
        tag: "Announcements"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2916",
    version: "v2.9.16",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Team Header Chip Label",
    summary: "Updated the top header button to display 'Team' with the team logo.",
    items: [
      {
        type: "ui",
        icon: "bi-people",
        title: "Team Label Display",
        desc: "Set the header navigation chip label to 'Team', keeping a clean and friendly identifier next to the logo.",
        tag: "Header"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2915",
    version: "v2.9.15",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Minimal CC Team Chip Icon",
    summary: "Removed the text label from the CC Team header button, leaving a clean logo-only chip.",
    items: [
      {
        type: "ui",
        icon: "bi-person-badge",
        title: "Icon-Only CC Team Button",
        desc: "Removed the 'CC Team' text label from the top navigation bar for a cleaner, compact logo-only button.",
        tag: "Header"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2914",
    version: "v2.9.14",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Fixed-Size Team Hierarchy Modal",
    summary: "Simplified the Support Team Hierarchy modal to a clean, fixed-size layout without scrollbars or size buttons.",
    items: [
      {
        type: "improvement",
        icon: "bi-aspect-ratio",
        title: "Clean Fixed-Size Layout",
        desc: "Set a clear fixed width (1200px) so the hierarchy chart is readable with no scrollbars or awkward overflowing.",
        tag: "Team Modal"
      },
      {
        type: "ui",
        icon: "bi-slash-circle",
        title: "Streamlined Modal Header",
        desc: "Removed the zoom controls, preset size buttons, and toolbar for a clean, distraction-free view.",
        tag: "UI Clean-up"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2913",
    version: "v2.9.13",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Interactive Hierarchy Viewer & Zoom Controls",
    summary: "Significantly enlarged the CC Team hierarchy modal with zoom controls, fullscreen mode, panning, and high-resolution reading support.",
    items: [
      {
        type: "improvement",
        icon: "bi-zoom-in",
        title: "Zoom & Pan Hierarchy Viewer",
        desc: "Added interactive zoom controls (Fit, 150%, 200%, +/-) and drag-to-pan so names, extensions, and emails are crystal clear.",
        tag: "Team Modal"
      },
      {
        type: "feature",
        icon: "bi-arrows-fullscreen",
        title: "Fullscreen & Wide-view Layout",
        desc: "Expanded modal width up to 1500px with a one-click fullscreen mode for maximized reading comfort.",
        tag: "Team Modal"
      },
      {
        type: "improvement",
        icon: "bi-box-arrow-up-right",
        title: "Open Original High-Res",
        desc: "Added direct link to open the full 2560x1440 image in a new tab for native high-definition viewing.",
        tag: "Team Modal"
      }
    ]
  },
  {
    id: "rel-2026-10-02-v2912",
    version: "v2.9.12",
    date: "October 2 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "Support Team Hierarchy Chart",
    summary: "Updated CC Team modal to display the Credit Card Support organizational hierarchy chart and removed legacy shift subtitle.",
    items: [
      {
        type: "feature",
        icon: "bi-diagram-3-fill",
        title: "Credit Card Support Hierarchy Chart",
        desc: "Integrated the official organizational hierarchy chart in the CC Team modal for easy team structure reference.",
        tag: "Team"
      },
      {
        type: "ui",
        icon: "bi-layout-text-window-reverse",
        title: "Clean Team Modal Layout",
        desc: "Removed the 'Nashville credit-card support, 9 PM – 6 AM shift' subtitle from the CC Team modal for a cleaner view.",
        tag: "UI Clean-up"
      }
    ]
  },
  {
    id: "rel-2026-09-30-v2911",
    version: "v2.9.11",
    date: "September 30 2026",
    isLatest: false,
    badge: "RELEASED",
    title: "PH Portal System & UX Updates",
    summary: "Consolidated release featuring PH Portal branding, reminder pop-ups & scrolling, cleaner stat cards, and interface clean-ups.",
    items: [
      {
        type: "improvement",
        icon: "bi-arrows-vertical",
        title: "Scrollable Reminder Description",
        desc: "Added vertical scrolling with custom themed scrollbars to the description field when creating or editing reminders.",
        tag: "Reminders"
      },
      {
        type: "ui",
        icon: "bi-card-heading",
        title: "Clean Announcement Cards",
        desc: "Removed the secondary summary text under update titles on the announcements feed.",
        tag: "Announcements"
      },
      {
        type: "ui",
        icon: "bi-textarea-t",
        title: "Clean Shift Report Textarea",
        desc: "Removed the multi-line placeholder from the shift report composer textarea for a clean input view.",
        tag: "Shift Report"
      },
      {
        type: "ui",
        icon: "bi-pencil-square",
        title: "Clean Shift Report Header",
        desc: "Simplified the composer header to 'Shift Report' and removed unnecessary instruction text.",
        tag: "Shift Report"
      },
      {
        type: "ui",
        icon: "bi-layout-text-sidebar",
        title: "Simplified Form & Feed Headers",
        desc: "Removed secondary description text under Ticket form and Credit Card History headers.",
        tag: "UI Clean-up"
      },
      {
        type: "ui",
        icon: "bi-layout-text-window-reverse",
        title: "Clean Header Branding",
        desc: "Removed the secondary subtitle under the Credit Card Support Center title in the header.",
        tag: "Header"
      },
      {
        type: "ui",
        icon: "bi-bar-chart-fill",
        title: "Clean Stat Cards",
        desc: "Removed sub-labels below stat numbers across all metric cards.",
        tag: "Dashboard"
      },
      {
        type: "ui",
        icon: "bi-tag-fill",
        title: "Branding Update to PH Portal",
        desc: "Updated sidebar logo title and text from 'Tickets' to 'PH Portal'.",
        tag: "Branding"
      },
      {
        type: "feature",
        icon: "bi-bell-fill",
        title: "New Reminder Pop-up Notification",
        desc: "Displays a clean notification pop-up whenever a new reminder is posted, showing its subject with a 'Don't show again' option.",
        tag: "Reminders"
      },
      {
        type: "feature",
        icon: "bi-search",
        title: "Inline Subject Search in Reminders",
        desc: "Permanently visible search box on the All Reminders tab allows fast keyword filtering across reminder subjects.",
        tag: "Search"
      },
      {
        type: "ui",
        icon: "bi-moon-stars-fill",
        title: "Default Dark Mode & Backdrop Blur",
        desc: "First-time visitors now default directly to dark mode, and all pop-ups feature an elegant frosted glass background blur.",
        tag: "UI / UX"
      }
    ]
  },
  {
    id: "rel-2026-09-28-v283",
    version: "v2.8.3",
    date: "September 28 2026",
    isLatest: false,
    badge: "PREVIOUS RELEASE",
    title: "What's New?",
    summary: "Fixed mobile responsive sidebar layout so the 1 HR break card and Gemini API key panel collapse cleanly when the mobile menu is closed.",
    items: [
      {
        type: "bugfix",
        icon: "bi-layout-sidebar-inset",
        title: "Mobile Sidebar Auto-Collapse Fix",
        desc: "Fixed an issue on smaller/shrunk screens where the 1 HR Break card and Set Gemini API Key button remained visible under the header bar when navigation was closed.",
        tag: "Mobile / Responsive"
      },
      {
        type: "feature",
        icon: "bi-cloud-check-fill",
        title: "Dedicated Cloud Database for Reminders",
        desc: "Team Reminders are synced to a dedicated Supabase cloud database across devices in real time with automatic offline fallback.",
        tag: "Cloud Sync"
      }
    ]
  },
  {
    id: "rel-2026-09-28-v282",
    version: "v2.8.2",
    date: "September 28 2026",
    isLatest: false,
    badge: "PREVIOUS RELEASE",
    title: "Dedicated Cloud Database for Reminders",
    summary: "Refined Team Reminders header design and integrated dedicated real-time Supabase cloud database.",
    items: [
      {
        type: "feature",
        icon: "bi-cloud-check-fill",
        title: "Dedicated Cloud Database for Reminders",
        desc: "Team Reminders are now synced to a dedicated Supabase cloud database. All team members see the same active reminders across devices in real time with automatic offline fallback.",
        tag: "Cloud Sync"
      },
      {
        type: "ui",
        icon: "bi-aspect-ratio",
        title: "Update Popup Frosted Backdrop Blur",
        desc: "Restored frosted glass backdrop blur exclusively to the update popup modal overlay so release announcements stand out cleanly.",
        tag: "UI / UX"
      }
    ]
  },
  {
    id: "rel-2026-09-28-v280",
    version: "v2.8.0",
    date: "September 28 2026",
    isLatest: false,
    badge: "PREVIOUS RELEASE",
    title: "Frosted Blur Update Modal & Appreciation Header",
    summary: "Added frosted background blur exclusively to the update notification popup, refined transparent glass dashboard panels, and updated appreciation slideshow header.",
    items: [
      {
        type: "ui",
        icon: "bi-aspect-ratio",
        title: "Update Popup Frosted Backdrop Blur",
        desc: "Restored frosted glass backdrop blur exclusively to the update popup modal overlay so release announcements stand out cleanly, while keeping dashboard boxes completely transparent.",
        tag: "UI / UX"
      },
      {
        type: "ui",
        icon: "bi-layers-fill",
        title: "Transparent Glass Dashboard",
        desc: "Dashboard containers, form panels, metrics cards, table, and sidebar maintain pure transparent glassmorphism matching the Announcements tab.",
        tag: "UI / UX"
      },
      {
        type: "feature",
        icon: "bi-images",
        title: "New Header Appreciation Banner",
        desc: "Updated the header slideshow with coworker appreciation banner slide.",
        tag: "Visual"
      }
    ]
  },
  {
    id: "rel-2026-09-28-v276",
    version: "v2.7.6",
    date: "September 28 2026",
    isLatest: false,
    badge: "PREVIOUS RELEASE",
    title: "Transparent Glass & Button Contrast",
    summary: "Refined dashboard boxes to full transparency matching Announcements, updated header banner with coworker appreciation slide, and restored high-contrast button styling.",
    items: [
      {
        type: "ui",
        icon: "bi-layers-fill",
        title: "Transparent Glass Dashboard",
        desc: "Removed background blur from all dashboard containers, form panels, metrics cards, table, and sidebar for an ultra-clean transparent glassmorphism look matching the Announcements tab.",
        tag: "UI / UX"
      },
      {
        type: "feature",
        icon: "bi-images",
        title: "New Header Appreciation Banner",
        desc: "Updated the header slideshow with coworker appreciation banner slide.",
        tag: "Visual"
      },
      {
        type: "ui",
        icon: "bi-cursor-fill",
        title: "+ New Ticket Button Contrast",
        desc: "Restored bold, high-contrast text styling for the active '+ New Ticket' button across both dark and light modes.",
        tag: "UI / UX"
      }
    ]
  },
  {
    id: "rel-2026-09-26-v275",
    version: "v2.7.5",
    date: "September 26 2026",
    isLatest: false,
    badge: "PREVIOUS RELEASE",
    title: "What's New?",
    summary: "Introducing an automatic blurred-backdrop Update Notification popup when opening the website so the team is always notified of new updates.",
    items: [
      {
        type: "feature",
        icon: "bi-bell-fill",
        title: "Daily / New Update Notification Popup",
        desc: "When team members open the website for the first time in a day or whenever a new version is released, an update modal appears with a frosted background blur, showcasing the version number and key highlights. Includes a 'Do not show again' option and 'OK, got it' confirmation.",
        tag: "System Alert"
      },
      {
        type: "feature",
        icon: "bi-clipboard-check",
        title: "1-Click Copy in Shift Reports History",
        desc: "Each card in the Shift Reports History feed now features a dedicated Copy button right next to the Edit button. Clicking instantly copies the formatted report text to the clipboard with an emerald checkmark confirmation.",
        tag: "Quick Action"
      },
      {
        type: "ui",
        icon: "bi-phone",
        title: "Optimized Responsiveness",
        desc: "Dashboard metrics grid, side-by-side Ticket Form and Preview panels, and horizontal table scrolling have been optimized across mobile, tablet, and desktop displays.",
        tag: "Responsiveness"
      }
    ]
  },
  {
    id: "rel-2026-09-26",
    version: "v2.7.1",
    date: "September 26 2026",
    isLatest: false,
    badge: "PREVIOUS RELEASE",
    title: "Shift Report Quick-Copy Button & Enhanced Responsiveness",
    summary: "Added a one-click Copy button directly next to the Edit button in the Shift Reports History feed for instant clipboard copying, along with responsive improvements across all screen sizes.",
    items: [
      {
        type: "feature",
        icon: "bi-clipboard-check",
        title: "1-Click Copy in Shift Reports History",
        desc: "Each card in the Shift Reports History feed now features a dedicated Copy button right next to the Edit button. Clicking instantly copies the formatted report text to the clipboard with an emerald checkmark confirmation.",
        tag: "Quick Action"
      },
      {
        type: "ui",
        icon: "bi-phone",
        title: "Optimized Responsiveness",
        desc: "Dashboard metrics grid, side-by-side Ticket Form and Preview panels, and horizontal table scrolling have been optimized across mobile, tablet, and desktop displays.",
        tag: "Responsiveness"
      }
    ]
  },
  {
    id: "rel-2026-09-21",
    version: "v2.7.0",
    date: "September 21 2026",
    isLatest: false,
    badge: "PREVIOUS RELEASE",
    title: "Dedicated Shift Report Tab (Beta) with Cloud Sync & Smart Calculation",
    summary: "Introducing the new Shift Report workspace (Beta) with real-time Supabase cloud synchronization, smart dynamic metrics calculation from previous shifts, automatic pending case enumeration, and a smooth scrollable report composer.",
    items: [
      {
        type: "feature",
        icon: "bi-file-earmark-bar-graph",
        title: "Dedicated Shift Report Workspace (Beta)",
        desc: "A centralized, dedicated space for Nashville CC Support where each shift handover report can be pasted, organized, and retrieved by date so important logs never get buried in chat channels. Includes pre-formatted shift templates for 09:00 PM – 06:00 AM, 05:00 AM – 02:00 PM, and 02:00 PM – 11:00 PM.",
        tag: "New Feature"
      },
      {
        type: "feature",
        icon: "bi-cloud-check",
        title: "Real-Time Cloud Synchronization (Supabase)",
        desc: "All shift reports automatically sync to a shared cloud database in real time. Support team members on different computers can instantly view, search, and edit shift handover reports without manual file sharing or exposed credentials.",
        tag: "Cloud Sync"
      },
      {
        type: "feature",
        icon: "bi-calculator",
        title: "Smart Daily Work Report Auto-Calculation (05:00 AM – 02:00 PM)",
        desc: "For the morning shift report, HRMS TICKET REVIEW and PENDING TICKET REVIEW automatically calculate by summing the TOTAL CALLS and PENDING counts from the two most recent previous shift reports. Numbers update dynamically in real time as you edit your shift's numbers.",
        tag: "Automation"
      },
      {
        type: "feature",
        icon: "bi-list-ol",
        title: "Automatic Pending Case Enumeration under OTHER",
        desc: "Entering or updating the PENDING count automatically creates matching numbered slots ([1], [2], [3]...) under OTHER. Multi-line case details (customer names, phone numbers, emails, notes) can be entered freely under each number without duplicating or altering the enumeration.",
        tag: "Smart Template"
      },
      {
        type: "ui",
        icon: "bi-arrows-vertical",
        title: "Scrollable Report Composer with Themed Scrollbar",
        desc: "The Paste Shift Report field is now smoothly scrollable with a visible, custom-themed scrollbar in both dark and light mode. The composer keeps bottom action buttons (Attach Image, Copy Text, Post Shift Report) easily accessible regardless of report length.",
        tag: "UI / UX"
      },
      {
        type: "warning",
        icon: "bi-shield-exclamation",
        title: "CRITICAL: Do Not Delete or Erase Browser Cache (Chrome & Edge)",
        desc: "Important reminder: Please DO NOT delete or erase your browser cache or browsing data in Google Chrome or Microsoft Edge because your data and tickets are currently saved in your browser cache. If you delete your cache or site data, your tickets and saved records will be permanently deleted and cannot be recovered.",
        tag: "Critical Reminder"
      }
    ]
  },
  {
    id: "rel-2026-09-20",
    version: "v2.6.0",
    date: "September 20 2026",
    isLatest: false,
    badge: "PREVIOUS RELEASE",
    title: "Global Search Engine, Pending Hover Popover & Navigation Upgrades",
    summary: "Introducing comprehensive multi-field global search with keyboard shortcuts, live match count pill, auto-expanding sidebar results, interactive hover popover for Pending tickets, and refined layout improvements.",
    items: [
      {
        type: "feature",
        icon: "bi-hourglass-split",
        title: "Interactive Pending Tickets Hover Popover",
        desc: "Hovering your cursor over the Pending card on the dashboard stats grid now instantly reveals an interactive popover listing all pending tickets with their ticket numbers, store names, MIDs, issues, and assigned agents. Includes one-click copy buttons (📋) and click-to-locate integration that loads the ticket straight into your search view.",
        tag: "New Feature"
      },
      {
        type: "feature",
        icon: "bi-search",
        title: "Comprehensive Global Search & Keyboard Shortcuts",
        desc: "The top search bar is now fully functional across all ticket fields (Ticket #, Store Name, MID, Support Agent, Issue, Remarks, Resolution, Status, and Dates). Press Ctrl+K (or ⌘K on Mac) to focus anywhere. Features a live match counter badge, one-click clear button (✕ / Esc), and an active search status indicator bar above the table.",
        tag: "New Feature"
      },
      {
        type: "improvement",
        icon: "bi-arrows-expand",
        title: "Auto-Expanding History Accordions on Search",
        desc: "When searching for tickets, past month and date groups in the History sidebar containing matching entries automatically expand with live match counts, ensuring you never miss a result hidden inside collapsed drawers.",
        tag: "Improvements"
      },
      {
        type: "ui",
        icon: "bi-layout-sidebar-inset",
        title: "Optimized Sidebar Layout & Break Card Width",
        desc: "Relocated the DAYOFF / 1 HR Break Card cleanly above the sidebar footer navigation, with perfectly aligned select borders and full support for longer agent names without text cutoff.",
        tag: "UI / UX"
      },
      {
        type: "warning",
        icon: "bi-shield-exclamation",
        title: "CRITICAL: Do Not Delete or Erase Browser Cache (Chrome & Edge)",
        desc: "Important reminder: Please DO NOT delete or erase your browser cache or browsing data in Google Chrome or Microsoft Edge because your data and tickets are currently saved in your browser cache. If you delete your cache or site data, your tickets and saved records will be permanently deleted and cannot be recovered.",
        tag: "Critical Reminder"
      }
    ]
  },
  {
    id: "rel-2026-09-18",
    version: "v2.5.0",
    date: "September 18 2026",
    isLatest: false,
    badge: "PREVIOUS RELEASE",
    title: "One-Click 'Copy All', Direct Ticket # Intake, Midnight Tab Reset & Revamped Dashboard",
    summary: "A major usability update featuring one-click 'Copy all', streamlined ticket creation, automated tab resets, non-scrolling table grid, and upgraded productivity metrics.",
    items: [
      {
        type: "warning",
        icon: "bi-shield-exclamation",
        title: "CRITICAL: Do Not Delete or Erase Browser Cache (Chrome & Edge)",
        desc: "Important reminder: Please DO NOT delete or erase your browser cache or browsing data in Google Chrome or Microsoft Edge because your data and tickets are currently saved in your browser cache. If you delete your cache or site data, your tickets and saved records will be permanently deleted and cannot be recovered.",
        tag: "Critical Reminder"
      },
      {
        type: "feature",
        icon: "bi-clipboard2-check-fill",
        title: "One-Click 'Copy All' Quick Action",
        desc: "Added a 'Copy all' button directly next to 'Copy' on the bulk bar. Export every ticket in your current view to your clipboard formatted for Google Sheets with a single click—no need to check 'Select all' first. Automatically respects your active date, status, and search filters.",
        tag: "New Feature"
      },
      {
        type: "feature",
        icon: "bi-ticket-perforated-fill",
        title: "Direct 'Ticket #' Intake Field",
        desc: "Added a Ticket # input field directly at the top of the intake form. Any entered ticket number is automatically assigned to the ticket, saved across drafts and localStorage, and displayed prominently in the activity feed card header (TICKET #: <number>). Editing tickets automatically populates this field for seamless updates.",
        tag: "New Feature"
      },
      {
        type: "improvement",
        icon: "bi-clock-history",
        title: "Automated Midnight Ticket Tab Reset",
        desc: "Ticket draft tabs now automatically clear when a new calendar day begins (at midnight EST). Overnight tickets from yesterday will no longer linger on your tab bar, providing a fresh start for every support shift.",
        tag: "Automation"
      },
      {
        type: "improvement",
        icon: "bi-speedometer2",
        title: "Revamped Dashboard Metrics Cards",
        desc: "Redesigned the top stat cards to display: Your Tickets (overall system total), Yesterday Tickets (with date-based comparison), Today Tickets (real-time daily count), Resolved, Pending, and a compact 1-Hour Break Card with an inline agent selector.",
        tag: "Dashboard"
      },
      {
        type: "ui",
        icon: "bi-layout-sidebar-inset",
        title: "Collapsible Left Sidebar with Edge Toggle",
        desc: "The left navigation sidebar is now fully collapsible with an interactive edge pill button centered directly on the dividing line. Collapses down to an icon-only rail to give you maximum screen width for forms and tables.",
        tag: "UI / UX"
      },
      {
        type: "feature",
        icon: "bi-megaphone-fill",
        title: "Dedicated Announcements & News Center",
        desc: "Added this standalone Announcements page to keep the entire support team informed on recent releases, workflow improvements, and upcoming features.",
        tag: "New Page"
      },
      {
        type: "improvement",
        icon: "bi-table",
        title: "Zero Horizontal Scrolling & Responsive Grid",
        desc: "Refined the credit card history table layout to fit 100% of your screen width without horizontal scrollbars. Stacked date badges, pixel-perfect column alignment, and compact action controls ensure clean readability.",
        tag: "UI / UX"
      },
      {
        type: "improvement",
        icon: "bi-magic",
        title: "Live Preview & Clipboard Auto-Fill",
        desc: "The Live Preview panel now displays the entered Ticket # in real time, and the smart clipboard parser automatically recognizes 'TICKET NUMBER:' or 'TICKET #:' when pasting ticket details.",
        tag: "Quality of Life"
      },
      {
        type: "improvement",
        icon: "bi-file-earmark-spreadsheet-fill",
        title: "Updated Google Sheet Copy/Paste Order",
        desc: "Updated clipboard copy and paste ordering so Store Name is positioned before MID (Date, Shift Schedule, Support Name, Store Name, MID, Merchant Name, Contact #, Issue, Escalated, Status, Remarks). Both single-row Copy, Copy All, and Bulk Copy now match this exact sequence.",
        tag: "Google Sheets"
      }
    ]
  },
  {
    id: "rel-2026-09-15",
    version: "v2.4.0",
    date: "September 15 2026",
    isLatest: false,
    badge: "WORKFLOW PACK",
    title: "AI Troubleshooting Modes, TID Quick Templates & Shift Schedule",
    summary: "Empowered the Nashville credit-card support team with automated AI remark summaries and fast-copy terminal templates.",
    items: [
      {
        type: "feature",
        icon: "bi-stars",
        title: "AI-Powered Remark Actions",
        desc: "Select between Summarize, Fix Grammar, or Off to auto-polish ticket troubleshooting notes before saving or escalating.",
        tag: "AI Integration"
      },
      {
        type: "feature",
        icon: "bi-clipboard-check",
        title: "TID Quick Copy Templates",
        desc: "Instant one-click clipboard copying for PAX, NEXGO, FD150, FD130, Valor, Dejavoo, NMI, and Authorize.Net configurations.",
        tag: "Templates"
      },
      {
        type: "feature",
        icon: "bi-cup-hot",
        title: "Interactive Shift Break Schedule",
        desc: "Full Mon–Sun break schedule modal highlighting today's active schedule for the 9 PM – 6 AM shift team.",
        tag: "Schedule"
      },
      {
        type: "improvement",
        icon: "bi-bar-chart-line",
        title: "Workload Tracker & HRMS Formatter",
        desc: "Quickly export clean formatted ticket logs ready for HRMS submission and shift handoffs.",
        tag: "Reporting"
      }
    ]
  }
];

// ==========================================
// ✅ EXTRACTED MODAL COMPONENTS 
// ==========================================

function UpdateNotificationModal({ onConfirm, onViewAnnouncements }) {
  const [doNotShowAgain, setDoNotShowAgain] = useState(false);
  const latestAnnouncement = ANNOUNCEMENTS_DATA[0] || {};
  const todayDate = stripMonthDayComma(latestAnnouncement.date || 'October 2 2026');
  const version = latestAnnouncement.version || 'v2.10.15';

  // Gather all updates released today
  const todayAnnouncements = ANNOUNCEMENTS_DATA.filter((a) => a.date === todayDate);

  // Collect all unique highlight items from all updates released today
  const allTodayItems = [];
  const seenTitles = new Set();

  todayAnnouncements.forEach((ann) => {
    (ann.items || []).forEach((item) => {
      const key = (item.title || '').trim().toLowerCase();
      if (!seenTitles.has(key)) {
        seenTitles.add(key);
        allTodayItems.push({
          ...item,
          version: ann.version
        });
      }
    });
  });

  return (
    <div className="update-modal-overlay">
      <div className="update-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="update-modal-header">
          <div className="update-header-info">
            <div className="update-header-tags">
              <div className="update-header-left-meta">
                <span className="update-version-chip">{version}</span>
                <span className="update-date-text">{todayDate}</span>
              </div>
              <span className="update-pill-badge">
                <i className="bi bi-stars"></i> TODAY'S UPDATES ({allTodayItems.length})
              </span>
            </div>
            <h3 className="update-title">Today's System Updates & Tools</h3>
          </div>
        </div>

        {/* Body */}
        <div className="update-modal-body">
          {allTodayItems.length > 0 && (
            <div className="update-highlights-list" style={{ maxHeight: '340px', overflowY: 'auto' }}>
              {allTodayItems.map((item, idx) => (
                <div key={idx} className="update-highlight-item" style={{ alignItems: 'center' }}>
                  <div className="update-highlight-icon-box">
                    <i className={`bi ${item.icon || 'bi-check-circle-fill'}`}></i>
                  </div>
                  <div className="update-highlight-content">
                    <div className="update-highlight-header-row" style={{ marginBottom: 0 }}>
                      <span className="update-highlight-title">{item.title}</span>
                      <div className="d-flex align-items-center gap-1">
                        {item.tag && <span className="update-highlight-tag">{item.tag}</span>}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            className="update-view-all-link"
            onClick={onViewAnnouncements}
          >
            <i className="bi bi-journal-text me-1"></i> View full details
          </button>
        </div>

        {/* Footer */}
        <div className="update-modal-footer">
          <label className="update-checkbox-label">
            <input
              type="checkbox"
              checked={doNotShowAgain}
              onChange={(e) => setDoNotShowAgain(e.target.checked)}
            />
            <span>Don’t show again</span>
          </label>

          <button
            type="button"
            className="btn-update-ok"
            onClick={() => onConfirm(doNotShowAgain)}
          >
            <i className="bi bi-check-lg"></i> OK, got it
          </button>
        </div>
      </div>
    </div>
  );
}

function formatReminderDate(isoString) {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    return stripMonthDayComma(
      d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      })
    );
  } catch {
    return '';
  }
}

function NewReminderNotificationModal({ reminder, onConfirm }) {
  const [doNotShowAgain, setDoNotShowAgain] = useState(false);
  if (!reminder) return null;

  const dateStr = formatReminderDate(reminder.createdAt);

  return (
    <div className="update-modal-overlay" onClick={() => onConfirm(doNotShowAgain)}>
      <div
        className="update-modal-card reminder-popup-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reminder-popup-title"
      >
        {/* Header */}
        <div className="update-modal-header reminder-popup-header">
          <div className="update-header-info">
            <div className="update-header-tags">
              <div className="update-header-left-meta">
                <span className="reminder-popup-pill">
                  <i className="bi bi-bell me-1" aria-hidden="true"></i> Notice
                </span>
                {dateStr && (
                  <span className="update-date-text">
                    <i className="bi bi-clock me-1" aria-hidden="true"></i> {dateStr}
                  </span>
                )}
              </div>
            </div>
            <h3 id="reminder-popup-title" className="update-title" style={{ fontSize: '1.16rem', margin: '4px 0 0' }}>
              New Reminder Added
            </h3>
          </div>
        </div>

        {/* Body */}
        <div className="update-modal-body">
          <p className="update-summary-text" style={{ color: 'var(--text-muted)' }}>
            A new team reminder has been posted. Please review the subject below:
          </p>

          <div className="reminder-popup-subject-card">
            <div className="reminder-popup-subject-header">
              <span className="reminder-popup-subject-label">
                <i className="bi bi-pin-angle-fill me-1" aria-hidden="true"></i> Reminder Subject
              </span>
              {reminder.isImportant && (
                <span className="reminder-popup-important-tag">Important</span>
              )}
            </div>
            <div className="reminder-popup-subject-text">
              {reminder.subject}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="update-modal-footer reminder-popup-footer">
          <label className="update-checkbox-label">
            <input
              type="checkbox"
              checked={doNotShowAgain}
              onChange={(e) => setDoNotShowAgain(e.target.checked)}
            />
            <span>Don’t show again</span>
          </label>

          <button
            type="button"
            className="btn-reminder-popup-ok"
            onClick={() => onConfirm(doNotShowAgain)}
          >
            <i className="bi bi-check-lg" aria-hidden="true"></i> OK, Got It
          </button>
        </div>
      </div>
    </div>
  );
}

function TidTemplatesModal({ onClose }) {
  const copySpecificTemplate = (device) => {
    const text = TID_TEMPLATES[device];
    navigator.clipboard.writeText(text).then(() => {
      const notif = document.getElementById('notification');
      if (notif) {
        notif.textContent = `${device} Template copied!`;
        notif.classList.add('show');
        setTimeout(() => notif.classList.remove('show'), 2000);
      } else {
        alert(`${device} Template copied!`);
      }
      onClose();
    });
  };

  return (
    <div className="break-modal-overlay" onClick={onClose}>
      <div className="break-modal-content" style={{ padding: '24px' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', marginBottom: '20px' }}>
          <h3 className="modal-title">Select a TID Template</h3>
          <button onClick={onClose} className="break-close-btn" aria-label="Close TID templates" title="Close"><i className="bi bi-x-lg" aria-hidden="true"></i></button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
          {Object.keys(TID_TEMPLATES).map((device) => (
            <button
              key={device}
              onClick={() => copySpecificTemplate(device)}
              style={{ padding: '12px 10px', backgroundColor: 'var(--accent-color, #1a6d9f)', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', textAlign: 'center', transition: 'background-color 0.2s', fontSize: '0.85em' }}
              onMouseOver={(e) => e.target.style.opacity = '0.8'}
              onMouseOut={(e) => e.target.style.opacity = '1'}
            >
              {device}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function BreakScheduleModal({ onClose }) {
  const estDate = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayName = dayNames[estDate.getDay()];

  return (
    <div className="break-modal-overlay" onClick={onClose}>
      <div className="break-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="break-modal-header">
          <div>
            <h2 className="modal-title modal-title-row">
              <i className="bi bi-cup-hot" aria-hidden="true"></i> Break Schedule
            </h2>
            <p className="modal-subtitle">
              9:00 PM - 6:00 AM Shift
            </p>
          </div>
          <button onClick={onClose} className="break-close-btn icon-close" aria-label="Close break schedule" title="Close"><i className="bi bi-x-lg" aria-hidden="true"></i></button>
        </div>

        <div style={{ padding: '24px' }}>
          <div className="info-box">
            <i className="bi bi-lightbulb info-box-icon" aria-hidden="true"></i>
            <span>Regarding the short break you can use it anytime. If you have any concern just let us know. Thank you!</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            {Object.keys(BREAK_SCHEDULE).map(day => {
              const isToday = day === todayName;
              return (
                <div key={day} className={`break-day-card ${isToday ? 'is-today' : ''}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                    <h4 className="day-title">
                      {day}
                    </h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {isToday && <span className="badge-today">Today</span>}
                      <span className="people-count">
                        {BREAK_SCHEDULE[day].length} People
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    {BREAK_SCHEDULE[day].map((slot, i) => (
                      <div key={i} className="break-slot">
                        <strong className="slot-person">{slot.person}</strong>
                        <span className="slot-time">
                          {slot.time}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function AnnouncementPanel({ onOpenModal, hideHeader = false }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filteredAnnouncements = ANNOUNCEMENTS_DATA.map(rel => {
    const matchingItems = rel.items.filter(item => {
      const matchesFilter = filter === 'all' || item.type === filter;
      const matchesSearch = !search.trim() ||
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.desc.toLowerCase().includes(search.toLowerCase()) ||
        rel.title.toLowerCase().includes(search.toLowerCase());
      return matchesFilter && matchesSearch;
    });
    return { ...rel, items: matchingItems };
  }).filter(rel => rel.items.length > 0);

  return (
    <div className="announcement-feed">
      {!hideHeader && (
        <div className="panel-header panel-header-form">
          <div>
            <p className="panel-kicker"><i className="bi bi-broadcast" aria-hidden="true"></i> System News & Updates</p>
            <h3>Announcements</h3>
            <p className="panel-subtitle">Explore latest features, enhancements, and workflow improvements.</p>
          </div>
          {onOpenModal && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={onOpenModal}
              title="Open in Fullscreen Modal"
              style={{ fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}
            >
              <i className="bi bi-arrows-fullscreen" aria-hidden="true"></i> Full View
            </button>
          )}
        </div>
      )}

      {/* ⚠️ CRITICAL BROWSER CACHE ADVISORY BANNER */}
      <div className="announcement-cache-warning" role="alert">
        <div className="cache-warning-icon">
          <i className="bi bi-shield-exclamation" aria-hidden="true"></i>
        </div>
        <div className="cache-warning-content">
          <h4 className="cache-warning-title">
            ⚠️ Critical Reminder: Do Not Delete or Erase Browser Cache (Chrome & Edge)
          </h4>
          <p className="cache-warning-text">
            Your tickets and drafts are currently saved in your browser cache. Please <strong>do not delete or erase the cache in Google Chrome or Microsoft Edge</strong>. If you delete your cache or site data, <strong>your saved data and tickets will be permanently deleted</strong>.
          </p>
        </div>
      </div>

      <div className="announcement-toolbar">
        <div className="announcement-search-wrap">
          <i className="bi bi-search" aria-hidden="true"></i>
          <input
            type="text"
            className="announcement-search-input"
            placeholder="Search updates, features, improvements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search announcements"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              title="Clear search"
            >
              <i className="bi bi-x-circle-fill" aria-hidden="true"></i>
            </button>
          )}
        </div>

        <div className="announcement-filter-chips" role="group" aria-label="Filter updates by category">
          <button
            type="button"
            className={`filter-chip ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All Updates
          </button>
          <button
            type="button"
            className={`filter-chip ${filter === 'warning' ? 'active' : ''}`}
            onClick={() => setFilter('warning')}
          >
            ⚠️ Notices
          </button>
          <button
            type="button"
            className={`filter-chip ${filter === 'feature' ? 'active' : ''}`}
            onClick={() => setFilter('feature')}
          >
            ✨ New Features
          </button>
          <button
            type="button"
            className={`filter-chip ${filter === 'improvement' ? 'active' : ''}`}
            onClick={() => setFilter('improvement')}
          >
            🚀 Improvements
          </button>
          <button
            type="button"
            className={`filter-chip ${filter === 'ui' ? 'active' : ''}`}
            onClick={() => setFilter('ui')}
          >
            🎨 UI / UX
          </button>
        </div>
      </div>

      {filteredAnnouncements.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '30px 16px', color: 'var(--text-muted)', background: 'var(--bg-soft)', borderRadius: 'var(--r-md)', border: '1px dashed var(--line)' }}>
          <i className="bi bi-search" style={{ fontSize: '1.8rem', display: 'block', marginBottom: '8px', opacity: 0.5 }}></i>
          No updates found matching "<strong>{search}</strong>".
        </div>
      ) : (
        filteredAnnouncements.map(rel => (
          <article key={rel.id} className={`announcement-release-card ${rel.isLatest ? 'is-latest' : ''}`}>
            <div className="release-card-top">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="release-version-tag">{rel.version}</span>
                <span className="release-date-text">{stripMonthDayComma(rel.date)}</span>
              </div>
              {rel.isLatest && (
                <span className="release-badge-latest">
                  <i className="bi bi-stars me-1" aria-hidden="true"></i> {rel.badge}
                </span>
              )}
            </div>

            <div>
              <h4 className="release-title">{rel.title}</h4>
            </div>

            <div className="release-items-list">
              {rel.items.map((item, idx) => (
                <div key={idx} className={`release-item-row ${item.type === 'warning' ? 'is-warning' : ''}`}>
                  <div className="release-item-icon">
                    <i className={`bi ${item.icon}`} aria-hidden="true"></i>
                  </div>
                  <div className="release-item-content">
                    <div className="release-item-header">
                      <h5 className="release-item-title">{item.title}</h5>
                      <span className="release-item-tag">{item.tag}</span>
                    </div>
                    <p className="release-item-desc">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </article>
        ))
      )}
    </div>
  );
}

function AnnouncementPage({ onBackToDashboard }) {
  const currentVersion = ANNOUNCEMENTS_DATA[0]?.version || 'v2.33.6';

  return (
    <div className="announcement-page">
      <div className="announcement-page-header">
        <div>
          <div className="announcement-kicker">
            <span className="kicker-pill"><i className="bi bi-broadcast me-1" aria-hidden="true"></i> System News & Updates</span>
          </div>
          <h1>System Announcements</h1>
          <p className="panel-subtitle">Official release updates, new tools, and upcoming platform improvements.</p>
        </div>
        <button
          type="button"
          className="announcement-back-btn"
          onClick={onBackToDashboard}
          title="Return to Ticketing Dashboard"
        >
          <i className="bi bi-arrow-left" aria-hidden="true"></i> Back to Dashboard
        </button>
      </div>

      {/* Quick stats strip */}
      <div className="announcement-stats-strip">
        <div className="announcement-stat-box">
          <span className="announcement-stat-label">Current Version</span>
          <span className="announcement-stat-val">{currentVersion}</span>
        </div>
        <div className="announcement-stat-box">
          <span className="announcement-stat-label">Latest Release</span>
          <span className="announcement-stat-val">Sep 28 2026</span>
        </div>
        <div className="announcement-stat-box">
          <span className="announcement-stat-label">New Features</span>
          <span className="announcement-stat-val">15 Updates</span>
        </div>
        <div className="announcement-stat-box">
          <span className="announcement-stat-label">System Status</span>
          <span className="announcement-stat-val" style={{ color: 'var(--teal-600)' }}>● Operational</span>
        </div>
      </div>

      {/* Announcement feed with search & category filters */}
      <AnnouncementPanel hideHeader={true} />
    </div>
  );
}

function AnnouncementModal({ onClose }) {
  return (
    <div className="break-modal-overlay" onClick={onClose}>
      <div className="announcement-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="break-modal-header">
          <div>
            <h2 className="modal-title modal-title-row">
              <i className="bi bi-megaphone-fill text-teal" aria-hidden="true"></i> System Announcements & Changelog
            </h2>
            <p className="modal-subtitle">
              Official update log, feature additions, and platform improvements
            </p>
          </div>
          <button onClick={onClose} className="break-close-btn icon-close" aria-label="Close announcements modal" title="Close">
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        <div style={{ padding: '24px' }}>
          <AnnouncementPanel />
        </div>
      </div>
    </div>
  );
}

// ==========================================
// ✅ SIDEBAR BREAK CARD (DAYOFF / 1 HR BREAK)
// ==========================================

function SidebarBreakCard() {
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const [selectedPerson, setSelectedPerson] = useState(localStorage.getItem('myBreakPerson') || '');
  const [todayBreak, setTodayBreak] = useState('--:--');
  const [selectedDateStr, setSelectedDateStr] = useState('');

  useEffect(() => {
    const supportEl = document.getElementById('creditcard-support');
    const syncFromForm = (e) => {
      const val = e.target.value;
      setSelectedPerson(val);
      localStorage.setItem('myBreakPerson', val);
    };

    if (supportEl) {
      setTimeout(() => {
        if (supportEl.value && supportEl.value !== selectedPerson) {
          setSelectedPerson(supportEl.value);
          localStorage.setItem('myBreakPerson', supportEl.value);
        }
      }, 500);

      supportEl.addEventListener('input', syncFromForm);
      supportEl.addEventListener('change', syncFromForm);
    }

    return () => {
      if (supportEl) {
        supportEl.removeEventListener('input', syncFromForm);
        supportEl.removeEventListener('change', syncFromForm);
      }
    };
  }, []);

  useEffect(() => {
    const dateEl = document.getElementById('creditcard-date');
    const syncDateFromForm = (e) => {
      setSelectedDateStr(e.target.value);
    };

    if (dateEl) {
      setTimeout(() => {
        if (dateEl.value) {
          setSelectedDateStr(dateEl.value);
        }
      }, 500);

      dateEl.addEventListener('input', syncDateFromForm);
      dateEl.addEventListener('change', syncDateFromForm);
    }

    return () => {
      if (dateEl) {
        dateEl.removeEventListener('input', syncDateFromForm);
        dateEl.removeEventListener('change', syncDateFromForm);
      }
    };
  }, []);

  let activeDate = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
  if (selectedDateStr) {
    const [y, m, d] = selectedDateStr.split('-');
    if (y && m && d) {
      activeDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    }
  }

  const currentDayName = dayNames[activeDate.getDay()];
  const currentDateString = stripMonthDayComma(activeDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));

  useEffect(() => {
    if (selectedPerson && BREAK_SCHEDULE[currentDayName]) {
      const schedule = BREAK_SCHEDULE[currentDayName].find(s => {
        const schedName = s.person.toUpperCase();
        const myName = selectedPerson.toUpperCase();
        return schedName.includes(myName) || myName.includes(schedName);
      });
      setTodayBreak(schedule ? schedule.time : 'DAYOFF');
    } else if (selectedPerson) {
      setTodayBreak('Off / Weekend');
    } else {
      setTodayBreak('--:--');
    }
  }, [selectedPerson, currentDayName]);

  const handlePersonChange = (e) => {
    const val = e.target.value;
    setSelectedPerson(val);
    localStorage.setItem('myBreakPerson', val);

    const supportEl = document.getElementById('creditcard-support');
    if (supportEl) {
      supportEl.value = val;
      supportEl.dispatchEvent(new Event('input', { bubbles: true }));
      supportEl.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  return (
    <div className="sidebar-break-card stat-card violet" title="1 Hour Break Schedule">
      <div className="sidebar-break-top">
        <span className="sidebar-break-title">
          <i className="bi bi-cup-hot" aria-hidden="true"></i> 1 HR BREAK
        </span>
        <select
          value={selectedPerson}
          onChange={handlePersonChange}
          className="break-name-select"
          aria-label="Select your name"
        >
          <option value="">-- Name --</option>
          <option value="HANZ">HANZ</option>
          <option value="CHARLES">CHARLES</option>
          <option value="KENNETH">KENNETH</option>
          <option value="ADI">ADI</option>
          <option value="TATI">TATI</option>
          <option value="RONIE">RONIE</option>
          <option value="SEAN">SEAN</option>
          <option value="MAT">MAT</option>
          <option value="ZEL">ZEL</option>
          <option value="JR">JR</option>
          <option value="YASMINE">YASMINE</option>
          <option value="GABRIEL">GABRIEL</option>
          <option value="ERNEST">ERNEST</option>
          <option value="REGS">REGS</option>
          <option value="NICHOLLE">NICHOLLE</option>
          <option value="EJ">EJ</option>
          <option value="ANTHONY">ANTHONY</option>
        </select>
      </div>
      <div className="sidebar-break-date">
        {currentDayName}, {currentDateString}
      </div>
      <div className="stat-value stat-value-break">
        {selectedPerson ? todayBreak : (<>Select name <i className="bi bi-hand-index stat-select-arrow" aria-hidden="true"></i></>)}
      </div>
    </div>
  );
}

// ==========================================
// ✅ SIDEBAR & NAVIGATION
// ==========================================

function Sidebar({
  isCollapsed,
  onToggleCollapse,
  onOpenTemplates,
  onOpenBreakSchedule,
  currentView = 'dashboard',
  onSelectView,
  isYouTubePlaying = false,
  isYouTubePaused = false,
  currentUserName = '',
  onEditName
}) {
  const [userName, setUserName] = useState(() => currentUserName || getCurrentUserName() || '');
  const [pendingCount, setPendingCount] = useState(0);

  const [isSecretOpen, setIsSecretOpen] = useState(() => {
    try {
      const saved = localStorage.getItem('sidebar_secret_open');
      if (saved !== null) return saved === 'true';
    } catch { }
    return false;
  });

  // Automatically expand if currently viewing youtube (Music) tab
  useEffect(() => {
    if (currentView === 'youtube') {
      setIsSecretOpen(true);
    }
  }, [currentView]);

  const handleToggleSecret = () => {
    setIsSecretOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sidebar_secret_open', next ? 'true' : 'false');
      } catch { }
      return next;
    });
  };

  useEffect(() => {
    const updatePendingCount = () => {
      try {
        const summary = getPendingTasksSummary();
        setPendingCount(summary.pending);
      } catch (e) { }
    };
    updatePendingCount();
    window.addEventListener('storage', updatePendingCount);
    window.addEventListener('pending_tasks_changed', updatePendingCount);
    const interval = setInterval(updatePendingCount, 3000);
    return () => {
      window.removeEventListener('storage', updatePendingCount);
      window.removeEventListener('pending_tasks_changed', updatePendingCount);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (currentUserName) {
      setUserName(currentUserName);
    }
  }, [currentUserName]);

  useEffect(() => {
    const handleNameChanged = (e) => {
      if (e.detail?.name) {
        setUserName(e.detail.name);
      }
    };
    window.addEventListener('reminder_user_name_changed', handleNameChanged);
    return () => window.removeEventListener('reminder_user_name_changed', handleNameChanged);
  }, []);

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isMobileView, setIsMobileView] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth <= 1100);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!isMobileView) setIsMobileNavOpen(false);
  }, [isMobileView]);

  const [isDarkTheme, setIsDarkTheme] = useState(() => {
    const saved = localStorage.getItem('theme_creditcard');
    return saved !== 'light';
  });

  const toggleTheme = () => {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem('theme_creditcard', isDark ? 'dark' : 'light');
    setIsDarkTheme(isDark);
  };

  const handleNavAction = (action) => {
    if (typeof action === 'function') action();
    if (isMobileView) setIsMobileNavOpen(false);
  };

  return (
    <aside className={`sidebar ${isCollapsed ? 'is-collapsed' : ''} ${isMobileView && isMobileNavOpen ? 'mobile-open' : ''}`} aria-label="Primary navigation">
      {/* Edge toggle pill button on the middle of the dividing line */}
      <button
        type="button"
        className="sidebar-edge-toggle"
        onClick={onToggleCollapse}
        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <i className={`bi ${isCollapsed ? 'bi-chevron-right' : 'bi-chevron-left'}`} aria-hidden="true"></i>
      </button>

      <div className="sidebar-inner">
        <div className="sidebar-top">
          <div className="logo" title="PH Portal v2.33.6">
            <img src={appLogo} alt="Logo" className="sidebar-logo-img" />
            <div className="logo-content">
              <span className="logo-text">PH Portal</span>
              <span className="logo-version">v2.33.6</span>
            </div>
          </div>
          <div className="sidebar-actions">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={isDarkTheme ? "Switch to light mode" : "Switch to dark mode"}
              title={isDarkTheme ? "Switch to light mode" : "Switch to dark mode"}
            >
              <i className={`bi ${isDarkTheme ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`} aria-hidden="true"></i>
            </button>
            {isMobileView && (
              <button
                type="button"
                className="sidebar-toggle"
                onClick={() => setIsMobileNavOpen((prev) => !prev)}
                aria-label={isMobileNavOpen ? "Close navigation" : "Open navigation"}
                title={isMobileNavOpen ? "Close navigation" : "Open navigation"}
              >
                <i className={`bi ${isMobileNavOpen ? 'bi-x-lg' : 'bi-list'}`} aria-hidden="true"></i>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible content on mobile: Nav, Break Card, User foot, Gemini Key */}
        <div className={`sidebar-collapse-content ${isMobileView && !isMobileNavOpen ? 'is-closed' : 'is-open'}`}>
          <nav className={`nav-list ${isMobileView && !isMobileNavOpen ? 'nav-list-collapsed' : 'nav-list-open'}`} aria-label="Primary">
            <button
              className={`nav-item ${currentView === 'dashboard' ? 'active' : ''}`}
              onClick={() => handleNavAction(() => {
                onSelectView && onSelectView('dashboard');
                window.switchToTab && window.switchToTab('creditcard');
              })}
              aria-current={currentView === 'dashboard' ? 'page' : undefined}
              title="Dashboard"
            >
              <i className="bi bi-speedometer2 me-2" aria-hidden="true"></i>
              <span className="nav-text">Dashboard</span>
            </button>

            <button className="nav-item" onClick={() => handleNavAction(onOpenTemplates)} title="TID Templates">
              <i className="bi bi-clipboard-data me-2" aria-hidden="true"></i>
              <span className="nav-text">TID Templates</span>
            </button>
            <button className="nav-item" onClick={() => handleNavAction(onOpenBreakSchedule)} title="Break Schedule">
              <i className="bi bi-cup-hot me-2" aria-hidden="true"></i>
              <span className="nav-text">Break Schedule</span>
            </button>

            {/* Dedicated Announcement Tab */}
            <button
              className={`nav-item ${currentView === 'announcement' ? 'active' : ''}`}
              onClick={() => handleNavAction(() => {
                onSelectView && onSelectView('announcement');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              })}
              aria-current={currentView === 'announcement' ? 'page' : undefined}
              title="Announcement"
            >
              <i className="bi bi-megaphone me-2" aria-hidden="true"></i>
              <span className="nav-text">Announcement</span>
            </button>

            {/* Dedicated Pending Tasks Tab */}
            <button
              id="nav-pending-tasks"
              className={`nav-item ${currentView === 'pending' ? 'active' : ''}`}
              onClick={() => handleNavAction(() => {
                onSelectView && onSelectView('pending');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              })}
              aria-current={currentView === 'pending' ? 'page' : undefined}
              title="Pending Tasks & Handover"
            >
              <i className="bi bi-hourglass-split me-2" aria-hidden="true" style={{ color: '#f59e0b' }}></i>
              <span className="nav-text">Pending</span>
              {pendingCount > 0 && (
                <span className="nav-item-badge-pending" title={`${pendingCount} active pending task(s)`}>
                  {pendingCount}
                </span>
              )}
            </button>

            {/* Dedicated Shift Report Tab */}
            <button
              className={`nav-item ${currentView === 'shift-report' ? 'active' : ''}`}
              onClick={() => handleNavAction(() => {
                onSelectView && onSelectView('shift-report');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              })}
              aria-current={currentView === 'shift-report' ? 'page' : undefined}
              title="Shift Report"
            >
              <i className="bi bi-file-earmark-bar-graph me-1" aria-hidden="true"></i>
              <span className="nav-text">Shift Report</span>
            </button>

            {/* Dedicated Schedule Plotting Tab */}
            <button
              id="nav-schedule-plotting"
              className={`nav-item ${currentView === 'schedule' ? 'active' : ''}`}
              onClick={() => handleNavAction(() => {
                onSelectView && onSelectView('schedule');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              })}
              aria-current={currentView === 'schedule' ? 'page' : undefined}
              title="Schedule Plotting"
            >
              <i className="bi bi-calendar3-range me-2" aria-hidden="true" style={{ color: '#0ea5e9' }}></i>
              <span className="nav-text">Schedule Plotting</span>
              <span className="nav-item-badge" style={{ background: 'rgba(14, 165, 233, 0.15)', color: '#0ea5e9' }}>ROSTER</span>
            </button>

            {/* Tools Tab */}
            {/* Dedicated Knowledge Base Tab */}
            <button
              id="nav-knowledge-base"
              className={`nav-item ${currentView === 'knowledge-base' ? 'active' : ''}`}
              onClick={() => handleNavAction(() => {
                onSelectView && onSelectView('knowledge-base');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              })}
              aria-current={currentView === 'knowledge-base' ? 'page' : undefined}
              title="Knowledge Base"
            >
              <i className="bi bi-journal-bookmark me-2" aria-hidden="true"></i>
              <span className="nav-text">Knowledge Base</span>
            </button>

            <button
              id="nav-tools"
              className={`nav-item ${currentView === 'tools' ? 'active' : ''}`}
              onClick={() => handleNavAction(() => {
                onSelectView && onSelectView('tools');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              })}
              aria-current={currentView === 'tools' ? 'page' : undefined}
              title="Tools"
            >
              <i className="bi bi-tools me-1" aria-hidden="true"></i>
              <span className="nav-text">Tools</span>
              <span className="nav-item-badge">BETA</span>
            </button>

            {/* 🔒 Secret Tab with Dropdown for Music */}
            <div className={`nav-secret-group ${isSecretOpen ? 'is-open' : ''}`}>
              <button
                id="nav-secret-toggle"
                type="button"
                className={`nav-item nav-secret-toggle ${currentView === 'youtube' ? 'has-active-child' : ''} ${isSecretOpen ? 'is-expanded' : ''}`}
                onClick={() => {
                  if (isCollapsed) {
                    handleNavAction(() => {
                      onSelectView && onSelectView('youtube');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    });
                  } else {
                    handleToggleSecret();
                  }
                }}
                aria-expanded={isSecretOpen}
                title={
                  isCollapsed
                    ? (isYouTubePlaying ? "Secret: Music (Playing)" : isYouTubePaused ? "Secret: Music (Paused)" : "Secret: Music")
                    : (isSecretOpen ? "Collapse Secret Menu" : "Expand Secret Menu")
                }
              >
                <i className="bi bi-shield-lock me-2 nav-secret-icon" aria-hidden="true" style={{ color: '#8b5cf6' }}></i>
                <span className="nav-text">Secret</span>
                {isYouTubePlaying ? (
                  <span className="nav-secret-pulse-dot is-playing" title="Music Playing in Secret"></span>
                ) : isYouTubePaused ? (
                  <span className="nav-secret-pulse-dot is-paused" title="Music Paused in Secret"></span>
                ) : null}
                <span className="nav-item-badge nav-item-badge-secret ms-auto">SECRET</span>
                {!isCollapsed && (
                  <i className={`bi ${isSecretOpen ? 'bi-chevron-up' : 'bi-chevron-down'} nav-secret-chevron ms-1`} aria-hidden="true"></i>
                )}
              </button>

              {/* Submenu Dropdown containing Music */}
              {isSecretOpen && !isCollapsed && (
                <div className="nav-secret-dropdown">
                  <button
                    id="nav-youtube"
                    className={`nav-item nav-sub-item ${currentView === 'youtube' ? 'active' : ''}`}
                    onClick={() => handleNavAction(() => {
                      onSelectView && onSelectView('youtube');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    })}
                    aria-current={currentView === 'youtube' ? 'page' : undefined}
                    title={isYouTubePlaying ? "Music (Playing)" : isYouTubePaused ? "Music (Paused)" : "Music"}
                  >
                    <i className="bi bi-music-note-beamed me-2 nav-youtube-icon" aria-hidden="true"></i>
                    <span className="nav-text">Music</span>
                    {isYouTubePlaying ? (
                      <span className="nav-youtube-pulse ms-auto" title="Playing">
                        <span className="pulse-bar bar-1"></span>
                        <span className="pulse-bar bar-2"></span>
                        <span className="pulse-bar bar-3"></span>
                      </span>
                    ) : isYouTubePaused ? (
                      <span className="nav-youtube-pulse is-paused ms-auto" title="Paused">
                        <i className="bi bi-pause-fill text-warning" style={{ fontSize: '11px' }}></i>
                      </span>
                    ) : null}
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* ☕ DAYOFF / 1 HR Break Card positioned at bottom of left panel */}
          <SidebarBreakCard />

          <div
            className={`sidebar-foot ${onEditName ? 'clickable' : ''}`}
            onClick={onEditName}
            title={userName ? `Logged in as ${userName} (Click to change name)` : 'Click to enter your name'}
          >
            <span className="sidebar-foot-full">
              Logged in as <strong>{userName || 'Support'}</strong>
              {onEditName && (
                <i className="bi bi-pencil-square ms-1" style={{ fontSize: '0.72rem', opacity: 0.6 }} aria-hidden="true"></i>
              )}
            </span>
            <span className="sidebar-foot-compact" title={`Logged in as ${userName || 'Support'}`}>
              <i className="bi bi-person-circle" aria-hidden="true"></i>
            </span>
          </div>
          <div className="sidebar-key">
            <button id="saveGeminiKeyBtn" className="btn btn-sm btn-primary sidebar-key-btn" title="Set Gemini API Key" style={{ marginTop: 8, width: '100%' }}>
              <i className="bi bi-key-fill sidebar-key-icon me-1" aria-hidden="true"></i>
              <span className="sidebar-key-text">Set Gemini API Key</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

// ==========================================
// ✅ HEADER (KASAMA ANG SEARCH) & SEPARATE PIC DIV
// ==========================================

// ==========================================
// ✅ HEADER (KASAMA ANG SEARCH) & SEPARATE PIC DIV
// ==========================================

// ==========================================
// ✅ HEADER (KASAMA ANG SEARCH) & SEPARATE PIC DIV
// ==========================================

// ==========================================
// ✅ HEADER (KASAMA ANG SEARCH) & SEPARATE PIC DIV
// ==========================================

function Header() {
  const [query, setQuery] = useState('');
  const [matchCount, setMatchCount] = useState(null);

  useEffect(() => {
    // Expose global clear function for other components/controller
    window.clearGlobalSearch = () => {
      setQuery('');
      setMatchCount(null);
      if (window.handleGlobalSearch) {
        window.handleGlobalSearch('');
      }
      const input = document.getElementById('headerSearch');
      if (input) input.value = '';
    };

    // Callback for controller to report matching ticket count
    window.updateSearchMatchCount = (count) => {
      setMatchCount(count);
    };

    // Keyboard shortcut: Cmd+K (Mac) or Ctrl+K (Windows/Linux)
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (window.switchToDashboardView) window.switchToDashboardView();
        const input = document.getElementById('headerSearch');
        if (input) {
          input.focus();
          input.select();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      delete window.clearGlobalSearch;
      delete window.updateSearchMatchCount;
    };
  }, []);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    if (!val.trim()) {
      setMatchCount(null);
    }
    if (window.switchToDashboardView) {
      window.switchToDashboardView();
    }
    if (window.handleGlobalSearch) {
      window.handleGlobalSearch(val);
    }
  };

  const handleClear = () => {
    if (window.clearGlobalSearch) {
      window.clearGlobalSearch();
    }
    const input = document.getElementById('headerSearch');
    if (input) {
      input.focus();
    }
  };

  return (
    <header className="app-header">
      <div className="header-left">
        <div className="header-brand-wrap">
          <img src={appLogo} alt="CC Support Logo" className="header-logo-img" />
          <div className="header-titles">
            <h1>Credit Card Support Center</h1>
          </div>
        </div>
      </div>
      <div className="header-actions">
        <div className="header-search-wrap">
          <i className="bi bi-search header-search-icon" aria-hidden="true"></i>
          <input
            id="headerSearch"
            type="text"
            role="searchbox"
            value={query}
            className="header-search"
            placeholder="Search tickets, stores, MID..."
            aria-label="Search tickets, stores, or MID"
            onChange={handleChange}
            onFocus={() => {
              if (window.switchToDashboardView) window.switchToDashboardView();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                handleClear();
                e.target.blur();
              }
            }}
          />
          {query.trim() ? (
            <div className="header-search-actions">
              {matchCount !== null && (
                <span className="header-search-count" title={`${matchCount} matching ticket(s)`}>
                  {matchCount}
                </span>
              )}
              <button
                type="button"
                className="header-search-clear-btn"
                onClick={handleClear}
                title="Clear search (Esc)"
                aria-label="Clear search"
              >
                <i className="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            </div>
          ) : null}
        </div>
        <button
          className="team-chip"
          onClick={() => window.openTeamPhoto && window.openTeamPhoto()}
          title="View team hierarchy"
          type="button"
        >
          <img src={appLogo} alt="Team Logo" className="team-chip-avatar" />
          <span className="team-chip-label">Team</span>
        </button>
      </div>
    </header>
  );
}


// ==========================================
// DASHBOARD STATS GRID (6 METRICS)
// ==========================================

function DashboardGrid() {
  const [isPendingHovered, setIsPendingHovered] = useState(false);
  const [pendingList, setPendingList] = useState([]);
  const hoverTimeoutRef = useRef(null);

  const loadPendingTickets = () => {
    setPendingList(window.getPendingTickets?.() ?? []);
  };

  const handlePendingMouseEnter = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    loadPendingTickets();
    setIsPendingHovered(true);
  };

  const handlePendingMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setIsPendingHovered(false);
    }, 140);
  };

  return (
    <section className="dashboard-grid compact" aria-label="Ticket dashboard summary">
      {/* 1. YOUR TICKETS */}
      <div className="stat-card hero is-clickable" title="Overall total number of tickets" onClick={() => window.showAllTickets && window.showAllTickets()}>
        <div className="stat-label">
          <i className="bi bi-collection-fill" aria-hidden="true"></i> Your Tickets
        </div>
        <div className="stat-value" id="dashboardYourTickets">0</div>
        <svg className="stat-sparkline" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="0,18 12,14 24,16 36,8 48,12 60,5 72,9 84,3 100,7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {/* 2. YESTERDAY TICKETS */}
      <div className="stat-card slate is-clickable" title="Click to view yesterday's tickets" onClick={() => window.setFilterToYesterday && window.setFilterToYesterday()}>
        <div className="stat-label">
          <i className="bi bi-clock-history" aria-hidden="true"></i> Yesterday Tickets
        </div>
        <div className="stat-value" id="dashboardYesterdayTickets">0</div>
        <svg className="stat-sparkline" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="0,16 12,14 24,15 36,11 48,13 60,8 72,10 84,6 100,8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {/* 3. TODAY TICKETS */}
      <div className="stat-card accent is-clickable" title="Click to view today's tickets" onClick={() => window.setFilterToToday && window.setFilterToToday()}>
        <div className="stat-label">
          <i className="bi bi-calendar2-check-fill" aria-hidden="true"></i> Today Tickets
        </div>
        <div className="stat-value" id="dashboardTodayTickets">0</div>
        <svg className="stat-sparkline" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="0,18 12,14 24,16 36,8 48,12 60,5 72,9 84,3 100,7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {/* 4. RESOLVED */}
      <div className="stat-card success is-clickable" title="Click to filter by Resolved" onClick={() => window.filterByStatus && window.filterByStatus('RESOLVED')}>
        <div className="stat-label">
          <i className="bi bi-check-circle-fill" aria-hidden="true"></i> Resolved
        </div>
        <div className="stat-value" id="dashboardResolvedTickets">0</div>
        <svg className="stat-sparkline" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="0,16 12,12 24,14 36,10 48,12 60,7 72,9 84,4 100,6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {/* 5. BACKEND */}
      <div
        className="stat-card violet is-clickable"
        title="Click to filter by Backend (Other Task)"
        onClick={() => window.filterByStatus && window.filterByStatus('OTHER TASK')}
      >
        <div className="stat-label">
          <i className="bi bi-cpu-fill" aria-hidden="true"></i> Backend
        </div>
        <div className="stat-value" id="dashboardBackendTickets">0</div>
        <svg className="stat-sparkline" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="0,15 12,18 24,10 36,14 48,9 60,13 72,8 84,11 100,6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {/* 6. PENDING */}
      <div
        className="stat-card warning is-clickable pending-card-wrap"
        title="Click to filter by Pending · Hover to view pending ticket numbers"
        onClick={() => window.filterByStatus && window.filterByStatus('PENDING')}
        onMouseEnter={handlePendingMouseEnter}
        onMouseLeave={handlePendingMouseLeave}
      >
        <div className="stat-label">
          <i className="bi bi-hourglass-split" aria-hidden="true"></i> Pending
        </div>
        <div className="stat-value" id="dashboardPendingTickets">0</div>
        <svg className="stat-sparkline" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="0,20 12,18 24,16 36,14 48,16 60,12 72,14 84,10 100,12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        {/* Hover Popover showing all pending tickets */}
        {isPendingHovered && (
          <div
            className="pending-popover"
            onClick={(e) => e.stopPropagation()}
            onMouseEnter={handlePendingMouseEnter}
            onMouseLeave={handlePendingMouseLeave}
          >
            <div className="pending-popover-header">
              <div className="pending-popover-title">
                <i className="bi bi-hourglass-split" aria-hidden="true"></i>
                <span>Pending Tickets</span>
                <span className="pending-count-badge">{pendingList.length}</span>
              </div>
              <span className="pending-popover-hint">{pendingList.length === 1 ? '1 ticket' : `${pendingList.length} tickets`}</span>
            </div>

            {pendingList.length === 0 ? (
              <div className="pending-popover-empty">
                <i className="bi bi-check2-circle" aria-hidden="true"></i>
                <span>No pending tickets right now</span>
              </div>
            ) : (
              <div className="pending-popover-list">
                {pendingList.map((ticket, idx) => (
                  <div
                    key={ticket.id || idx}
                    className="pending-popover-item"
                    onClick={(e) => {
                      e.stopPropagation();
                      const query = ticket.ticketNumber || ticket.store || ticket.mid;
                      if (query && window.handleGlobalSearch) {
                        window.handleGlobalSearch(query);
                        const sInput = document.getElementById('headerSearch');
                        if (sInput) sInput.value = query;
                      } else if (window.filterByStatus) {
                        window.filterByStatus('PENDING');
                      }
                    }}
                    title="Click to search and view this ticket in table"
                  >
                    <div className="pending-item-top">
                      <span className="pending-ticket-badge">
                        <i className="bi bi-ticket-perforated-fill me-1" aria-hidden="true"></i>
                        {ticket.ticketNumber ? `TICKET #: ${ticket.ticketNumber}` : 'NO TICKET #'}
                      </span>
                      {(!ticket.status || ticket.status.trim() === '') ? (
                        <span className="pending-status-pill no-status" title="This ticket has no status assigned">
                          No Status
                        </span>
                      ) : (ticket.status.toUpperCase() !== 'PENDING') ? (
                        <span className="pending-status-pill alt-status" title={`Status: ${ticket.status}`}>
                          {ticket.status}
                        </span>
                      ) : null}
                      {ticket.ticketNumber && (
                        <button
                          type="button"
                          className="pending-copy-btn"
                          title="Copy ticket number"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(ticket.ticketNumber);
                            if (window.showNotification) {
                              window.showNotification(`Copied ticket #${ticket.ticketNumber}`);
                            }
                          }}
                        >
                          <i className="bi bi-clipboard" aria-hidden="true"></i>
                        </button>
                      )}
                    </div>
                    <div className="pending-item-details">
                      <span className="pending-store-name">{ticket.store || 'Store —'}</span>
                      {ticket.mid && <span className="pending-mid">MID: {ticket.mid}</span>}
                    </div>
                    {ticket.issue && (
                      <div className="pending-item-issue" title={ticket.issue}>
                        {ticket.issue}
                      </div>
                    )}
                    <div className="pending-item-meta">
                      {ticket.date && <span className="pending-meta-date"><i className="bi bi-calendar3 me-1"></i>{ticket.date}</span>}
                      {ticket.support && <span className="pending-meta-agent"><i className="bi bi-person me-1"></i>{ticket.support}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pending-popover-footer">
              <span className="pending-footer-tip">
                <i className="bi bi-info-circle me-1"></i> Click ticket to search · Click card to filter table
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function Tabs({ currentView = 'dashboard', onSelectView }) {
  return (
    <div className="top-tabs shell-tabs">
      <button
        id="tabBtn-creditcard"
        className={`tab-btn ${currentView === 'dashboard' ? 'active' : ''}`}
        onClick={() => {
          onSelectView && onSelectView('dashboard');
          if (window.createNewTicket) {
            window.createNewTicket();
          } else if (window.switchToTab) {
            window.switchToTab('creditcard');
          }
          const formEl = document.querySelector('.left-panel');
          if (formEl) formEl.scrollIntoView({ behavior: 'smooth' });
          const ticketNumEl = document.getElementById('creditcard-ticketNumber');
          if (ticketNumEl) ticketNumEl.focus();
        }}
        title="Create a new ticket"
      >
        + New Ticket
      </button>
    </div>
  );
}

function LeftPanel() {
  return (
    <div className="left-panel">
      <div className="panel-header panel-header-form">
        <div>
          <p className="panel-kicker">Ticket intake</p>
          <h3>Ticket form</h3>
        </div>
      </div>
      <table>
        <tbody>
          <tr>
            <th><label htmlFor="creditcard-ticketNumber">TICKET #</label></th>
            <td><input type="text" id="creditcard-ticketNumber" className="no-uppercase" placeholder="Enter Ticket #" /></td>
          </tr>
          <tr>
            <th><label htmlFor="creditcard-date">DATE</label></th>
            <td><input type="date" id="creditcard-date" /></td>
          </tr>
          <tr>
            <th><label htmlFor="creditcard-shift">SHIFT SCHEDULE</label></th>
            <td>
              <select id="creditcard-shift">
                <option value="">-- SELECT --</option>
                <option value="9PM - 8AM">9PM - 8AM</option>
                <option value="7:30AM - 6:30PM">5AM - 2PM</option>
                <option value="6PM - 5AM">2PM - 11PM</option>
              </select>
            </td>
          </tr>
          <tr>
            <th><label htmlFor="creditcard-support">SUPPORT NAME *</label></th>
            <td>
              <select id="creditcard-support" className="required-field no-uppercase">
                <option value="">-- SELECT NAME --</option>
                <option value="HANZ">HANZ</option>
                <option value="CHARLES">CHARLES</option>
                <option value="KENNETH">KENNETH</option>
                <option value="ADI">ADI</option>
                <option value="TATI">TATI</option>
                <option value="RONIE">RONIE</option>
                <option value="SEAN">SEAN</option>
                <option value="MAT">MAT</option>
                <option value="ZEL">ZEL</option>
                <option value="JR">JR</option>
                <option value="YASMINE">YASMINE</option>
                <option value="GABRIEL">GABRIEL</option>
                <option value="ERNEST">ERNEST</option>
                <option value="REGS">REGS</option>
                <option value="NICHOLLE">NICHOLLE</option>
                <option value="EJ">EJ</option>
                <option value="ANTHONY">ANTHONY</option>
              </select>
            </td>
          </tr>
          {/* ✅ SEARCH STORE FIELD */}
          <tr>
            <th><label htmlFor="creditcard-store-search"><i className="bi bi-search" aria-hidden="true"></i> SEARCH STORE</label></th>
            <td>
              <div className="combobox-wrapper" style={{ position: 'relative' }}>
                <input
                  type="text"
                  id="creditcard-store-search"
                  className="combobox-input no-uppercase"
                  placeholder="Type Store Name or MID..."
                  autoComplete="off"
                  aria-label="Search store or MID"
                />
                <div id="creditcard-store-search-suggestions" className="combobox-suggestions"></div>
              </div>
            </td>
          </tr>
          <tr>
            <th><label htmlFor="creditcard-store">STORE NAME *</label></th>
            <td><input type="text" id="creditcard-store" className="required-field" /></td>
          </tr>
          <tr>
            <th><label htmlFor="creditcard-mid">MID *</label></th>
            <td><input type="text" id="creditcard-mid" className="required-field" /></td>
          </tr>
          <tr>
            <th><label htmlFor="creditcard-merchant">MERCHANT NAME</label></th>
            <td><input type="text" id="creditcard-merchant" /></td>
          </tr>
          <tr>
            <th><label htmlFor="creditcard-contactNumber">CONTACT #</label></th>
            <td><input type="text" id="creditcard-contactNumber" className="no-uppercase" maxLength={14} /></td>
          </tr>
          <tr>
            <th><label htmlFor="creditcard-issue">ISSUE</label></th>
            <td><textarea id="creditcard-issue" className="no-uppercase" rows={2}></textarea></td>
          </tr>
          <tr>
            <th><label htmlFor="creditcard-escalated">ESCALATED</label></th>
            <td><input type="text" id="creditcard-escalated" className="no-uppercase" /></td>
          </tr>
          <tr>
            <th><label htmlFor="creditcard-status">STATUS</label></th>
            <td>
              <div className="combobox-wrapper" style={{ position: 'relative' }}>
                <input
                  type="text"
                  id="creditcard-status-combobox"
                  className="combobox-input no-uppercase"
                  autoComplete="off"
                  placeholder="Type or select status"
                  aria-label="Status"
                  style={{ paddingRight: '28px' }}
                  onClick={() => {
                    const suggestions = document.getElementById('creditcard-status-suggestions');
                    if (suggestions) suggestions.style.display = 'block';
                  }}
                />
                <input type="hidden" id="creditcard-status" />

                {/* OPTION TEMPLATES FOR 'OTHER TASK' */}
                <div id="creditcard-other-task-container" style={{ display: 'none', marginTop: '5px' }}>
                  <select id="creditcard-other-task-select" className="combobox-input no-uppercase">
                    <option value="">-- SELECT OTHER TASK TEMPLATE --</option>
                    <option value="DEJAVOO TID ">DEJAVOO TID </option>
                    <option value="VALOR TID">VALOR TID </option>
                    <option value="CLOVER DEPROVISIONED">CLOVER DEPROVISIONED</option>
                    <option value="BANK CHANGE">BANK CHANGE</option>
                    <option value="DEJAVOO PROGRAMMING">DEJAVOO PROGRAMMING</option>
                    <option value="TSYS V2 DEJAVOO PROGRAMMING">TSYS V2 DEJAVOO PROGRAMMING</option>
                    <option value="LEADS CREATION">LEADS CREATION</option>
                    <option value="DISPUTE LETTER">DISPUTE LETTER</option>
                    <option value="FILLING TSYS V2">FILLING TSYS V2</option>
                    <option value="1099-K REPORT">1099-K REPORT</option>
                    <option value="RETURN LABEL">RETURN LABEL</option>
                    <option value="CLOSE ACCOUNT FISERV">CLOSE ACCOUNT FISERV</option>
                    <option value="CLOVER PROVISION">CLOVER PROVISION</option>
                    <option value="CLOVER DEPROVISIONED">CLOVER DEPROVISIONED</option>
                    <option value="PROGRAM PAX S300 PROGRAMMING">PROGRAM PAX S300 PROGRAMMING</option>
                    <option value="REQUEST FOR TSYS VARSHEET">REQUEST FOR TSYS VARSHEET</option>
                    <option value="RESET THE ACCESS FOR IRIS PORTAL">RESET THE ACCESS FOR IRIS PORTAL</option>
                    <option value="ACCESS FOR IRIS PORTAL">ACCESS FOR IRIS PORTAL</option>
                    <option value="BUYPASS TID CREATION">BUYPASS TID CREATION</option>
                  </select>
                </div>

                <button
                  type="button"
                  title="Clear Status"
                  aria-label="Clear status"
                  className="combobox-clear-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    const combo = document.getElementById('creditcard-status-combobox');
                    const hidden = document.getElementById('creditcard-status');
                    if (combo) combo.value = '';
                    if (hidden) hidden.value = '';

                    const suggestions = document.getElementById('creditcard-status-suggestions');
                    if (suggestions) suggestions.style.display = 'block';
                  }}
                >
                  <i className="bi bi-x-lg" aria-hidden="true"></i>
                </button>

                <div id="creditcard-status-suggestions" className="combobox-suggestions"></div>
              </div>
            </td>
          </tr>
          <tr>
            <th>
              <label htmlFor="creditcard-remarks">Troubleshooting</label>
            </th>
            <td>
              <div className="ai-mode-panel" role="radiogroup" aria-label="AI action mode">
                <label>
                  <input type="radio" name="aiActionMode" value="summarize" defaultChecked />
                  <i className="bi bi-stars" aria-hidden="true"></i>
                  <span className="text-summarize ai-mode-label">Summarize</span>
                </label>

                <label>
                  <input type="radio" name="aiActionMode" value="grammar" />
                  <i className="bi bi-spellcheck" aria-hidden="true"></i>
                  <span className="text-grammar ai-mode-label">Fix Grammar</span>
                </label>

                <label>
                  <input type="radio" name="aiActionMode" value="none" />
                  <i className="bi bi-pencil" aria-hidden="true"></i>
                  <span className="ai-mode-label ai-mode-label-muted">Off</span>
                </label>
              </div>
              <div id="creditcard-remarks-editor" className="remarks-editor" style={{ marginTop: 10 }}></div>
              <textarea id="creditcard-remarks" style={{ display: 'none' }}></textarea>
            </td>
          </tr>
          <tr>
            <th><label htmlFor="creditcard-resolution">Backend / Resolution</label></th>
            <td><textarea id="creditcard-resolution" className="no-uppercase" rows={3}></textarea></td>
          </tr>
        </tbody>
      </table>
      <div className="button-row">
        <button className="add" onClick={() => window.addEntry && window.addEntry('creditcard')}>Add entry</button>
        <button className="save-draft" onClick={() => window.saveCurrentDraft && window.saveCurrentDraft()}>Save draft</button>
        <button className="form-clear-btn" onClick={() => window.clearFormOnly && window.clearFormOnly('creditcard')}>Clear form</button>
        <button className="clock" onClick={() => window.clock && window.clock('IN', 'creditcard')}>Clock in</button>
        <button className="clock" onClick={() => window.clock && window.clock('OUT', 'creditcard')}>Clock out</button>
      </div>
    </div>
  );
}

function RightPanel() {
  return (
    <div className="right-panel" id="creditcard-previewPanel">
      <div className="panel-header panel-header-preview">
        <div>
          <p className="panel-kicker">Live preview</p>
          <h3>Ticket preview</h3>
        </div>
      </div>
      <div className="preview-summary">
        <div className="preview-summary-row"><span>Ticket #</span><strong id="creditcard-preview-ticketNumber"></strong></div>
        <div className="preview-summary-row"><span>Store</span><strong id="creditcard-preview-store"></strong></div>
        <div className="preview-summary-row"><span>MID</span><strong id="creditcard-preview-mid"></strong></div>
        <div className="preview-summary-row"><span>Merchant</span><strong id="creditcard-preview-merchant"></strong></div>
        <div className="preview-summary-row"><span>Contact</span><strong id="creditcard-preview-contactNumber"></strong></div>
      </div>
      <div className="preview-section">
        <span className="preview-label">Issue</span>
        <div className="preview-box"><span id="creditcard-preview-issue" className="preview-multiline"></span></div>
      </div>
      <div className="preview-section">
        <span className="preview-label">Troubleshooting</span>
        <div className="preview-box preview-box-accent"><span id="creditcard-preview-remarks" className="preview-multiline"></span></div>
      </div>
      <div className="preview-section">
        <span className="preview-label">Backend / Resolution</span>
        <div className="preview-box"><span id="creditcard-preview-resolution" className="preview-multiline"></span></div>
      </div>
    </div>
  );
}

function HistoryPanel() {
  return (
    <div className="history-panel history-panel-flex">
      <div className="panel-header panel-header-history history-panel-header">
        <div className="history-panel-header-inner">
          <div>
            <p className="panel-kicker">Activity feed</p>
            <h3>Credit Card History</h3>
          </div>

          <div className="history-panel-actions">
            <label htmlFor="workload-date-picker" className="sr-only">Workload date</label>
            <input
              type="date"
              id="workload-date-picker"
              className="history-date-picker"
            />
            <button
              className="btn btn-sm btn-primary"
              onClick={() => window.generateWorkload && window.generateWorkload()}
            >
              <i className="bi bi-bar-chart-line me-1" aria-hidden="true"></i> Workload Tracker
            </button>
          </div>
        </div>
      </div>
      <div id="creditcardHistoryContent" className="history-content" style={{ flexGrow: 1, overflowY: 'auto' }}></div>
    </div>
  );
}

function BulkBar() {
  return (
    <div className="bulk-bar">
      <label><input type="checkbox" id="selectAllCheckbox" /> Select all</label>
      <button id="bulkDeleteBtn">Remove</button>
      <button id="bulkCopyBtn">Copy</button>
      <button id="copyAllBtn" className="copy-all-btn" onClick={() => window.copyAllEntries && window.copyAllEntries()} title="Copy all visible tickets to clipboard">Copy all</button>
      <button className="counter-badge status-filter-btn" data-status="RESOLVED" onClick={() => window.filterByStatus && window.filterByStatus('RESOLVED')}><i className="bi bi-check-circle-fill" aria-hidden="true"></i> Resolved: <span id="counterResolved">0</span></button>
      <button className="counter-badge status-filter-btn" data-status="PENDING" onClick={() => window.filterByStatus && window.filterByStatus('PENDING')}><i className="bi bi-hourglass-split" aria-hidden="true"></i> Pending: <span id="counterPending">0</span></button>
      <button className="counter-badge status-filter-btn" data-status="OTHER TASK" onClick={() => window.filterByStatus && window.filterByStatus('OTHER TASK')}><i className="bi bi-card-list" aria-hidden="true"></i> Other task: <span id="counterOther">0</span></button>
      <button id="cleanStorageBtn" className="clean-storage-btn" onClick={() => window.cleanStorageCache && window.cleanStorageCache(true)} title="Clean orphaned drafts & optimize browser storage cache"><i className="bi bi-stars" aria-hidden="true"></i> Clean cache</button>
      <button id="clearAllBtn" className="clear-all-btn">Clear all</button>
    </div>
  );
}

function EntryTable() {
  return (
    <div id="entryTable-wrap">
      <table id="entryTable">
        <thead>
          <tr>
            <th className="th-select"><span className="sr-only">Select</span></th>
            <th className="th-date">DATE</th>
            <th className="th-shift">SHIFT SCHEDULE</th>
            <th className="th-support">SUPPORT NAME</th>
            <th className="th-store">STORE NAME</th>
            <th className="th-mid">MID</th>
            <th className="th-merchant">MERCHANT NAME</th>
            <th className="th-contact">CONTACT #</th>
            <th className="th-issue">ISSUE</th>
            <th className="th-escalated">ESCALATED</th>
            <th className="th-status">STATUS</th>
            <th className="th-remarks">REMARKS</th>
            <th className="th-actions">ACTIONS</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>
  );
}

function TeamPhotoModal({ onClose }) {
  return (
    <div className="break-modal-overlay" onClick={onClose} style={{ zIndex: 100000 }}>
      <div
        className="break-modal-content"
        style={{
          width: 'min(95vw, 1200px)',
          maxWidth: '1200px',
          overflow: 'hidden',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.45)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="break-modal-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid var(--line)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 className="modal-title modal-title-row" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0, fontSize: '1.15rem' }}>
              <i className="bi bi-diagram-3-fill" style={{ color: 'var(--accent)' }} aria-hidden="true"></i> Support Team Hierarchy
            </h2>
          </div>
          <button onClick={onClose} className="icon-close" aria-label="Close team hierarchy" title="Close">
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>
        <div style={{ padding: '16px 20px 20px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <img
            src={hierarchyImg}
            alt="Credit Card PH Team Hierarchy"
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              borderRadius: 'var(--r-md)',
              border: '1px solid var(--line)',
              boxShadow: 'var(--shadow-sm)'
            }}
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
    </div>
  );
}

function AppBanner() {
  const slides = [
    {
      id: 'birthday-jahziel',
      src: jahzielBirthdayBanner,
      alt: 'Happy birthday, Jahziel Ronan! Wishing you a wonderful day filled with joy, success, and laughter!',
      position: 'center center',
      size: '100% 100%'
    },
    {
      id: 'welcome-anthony',
      src: anthonyBanner,
      alt: 'Welcome to the team, Anthony!',
      position: 'center center',
      size: '100% 100%'
    },
    {
      id: 'group',
      src: teamBanner,
      alt: 'Credit Card support team',
      position: 'center top'
    },
    {
      id: 'appreciation',
      src: tatiBanner,
      alt: 'Appreciation message for coworker',
      position: 'center center'
    }
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  return (
    <div
      className="app-banner"
      role="region"
      aria-label="Support team header slideshow"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {slides.map((slide, index) => (
        <div
          key={slide.id}
          className={`app-banner-slide ${index === currentIndex ? 'active' : ''}`}
          role="img"
          aria-label={slide.alt}
          aria-hidden={index !== currentIndex}
        >
          {slide.backdrop && (
            <div
              className="app-banner-backdrop"
              style={{
                backgroundImage: `url(${slide.src})`
              }}
            />
          )}
          <div
            className="app-banner-foreground"
            style={{
              backgroundImage: `url(${slide.src})`,
              backgroundPosition: slide.position || 'center top',
              backgroundSize: slide.size || 'cover'
            }}
          />
        </div>
      ))}

      {/* Slide Navigation Indicators */}
      <div className="app-banner-dots" role="tablist" aria-label="Slideshow controls">
        {slides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            className={`app-banner-dot ${index === currentIndex ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setCurrentIndex(index);
            }}
            aria-label={`Go to slide ${index + 1}: ${slide.alt}`}
            title={`Slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

// ==========================================
// REMINDER BAR & MODAL
// ==========================================

const REMINDERS_STORAGE_KEY = 'team_reminders_creditcard';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const isReminderInSlideshow = (reminder) => {
  if (!reminder) return false;
  if (reminder.removedFromSlideshow) return false;
  if (reminder.isImportant) return true;
  if (!reminder.createdAt) return true;
  const createdTime = new Date(reminder.createdAt).getTime();
  if (isNaN(createdTime)) return true;
  return Date.now() - createdTime <= SEVEN_DAYS_MS;
};

function ReminderBar({ reminders = [], onOpenModal, currentUserName, onRequireName }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Only show reminders in the slideshow that are important or within the 7-day window and not removed
  const activeReminders = useMemo(() => {
    return reminders.filter(isReminderInSlideshow);
  }, [reminders]);

  // Keep index within bounds if activeReminders list changes
  useEffect(() => {
    if (activeReminders.length === 0) {
      setCurrentIndex(0);
    } else if (currentIndex >= activeReminders.length) {
      setCurrentIndex(activeReminders.length - 1);
    }
  }, [activeReminders.length, currentIndex]);

  // Slideshow interval: 10 seconds per reminder
  useEffect(() => {
    if (activeReminders.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeReminders.length);
    }, 10000);
    return () => clearInterval(interval);
  }, [activeReminders.length, isPaused]);

  const handlePrev = (e) => {
    e.stopPropagation();
    if (activeReminders.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + activeReminders.length) % activeReminders.length);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    if (activeReminders.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % activeReminders.length);
  };

  const currentReminder = activeReminders[currentIndex];

  return (
    <div
      className="reminder-bar"
      role="region"
      aria-label="Team Reminders Bar"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="reminder-icon-box" title="Team Reminder">
        <i className="bi bi-bell-fill reminder-bell-icon" aria-hidden="true"></i>
      </div>

      <div className="reminder-content">
        {!currentReminder ? (
          <div
            className="reminder-empty-state"
            onClick={() => onOpenModal('all', null, null, 'view_reminders')}
            title="Click to view reminders"
          >
            <span className="reminder-empty-title">Team Reminders</span>
            <p className="reminder-empty-desc">
              {reminders.length > 0
                ? 'No active reminders in slideshow. Click to view all reminders or add a new one.'
                : 'No reminders yet. Click to view or add a new reminder for the team.'}
            </p>
          </div>
        ) : (
          (() => {
            const rawDesc = currentReminder.description || '';
            const textContent = rawDesc.replace(/<[^>]+>/g, ' ');
            const cleanPreviewText = textContent.replace(/\s+/g, ' ').trim();
            const isLongText = cleanPreviewText.length > 120 || rawDesc.includes('\n') || rawDesc.includes('</p>');

            return (
              <div
                key={currentReminder.id || currentIndex}
                className="reminder-slide-item"
                onClick={() => onOpenModal('all', null, currentReminder, 'slide')}
                title="Click to view full details"
              >
                <div className="reminder-header-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, overflow: 'hidden' }}>
                    <h4 className="reminder-title">{currentReminder.subject}</h4>
                    {currentReminder.isImportant && (
                      <span className="reminder-tag-important" title="Important Reminder">
                        <i className="bi bi-star-fill" aria-hidden="true"></i>
                      </span>
                    )}
                  </div>
                  {activeReminders.length > 1 && (
                    <span className="reminder-counter-tag" style={{ marginLeft: 'auto' }}>
                      {currentIndex + 1} of {activeReminders.length}
                    </span>
                  )}
                </div>
                <div className="reminder-desc-preview-wrap">
                  <p className="reminder-desc-text">{cleanPreviewText}</p>
                  {isLongText && (
                    <button
                      type="button"
                      className="reminder-view-details-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenModal('all', null, currentReminder, 'slide');
                      }}
                      title="View full reminder details"
                    >
                      <span>View Details</span>
                      <i className="bi bi-arrow-right" aria-hidden="true"></i>
                    </button>
                  )}
                </div>
              </div>
            );
          })()
        )}
      </div>

      <div className="reminder-actions-right">
        {activeReminders.length > 1 && (
          <div className="reminder-nav-group">
            <button
              type="button"
              className="reminder-nav-btn"
              onClick={handlePrev}
              title="Previous reminder"
              aria-label="Previous reminder"
            >
              <i className="bi bi-chevron-left" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              className="reminder-nav-btn"
              onClick={handleNext}
              title="Next reminder"
              aria-label="Next reminder"
            >
              <i className="bi bi-chevron-right" aria-hidden="true"></i>
            </button>
          </div>
        )}
        <button
          type="button"
          className="btn-add-reminder btn-view-reminders"
          onClick={() => onOpenModal('all', null, null, 'view_reminders')}
          title="View all team reminders"
        >
          <i className="bi bi-eye" aria-hidden="true"></i>
          <span>View Reminders</span>
        </button>
      </div>
    </div>
  );
}

function renderReminderBodyHtml(desc) {
  if (!desc) return '';
  const hasHtml = /<[a-z][\s\S]*>/i.test(desc);
  if (!hasHtml) {
    return desc
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');
  }
  return desc.replace(/<a\s+([^>]*?)href=(["'])(.*?)\2([^>]*)>/gi, (match, pre, quote, href, post) => {
    let finalHref = href.trim();
    if (finalHref && !/^([a-z]+:|\/\/)/i.test(finalHref)) {
      finalHref = 'https://' + finalHref;
    }
    return `<a ${pre}href="${finalHref}" target="_blank" rel="noopener noreferrer"${post}>`;
  });
}

function ReminderRichEditor({ value, onChange, placeholder = "" }) {
  const containerRef = useRef(null);
  const quillRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (typeof window.Quill === 'undefined') return;

    containerRef.current.innerHTML = '';
    const editorDiv = document.createElement('div');
    containerRef.current.appendChild(editorDiv);

    const quill = new window.Quill(editorDiv, {
      theme: 'snow',
      placeholder,
      modules: {
        toolbar: [
          [{ header: [1, 2, 3, false] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ color: [] }, { background: [] }],
          [{ list: 'ordered' }, { list: 'bullet' }],
          ['link']
        ]
      }
    });

    if (quill.theme && quill.theme.tooltip) {
      const origSave = quill.theme.tooltip.save.bind(quill.theme.tooltip);
      quill.theme.tooltip.save = function () {
        let val = (this.textbox?.value || '').trim();
        if (val && !/^([a-z]+:|\/\/)/i.test(val)) {
          this.textbox.value = 'https://' + val;
        }
        origSave();
      };
    }

    if (value) {
      quill.root.innerHTML = value;
    }

    quill.on('text-change', () => {
      const text = quill.getText().trim();
      const html = quill.root.innerHTML;
      if (!text && (html === '<p><br></p>' || html === '<p></p>' || !html)) {
        onChange('');
      } else {
        onChange(html);
      }
    });

    quillRef.current = quill;

    return () => {
      quillRef.current = null;
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, []);

  useEffect(() => {
    const quill = quillRef.current;
    if (quill) {
      const currentHtml = quill.root.innerHTML;
      const text = quill.getText().trim();
      const effectiveCurrent = (!text && (currentHtml === '<p><br></p>' || currentHtml === '<p></p>')) ? '' : currentHtml;
      if (value !== effectiveCurrent) {
        quill.root.innerHTML = value || '';
      }
    }
  }, [value]);

  if (typeof window.Quill === 'undefined') {
    return (
      <textarea
        className="reminder-form-textarea"
        rows={5}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
      />
    );
  }

  return <div className="reminder-quill-wrapper" ref={containerRef} />;
}

function ReminderModal({
  onClose,
  reminders,
  onSave,
  onDelete,
  onToggleSlideshow,
  onRefreshReminders,
  isSyncing = false,
  initialTab = 'all',
  editingReminder = null,
  initialViewingReminder = null,
  modalSource = 'view_reminders',
  onClearEditing,
  currentUserName,
  onRequireName
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [currentEditItem, setCurrentEditItem] = useState(editingReminder);
  const [viewingReminder, setViewingReminder] = useState(initialViewingReminder);
  const [currentModalSource, setCurrentModalSource] = useState(modalSource);
  const [subject, setSubject] = useState(editingReminder?.subject || '');
  const [description, setDescription] = useState(editingReminder?.description || '');
  const [createdBy, setCreatedBy] = useState(editingReminder?.createdBy || currentUserName || '');
  const [isImportant, setIsImportant] = useState(editingReminder?.isImportant || false);
  const [errorMessage, setErrorMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // On modal open, immediately fetch all saved acknowledgments from cloud DB
  useEffect(() => {
    fetchAcknowledgmentsFromDb().catch(() => { });
  }, []);

  const filteredReminders = useMemo(() => {
    if (!searchQuery.trim()) return reminders;
    const q = searchQuery.toLowerCase().trim();
    return reminders.filter((r) => (r.subject || '').toLowerCase().includes(q));
  }, [reminders, searchQuery]);

  // List of reminders available for Next/Backward navigation
  const listToNavigate = useMemo(() => {
    if (currentModalSource === 'slide') {
      const active = reminders.filter(isReminderInSlideshow);
      if (viewingReminder && active.some((r) => r.id === viewingReminder.id)) {
        return active;
      }
    }
    return filteredReminders && filteredReminders.length > 0 ? filteredReminders : reminders;
  }, [currentModalSource, reminders, filteredReminders, viewingReminder]);

  const currentNavIndex = viewingReminder
    ? listToNavigate.findIndex((r) => r.id === viewingReminder.id)
    : -1;

  const handlePrevReminder = () => {
    if (listToNavigate.length <= 1 || currentNavIndex === -1) return;
    const prevIndex = (currentNavIndex - 1 + listToNavigate.length) % listToNavigate.length;
    setViewingReminder(listToNavigate[prevIndex]);
  };

  const handleNextReminder = () => {
    if (listToNavigate.length <= 1 || currentNavIndex === -1) return;
    const nextIndex = (currentNavIndex + 1) % listToNavigate.length;
    setViewingReminder(listToNavigate[nextIndex]);
  };

  useEffect(() => {
    if (!viewingReminder || activeTab !== 'all' || currentEditItem) return;

    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      if (e.key === 'ArrowLeft') {
        handlePrevReminder();
      } else if (e.key === 'ArrowRight') {
        handleNextReminder();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewingReminder, activeTab, currentEditItem, currentNavIndex, listToNavigate]);

  useEffect(() => {
    setCurrentModalSource(modalSource);
  }, [modalSource]);

  useEffect(() => {
    if (editingReminder) {
      setCurrentEditItem(editingReminder);
      setSubject(editingReminder.subject || '');
      setDescription(editingReminder.description || '');
      setIsImportant(Boolean(editingReminder.isImportant));
      setCreatedBy(editingReminder.createdBy || currentUserName || '');
      setViewingReminder(null);
      setActiveTab('add');
    }
  }, [editingReminder]);

  useEffect(() => {
    if (initialViewingReminder) {
      setViewingReminder(initialViewingReminder);
      setActiveTab('all');
    }
  }, [initialViewingReminder]);

  // Active sync for reminder acknowledgments while viewing details in modal
  useEffect(() => {
    if (viewingReminder) {
      fetchAcknowledgmentsFromDb().catch(() => { });
      const activePoll = setInterval(() => {
        fetchAcknowledgmentsFromDb().catch(() => { });
      }, 3000);
      return () => clearInterval(activePoll);
    }
  }, [viewingReminder?.id]);

  const handleStartEdit = (reminder) => {
    setCurrentEditItem(reminder);
    setSubject(reminder.subject || '');
    setDescription(reminder.description || '');
    setIsImportant(Boolean(reminder.isImportant));
    setCreatedBy(reminder.createdBy || currentUserName || '');
    setErrorMessage('');
    setViewingReminder(null);
    setActiveTab('add');
  };

  const handleCancelEdit = () => {
    setCurrentEditItem(null);
    setSubject('');
    setDescription('');
    setIsImportant(false);
    setCreatedBy(currentUserName || '');
    setErrorMessage('');
    if (onClearEditing) onClearEditing();
    setActiveTab('all');
  };

  const handleRemoveFromSlideshow = (id) => {
    if (onToggleSlideshow) onToggleSlideshow(id, true);
    setViewingReminder((prev) => (prev && prev.id === id ? { ...prev, removedFromSlideshow: true } : prev));
  };

  const handleRestoreToSlideshow = (id) => {
    if (onToggleSlideshow) onToggleSlideshow(id, false);
    setViewingReminder((prev) => (prev && prev.id === id ? { ...prev, removedFromSlideshow: false } : prev));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim()) {
      setErrorMessage('Please enter a subject.');
      return;
    }
    const cleanText = (description || '').replace(/<[^>]+>/g, ' ').trim();
    if (!cleanText) {
      setErrorMessage('Please enter a description.');
      return;
    }

    onSave(
      {
        subject: subject.trim(),
        description: description.trim(),
        isImportant: Boolean(isImportant),
        createdBy: createdBy.trim()
      },
      currentEditItem ? currentEditItem.id : null
    );

    setCurrentEditItem(null);
    setSubject('');
    setDescription('');
    setIsImportant(false);
    setCreatedBy(currentUserName || '');
    setErrorMessage('');
    if (onClearEditing) onClearEditing();
    setViewingReminder(null);
    setCurrentModalSource('view_reminders');
    setActiveTab('all');
  };

  const formatDate = (isoString) => {
    try {
      const d = new Date(isoString);
      return stripMonthDayComma(
        d.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit'
        })
      );
    } catch {
      return '';
    }
  };

  // Top header is hidden in Full View, and only shown on + Add Reminder if opened via View Reminders
  const showTopHeader = viewingReminder
    ? false
    : activeTab === 'all' && !currentEditItem
      ? true
      : currentModalSource === 'view_reminders';

  const handleOverlayClick = () => {
    // You cannot close via blur background when in + add reminder tab or editing
    if (activeTab === 'add' || currentEditItem) {
      return;
    }
    // In Full View (or list view), click blur background to back / close
    onClose();
  };

  return (
    <div
      className="break-modal-overlay"
      onClick={handleOverlayClick}
      style={{ cursor: activeTab === 'add' || currentEditItem ? 'default' : 'pointer' }}
    >
      <div
        className="break-modal-content reminder-modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ width: 'min(95vw, 1340px)', maxWidth: 1340, height: 'auto', maxHeight: '90vh', overflowY: 'auto', padding: '24px 32px', cursor: 'default' }}
      >
        {/* Top Header Section */}
        {showTopHeader && (
          <div className="break-modal-header" style={{ padding: '0 0 16px', marginBottom: 16 }}>
            <div>
              <h2 className="modal-title modal-title-row" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <i className="bi bi-bell-fill" style={{ color: '#f59e0b' }} aria-hidden="true"></i> Team Reminders
              </h2>
              <p className="modal-subtitle">Share important notices and announcements with the entire team in real time</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="reminder-user-badge"
                onClick={onRequireName}
                title="Click to change your saved name"
              >
                <i className="bi bi-person-fill" style={{ color: '#8b5cf6' }}></i>
                <span>{currentUserName || 'Set Your Name'}</span>
                <i className="bi bi-pencil-square" style={{ fontSize: '0.72rem', opacity: 0.7 }}></i>
              </button>
              {onRefreshReminders && (
                <button
                  type="button"
                  className="feed-refresh-btn"
                  onClick={onRefreshReminders}
                  title="Sync / Refresh reminders from cloud"
                  style={{ width: 34, height: 34 }}
                >
                  <i className={`bi bi-arrow-clockwise ${isSyncing ? 'spin-anim' : ''}`}></i>
                </button>
              )}
              <button onClick={onClose} className="break-close-btn" aria-label="Close reminders modal" title="Close">
                <i className="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        )}

        {/* Tab Headers (Only shown when opened via "View Reminders" and not viewing reminder details) */}
        {currentModalSource !== 'slide' && !viewingReminder && (
          <div className="reminder-modal-tabs-bar">
            <div className="reminder-modal-tabs" role="tablist">
              <button
                type="button"
                className={`reminder-modal-tab ${activeTab === 'all' && !currentEditItem ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('all');
                  setViewingReminder(null);
                  if (currentEditItem) handleCancelEdit();
                }}
                role="tab"
                aria-selected={activeTab === 'all' && !currentEditItem}
              >
                <i className="bi bi-collection" aria-hidden="true"></i>
                <span>All Reminders ({searchQuery.trim() ? `${filteredReminders.length}/${reminders.length}` : reminders.length})</span>
              </button>
            </div>

            <div className="reminder-modal-tabs-actions">
              {activeTab !== 'add' && !currentEditItem && (
                <>
                  <div className="reminder-inline-search-box">
                    <i className="bi bi-search reminder-inline-search-icon" aria-hidden="true"></i>
                    <input
                      type="text"
                      className="reminder-inline-search-input"
                      placeholder="Search subject..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setSearchQuery('');
                        }
                      }}
                      aria-label="Search reminder subjects"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="reminder-inline-search-clear"
                        onClick={() => setSearchQuery('')}
                        title="Clear search"
                        aria-label="Clear search"
                      >
                        <i className="bi bi-x-circle-fill" aria-hidden="true"></i>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn-add-reminder btn-plus-only"
                    onClick={() => {
                      if (currentEditItem) handleCancelEdit();
                      setActiveTab('add');
                      setViewingReminder(null);
                    }}
                    title="Add a new reminder"
                    aria-label="Add reminder"
                  >
                    <i className="bi bi-plus-lg" aria-hidden="true"></i>
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Dedicated header when in slide mode and creating/editing a reminder */}
        {currentModalSource === 'slide' && (activeTab === 'add' || currentEditItem) && (
          <div className="break-modal-header" style={{ padding: '0 0 16px', marginBottom: 16 }}>
            <h2 className="modal-title modal-title-row" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0, fontSize: '1.1rem' }}>
              <i className="bi bi-plus-circle" style={{ color: '#d97706' }} aria-hidden="true"></i> {currentEditItem ? 'Edit Reminder' : 'Add Reminder'}
            </h2>
            <button onClick={onClose} className="break-close-btn" aria-label="Close reminders modal" title="Close">
              <i className="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
        )}

        {/* Tab 1: All Reminders List & Full Detail View */}
        {activeTab === 'all' && !currentEditItem && (
          <div>
            {viewingReminder ? (
              /* Full Reminder View (Subject and multiline Description) */
              <div className="reminder-full-detail-view">
                <div
                  className="reminder-detail-header-bar"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 12, flexWrap: 'wrap' }}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                    {currentModalSource === 'slide' ? (
                      <button
                        type="button"
                        className="btn-add-reminder"
                        onClick={() => {
                          setActiveTab('add');
                        }}
                        title="Add a new reminder"
                      >
                        <i className="bi bi-plus-lg" aria-hidden="true"></i>
                        <span>Reminder</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-reminder-back"
                        onClick={() => setViewingReminder(null)}
                        title="Back to reminders list"
                      >
                        <i className="bi bi-arrow-left" aria-hidden="true"></i>
                        <span>Back</span>
                      </button>
                    )}

                    {/* Next / Backward navigation controls */}
                    {listToNavigate.length > 1 && (
                      <div className="reminder-modal-nav-group">
                        <button
                          type="button"
                          className="btn-reminder-nav-arrow"
                          onClick={handlePrevReminder}
                          title="Previous reminder (Left arrow key)"
                          aria-label="Previous reminder"
                        >
                          <i className="bi bi-chevron-left" aria-hidden="true"></i>
                        </button>
                        <span className="reminder-modal-nav-counter">
                          {currentNavIndex >= 0 ? currentNavIndex + 1 : 1} of {listToNavigate.length}
                        </span>
                        <button
                          type="button"
                          className="btn-reminder-nav-arrow"
                          onClick={handleNextReminder}
                          title="Next reminder (Right arrow key)"
                          aria-label="Next reminder"
                        >
                          <i className="bi bi-chevron-right" aria-hidden="true"></i>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="reminder-detail-quick-actions" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="btn-reminder-action"
                      onClick={() => handleStartEdit(viewingReminder)}
                      title="Edit this reminder"
                      aria-label="Edit reminder"
                    >
                      <i className="bi bi-pencil" aria-hidden="true"></i>
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="btn-reminder-action danger"
                      onClick={() => {
                        if (window.confirm(`Delete reminder "${viewingReminder.subject}"?`)) {
                          onDelete(viewingReminder.id);
                          setViewingReminder(null);
                          if (currentModalSource === 'slide') onClose();
                        }
                      }}
                      title="Delete this reminder"
                      aria-label="Delete reminder"
                    >
                      <i className="bi bi-trash3" aria-hidden="true"></i>
                      <span>Delete</span>
                    </button>
                    <button
                      onClick={onClose}
                      className="break-close-btn"
                      aria-label="Close reminder modal"
                      title="Close"
                      style={{ marginLeft: 4 }}
                    >
                      <i className="bi bi-x-lg" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>

                <div className="reminder-detail-content-card">
                  <div className="reminder-detail-title-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <h3 className="reminder-detail-subject">{viewingReminder.subject}</h3>
                      {viewingReminder.isImportant ? (
                        <span className="reminder-tag-important" title="Important Reminder">
                          <i className="bi bi-star-fill" aria-hidden="true"></i>
                        </span>
                      ) : (
                        <span className="reminder-tag-standard">
                          <i className="bi bi-clock me-1" aria-hidden="true"></i> 7 Days
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      {viewingReminder.createdBy && (
                        <span className="reminder-detail-author" style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <i className="bi bi-person-fill" style={{ color: '#8b5cf6' }}></i>
                          <span>Created by <strong>{viewingReminder.createdBy}</strong></span>
                        </span>
                      )}
                      {viewingReminder.createdAt && (
                        <span className="reminder-detail-date">
                          <i className="bi bi-clock me-1" aria-hidden="true"></i>
                          {formatDate(viewingReminder.createdAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="reminder-detail-divider"></div>

                  <div
                    className="reminder-detail-body is-html ql-snow"
                    dangerouslySetInnerHTML={{
                      __html: renderReminderBodyHtml(viewingReminder.description)
                    }}
                  />
                </div>

                {/* Bottom Footer Section: Remove / Restore Slideshow */}
                <div className="reminder-detail-footer">
                  <div className="reminder-detail-status-info">
                    {isReminderInSlideshow(viewingReminder) ? (
                      <span className="reminder-status-text in-slideshow">
                        <i className="bi bi-broadcast me-1" aria-hidden="true"></i>
                        {viewingReminder.isImportant ? 'Permanent' : 'Expiration after 7 days'}
                      </span>
                    ) : (
                      <span className="reminder-status-text off-slideshow">
                        <i className="bi bi-eye-slash me-1" aria-hidden="true"></i>
                        {viewingReminder.removedFromSlideshow
                          ? 'Manually removed from Dashboard slideshow'
                          : 'Expired from Dashboard slideshow (available in All Reminders)'}
                      </span>
                    )}
                  </div>

                  <div className="reminder-detail-footer-actions">
                    <ReminderAcknowledgeButton
                      reminderId={viewingReminder.id}
                      currentUserName={currentUserName}
                      onRequireName={onRequireName}
                      variant="detail-footer"
                      dropDown={false}
                    />
                    {isReminderInSlideshow(viewingReminder) ? (
                      <button
                        type="button"
                        className="btn-remove-slideshow"
                        onClick={() => handleRemoveFromSlideshow(viewingReminder.id)}
                        title="Remove this reminder from the Dashboard slideshow"
                      >
                        <i className="bi bi-eye-slash" aria-hidden="true"></i>
                        <span>Remove from Slideshow</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-restore-slideshow"
                        onClick={() => handleRestoreToSlideshow(viewingReminder.id)}
                        title="Restore this reminder to the Dashboard slideshow"
                      >
                        <i className="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
                        <span>Restore to Slideshow</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {reminders.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-muted)' }}>
                    <i className="bi bi-clipboard-x" style={{ fontSize: '2.4rem', opacity: 0.6, display: 'block', marginBottom: 12 }}></i>
                    <p style={{ margin: '0 0 16px', fontSize: '0.92rem' }}>No reminders yet. Add a new reminder for the team.</p>
                    <button
                      type="button"
                      className="btn-add-reminder"
                      onClick={() => setActiveTab('add')}
                    >
                      <i className="bi bi-plus-lg" aria-hidden="true"></i> Add Reminder
                    </button>
                  </div>
                ) : filteredReminders.length === 0 ? (
                  <div className="reminder-empty-search-state">
                    <i className="bi bi-search reminder-empty-search-icon" aria-hidden="true"></i>
                    <p className="reminder-empty-search-text">
                      No reminders match "<strong>{searchQuery}</strong>" in the subject
                    </p>
                    <button
                      type="button"
                      className="btn-clear-reminder-search"
                      onClick={() => setSearchQuery('')}
                    >
                      <i className="bi bi-x-lg me-1" aria-hidden="true"></i> Clear search
                    </button>
                  </div>
                ) : (
                  /* All Reminders List: Only display the Subject of each reminder */
                  <div className="reminder-cards-list">
                    {filteredReminders.map((reminder, idx) => (
                      <div key={reminder.id} className="reminder-card-item">
                        <div className="reminder-card-main-info">
                          <div className="reminder-card-title-group" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <h4
                              className="reminder-card-subject"
                              onClick={() => setViewingReminder(reminder)}
                              style={{ cursor: 'pointer' }}
                              title="Click to view details"
                            >
                              {reminder.subject}
                            </h4>
                            {reminder.isImportant ? (
                              <span className="reminder-tag-important" title="Important Reminder">
                                <i className="bi bi-star-fill" aria-hidden="true"></i>
                              </span>
                            ) : (
                              <span className="reminder-tag-standard">
                                <i className="bi bi-clock me-1" aria-hidden="true"></i> 7 Days
                              </span>
                            )}
                            {reminder.removedFromSlideshow ? (
                              <span className="reminder-tag-removed" title="Manually removed from Dashboard slideshow">
                                Off Slideshow
                              </span>
                            ) : !isReminderInSlideshow(reminder) ? (
                              <span className="reminder-tag-expired" title="Expired from Dashboard slideshow after 7 days">
                                Slideshow Expired
                              </span>
                            ) : null}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            {reminder.createdBy && (
                              <span className="reminder-card-author" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <i className="bi bi-person-fill" style={{ color: '#8b5cf6', fontSize: '0.76rem' }}></i>
                                <span>{reminder.createdBy}</span>
                              </span>
                            )}
                            {reminder.createdAt && (
                              <span className="reminder-card-date">{formatDate(reminder.createdAt)}</span>
                            )}
                          </div>
                        </div>

                        <div className="reminder-card-actions">
                          <ReminderAcknowledgeButton
                            reminderId={reminder.id}
                            currentUserName={currentUserName}
                            onRequireName={onRequireName}
                            variant="card"
                            dropDown={idx === 0}
                          />
                          <button
                            type="button"
                            className="btn-reminder-action primary-view"
                            onClick={() => setViewingReminder(reminder)}
                            title="View full reminder details"
                          >
                            <i className="bi bi-eye" aria-hidden="true"></i> View Details
                          </button>
                          <button
                            type="button"
                            className="btn-reminder-action icon-only"
                            onClick={() => handleStartEdit(reminder)}
                            title="Edit this reminder"
                            aria-label="Edit reminder"
                          >
                            <i className="bi bi-pencil" aria-hidden="true"></i>
                          </button>
                          <button
                            type="button"
                            className="btn-reminder-action danger icon-only"
                            onClick={() => {
                              if (window.confirm(`Delete reminder "${reminder.subject}"?`)) {
                                onDelete(reminder.id);
                              }
                            }}
                            title="Delete this reminder"
                            aria-label="Delete reminder"
                          >
                            <i className="bi bi-trash3" aria-hidden="true"></i>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Add / Edit Form */}
        {(activeTab === 'add' || currentEditItem) && (
          <form onSubmit={handleSubmit}>
            {errorMessage && (
              <div style={{ padding: '8px 12px', background: 'var(--danger-soft)', color: 'var(--danger)', borderRadius: 6, fontSize: '0.84rem', marginBottom: 14 }}>
                <i className="bi bi-exclamation-triangle-fill me-1"></i> {errorMessage}
              </div>
            )}
            <div className="reminder-form-group">
              <label className="reminder-form-label" htmlFor="reminder-subject-input">
                Subject *
              </label>
              <input
                id="reminder-subject-input"
                type="text"
                className="reminder-form-input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                maxLength={120}
                required
                autoFocus
              />
            </div>
            <div className="reminder-form-group">
              <label className="reminder-form-label" htmlFor="reminder-description-input">
                Description *
              </label>
              <ReminderRichEditor
                value={description}
                onChange={setDescription}
                placeholder=""
              />
            </div>
            <div className="reminder-form-group">
              <label className="reminder-form-label" htmlFor="reminder-created-by-input">
                Created By
              </label>
              <input
                id="reminder-created-by-input"
                type="text"
                className="reminder-form-input"
                value={createdBy}
                onChange={(e) => setCreatedBy(e.target.value)}
                maxLength={60}
              />
            </div>
            <div className="reminder-form-group">
              <label className="reminder-form-label">Duration</label>
              <div className="reminder-type-selector">
                <label className={`reminder-type-option ${!isImportant ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="reminder-importance"
                    value="standard"
                    checked={!isImportant}
                    onChange={() => setIsImportant(false)}
                    className="reminder-type-radio"
                  />
                  <span className="reminder-type-label">
                    <i className="bi bi-clock-history me-1" aria-hidden="true"></i> 7 days
                  </span>
                </label>

                <label className={`reminder-type-option ${isImportant ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="reminder-importance"
                    value="important"
                    checked={isImportant}
                    onChange={() => setIsImportant(true)}
                    className="reminder-type-radio"
                  />
                  <span className="reminder-type-label">
                    <i className="bi bi-star-fill me-1" style={{ color: isImportant ? '#f59e0b' : 'inherit' }} aria-hidden="true"></i> Important
                  </span>
                </label>
              </div>
            </div>
            <div className="reminder-form-actions">
              {currentEditItem ? (
                <button
                  type="button"
                  className="btn-reminder-action"
                  onClick={handleCancelEdit}
                >
                  Cancel Edit
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-reminder-action"
                  onClick={() => {
                    setActiveTab('all');
                    setViewingReminder(currentModalSource === 'slide' ? (initialViewingReminder || viewingReminder) : null);
                  }}
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="btn-add-reminder"
                style={{ padding: '8px 20px', fontSize: '0.88rem' }}
              >
                <i className={`bi ${currentEditItem ? 'bi-check-lg' : 'bi-plus-lg'}`} aria-hidden="true"></i>
                <span>{currentEditItem ? 'Save Changes' : 'Add Reminder'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ==========================================
// ✅ MAIN APP WRAPPER
// ==========================================

export default function App() {
  const [showTemplates, setShowTemplates] = useState(false);
  const [showBreakSchedule, setShowBreakSchedule] = useState(false);
  const [showTeamPhoto, setShowTeamPhoto] = useState(false);
  const [currentView, setCurrentView] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sidebar_collapsed_creditcard') === 'true';
  });

  // YouTube Persistent Background Media state
  const [ytActiveVideo, setYtActiveVideo] = useState(() => {
    try {
      const saved = localStorage.getItem('yt_active_video');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isYtPlaying, setIsYtPlaying] = useState(false);
  const [isYtPaused, setIsYtPaused] = useState(false);
  const [isYtMiniMinimized, setIsYtMiniMinimized] = useState(() => {
    const saved = localStorage.getItem('yt_mini_minimized');
    return saved !== null ? saved === 'true' : true;
  });
  const [isYtHideVideo, setIsYtHideVideo] = useState(() => {
    const saved = localStorage.getItem('yt_hide_video');
    return saved !== null ? saved === 'true' : true;
  });

  useEffect(() => {
    try {
      if (ytActiveVideo) {
        localStorage.setItem('yt_active_video', JSON.stringify(ytActiveVideo));
      } else {
        localStorage.removeItem('yt_active_video');
      }
    } catch (e) {
      console.error(e);
    }
  }, [ytActiveVideo]);

  useEffect(() => {
    localStorage.setItem('yt_mini_minimized', isYtMiniMinimized ? 'true' : 'false');
  }, [isYtMiniMinimized]);

  useEffect(() => {
    localStorage.setItem('yt_hide_video', isYtHideVideo ? 'true' : 'false');
  }, [isYtHideVideo]);

  // Team Reminders state (cached in localStorage, synced in real-time to Supabase)
  const [reminders, setReminders] = useState(() => {
    return getLocalReminders();
  });
  const [isSyncingReminders, setIsSyncingReminders] = useState(false);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [reminderModalTab, setReminderModalTab] = useState('all');
  const [editingReminder, setEditingReminder] = useState(null);
  const [viewingReminder, setViewingReminder] = useState(null);
  const [reminderModalSource, setReminderModalSource] = useState('view_reminders');

  const [newReminderNotification, setNewReminderNotification] = useState(null);

  // User Name Profile state for Reminder Acknowledgments (Permanent local storage)
  const [currentUserName, setCurrentUserNameState] = useState(() => getCurrentUserName());
  const [showUserNameModal, setShowUserNameModal] = useState(() => !hasSavedUserName());

  useEffect(() => {
    const handleNameChanged = (e) => {
      if (e.detail?.name) {
        setCurrentUserNameState(e.detail.name);
      }
    };
    window.addEventListener('reminder_user_name_changed', handleNameChanged);
    return () => window.removeEventListener('reminder_user_name_changed', handleNameChanged);
  }, []);

  const checkForNewReminderNotification = (reminderList) => {
    if (!reminderList || reminderList.length === 0) return;
    try {
      const sorted = [...reminderList].sort((a, b) => {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });
      const latest = sorted[0];
      if (!latest || !latest.id) return;

      const lastSeenId = localStorage.getItem('last_seen_reminder_id');
      const isDismissed = localStorage.getItem(`dismissed_reminder_pop_${latest.id}`) === 'true';

      if (lastSeenId !== latest.id && !isDismissed) {
        setNewReminderNotification(latest);
      }
    } catch (e) {
      console.error('Error checking for new reminder notification:', e);
    }
  };

  // Load reminders from dedicated Supabase database on mount & on demand
  const loadRemindersFromDb = async () => {
    setIsSyncingReminders(true);
    try {
      const res = await fetchReminders();
      if (res && res.reminders) {
        setReminders(res.reminders);
        checkForNewReminderNotification(res.reminders);
      }
    } catch (e) {
      console.error('Failed to sync reminders from Supabase:', e);
    } finally {
      setIsSyncingReminders(false);
    }
  };

  useEffect(() => {
    const cached = getLocalReminders();
    if (cached && cached.length > 0) {
      checkForNewReminderNotification(cached);
    }
    loadRemindersFromDb();
    fetchAcknowledgmentsFromDb();

    // Start Realtime WebSocket subscription
    startRealtimeLikesSubscription();

    // Fast 5-second polling interval as reliable safety net alongside WebSockets
    const interval = setInterval(() => {
      fetchAcknowledgmentsFromDb();
    }, 5000);

    const onFocus = () => {
      fetchAcknowledgmentsFromDb();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchAcknowledgmentsFromDb();
      }
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stopRealtimeLikesSubscription();
    };
  }, []);

  const handleOpenReminderModal = (tab = 'all', itemToEdit = null, itemToView = null, source = 'view_reminders') => {
    setReminderModalTab(tab);
    setEditingReminder(itemToEdit);
    setViewingReminder(itemToView);
    setReminderModalSource(source);
    setShowReminderModal(true);
  };

  const handleDismissNewReminderModal = (reminderId, doNotShowAgain = false) => {
    try {
      localStorage.setItem('last_seen_reminder_id', reminderId);
      if (doNotShowAgain) {
        localStorage.setItem(`dismissed_reminder_pop_${reminderId}`, 'true');
      }
    } catch (e) {
      console.error(e);
    }
    setNewReminderNotification(null);
  };

  const handleViewReminderFromNotification = (reminder) => {
    handleDismissNewReminderModal(reminder.id, true);
    handleOpenReminderModal('all', null, reminder, 'view_reminders');
  };

  const handleSaveReminder = async (data, editId) => {
    if (editId) {
      // Optimistic update
      const now = new Date().toISOString();
      setReminders((prev) =>
        prev.map((rem) =>
          rem.id === editId
            ? {
              ...rem,
              subject: data.subject,
              description: data.description,
              isImportant: Boolean(data.isImportant),
              createdBy: data.createdBy !== undefined ? data.createdBy : rem.createdBy,
              updatedAt: now,
            }
            : rem
        )
      );
      await updateReminder(editId, {
        subject: data.subject,
        description: data.description,
        isImportant: Boolean(data.isImportant),
        createdBy: data.createdBy,
      });
    } else {
      const res = await addReminder(data);
      if (res && res.reminder) {
        try {
          localStorage.setItem('last_seen_reminder_id', res.reminder.id);
          localStorage.setItem(`dismissed_reminder_pop_${res.reminder.id}`, 'true');
        } catch { }
        setReminders((prev) => [res.reminder, ...prev.filter((r) => r.id !== res.reminder.id)]);
      }
    }

    setViewingReminder(null);
    setReminderModalSource('view_reminders');
    setReminderModalTab('all');
  };

  const handleToggleSlideshow = async (id, shouldRemove) => {
    setReminders((prev) =>
      prev.map((rem) => (rem.id === id ? { ...rem, removedFromSlideshow: shouldRemove } : rem))
    );
    setViewingReminder((prev) =>
      prev && prev.id === id ? { ...prev, removedFromSlideshow: shouldRemove } : prev
    );
    await updateReminder(id, { removedFromSlideshow: shouldRemove });
  };

  const handleDeleteReminder = async (id) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    await deleteReminder(id);
  };

  const [showUpdateModal, setShowUpdateModal] = useState(() => {
    try {
      const latestAnnouncement = ANNOUNCEMENTS_DATA[0];
      const currentVersion = latestAnnouncement?.version || 'v2.33.6';

      // Check if user already acknowledged or dismissed this version update
      const isDismissed = localStorage.getItem(`dismissed_update_pop_${currentVersion}`) === 'true';
      const lastSeenVersion = localStorage.getItem('last_seen_update_version');

      // ONLY show if it's a new update version that hasn't been seen/dismissed yet
      return lastSeenVersion !== currentVersion && !isDismissed;
    } catch (e) {
      return false;
    }
  });

  const handleConfirmUpdateModal = (doNotShowAgain) => {
    try {
      const latestAnnouncement = ANNOUNCEMENTS_DATA[0];
      const currentVersion = latestAnnouncement?.version || 'v2.33.6';

      // Mark this update version as seen and acknowledged so it never pops up again until a new update
      localStorage.setItem('last_seen_update_version', currentVersion);
      localStorage.setItem(`dismissed_update_pop_${currentVersion}`, 'true');
    } catch (e) {
      console.error(e);
    }
    setShowUpdateModal(false);
  };

  const handleViewAnnouncementsFromModal = () => {
    handleConfirmUpdateModal(false);
    setCurrentView('announcement');
  };

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed_creditcard', String(next));
      return next;
    });
  };

  useEffect(() => {
    // Expose globals so child components / controller can trigger actions
    window.openTeamPhoto = () => setShowTeamPhoto(true);
    window.switchToFormTab = () => setCurrentView('dashboard');
    window.switchToDashboardView = () => setCurrentView('dashboard');

    const savedTheme = localStorage.getItem('theme_creditcard');
    if (savedTheme === 'light') {
      document.body.classList.remove('dark-mode');
    } else {
      document.body.classList.add('dark-mode');
    }

    initCreditcardApp();
    return () => {
      delete window.openTeamPhoto;
      delete window.switchToFormTab;
      delete window.switchToDashboardView;
    };
  }, []);

  return (
    <>
      {/* ✅ INJECTED STYLES WITH FULL DARK MODE OVERRIDES */}
      <style>
        {`
          :root {
            --color-summarize: #673ab7;
            --color-grammar: #009688;
          }
          body.dark-mode {
            --color-summarize: #a78bfa; 
            --color-grammar: #2dd4bf;
          }
          
          .text-summarize { color: var(--color-summarize); }
          .text-grammar { color: var(--color-grammar); }

          /* MODAL TYPOGRAPHY CLASSES */
          .modal-title { margin: 0; color: var(--text-primary, #333); }
          .modal-subtitle { margin: 4px 0 0; font-size: 13px; color: var(--text-muted, #666); }
          .day-title { margin: 0; font-size: 15px; color: var(--text-primary, #333); }
          .people-count { font-size: 12px; padding: 2px 6px; border-radius: 12px; background: var(--bg-secondary, #e2e8f0); color: var(--text-muted, #666); }
          .slot-person { color: var(--text-secondary, #555); }
          .slot-time { font-weight: 500; font-family: monospace; font-size: 12.5px; color: var(--text-primary, #111); }
          .badge-today { background: var(--accent-color, #8b5cf6); color: #fff; font-size: 10px; padding: 2px 6px; border-radius: 4px; font-weight: bold; text-transform: uppercase; }

          .is-today .day-title { color: var(--accent-color, #8b5cf6); }

          .info-box {
            background: rgba(14, 165, 233, 0.1);
            color: #0369a1;
            padding: 12px 16px;
            border-radius: 8px;
            font-size: 13px;
            margin-bottom: 24px;
            display: flex;
            gap: 10px;
            align-items: center;
          }
          body.dark-mode .info-box {
            background: rgba(56, 189, 248, 0.15);
            color: #7dd3fc;
          }

          /* --- DARK MODE SPECIFIC OVERRIDES --- */
          body.dark-mode .break-modal-content {
            background-color: var(--panel-bg, #1e293b);
            border: 1px solid var(--border-color, #334155);
          }
          body.dark-mode .break-modal-header {
            background-color: var(--panel-bg, #1e293b);
            border-bottom: 1px solid var(--border-color, #334155);
          }
          
          body.dark-mode .modal-title,
          body.dark-mode .day-title,
          body.dark-mode .slot-time {
            color: var(--text-primary, #f8fafc) !important;
          }
          body.dark-mode .modal-subtitle,
          body.dark-mode .slot-person {
            color: var(--text-muted, #cbd5e1) !important;
          }
          body.dark-mode .is-today .day-title { 
            color: var(--accent-color, #a78bfa) !important; 
          }
          body.dark-mode .badge-today {
            background: var(--accent-color, #a78bfa);
            color: #1e1e1e;
          }
          body.dark-mode .people-count {
            background: var(--bg-secondary, #334155);
            color: var(--text-muted, #cbd5e1);
          }

          body.dark-mode .pending-popover {
            background-color: var(--panel-bg, #1e293b);
            border-color: var(--border-color, #334155);
            box-shadow: 0 16px 36px -4px rgba(0, 0, 0, 0.5), 0 4px 14px rgba(0, 0, 0, 0.3);
          }
          body.dark-mode .pending-popover::before {
            background-color: var(--panel-bg, #1e293b);
            border-color: var(--border-color, #334155);
          }
          body.dark-mode .pending-popover-item {
            background-color: rgba(255, 255, 255, 0.03);
            border-color: var(--border-color, #334155);
          }
          body.dark-mode .pending-popover-item:hover {
            background-color: rgba(255, 255, 255, 0.07);
          }
          body.dark-mode .pending-copy-btn {
            background-color: var(--panel-bg, #1e293b);
            border-color: var(--border-color, #334155);
            color: var(--text-muted, #cbd5e1);
          }

          @keyframes overlayFadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes modalSlideUp {
            from { opacity: 0; transform: translateY(30px) scale(0.95); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }
          .break-modal-overlay {
            position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
            background-color: rgba(15, 23, 42, 0.65);
            backdrop-filter: blur(14px) saturate(160%);
            -webkit-backdrop-filter: blur(14px) saturate(160%);
            display: flex; align-items: center; justify-content: center;
            z-index: 99999 !important; 
            padding: 16px; box-sizing: border-box;
            animation: overlayFadeIn 0.3s ease forwards;
          }
          body.dark-mode .break-modal-overlay {
            background-color: rgba(3, 7, 18, 0.72);
            backdrop-filter: blur(16px) saturate(160%);
            -webkit-backdrop-filter: blur(16px) saturate(160%);
          }
          .break-modal-content {
            background-color: var(--panel-bg, #ffffff);
            border-radius: 16px; width: min(100%, 750px); max-width: 750px;
            max-height: 90vh; overflow-y: auto;
            box-shadow: 0 20px 40px rgba(0,0,0,0.3);
            position: relative; box-sizing: border-box;
            animation: modalSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
          .break-modal-content.reminder-modal-content {
            width: min(95vw, 1340px) !important;
            max-width: 1340px !important;
            min-height: auto !important;
            height: auto !important;
            max-height: 90vh !important;
            overflow-y: auto !important;
            display: flex !important;
            flex-direction: column !important;
          }
          .break-modal-header {
            position: sticky; top: 0; background-color: var(--panel-bg, #ffffff);
            padding: 24px 24px 16px; z-index: 10;
            border-bottom: 1px solid var(--border-color, #eaeaea);
            display: flex; justify-content: space-between; align-items: flex-start;
          }
          .break-close-btn {
            background: var(--bg-tertiary, #f1f5f9); border: none; border-radius: 50%;
            width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;
            cursor: pointer; font-size: 16px; color: var(--text-secondary); transition: all 0.2s;
          }
          .break-close-btn:hover { background: #fee2e2; color: #ef4444; transform: rotate(90deg); }
          
          body.dark-mode .break-close-btn { background: var(--bg-tertiary, #334155); color: #cbd5e1; }
          body.dark-mode .break-close-btn:hover { background: #7f1d1d; color: #fca5a5; }

          .break-day-card {
            background: var(--bg-tertiary, #f8fafc);
            border: 1px solid var(--border-color, #e2e8f0);
            border-radius: 12px; padding: 16px; transition: all 0.2s ease;
          }
          .break-day-card:hover { transform: translateY(-3px); box-shadow: 0 8px 16px rgba(0,0,0,0.06); border-color: var(--border-color); }
          .break-day-card.is-today { border: 2px solid var(--accent-color, #8b5cf6); background: rgba(139, 92, 246, 0.05); }
          
          body.dark-mode .break-day-card { background: var(--bg-tertiary, #0f172a); border-color: var(--border-color, #334155); }
          body.dark-mode .break-day-card.is-today { background: rgba(139, 92, 246, 0.15); border-color: var(--accent-color, #a78bfa); }

          .break-slot {
            display: flex; justify-content: space-between; align-items: center;
            padding: 8px; border-radius: 6px; transition: background-color 0.2s;
          }
          .break-slot:hover { background-color: rgba(0,0,0,0.04); }
          body.dark-mode .break-slot:hover { background-color: rgba(255,255,255,0.06); }
        `}
      </style>

      <div className={`page-shell layout ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapse}
          onOpenTemplates={() => setShowTemplates(true)}
          onOpenBreakSchedule={() => setShowBreakSchedule(true)}
          currentView={currentView}
          onSelectView={setCurrentView}
          isYouTubePlaying={isYtPlaying}
          isYouTubePaused={isYtPaused}
          currentUserName={currentUserName}
          onEditName={() => setShowUserNameModal(true)}
        />
        <main className="main-area">
          {/* ✅ TICKETING DASHBOARD VIEW (Preserved in DOM to retain Quill, form drafts & event listeners) */}
          <div className="dashboard-view-wrapper" style={{ display: currentView === 'dashboard' ? 'flex' : 'none' }}>
            <AppBanner />
            <Header />
            <ReminderBar
              reminders={reminders}
              onOpenModal={handleOpenReminderModal}
              currentUserName={currentUserName}
              onRequireName={() => setShowUserNameModal(true)}
            />
            <DashboardGrid />
            <Tabs currentView={currentView} onSelectView={setCurrentView} />
            <div className="app-container">
              <div className="main-content">
                <div id="tab-creditcard" style={{ display: 'block' }}>
                  <div className="three-panels">
                    <HistoryPanel />
                    <LeftPanel />
                    <RightPanel />
                  </div>
                </div>
                <BulkBar />
                <div id="searchStatusBar" className="search-status-bar" style={{ display: 'none' }}>
                  <div className="search-status-info">
                    <i className="bi bi-search" aria-hidden="true"></i>
                    <span>
                      Showing <strong id="searchStatusCount">0</strong> ticket(s) matching <strong id="searchStatusQuery">""</strong> across all dates
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-clear-search"
                    onClick={() => window.clearGlobalSearch && window.clearGlobalSearch()}
                    title="Clear search and return to selected date"
                  >
                    <i className="bi bi-x-circle me-1" aria-hidden="true"></i> Clear search
                  </button>
                </div>
                <EntryTable />
              </div>
            </div>
          </div>

          {/* ✅ INDEPENDENT ANNOUNCEMENT PAGE (Solely announcement content, completely separate) */}
          <div style={{ display: currentView === 'announcement' ? 'block' : 'none' }}>
            <AnnouncementPage onBackToDashboard={() => setCurrentView('dashboard')} />
          </div>

          {/* ✅ INDEPENDENT SHIFT REPORT PAGE (Paste-only, Supabase shared sync) */}
          <div style={{ display: currentView === 'shift-report' ? 'block' : 'none' }}>
            <ShiftReportPage onBackToDashboard={() => setCurrentView('dashboard')} />
          </div>

          {/* ✅ INDEPENDENT SCHEDULE PLOTTING PAGE (Roster Matrix & Shift Breakdown) */}
          <div style={{ display: currentView === 'schedule' ? 'block' : 'none' }}>
            <SchedulePlottingPage
              isActive={currentView === 'schedule'}
              onBackToDashboard={() => setCurrentView('dashboard')}
              currentUserName={currentUserName}
            />
          </div>

          {/* ✅ INDEPENDENT TOOLS PAGE (Utilities & PDF Generators) */}
          <div style={{ display: currentView === 'tools' ? 'block' : 'none' }}>
            <ToolsPage onBackToDashboard={() => setCurrentView('dashboard')} />
          </div>

          {/* ✅ INDEPENDENT KNOWLEDGE BASE PAGE (Troubleshooting Guides & Procedures) */}
          <div style={{ display: currentView === 'knowledge-base' ? 'block' : 'none' }}>
            <KnowledgeBasePage
              onBackToDashboard={() => setCurrentView('dashboard')}
              currentUserName={currentUserName}
            />
          </div>

          {/* ✅ INDEPENDENT PENDING TASKS PAGE (Shift Handover & Tracking) */}
          <div style={{ display: currentView === 'pending' ? 'block' : 'none' }}>
            <PendingTasksPage
              onBackToDashboard={() => setCurrentView('dashboard')}
              currentUserName={currentUserName}
            />
          </div>

          {/* ▶️ INDEPENDENT YOUTUBE PAGE & PERSISTENT MEDIA PLAYER */}
          <div className={`youtube-view-wrapper ${currentView === 'youtube' ? 'view-active' : 'view-background'}`}>
            <YouTubePage
              onBackToDashboard={() => setCurrentView('dashboard')}
              currentView={currentView}
              onSelectView={setCurrentView}
              activeVideo={ytActiveVideo}
              setActiveVideo={setYtActiveVideo}
              isPlaying={isYtPlaying}
              setIsPlaying={setIsYtPlaying}
              isPaused={isYtPaused}
              setIsPaused={setIsYtPaused}
              isMiniMinimized={isYtMiniMinimized}
              setIsMiniMinimized={setIsYtMiniMinimized}
              isHideVideo={isYtHideVideo}
              setIsHideVideo={setIsYtHideVideo}
            />
          </div>

          <div id="notification"></div>
        </main>
      </div>

      {showUpdateModal && (
        <UpdateNotificationModal
          onConfirm={handleConfirmUpdateModal}
          onViewAnnouncements={handleViewAnnouncementsFromModal}
        />
      )}
      {!showUpdateModal && newReminderNotification && (
        <NewReminderNotificationModal
          reminder={newReminderNotification}
          onConfirm={(doNotShowAgain) => handleDismissNewReminderModal(newReminderNotification.id, doNotShowAgain)}
        />
      )}
      {showTemplates && <TidTemplatesModal onClose={() => setShowTemplates(false)} />}
      {showBreakSchedule && <BreakScheduleModal onClose={() => setShowBreakSchedule(false)} />}
      {showTeamPhoto && <TeamPhotoModal onClose={() => setShowTeamPhoto(false)} />}
      {showReminderModal && (
        <ReminderModal
          onClose={() => {
            setShowReminderModal(false);
            setEditingReminder(null);
            setViewingReminder(null);
          }}
          reminders={reminders}
          onSave={handleSaveReminder}
          onDelete={handleDeleteReminder}
          onToggleSlideshow={handleToggleSlideshow}
          onRefreshReminders={() => {
            loadRemindersFromDb();
            fetchAcknowledgmentsFromDb().catch(() => { });
          }}
          isSyncing={isSyncingReminders}
          initialTab={reminderModalTab}
          editingReminder={editingReminder}
          initialViewingReminder={viewingReminder}
          modalSource={reminderModalSource}
          onClearEditing={() => setEditingReminder(null)}
          currentUserName={currentUserName}
          onRequireName={() => setShowUserNameModal(true)}
        />
      )}
      <UserNamePromptModal
        isOpen={showUserNameModal}
        currentName={currentUserName}
        onSave={(name) => {
          setCurrentUserNameState(name);
          setShowUserNameModal(false);
        }}
        onClose={() => {
          if (currentUserName) setShowUserNameModal(false);
        }}
        isMandatory={!currentUserName}
      />
    </>
  );
}
