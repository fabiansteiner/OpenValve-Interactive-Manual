import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import FloatingMoisture from './FloatingMoisture';
import { uiText } from './lang/en';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('information closes to slider, then outside tap closes to button', () => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(<FloatingMoisture moisture={4} threshold={3} onChange={() => {}} uiText={uiText} />));
  act(() => host.querySelector('.floating-moisture-launcher').click());
  expect(host.querySelector('#soilMoistureSlider')).not.toBeNull();
  act(() => host.querySelector('.floating-moisture-info-button').click());
  expect(host.querySelector('[role="dialog"]')).not.toBeNull();
  act(() => host.querySelector('.floating-moisture-backdrop').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })));
  expect(host.querySelector('[role="dialog"]')).toBeNull();
  expect(host.querySelector('#soilMoistureSlider')).not.toBeNull();
  act(() => host.querySelector('.floating-moisture-backdrop').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })));
  expect(host.querySelector('#soilMoistureSlider')).toBeNull();
  expect(host.querySelector('.floating-moisture-launcher').getAttribute('aria-expanded')).toBe('false');
  act(() => root.unmount());
  host.remove();
});

test('wide desktop keeps the sensor slider open and leaves the manual interactive', () => {
  const originalMatchMedia = window.matchMedia;
  let onResize;
  window.matchMedia = jest.fn(() => ({
    matches: true,
    addEventListener: (_event, handler) => { onResize = handler; },
    removeEventListener: jest.fn(),
  }));
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    act(() => root.render(<FloatingMoisture moisture={4} threshold={3} onChange={() => {}} uiText={uiText} />));
    expect(host.querySelector('#soilMoistureSlider')).not.toBeNull();
    expect(host.querySelector('.floating-moisture-backdrop')).toBeNull();
    expect(host.querySelector('.floating-moisture-current').textContent).toBe('4/9');
    expect(host.querySelector('.floating-moisture-panel-name').textContent).toBe('Simulate sensor');
    expect(host.querySelector('.floating-moisture-panel .sensor-probe')).not.toBeNull();
    expect(host.querySelector('.floating-moisture-launcher .sensor-probe')).not.toBeNull();
    expect(host.querySelector('.floating-moisture-wet').textContent).toBe('Wet');
    expect(host.querySelector('.floating-moisture-dry').textContent).toBe('Dry');

    act(() => host.querySelector('.floating-moisture-info-button').click());
    expect(host.querySelector('[role="dialog"] img').getAttribute('alt')).toBe(uiText.moistureSensorAlt);
    act(() => host.querySelector('.floating-moisture-backdrop').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })));
    expect(host.querySelector('[role="dialog"]')).toBeNull();
    expect(host.querySelector('#soilMoistureSlider')).not.toBeNull();

    act(() => onResize({ matches: false }));
    expect(host.querySelector('#soilMoistureSlider')).toBeNull();
    expect(host.querySelector('.floating-moisture-launcher').getAttribute('aria-expanded')).toBe('false');
  } finally {
    act(() => root.unmount());
    host.remove();
    window.matchMedia = originalMatchMedia;
  }
});

// The threshold must stay unambiguous, including when it equals the reading.
test.each([1, 2, 3, 4, 5, 6, 7, 8, 9])('threshold %i stays synchronized with its marker and accessible description', (threshold) => {
  const host = document.createElement('div');
  const root = createRoot(host);
  act(() => root.render(<FloatingMoisture moisture={threshold} threshold={threshold} onChange={() => {}} uiText={uiText} />));
  act(() => host.querySelector('.floating-moisture-launcher').click());
  expect(host.querySelector('.floating-moisture-threshold-value').textContent).toBe(String(threshold));
  expect(host.querySelector('#floating-moisture-description').textContent).toContain(`Opening threshold: ${threshold}.`);
  act(() => root.unmount());
});
