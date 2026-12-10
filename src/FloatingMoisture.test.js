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

describe('moisture touch gestures', () => {
  let host, root, surface, onChange, captured;
  const trackTop = 100;
  const trackHeight = 240;
  const centerX = 200;
  const thumbY = value => trackTop + (9 - value) * 30;

  function Harness({ initial }) {
    const [value, setValue] = React.useState(initial);
    return <FloatingMoisture moisture={value} threshold={3} uiText={uiText}
      onChange={next => { onChange(next); setValue(next); }} />;
  }

  const mount = (initial = 5) => {
    act(() => root.render(<Harness initial={initial} />));
    act(() => host.querySelector('.floating-moisture-launcher').click());
    jest.spyOn(host.querySelector('.floating-moisture-track'), 'getBoundingClientRect').mockReturnValue({
      left: centerX - 6, right: centerX + 6, width: 12,
      top: trackTop, bottom: trackTop + trackHeight, height: trackHeight,
    });
    surface = host.querySelector('.floating-moisture-interaction');
    surface.setPointerCapture = jest.fn(id => captured.add(id));
    surface.hasPointerCapture = jest.fn(id => captured.has(id));
    surface.releasePointerCapture = jest.fn(id => captured.delete(id));
  };

  const pointer = (type, x, y, id = 1, extra = {}) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, ...extra });
    Object.defineProperties(event, {
      pointerId: { value: id }, pointerType: { value: 'touch' }, isPrimary: { value: extra.isPrimary ?? true },
    });
    act(() => surface.dispatchEvent(event));
    return event;
  };
  const reading = () => Number(host.querySelector('#soilMoistureSlider').value);

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    onChange = jest.fn();
    captured = new Set();
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    jest.restoreAllMocks();
  });

  test.each([1, 5, 9].flatMap(value =>
    [[0, 0], [-24, -24], [-24, 24], [24, -24], [24, 24]].map(([x, y]) => [value, x, y])
  ))('reading %i can be grabbed at offset %i,%i without jumping', (initial, x, y) => {
    mount(initial);
    const startY = thumbY(initial) + y;
    expect(pointer('pointerdown', centerX + x, startY).defaultPrevented).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    expect(surface.setPointerCapture).toHaveBeenCalledWith(1);
    const delta = initial === 9 ? 60 : -60;
    // Captured movement remains effective even well outside the control horizontally.
    pointer('pointermove', centerX + 400, startY + delta);
    expect(reading()).toBe(initial === 9 ? 7 : initial + 2);
    pointer('pointerup', centerX + 400, startY + delta);
    expect(surface.releasePointerCapture).toHaveBeenCalledWith(1);
  });

  test('track taps and continued dragging select every value and clamp beyond the endpoints', () => {
    mount();
    pointer('pointerdown', centerX, trackTop);
    expect(reading()).toBe(9);
    for (let value = 8; value >= 1; value--) {
      pointer('pointermove', centerX, thumbY(value));
      expect(reading()).toBe(value);
    }
    pointer('pointermove', centerX, trackTop + trackHeight + 500);
    expect(reading()).toBe(1);
    pointer('pointerup', centerX, trackTop - 500);
    expect(reading()).toBe(9);
    // A subsequent tap is an independent gesture.
    pointer('pointerdown', centerX, thumbY(3), 2);
    pointer('pointerup', centerX, thumbY(3), 2);
    expect(reading()).toBe(3);
  });

  test.each(['pointercancel', 'lostpointercapture'])('%s ends a drag without another value change', (endEvent) => {
    mount();
    pointer('pointerdown', centerX, thumbY(5));
    pointer('pointermove', centerX, thumbY(7));
    pointer(endEvent, centerX, thumbY(1));
    pointer('pointermove', centerX, thumbY(2));
    expect(reading()).toBe(7);
    pointer('pointerdown', centerX, thumbY(1), 2);
    expect(reading()).toBe(1);
  });

  test('secondary fingers and unrelated pointer endings cannot hijack a drag', () => {
    mount();
    pointer('pointerdown', centerX, thumbY(5));
    pointer('pointerdown', centerX, thumbY(9), 2, { isPrimary: false });
    pointer('pointermove', centerX, thumbY(9), 2);
    pointer('pointerup', centerX, thumbY(9), 2);
    expect(reading()).toBe(5);
    pointer('pointermove', centerX, thumbY(3));
    expect(reading()).toBe(3);
    pointer('pointerup', centerX, thumbY(3));
    pointer('pointerdown', centerX, thumbY(9), 2, { isPrimary: false });
    expect(reading()).toBe(3);
  });

  test('resizing and opening information terminate the current drag', () => {
    mount();
    pointer('pointerdown', centerX, thumbY(5));
    act(() => window.dispatchEvent(new Event('resize')));
    pointer('pointermove', centerX, thumbY(9));
    expect(reading()).toBe(5);
    pointer('pointerdown', centerX, thumbY(5), 2);
    act(() => host.querySelector('.floating-moisture-info-button').click());
    pointer('pointermove', centerX, thumbY(1), 2);
    expect(reading()).toBe(5);
    expect(captured.size).toBe(0);
  });

  test.each(['touchmove', 'wheel'])('%s is blocked only inside the panel and listeners are cleaned up', (type) => {
    mount();
    const panel = host.querySelector('.floating-moisture-panel');
    const inside = new Event(type, { bubbles: true, cancelable: true });
    panel.dispatchEvent(inside);
    expect(inside.defaultPrevented).toBe(true);
    const outside = new Event(type, { bubbles: true, cancelable: true });
    document.body.dispatchEvent(outside);
    expect(outside.defaultPrevented).toBe(false);
    act(() => host.querySelector('.floating-moisture-info-button').click());
    const information = new Event(type, { bubbles: true, cancelable: true });
    host.querySelector('[role="dialog"]').dispatchEvent(information);
    expect(information.defaultPrevented).toBe(false);
    act(() => root.unmount());
    const afterUnmount = new Event(type, { bubbles: true, cancelable: true });
    panel.dispatchEvent(afterUnmount);
    expect(afterUnmount.defaultPrevented).toBe(false);
    // afterEach can safely unmount a root that has already been unmounted.
  });

  test('unmounting during a drag releases capture', () => {
    mount();
    pointer('pointerdown', centerX, thumbY(5));
    act(() => root.unmount());
    expect(captured.size).toBe(0);
  });
});
