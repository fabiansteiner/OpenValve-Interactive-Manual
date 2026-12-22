import React, { act } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

jest.mock("./WaterBackground", () => () => null);

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe("OpenValve button press timing", () => {
  let container;
  let root;
  let pointerId;

  const button = () => container.querySelector("button.button");
  const stateTitle = () => container.querySelector(".state-info-title")?.textContent.trim() ?? "";
  const feedback = () => container.querySelector(".press-type-feedback");
  const feedbackLevel = () => feedback()?.querySelectorAll('.press-marker circle[opacity="1"]').length;
  const actionLevels = () => [...container.querySelectorAll('.state-action-dot')].map(marker => marker.querySelectorAll('circle[opacity="1"]').length);
  const feedbackOpacities = () => [...feedback().querySelectorAll('.press-marker circle')].map(circle => Number(circle.getAttribute('opacity')));

  const dispatchPointer = (type, pointerType = "mouse", id = pointerId) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, "pointerId", { value: id });
    Object.defineProperty(event, "pointerType", { value: pointerType });
    act(() => button().dispatchEvent(event));
  };

  const pointerDown = (pointerType) => dispatchPointer("pointerdown", pointerType);
  const pointerUp = () => dispatchPointer("pointerup");
  const pointerCancel = () => dispatchPointer("pointercancel");
  const advance = (milliseconds) => act(() => jest.advanceTimersByTime(milliseconds));

  const shortPress = (duration = 200) => {
    pointerDown();
    advance(duration);
    pointerUp();
    pointerId += 1;
  };

  const enterBattery = () => {
    shortPress();
    expect(stateTitle()).toBe("Display Battery Level");
  };

  const enterThresholdSelection = () => {
    enterBattery();
    pointerDown();
    advance(1100);
    pointerUp();
    advance(700);
    pointerId += 1;
    expect(stateTitle()).toBe("Select Opening Threshold");
  };

  const editThreshold = (level = 3) => {
    enterThresholdSelection();
    expect(container.querySelector('.led-counter')).toBeNull();
    pointerDown();
    advance(1100);
    pointerUp();
    advance(700);
    pointerId++;
    expect(stateTitle()).toBe(`Change Opening Threshold:${level}`);
  };

  const editAdditionalTime = (level = 1) => {
    enterThresholdSelection();
    shortPress();
    expect(stateTitle()).toBe('Select Additional Time');
    expect(container.querySelector('.led-counter')).toBeNull();
    pointerDown();
    advance(1100);
    pointerUp();
    advance(700);
    pointerId++;
    expect(stateTitle()).toBe(`Change Additional Time:${level} (+${(level - 1) * 50}%)`);
  };

  const openMoistureSlider = () => {
    act(() => container.querySelector('.floating-moisture-launcher').click());
    return container.querySelector('#soilMoistureSlider');
  };
  const setMoisture = (value) => {
    const slider = container.querySelector('#soilMoistureSlider');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    act(() => {
      setter.call(slider, String(value));
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };

  beforeEach(() => {
    jest.useFakeTimers();
    window.history.replaceState({}, "", "/?lang=en");
    pointerId = 1;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => root.render(<App />));
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  test("a short press executes on release and retains its confirmation", () => {
    pointerDown();
    advance(500);

    expect(stateTitle()).toBe("Sleep");
    expect(feedback().textContent).toContain("Short Press");
    expect(feedbackLevel()).toBe(1);
    expect(feedbackOpacities()).toEqual([1, 0.3, 0.3]);
    expect(feedback().classList.contains("confirmed")).toBe(false);
    expect(container.querySelector('.valve-button-indicator').classList.contains('pressed')).toBe(true);
    expect(feedback().firstElementChild.className).toBe('press-type-check');
    expect(feedback().querySelector('.press-type-check').getAttribute('aria-hidden')).toBe('true');
    expect(feedback().querySelector('.press-type-name').textContent).toBe('Short Press');
    const feedbackColumns = [...feedback().children].map(element => element.className);

    pointerUp();

    expect(stateTitle()).toBe("Display Battery Level");
    expect(actionLevels()).toEqual([1, 2, 3]);
    expect(feedback().textContent).toContain("✓ Short Press");
    expect(feedback().classList.contains("confirmed")).toBe(true);
    expect(container.querySelector('.valve-button-indicator').classList.contains('pressed')).toBe(false);
    expect([...feedback().children].map(element => element.className)).toEqual(feedbackColumns);
    expect(feedback().querySelector('.press-type-name').textContent).toBe('Short Press');

    advance(700);
    expect(container.querySelector(".press-type-label").classList.contains("fading")).toBe(true);
    advance(180);
    expect(feedback()).toBeNull();
  });

  test("a long press executes at one second and is not repeated on release", () => {
    enterBattery();
    pointerDown();
    advance(999);

    expect(stateTitle()).toBe("Display Battery Level");
    expect(feedback().classList.contains("confirmed")).toBe(false);

    advance(1);

    expect(container.querySelector(".state-info-card")).toBeNull();
    expect(feedback().textContent).toContain("✓ Long Press");
    expect(feedbackLevel()).toBe(2);
    expect(feedbackOpacities()).toEqual([1, 1, 0.3]);

    advance(300);
    pointerUp();
    advance(500);

    expect(stateTitle()).toBe("Select Opening Threshold");
    expect(feedback().textContent).toContain("✓ Long Press");
  });

  test("mouse ring fills over three seconds with stroke and dashes in the same coordinate system", () => {
    pointerDown('mouse');
    const ring = () => container.querySelector('.press-progress');
    const fillFraction = () => 1 - Number(ring().getAttribute('stroke-dashoffset')) /
      (2 * Math.PI * Number(ring().getAttribute('r')));
    // Non-scaling strokes also change dash rendering, making a scaled ring finish early.
    expect(ring().getAttribute('vector-effect')).toBeNull();
    const outline = container.querySelector('.valve-button-focus');
    expect(outline.getAttribute('vector-effect')).toBeNull();
    expect(ring().getAttribute('stroke-width')).toBe(outline.getAttribute('stroke-width'));
    expect(ring().getAttribute('r')).toBe(outline.getAttribute('r'));
    expect(fillFraction()).toBeCloseTo(0);
    advance(1000);
    expect(fillFraction()).toBeCloseTo(1 / 3);
    advance(1000);
    expect(fillFraction()).toBeCloseTo(2 / 3);
    advance(980);
    expect(fillFraction()).toBeLessThan(1);
    advance(20);
    expect(fillFraction()).toBe(1);
    advance(500);
    expect(fillFraction()).toBe(1);
    pointerUp();
  });

  test("touch progress fills above the caption and retains the release confirmation", () => {
    pointerDown("touch");
    advance(600);
    const fill = () => container.querySelector('.touch-press-progress-fill');
    expect(Number(fill().style.transform.match(/scaleX\(([^)]+)\)/)[1])).toBeCloseTo(0.2);
    expect(container.querySelector('.touch-press-progress').getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('.press-progress')).toHaveLength(0); // Touch feedback stays above the device.
    expect(container.querySelector('.valve-button-indicator').classList.contains('touch-input')).toBe(true);
    expect(feedbackLevel()).toBe(1);

    pointerUp();
    expect(stateTitle()).toBe('Display Battery Level');
    expect(container.querySelector('.touch-press-progress-track').classList.contains('press-progress-confirmed')).toBe(true);
    expect(fill()).not.toBeNull();
    advance(700);
    expect(container.querySelector('.press-type-label').classList.contains('fading')).toBe(true);
    advance(180);
    expect(fill()).toBeNull();
    expect(container.querySelector('.valve-button-indicator').classList.contains('touch-input')).toBe(true);
  });

  test("touch progress follows long and very long thresholds and clamps at full", () => {
    enterBattery();
    pointerDown('touch');
    advance(1000);
    expect(feedbackLevel()).toBe(2);
    expect(container.querySelector('.touch-press-progress-fill').style.transform).toBe(`scaleX(${1 / 3})`);
    advance(2000);
    expect(feedbackLevel()).toBe(3);
    expect(container.querySelector('.touch-press-progress-fill').style.transform).toBe('scaleX(1)');
    advance(2000);
    expect(stateTitle()).toBe('Off');
    expect(container.querySelector('.touch-press-progress-fill').style.transform).toBe('scaleX(1)');
    pointerUp();
    expect(container.querySelector('.touch-press-progress-fill')).not.toBeNull();
  });

  test("feedback follows the accepted pointer on hybrid devices and cancellation clears touch progress", () => {
    pointerDown('touch');
    advance(300);
    dispatchPointer('pointerdown', 'mouse', pointerId + 1);
    expect(container.querySelector('.touch-press-progress')).not.toBeNull();
    pointerCancel();
    expect(container.querySelector('.touch-press-progress')).toBeNull();
    expect(stateTitle()).toBe('Sleep');

    pointerId++;
    pointerDown('mouse');
    advance(300);
    expect(container.querySelector('.touch-press-progress')).toBeNull();
    expect(container.querySelectorAll('.press-progress')).toHaveLength(1);
    expect(container.querySelector('.valve-button-indicator').classList.contains('touch-input')).toBe(false);
    pointerUp();
    expect(container.querySelector('.valve-button-indicator .press-progress-confirmed')).not.toBeNull();

    pointerId++;
    pointerDown('touch'); // Replaces mouse confirmation without waiting for its fade.
    advance(300);
    expect(container.querySelector('.touch-press-progress')).not.toBeNull();
    expect(container.querySelectorAll('.press-progress')).toHaveLength(0);
    pointerUp();
  });

  test("a continuous hold from battery reaches very long press after the long transition", () => {
    enterBattery();
    pointerDown();

    advance(1000);
    expect(feedback().textContent).toContain("✓ Long Press");
    advance(800);
    expect(stateTitle()).toBe("Select Opening Threshold");

    advance(1200);
    expect(feedback().textContent).toContain("✓ Very Long Press");
    expect(feedbackLevel()).toBe(3);
    expect(feedbackOpacities()).toEqual([1, 1, 1]);
    expect(container.querySelector(".press-progress-confirmed").getAttribute("stroke-dashoffset")).toBe("0");

    advance(2000);
    expect(stateTitle()).toBe("Off");
    expect(actionLevels()).toEqual([3]);
    pointerUp();
  });

  test.each(['en', 'de', 'ro'])('%s uses matching circular markers for active feedback and nonconsecutive action rows', (language) => {
    act(() => container.querySelector('.lang-dropdown-toggle').click());
    const option = [...container.querySelectorAll('.lang-dropdown-item')].find(item => item.textContent === language.toUpperCase());
    act(() => option.click());
    shortPress();
    expect(actionLevels()).toEqual([1, 2, 3]);
    expect(feedbackLevel()).toBe(1);
    expect([...container.querySelectorAll('.state-action-dot')].map(marker =>
      [...marker.querySelectorAll('circle')].map(circle => Number(circle.getAttribute('opacity')))
    )).toEqual([[1, 0.3, 0.3], [1, 1, 0.3], [1, 1, 1]]);
    const marker = feedback().querySelector('.press-marker');
    expect(marker.getAttribute('aria-hidden')).toBe('true');
    expect([...marker.querySelectorAll('circle')].map(circle => circle.getAttribute('fill')))
      .toEqual(['currentColor', 'none', 'none']);
    shortPress();
    pointerDown(); advance(1000);
    expect(feedbackLevel()).toBe(2);
    expect(actionLevels()).toEqual([1, 3]); // Manual mode has no long-press action.
    const violet = container.querySelector('.press-progress-confirmed').getAttribute('stroke');
    advance(2000);
    expect(feedbackLevel()).toBe(3);
    expect(container.querySelector('.press-progress-confirmed').getAttribute('stroke')).toBe(violet);
    expect(container.querySelector('.press-progress-confirmed').getAttribute('stroke-dashoffset')).toBe('0');
    advance(2000);
    expect(actionLevels()).toEqual([3]);
    pointerUp();
  });

  test("a hold starting in threshold selection can power off after entering threshold editing", () => {
    enterThresholdSelection();
    pointerDown();

    advance(1000);
    advance(800);
    expect(stateTitle()).toBe("Change Opening Threshold:3");

    advance(1200);
    expect(feedback().textContent).toContain("Very Long Press");
    advance(2000);
    expect(stateTitle()).toBe("Off");
    pointerUp();
  });

  test("a hold starting in additional-time selection can power off after entering additional-time editing", () => {
    enterThresholdSelection();
    shortPress();
    expect(stateTitle()).toBe("Select Additional Time");

    pointerDown();
    advance(1000);
    advance(800);
    expect(stateTitle()).toBe("Change Additional Time:1 (+0%)");

    advance(1200);
    expect(feedback().textContent).toContain("Very Long Press");
    advance(2000);
    expect(stateTitle()).toBe("Off");
    pointerUp();
  });

  test("saving an edited value stops sampling as soon as acknowledgement starts", () => {
    enterBattery();

    pointerDown();
    advance(1100);
    pointerUp();
    advance(700);
    expect(stateTitle()).toBe("Select Opening Threshold");
    pointerId += 1;

    pointerDown();
    advance(1100);
    pointerUp();
    advance(700);
    expect(stateTitle()).toBe("Change Opening Threshold:3");
    pointerId += 1;

    pointerDown();
    advance(1000);

    expect(button().classList.contains("pressed")).toBe(false);
    expect(feedback().textContent).toContain("✓ Long Press");
    expect(container.querySelector(".state-info-card")).toBeNull();

    advance(800);
    expect(stateTitle()).toBe("Sleep");
    advance(2200);
    expect(stateTitle()).toBe("Sleep");

    pointerUp();
    expect(stateTitle()).toBe("Sleep");
  });

  test("off powers on at three seconds without waiting for release", () => {
    enterBattery();
    pointerDown();
    advance(3000);
    advance(2000);
    expect(stateTitle()).toBe("Off");
    pointerUp();
    pointerId += 1;

    pointerDown();
    advance(1000);
    expect(stateTitle()).toBe("Off");
    expect(feedback().classList.contains("confirmed")).toBe(false);

    advance(2000);
    expect(stateTitle()).toBe("Display Battery Level");
    expect(feedback().textContent).toContain("✓ Very Long Press");
    pointerUp();
  });

  test("pointer cancellation produces no release action", () => {
    pointerDown();
    advance(500);
    pointerCancel();
    pointerUp();

    expect(stateTitle()).toBe("Sleep");
    expect(feedback()).toBeNull();
    expect(container.querySelector('.valve-button-indicator').classList.contains('pressed')).toBe(false);
  });

  test('moisture slider works in sleep, at threshold, and above threshold', () => {
    openMoistureSlider();
    expect(stateTitle()).toBe('Sleep');
    expect(container.querySelector('.floating-moisture-current').textContent).toBe('5/9');
    expect(container.querySelector('.floating-moisture-threshold-value').textContent).toBe('3');
    setMoisture(3);
    expect(container.querySelector('.valve-popup-message').textContent).toBe('Valve opened');
    setMoisture(4);
    expect(container.querySelector('.valve-popup-message').textContent).toBe('Valve closed');
    expect(container.querySelector('.floating-moisture-current').textContent).toBe('4/9');
  });

  test('device button presses do not dismiss the open mobile slider', () => {
    openMoistureSlider();
    shortPress();
    expect(stateTitle()).toBe('Display Battery Level');
    expect(container.querySelector('#soilMoistureSlider')).not.toBeNull();
  });

  test('moisture changes preserve the battery animation timing and settled reading', () => {
    openMoistureSlider();
    enterBattery();
    const rgb = () => container.querySelector('.rgb-led').style.backgroundColor;
    const blue = () => container.querySelector('.blue-led').style.backgroundColor;
    expect(rgb()).toBe('red');

    advance(500);
    setMoisture(1);
    expect(blue()).toBe('rgb(0, 159, 255)'); // Automatic watering still responds to the sensor.
    advance(265);
    expect(rgb()).toBe('orange'); // Original schedule, not 765ms after the slider change.
    advance(765);
    expect(rgb()).toBe('green');
    setMoisture(9);
    expect(rgb()).toBe('green');
    expect(blue()).toBe('transparent');
    advance(765);
    expect(rgb()).toBe('orange'); // The initial battery is moderate.

    for (const value of [3, 4, 1, 9]) {
      setMoisture(value);
      expect(stateTitle()).toBe('Display Battery Level');
      expect(rgb()).toBe('orange');
      advance(3000);
      expect(rgb()).toBe('orange');
    }

    shortPress();
    expect(stateTitle()).toBe('Display Current Soil Moisture');
    shortPress();
    expect(stateTitle()).toBe('Display Battery Level');
    expect(rgb()).toBe('red'); // Returning to the battery display starts a fresh sequence.
    advance(2295);
    expect(rgb()).toBe('orange');
  });

  test('leaving battery display cancels its pending LED animation', () => {
    enterBattery();
    advance(500);
    shortPress();
    expect(stateTitle()).toBe('Display Current Soil Moisture');
    advance(240);
    expect(container.querySelector('.rgb-led').style.backgroundColor).toBe('green');
    advance(240);
    expect(container.querySelector('.rgb-led').style.backgroundColor).toBe('transparent');
  });

  test('threshold marker follows device edits and automatic watering uses the new value', () => {
    openMoistureSlider();
    setMoisture(4);
    editThreshold();
    shortPress();
    expect(container.querySelector('.floating-moisture-threshold-label').textContent).toContain('4');
    expect(container.querySelector('.valve-popup-message').textContent).toBe('Valve opened');
  });

  test('the counter follows each threshold flash, holds the result, and restarts at one', () => {
    openMoistureSlider();
    editThreshold();
    const check = (count, lit, confirmed = false) => {
      expect(container.querySelector('.led-counter')?.textContent).toBe(count);
      expect(container.querySelector('.rgb-led').style.backgroundColor).toBe(lit ? 'green' : 'transparent');
      expect(container.querySelector('.App').classList.contains('count-confirmed')).toBe(confirmed);
    };
    check(undefined, false);
    for (const level of [3, 4, 5, 6, 7, 8, 1, 2]) {
      for (let count = 1; count <= level; count++) {
        advance(230);
        check(String(count), true);
        advance(230);
        check(String(count), false, count === level);
      }
      expect(container.querySelector('.count-confirmed .state-threshold-soillevel').textContent).toBe(String(level));
      expect(container.querySelector('.count-confirmed .floating-moisture-threshold-value').textContent).toBe(String(level));
      advance(1843 + 229);
      check(String(level), false, true);
      advance(1);
      check('1', true);
      shortPress();
      check(undefined, false);
    }
  });

  test('threshold values pulse only on the first completed count after entry or an edit', () => {
    const expectResult = (level, pulse) => {
      expect(container.querySelector('.count-confirmed .led-counter')?.textContent).toBe(String(level));
      expect(container.querySelector('.App').classList.contains('setting-pulse')).toBe(pulse);
    };
    openMoistureSlider();
    editThreshold();
    advance(3 * 460 - 1);
    expect(container.querySelector('.setting-pulse')).toBeNull();
    advance(1);
    expectResult(3, true);
    setMoisture(1);
    advance(1843 + 3 * 460);
    expectResult(3, false);
    shortPress();
    advance(4 * 460);
    expectResult(4, true);
    advance(1843 + 4 * 460);
    expectResult(4, false);

    pointerDown(); advance(1100); pointerUp(); advance(700); pointerId++;
    expect(stateTitle()).toBe('Sleep');
    editThreshold(4);
    advance(4 * 460);
    expectResult(4, true);
  });

  test('watering and touch feedback do not interrupt counting, and leaving cancels it', () => {
    openMoistureSlider();
    editThreshold();
    advance(690);
    setMoisture(1);
    expect(container.querySelector('.blue-led').style.backgroundColor).toBe('rgb(0, 159, 255)');
    expect(container.querySelector('.rgb-led').style.backgroundColor).toBe('green');
    expect(container.querySelector('.led-counter').textContent).toBe('2');
    pointerDown('touch');
    advance(690);
    expect(container.querySelector('.touch-press-progress')).not.toBeNull();
    expect(container.querySelector('.count-confirmed .led-counter').textContent).toBe('3');
    advance(310);
    expect(container.querySelector('.led-counter')).toBeNull();
    pointerUp();
    advance(4000);
    expect(stateTitle()).toBe('Sleep');
    expect(container.querySelector('.led-counter')).toBeNull();
  });

  test('the moisture counter tracks all nine readings and only pulses the first result', () => {
    openMoistureSlider();
    enterBattery();
    shortPress();
    const pulse = () => container.querySelector('.moisture-reading-pulse');
    const led = () => container.querySelector('.rgb-led').style.backgroundColor;
    for (let value = 1; value <= 9; value++) {
      setMoisture(value);
      expect(container.querySelector('.led-counter')).toBeNull();
      expect(pulse()).toBeNull();
      for (let count = 1; count <= value; count++) {
        advance(240);
        expect(led()).toBe('green');
        expect(container.querySelector('.led-counter').textContent).toBe(String(count));
        expect(pulse()).toBeNull();
        advance(240);
        expect(led()).toBe('transparent');
      }
      expect(container.querySelector('.count-confirmed .led-counter').textContent).toBe(String(value));
      expect(pulse().parentElement.classList.contains('floating-moisture-current')).toBe(true);
      expect(pulse().textContent).toBe(String(value));
      advance(1900 + 240);
      expect(container.querySelector('.led-counter').textContent).toBe('1');
      advance(value * 480 - 240);
      expect(container.querySelector('.count-confirmed .led-counter').textContent).toBe(String(value));
      expect(pulse()).toBeNull();
    }
  });

  test('only the visible moisture reading pulses, without replay on expansion or collapse', () => {
    enterBattery();
    shortPress();
    const closeSlider = () => act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    const target = () => container.querySelector('.moisture-reading-pulse');
    advance(5 * 480);
    expect(target().classList.contains('floating-moisture-number')).toBe(true);
    expect(target().textContent).toBe('5');
    openMoistureSlider();
    expect(target()).toBeNull();
    setMoisture(8);
    advance(1200);
    setMoisture(2);
    advance(480);
    closeSlider();
    advance(480);
    expect(target().classList.contains('floating-moisture-number')).toBe(true);
    expect(target().textContent).toBe('2');
    openMoistureSlider();
    setMoisture(3);
    advance(3 * 480);
    expect(target().textContent).toBe('3');
    closeSlider();
    expect(target()).toBeNull();
    shortPress();
    expect(container.querySelector('.led-counter')).toBeNull();
    shortPress();
    advance(3 * 480);
    expect(target().textContent).toBe('3');
  });

  test('Additional Time updates the 10-minute example as the setting changes and wraps', () => {
    editAdditionalTime();
    for (const [setting, extra, total] of [
      ['1 (+0%)', 0, 10], ['2 (+50%)', 5, 15], ['3 (+100%)', 10, 20],
      ['4 (+150%)', 15, 25], ['5 (+200%)', 20, 30], ['1 (+0%)', 0, 10]
    ]) {
      expect(stateTitle()).toBe(`Change Additional Time:${setting}`);
      const example = container.querySelector('.time-example').textContent.replace(/\s+/g, ' ');
      expect(example).toContain(`Example for setting ${setting}`);
      expect(example).toContain('after 10 minutes');
      expect(example).toContain(extra === 0 ? 'closes immediately' : `another ${extra} minutes`);
      expect(example).toContain(`Total watering time: ${total} minutes`);
      shortPress();
    }
  });

  test('Additional Time counts orange flashes and only pulses the first result for each level', () => {
    editAdditionalTime();
    const led = () => container.querySelector('.rgb-led').style.backgroundColor;
    for (const level of [1, 2, 3, 4, 5, 1]) {
      expect(container.querySelector('.led-counter')).toBeNull();
      expect(led()).toBe('transparent');
      for (let count = 1; count <= level; count++) {
        advance(240);
        expect(led()).toBe('orange');
        expect(container.querySelector('.led-counter').textContent).toBe(String(count));
        expect(container.querySelector('.count-confirmed')).toBeNull();
        advance(240);
        expect(led()).toBe('transparent');
        expect(container.querySelector('.led-counter').textContent).toBe(String(count));
        expect(container.querySelector('.App').classList.contains('setting-pulse')).toBe(count === level);
      }
      expect(container.querySelector('.count-confirmed .state-multiplicator-value').textContent).toBe(`${level} (+${(level - 1) * 50}%)`);
      advance(1900 + 239);
      expect(container.querySelector('.count-confirmed .led-counter').textContent).toBe(String(level));
      advance(1);
      expect(led()).toBe('orange');
      expect(container.querySelector('.led-counter').textContent).toBe('1');
      advance(level * 480 - 240);
      expect(container.querySelector('.count-confirmed .led-counter').textContent).toBe(String(level));
      expect(container.querySelector('.setting-pulse')).toBeNull();
      shortPress();
    }
  });

  test('Additional Time keeps counting through watering and pulses again on re-entry', () => {
    openMoistureSlider();
    editAdditionalTime();
    shortPress();
    advance(720);
    setMoisture(1);
    expect(container.querySelector('.led-counter').textContent).toBe('2');
    expect(container.querySelector('.blue-led').style.backgroundColor).toBe('rgb(0, 159, 255)');
    advance(240);
    expect(container.querySelector('.setting-pulse .led-counter').textContent).toBe('2');
    pointerDown('touch'); advance(1100); pointerUp(); advance(700); pointerId++;
    expect(stateTitle()).toBe('Sleep');
    expect(container.querySelector('.led-counter')).toBeNull();
    editAdditionalTime(2);
    advance(960);
    expect(container.querySelector('.setting-pulse .led-counter').textContent).toBe('2');
  });

  test('OFF keeps the valve closed and the slider remains adjustable', () => {
    openMoistureSlider();
    enterBattery();
    pointerDown(); advance(3000); advance(2000); pointerUp(); pointerId++;
    expect(stateTitle()).toBe('Off');
    setMoisture(1);
    expect(container.querySelector('.floating-moisture-current').textContent).toBe('1/9');
    expect(container.querySelector('.valve-popup-message')?.textContent).not.toBe('Valve opened');
    pointerDown(); advance(3000); pointerUp(); pointerId++;
    expect(stateTitle()).toBe('Display Battery Level');
    expect(container.querySelector('.valve-popup-message').textContent).toBe('Valve opened');
  });

  test('manual watering stays open across moisture changes until stopped', () => {
    openMoistureSlider();
    enterBattery(); shortPress();
    pointerDown(); advance(1100); pointerUp(); pointerId++;
    expect(stateTitle()).toBe('Manually Open');
    setMoisture(1);
    setMoisture(9);
    expect(container.querySelector('.valve-popup-message').textContent).toBe('Valve opened');
    shortPress();
    expect(container.querySelector('.valve-popup-message').textContent).toBe('Valve closed');
    setMoisture(1);
    expect(container.querySelector('.valve-popup-message').textContent).toBe('Valve opened');
  });

  test.each([1, 9])('editing Additional Time preserves the valve indicator at moisture %i', (moisture) => {
    openMoistureSlider();
    setMoisture(moisture);
    editAdditionalTime();
    const expectedColor = moisture <= 3 ? 'rgb(0, 159, 255)' : 'transparent';
    for (const value of [2, 3, 4, 5, 1]) {
      shortPress();
      expect(stateTitle()).toBe(`Change Additional Time:${value} (+${(value - 1) * 50}%)`);
      expect(container.querySelector('.blue-led').style.backgroundColor).toBe(expectedColor);
      expect(container.querySelector('.blue-led').classList.contains('blink-blue')).toBe(false);
    }
  });

  const startManualWatering = () => {
    pointerDown(); advance(1000); pointerUp(); pointerId++;
    expect(stateTitle()).toBe('Manually Open');
    expect(container.querySelector('.blue-led').classList.contains('blink-blue')).toBe(true);
  };

  test('manual watering closes and displays soil moisture at exactly 15 minutes', () => {
    openMoistureSlider();
    enterBattery(); shortPress(); startManualWatering();
    advance(450000);
    setMoisture(1); // Changing the environment must not restart the manual timer.
    advance(449999);
    expect(stateTitle()).toBe('Manually Open');
    advance(1);
    expect(stateTitle()).toBe('Display Current Soil Moisture');
    expect(container.querySelector('.valve-popup-message').textContent).toBe('Valve closed');
    expect(container.querySelector('.blue-led').style.backgroundColor).toBe('transparent');
    expect(container.querySelector('.blue-led').classList.contains('blink-blue')).toBe(false);
    setMoisture(9);
    setMoisture(1);
    expect(container.querySelector('.valve-popup-message').textContent).toBe('Valve opened');
  });

  test.each(['stop', 'power off'])('leaving manual watering by %s cancels its expiry', (action) => {
    enterBattery(); shortPress(); startManualWatering();
    advance(600000);
    if (action === 'stop') {
      shortPress();
    } else {
      pointerDown(); advance(3000); advance(2000); pointerUp(); pointerId++;
    }
    advance(900000);
    expect(stateTitle()).toBe(action === 'stop' ? 'Display Current Soil Moisture' : 'Off');
    expect(container.querySelector('.blue-led').style.backgroundColor).toBe('transparent');
  });

  test('a new manual watering session gets a fresh 15 minutes', () => {
    enterBattery(); shortPress(); startManualWatering();
    advance(600000);
    shortPress();
    startManualWatering();
    advance(300000);
    expect(stateTitle()).toBe('Manually Open');
    advance(599999);
    expect(stateTitle()).toBe('Manually Open');
    advance(1);
    expect(stateTitle()).toBe('Display Current Soil Moisture');
    expect(container.querySelector('.valve-popup-message').textContent).toBe('Valve closed');
  });
});
