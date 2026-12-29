const test = require('node:test');
const assert = require('node:assert/strict');
const p = require('../src/domain/planner.cjs');
const catalog = require('../src/domain/catalog.json');
const additions = require('../src/domain/calendar-additions.json');
test('October 29–31 preserve the requested characters across all goals and options', () => {
  const expected=['Itachi Uchiha','David Martinez','Soshiro Hoshina'];
  additions.forEach((row,i)=>{
    assert.ok(row.name.startsWith(expected[i]));
    assert.equal(p.rotationForDate(row.date).rotationId,row.rotationId);
    for(const goal of ['warm','cold','gym']) {
      const group=catalog.filter(l=>l.rotationId===row.rotationId && l.variant===goal);
      assert.deepEqual(group.map(l=>l.option),[1,2,3]);
      assert.equal(new Set(group.map(l=>JSON.stringify(l.pieces))).size,3);
      for(const pref of ['original','alternative','signature','mix']) {
        const plan=p.suggestWeek([row.date],catalog,[],goal,22,{},pref);
        assert.equal(catalog.find(l=>l.id===plan[row.date]).character,expected[i]);
      }
    }
  });
  assert.equal(p.rotationForDate('2026-11-29').rotationId,'addition-itachi');
  assert.equal(p.rotationForDate('2026-10-22').name,'Kirito (SAO)');
});
test('month-end defaults recur by rotationId unless an exact date overrides them', () => {
  const matrix = require('../src/domain/matrix.json');
  const monthEnds = [
    ['2026-12-29', 'addition-itachi', 'Itachi Uchiha'],
    ['2026-12-30', 'addition-david', 'David Martinez'],
    ['2026-12-31', 'addition-soshiro', 'Soshiro Hoshina'],
    ['2027-01-29', 'addition-itachi', 'Itachi Uchiha'],
    ['2027-01-30', 'addition-david', 'David Martinez'],
    ['2027-01-31', 'addition-soshiro', 'Soshiro Hoshina'],
    ['2024-02-29', 'addition-itachi', 'Itachi Uchiha'],
  ];
  for (const [date, rotationId, character] of monthEnds) {
    const row = p.rotationForDate(date);
    assert.equal(row.rotationId, rotationId, date);
    assert.equal(row, additions.find((entry) => entry.rotationId === rotationId));
    for (const goal of ['warm', 'cold', 'gym']) {
      const plan = p.suggestWeek([date], catalog, [], goal);
      assert.equal(catalog.find((l) => l.id === plan[date]).character, character);
      assert.equal(catalog.find((l) => l.id === plan[date]).rotationId, rotationId);
    }
    for (const list of [
      [date],
      p.weekDates(new Date(date + 'T12:00:00')),
      p.monthDates(new Date(date + 'T12:00:00')),
    ]) {
      const id = p.suggestWeek(list, catalog, [], 'warm')[date];
      assert.equal(catalog.find((l) => l.id === id).rotationId, rotationId);
    }
  }
  assert.equal(p.monthDates(new Date('2026-02-15T12:00:00')).at(-1), '2026-02-28');
  assert.equal(p.monthDates(new Date('2024-02-15T12:00:00')).at(-1), '2024-02-29');
  assert.equal(p.rotationForDate('2026-02-28').rotationId, 'rotation-4-saturday');
  additions.forEach((row) => {
    assert.equal(p.rotationForDate(row.date), row);
  });
  const override = [
    ...additions,
    {
      date: '2026-12-29',
      rotationId: 'rotation-1-tuesday',
      name: 'Exact override',
    },
  ];
  assert.equal(p.rotationForDate('2026-12-29', matrix, override).name, 'Exact override');
  assert.equal(p.rotationForDate('2026-12-30', matrix, override).rotationId, 'addition-david');
  const custom = matrix.map((row) => ({ ...row }));
  assert.equal(p.rotationForDate('2026-12-29', custom), undefined);
  assert.equal(p.rotationForDate('2026-10-29', custom), undefined);
  assert.equal(p.rotationForDate('2026-12-29', custom, override), undefined);
});
test('days 1–28 keep the Drive matrix in every month', () => {
  const matrix = require('../src/domain/matrix.json');
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  for (const month of ['2026-02-15', '2024-02-15', '2026-10-15', '2026-11-15', '2026-12-15', '2027-01-15']) {
    for (const date of p.monthDates(new Date(month + 'T12:00:00'))) {
      if (Number(date.slice(8, 10)) > 28) continue;
      const d = new Date(date + 'T12:00:00');
      const expected = matrix.find(
        (row) => row.week === Math.ceil(d.getDate() / 7) && row.day === weekdays[d.getDay()],
      );
      assert.equal(p.rotationForDate(date).rotationId, expected.rotationId, date);
    }
  }
});
test('manual month-end selections and monthly reservations stay intact', () => {
  const manual = {
    version: 1,
    scheduleVersion: 2,
    plan: { '2026-12-29': 'kirito-warm' },
    customLooks: [],
    saved: [],
  };
  assert.deepEqual(p.validateBackup(manual, catalog), manual);
  const reservedItachi = catalog.find(
    (l) => l.rotationId === 'addition-itachi' && l.variant === 'warm' && (l.option || 1) === 1,
  );
  const reservedPlan = p.suggestWeek(
    ['2026-12-29', '2026-12-30', '2026-12-31'],
    catalog,
    [],
    'warm',
    22,
    { '2026-12-01': reservedItachi.id },
  );
  assert.equal(reservedPlan['2026-12-29'], undefined);
  assert.equal(catalog.find((l) => l.id === reservedPlan['2026-12-30']).rotationId, 'addition-david');
  assert.equal(catalog.find((l) => l.id === reservedPlan['2026-12-31']).rotationId, 'addition-soshiro');
  assert.equal(p.rotationForDate('2026-12-29').rotationId, 'addition-itachi');
  const december = p.suggestWeek(
    p.monthDates(new Date('2026-12-15T12:00:00')),
    catalog,
    [],
    'warm',
  );
  assert.equal(Object.keys(december).length, 31);
  assert.equal(new Set(Object.values(december).map((id) => catalog.find((l) => l.id === id).rotationId)).size, 31);
  assert.equal(catalog.find((l) => l.id === december['2026-12-29']).rotationId, 'addition-itachi');
  const repeats = p.repeatedDates(
    { ...december, '2026-12-15': reservedItachi.id },
    catalog,
  );
  assert.ok(repeats.includes('2026-12-29'));
});
test('new artwork jobs retain solid colors, compact proportions and spiky warm/gym hair',()=>{
  const jobs=require('../reference/october-additions-artwork-jobs.json').jobs;
  assert.equal(jobs.length,27);
  for(const j of jobs) {
    assert.match(j.prompt,/172 cm/);
    assert.match(j.prompt,/ONE PLAIN SOLID COLOR/);
    if(j.variant!=='cold') assert.match(j.prompt,/UPRIGHT SPIKY BLACK HAIR/);
    if(j.option===3) assert.match(j.prompt,/BRANDING: SMALL TONAL MARKS ONLY/);
  }
});
