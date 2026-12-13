import type { SensorKey, UnitSystem } from '../types/diagnostics';

export function celsiusToFahrenheit(c: number): number {
  return Number(((c * 9) / 5 + 32).toFixed(1));
}

export function kmhToMph(kmh: number): number {
  return Number((kmh * 0.621371).toFixed(1));
}

export function kmToMiles(km: number): number {
  return Math.round(km * 0.621371);
}

export function convertSensorValue(
  sensor: SensorKey,
  metricValue: number,
  units: UnitSystem
): number {
  if (units === 'metric') {
    return Number(metricValue.toFixed(1));
  }
  switch (sensor) {
    case 'coolantTemp':
    case 'intakeAirTemp':
      return celsiusToFahrenheit(metricValue);
    case 'vehicleSpeed':
      return kmhToMph(metricValue);
    default:
      return Number(metricValue.toFixed(1));
  }
}

export function getSensorUnitLabel(sensor: SensorKey, units: UnitSystem): string {
  switch (sensor) {
    case 'engineRpm':
      return 'RPM';
    case 'coolantTemp':
    case 'intakeAirTemp':
      return units === 'metric' ? '°C' : '°F';
    case 'vehicleSpeed':
      return units === 'metric' ? 'km/h' : 'mph';
    case 'massAirflow':
      return 'g/s';
    case 'throttlePosition':
    case 'engineLoad':
      return '%';
  }
}

export function formatSensorReading(
  sensor: SensorKey,
  metricValue: number | null,
  units: UnitSystem
): string {
  if (metricValue === null || Number.isNaN(metricValue)) {
    return '—';
  }
  const converted = convertSensorValue(sensor, metricValue, units);
  const unit = getSensorUnitLabel(sensor, units);
  const formatted =
    sensor === 'engineRpm'
      ? Math.round(converted).toLocaleString('en-US')
      : converted.toFixed(1);
  return `${formatted} ${unit}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDistance(km: number, units: UnitSystem): string {
  if (units === 'metric') {
    return `${km.toLocaleString('en-US')} km`;
  }
  return `${kmToMiles(km).toLocaleString('en-US')} mi`;
}
