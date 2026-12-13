import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateObdFile,
  validateManualFile,
  parseObdCsv,
  evaluateTelemetryAnalysis,
} from './obdParser';

test('validateObdFile accepts valid csv and rejects wrong extensions or empty files', () => {
  assert.equal(validateObdFile({ name: 'drive_log.csv', size: 2048 }).valid, true);
  assert.equal(validateObdFile({ name: 'drive_log.CSV', size: 512 }).valid, true);
  assert.equal(validateObdFile({ name: 'notes.txt', size: 1024 }).valid, false);
  assert.equal(validateObdFile({ name: 'empty.csv', size: 0 }).valid, false);
});

test('validateManualFile accepts pdf and rejects non-pdf', () => {
  assert.equal(validateManualFile({ name: 'owner_manual.pdf', size: 4096 }).valid, true);
  assert.equal(validateManualFile({ name: 'manual.docx', size: 4096 }).valid, false);
  assert.equal(validateManualFile({ name: 'empty.pdf', size: 0 }).valid, false);
});

test('parseObdCsv parses valid columns and accurately tracks missing sensors without fabricating data', () => {
  const csv = [
    'timestamp,engine_rpm,coolant_temp,vehicle_speed',
    '08:00:00,1200,84,35',
    '08:00:30,2100,90,68',
    '08:01:00,2400,104,82',
  ].join('\n');

  const parsed = parseObdCsv(csv);
  assert.equal(parsed.parseError, null);
  assert.equal(parsed.points.length, 3);
  assert.deepEqual(parsed.availableSensors, ['coolantTemp', 'engineRpm', 'vehicleSpeed']);
  assert.ok(parsed.missingSensors.includes('massAirflow'));
  assert.equal(parsed.points[0].massAirflow, undefined);
});

test('evaluateTelemetryAnalysis flags sustained elevated coolant temp and respects manualAvailable flag', () => {
  const points = Array.from({ length: 8 }, (_, idx) => ({
    index: idx,
    timestamp: `08:0${idx}:00`,
    elapsedMinutes: idx * 0.5,
    engineRpm: 2200,
    coolantTemp: idx >= 4 ? 107 : 88,
    vehicleSpeed: 72,
  }));

  const withManual = evaluateTelemetryAnalysis({
    id: 'run-1',
    vehicleId: 'veh-1',
    sourceFileName: 'test.csv',
    points,
    manualAvailable: true,
    isDemoData: false,
    analysedAt: '2026-12-12T08:10:00.000Z',
  });

  assert.equal(withManual.overallStatus, 'attention');
  assert.equal(withManual.anomalies.length, 1);
  assert.equal(withManual.anomalies[0].sensor, 'coolantTemp');
  assert.equal(withManual.anomalies[0].plainTitle, 'Your engine temperature was unusually high');
  assert.equal(withManual.anomalies[0].startTimestamp, '08:04:00');
  assert.equal(withManual.anomalies[0].endTimestamp, '08:07:00');
  assert.ok(withManual.anomalies[0].manualReference !== null);

  const withoutManual = evaluateTelemetryAnalysis({
    id: 'run-2',
    vehicleId: 'veh-1',
    sourceFileName: 'test.csv',
    points,
    manualAvailable: false,
    isDemoData: false,
  });

  assert.equal(withoutManual.anomalies[0].manualReference, null);
});

test('evaluateTelemetryAnalysis returns insufficient_data when sample count is too low', () => {
  const result = evaluateTelemetryAnalysis({
    id: 'run-short',
    vehicleId: 'veh-1',
    sourceFileName: 'tiny.csv',
    points: [
      { index: 0, timestamp: '08:00:00', elapsedMinutes: 0, engineRpm: 900 },
      { index: 1, timestamp: '08:00:30', elapsedMinutes: 0.5, engineRpm: 950 },
    ],
    manualAvailable: false,
    isDemoData: false,
  });

  assert.equal(result.overallStatus, 'insufficient_data');
  assert.equal(result.illustrativeHealthScore, null);
});
