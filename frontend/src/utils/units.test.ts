import test from 'node:test';
import assert from 'node:assert/strict';
import {
  celsiusToFahrenheit,
  kmhToMph,
  convertSensorValue,
  formatSensorReading,
  formatFileSize,
} from './units';

test('temperature and speed conversions match expected values', () => {
  assert.equal(celsiusToFahrenheit(100), 212);
  assert.equal(celsiusToFahrenheit(0), 32);
  assert.equal(kmhToMph(100), 62.1);
});

test('convertSensorValue respects unit system', () => {
  assert.equal(convertSensorValue('coolantTemp', 90, 'metric'), 90);
  assert.equal(convertSensorValue('coolantTemp', 90, 'imperial'), 194);
  assert.equal(convertSensorValue('engineRpm', 2500, 'imperial'), 2500);
});

test('formatSensorReading formats units cleanly and handles missing values', () => {
  assert.equal(formatSensorReading('coolantTemp', 95.5, 'metric'), '95.5 °C');
  assert.equal(formatSensorReading('engineRpm', 2450, 'metric'), '2,450 RPM');
  assert.equal(formatSensorReading('massAirflow', null, 'metric'), '—');
});

test('formatFileSize renders B, KB, and MB accurately', () => {
  assert.equal(formatFileSize(500), '500 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(2.5 * 1024 * 1024), '2.50 MB');
});
