/* ============================================================
   CLINIC HOURS AND HOLIDAYS — the only place they are defined.

   Read by the booking calendar in the browser AND by the server that
   accepts bookings, so the two can never disagree. Times are minutes
   after midnight, always India time wherever the visitor is.
   ============================================================ */
var KD_SCHEDULE = (function () {
  /* First and last start time in each part of the day, inclusive. */
  var OPEN = [
    [600,  765,  'Morning'],     /* 10:00 AM – 12:45 PM */
    [900,  1020, 'Afternoon'],   /*  3:00 PM –  5:00 PM */
    [1035, 1245, 'Evening']      /*  5:15 PM –  8:45 PM */
  ];
  /* When the doors are open: 10–1, break, 3–9. */
  var HOURS = [[600, 780], [900, 1260]];

  var STEP = 15;    /* a start time every 15 minutes */
  var BLOCK = 30;   /* each booking holds this many minutes */
  var DAYS = 14;    /* how far ahead the calendar goes */
  var LEAD = 45;    /* earliest booking today, minutes from now */

  /* Same date every year. Pongal and Thiruvalluvar Day are NOT here: they
     move between 14, 15 and 16 January. */
  var FIXED = [
    '01-01',   /* New Year's Day */
    '01-26',   /* Republic Day */
    '04-14',   /* Tamil New Year / Ambedkar Jayanti */
    '05-01',   /* May Day */
    '08-15',   /* Independence Day */
    '10-02',   /* Gandhi Jayanti */
    '12-25'    /* Christmas */
  ];
  /* Tamil Nadu G.O.(Ms.) No. 613, 6 Oct 2026. The 1 April bank-accounts
     holiday is left out: it is for banks only.
     ADD THE 2028 LIST in late 2027, when the new order is published. */
  var DATED = [
    '2027-01-15',   /* Pongal */
    '2027-01-16',   /* Thiruvalluvar Day */
    '2027-01-17',   /* Uzhavar Thirunal */
    '2027-01-22',   /* Thai Poosam */
    '2027-03-10',   /* Ramzan */
    '2027-03-26',   /* Good Friday */
    '2027-04-07',   /* Telugu New Year */
    '2027-04-19',   /* Mahaveer Jayanthi */
    '2027-05-17',   /* Bakrid */
    '2027-06-15',   /* Muharram */
    '2027-08-25',   /* Krishna Jayanthi */
    '2027-09-04',   /* Vinayakar Chathurthi */
    '2027-10-08',   /* Ayutha Pooja */
    '2027-10-09',   /* Vijaya Dasami */
    '2027-10-28'    /* Deepavali */
  ];

  /* India has one time zone and no daylight saving: UTC + 5:30. */
  function now() {
    var d = new Date(Date.now() + 330 * 60000);
    return { day: d.toISOString().slice(0, 10), mins: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
  function addDays(day, n) {
    var d = new Date(day + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function weekday(day) { return new Date(day + 'T00:00:00Z').getUTCDay(); }
  function isHoliday(day) { return FIXED.indexOf(day.slice(5)) > -1 || DATED.indexOf(day) > -1; }
  function isClosed(day) { return weekday(day) === 0 || isHoliday(day); }

  /* A booking never runs past the break or closing time. */
  function blockEnd(start) {
    for (var i = 0; i < HOURS.length; i++) {
      if (start >= HOURS[i][0] && start < HOURS[i][1]) return Math.min(start + BLOCK, HOURS[i][1]);
    }
    return start + BLOCK;
  }
  /* Is this a start time the calendar would offer right now? */
  function offers(day, start) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day) || isNaN(Date.parse(day + 'T00:00:00Z'))) return false;
    var n = now();
    if (day < n.day || day > addDays(n.day, DAYS - 1) || isClosed(day)) return false;
    if (day === n.day && start <= n.mins + LEAD) return false;
    return OPEN.some(function (p) {
      return start >= p[0] && start <= p[1] && (start - p[0]) % STEP === 0;
    });
  }
  function label(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    return ((h + 11) % 12 + 1) + ':' + (m < 10 ? '0' + m : m) + (h < 12 ? ' AM' : ' PM');
  }

  return { OPEN: OPEN, STEP: STEP, DAYS: DAYS, LEAD: LEAD, now: now, addDays: addDays,
           weekday: weekday, isHoliday: isHoliday, isClosed: isClosed,
           blockEnd: blockEnd, offers: offers, label: label };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KD_SCHEDULE;
