import React, { useEffect, useState } from "react";
import deviceImage from "./images/OpenValve_scaledDown.PNG";
import WaterBackground from "./WaterBackground";
import FloatingMoisture from "./FloatingMoisture";
import "./App.css";
import OpenValveLogo from './images/openvalve_logo_dark_turned_withText_Montserrat.svg';

// Language loader
function getLangModule(lang) {
  const l = (lang || navigator.language || navigator.userLanguage || "en").slice(0, 2).toLowerCase();
  try {
    switch (l) {
      case "de":
        return require("./lang/de.js");
      case "ro":
        return require("./lang/ro.js");
      default:
        return require("./lang/en.js");
    }
  } catch (e) {
    return require("./lang/en.js");
  }
}

const TIMEOUT_SECONDS = 3000; // 50-minute simulation inactivity timeout
const MANUAL_WATERING_MS = 15 * 60 * 1000;
const EXAMPLE_BASE_MINUTES = 10;
const LONG_PRESS_MS = 1000;
const VERY_LONG_PRESS_MS = 3000;
const PRESS_PROGRESS_INTERVAL_MS = 20;
const CONFIRMATION_PULSE_MS = 300;
const CONFIRMATION_DISPLAY_MS = 700;
const CONFIRMATION_FADE_MS = 180;

const PRESS_TYPES = Object.freeze({
  SHORT: "SHORT",
  LONG: "LONG",
  VERY_LONG: "VERY_LONG"
});

const PRESS_COLOR = "#8B5CF6";
const PRESS_RING_RADIUS = 79;
const PRESS_RING_STROKE = 5; // Artwork units: 2px at the normal 300px device width.
const PRESS_LEVELS = Object.freeze({
  [PRESS_TYPES.SHORT]: 1,
  [PRESS_TYPES.LONG]: 2,
  [PRESS_TYPES.VERY_LONG]: 3
});

const STATES = Object.freeze({
  OFF: "OFF",
  BATTERY: "BATTERY",
  MANUAL: "MANUAL",
  SLEEP: "SLEEP",
  SELECTTHRESHOLD: "SELECTTHRESHOLD",
  SELECTMULTIPLICATOR: "SELECTMULTIPLICATOR",
  CHANGETHRESHOLD: "CHANGETHRESHOLD",
  CHANGEMULTIPLICATOR: "CHANGEMULTIPLICATOR",
  SHOWSOILMOISTURE: "SHOWSOILMOISTURE",
  ERRORSTATE: "ERRORSTATE",
  TRANSITION: "TRANSITION" // Special state for blocking animations during transitions
});

const BLINK_PATTERNS = {
  [STATES.SHOWSOILMOISTURE]: { color: "green", blinkMs: 240, pauseMs: 1900 },
  [STATES.CHANGETHRESHOLD]: { color: "green", blinkMs: 230, pauseMs: 1843 },
  [STATES.CHANGEMULTIPLICATOR]: { color: "orange", blinkMs: 240, pauseMs: 1900 }
};

function PressMarker({ type, className = "" }) {
  return (
    <span className={`press-marker ${className}`} data-press-type={type} aria-hidden="true">
      <svg viewBox="0 0 32 32" focusable="false" aria-hidden="true">
        {[4, 9.25, 14.5].map((radius, index) => (
          <circle
            key={radius}
            cx="16"
            cy="16"
            r={radius}
            fill={index === 0 ? "currentColor" : "none"}
            stroke={index === 0 ? "none" : "currentColor"}
            vectorEffect="non-scaling-stroke"
            opacity={index < PRESS_LEVELS[type] ? 1 : 0.3}
          />
        ))}
      </svg>
    </span>
  );
}

function DetailedDescription({ text, uiText }) {
  const [expanded, setExpanded] = React.useState(false);
  return (
    <div style={{ margin: '8px 0 10px 0' }}>
      <button
        className="detailed-desc-toggle"
        onClick={() => setExpanded(e => !e)}
        aria-expanded={expanded}
      >
        {expanded ? uiText.detailedShowLess : uiText.detailedShowMore}
      </button>
      {expanded && (
        <div className="detailed-desc-content">
          {text}
        </div>
      )}
    </div>
  );
}

function LanguageDropdown({ currentLang, onChange }) {
  const [open, setOpen] = React.useState(false);
  const languages = [
    { code: "de", label: "DE" },
    { code: "en", label: "EN" },
    { code: "ro", label: "RO" }
  ];
  const handleSelect = (code) => {
    setOpen(false);
    if (code !== currentLang) onChange(code);
  };
  React.useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [open]);
  return (
    <div className="lang-dropdown-container" onClick={e => e.stopPropagation()}>
      <button
        className="lang-dropdown-toggle"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        onTouchEnd={e => { e.preventDefault(); setOpen(o => !o); }}
      >
        {languages.find(l => l.code === currentLang)?.label || currentLang.toUpperCase()}
        <span className="lang-dropdown-arrow" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 18 18" style={{ display: 'block' }}>
            <polyline points="5,7 9,11 13,7" fill="none" stroke="#888" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      {open && (
        <ul className="lang-dropdown-list" role="listbox">
          {languages.map(l => (
            <li
              key={l.code}
              className={`lang-dropdown-item${l.code === currentLang ? " selected" : ""}`}
              onClick={() => handleSelect(l.code)}
              role="option"
              aria-selected={l.code === currentLang}
            >
              {l.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LogoTopLeft() {
  return (
    <div className="logo-top-left">
      <a href="https://open-valve.com">
        <img
        src={OpenValveLogo}
        alt="OpenValve Logo"
        className="logo-img"
        draggable="false"
        />
      </a>
    </div>
  );
}

// One clock for the LED and its readout. Odd steps light the LED, even steps
// turn it off. Keep the final count through the pause and the next lead-in.
function useBlinkCount(pattern, level) {
  const [sequence, setSequence] = useState(null);

  useEffect(() => {
    if (!pattern) {
      setSequence(null);
      return;
    }

    // Re-arm the value pulse only on entry or when the displayed value changes.
    let firstSequence = true;
    let step = 0;
    let timer;
    const tick = () => {
      step++;
      const complete = step === level * 2;
      setSequence({ pattern, level, step, complete, pulse: complete && firstSequence });
      if (complete) {
        firstSequence = false;
        step = 0;
      }
      const pause = complete ? pattern.pauseMs : 0;
      timer = setTimeout(tick, pattern.blinkMs + pause);
    };
    timer = setTimeout(tick, pattern.blinkMs);
    return () => clearTimeout(timer);
  }, [pattern, level]);

  const current = sequence?.pattern === pattern && sequence?.level === level ? sequence : null;
  const step = current?.step ?? 0;
  return {
    lit: step % 2 === 1,
    count: Math.ceil(step / 2),
    confirmed: current?.complete,
    pulse: current?.pulse
  };
}

function App() {
  const [state, setState] = useState(STATES.SLEEP);
  const [rgbLedColor, setRgbLedColor] = useState("transparent");
  const [rgbLedBlink, setRgbLedBlink] = useState(false);
  const [batteryLevel, setBatteryLevel] = useState("moderate"); // New state for battery level: 'full', 'moderate', 'empty'
  const [soilMoisture, setSoilMoisture] = useState(5); // New state for soil moisture
  const [soilLevel, setSoilLevel] = useState(3); // New state for soilLevel
  const [multiplicator, setMultiplicator] = useState(1); // New state for multiplicator, initially 1
  const [isPressed, setIsPressed] = useState(false);
  const [timeoutCounter, setTimeoutCounter] = useState(TIMEOUT_SECONDS); // TIMEOUT_SECONDS seconds timeout
  const [sleepByTimeout, setSleepByTimeout] = useState(false); // Track if sleep was entered by timeout
  const [pressDuration, setPressDuration] = useState(0); // Track how long the button is pressed
  const [pressPointerType, setPressPointerType] = useState("mouse");
  const [pressConfirmation, setPressConfirmation] = useState(null);
  const [valveState, setValveState] = useState("CLOSED"); // New state: 'OPEN' or 'CLOSED'
  const [popupMessage, setPopupMessage] = useState("");
  const [showPopup, setShowPopup] = useState(false);
  const [buttonEverPressed, setButtonEverPressed] = useState(false); // New state to track if button was ever pressed
  const timeoutRef = React.useRef();
  const progressTimerRef = React.useRef();
  const longPressTimerRef = React.useRef();
  const veryLongPressTimerRef = React.useRef();
  const confirmationFadeTimerRef = React.useRef();
  const confirmationClearTimerRef = React.useRef();
  const pressStartRef = React.useRef(null);
  const pressOriginStateRef = React.useRef(null);
  const activePointerRef = React.useRef(null);
  const longPressTriggeredRef = React.useRef(false);
  const veryLongPressTriggeredRef = React.useRef(false);
  const pressConfirmationRef = React.useRef(null);
  const confirmationSequenceRef = React.useRef(0);
  const deviceButtonRef = React.useRef(null);
  const highlightSensorRef = React.useRef(null);
  const stateRef = React.useRef(state);
  const valveStateRef = React.useRef(valveState);
  const isFirstValveState = React.useRef(true); // <-- Add this line

  stateRef.current = state;
  valveStateRef.current = valveState;

  const blinkPattern = BLINK_PATTERNS[state];
  const displayedValue = {
    [STATES.SHOWSOILMOISTURE]: soilMoisture,
    [STATES.CHANGETHRESHOLD]: soilLevel,
    [STATES.CHANGEMULTIPLICATOR]: multiplicator
  }[state];
  const blinks = useBlinkCount(blinkPattern, displayedValue);
  const upperLedColor = blinkPattern
    ? (blinks.lit ? blinkPattern.color : "transparent")
    : rgbLedColor;

  // Keep the valve indicator independent of the RGB LED animation/settings.
  const blueLedBlink = state === STATES.MANUAL;
  const blueLedColor = blueLedBlink || (
    valveState === "OPEN" &&
    ![STATES.OFF, STATES.SLEEP, STATES.TRANSITION, STATES.ERRORSTATE].includes(state)
  ) ? "#009fff" : "transparent";

  // Track language for dropdown (default: browser or en)
  const [lang, setLang] = React.useState((window.location.search.match(/lang=([a-z]{2})/)?.[1] || (navigator.language || "en").slice(0,2).toLowerCase()));
  const langModule = React.useMemo(() => getLangModule(lang), [lang]);
  const stateDescriptions = langModule.stateDescriptions;
  const description = stateDescriptions[state]?.desc;
  const timeExample = stateDescriptions[state]?.timeExample;
  const extraPercent = (multiplicator - 1) * 50;
  const timeSetting = `${multiplicator} (+${extraPercent}${lang === "de" ? "\u00a0" : ""}%)`;
  const possibleActions = langModule.possibleActions;
  const uiText = langModule.uiText;

  // Battery feedback depends on entering this display and the battery itself,
  // independently of changes to the simulated soil sensor or irrigation settings.
  useEffect(() => {
    if (state !== STATES.BATTERY) return undefined;
    const timers = [];
    setRgbLedBlink(false);
    setRgbLedColor("red");
    timers.push(setTimeout(() => {
      setRgbLedColor("orange");
      timers.push(setTimeout(() => {
        setRgbLedColor("green");
        if (batteryLevel === "moderate") {
          timers.push(setTimeout(() => {
            setRgbLedColor("orange");
          }, 765));
        } else if (batteryLevel === "empty") {
          timers.push(setTimeout(() => {
            setRgbLedColor("orange");
            timers.push(setTimeout(() => {
              setRgbLedColor("red");
            }, 765));
          }, 765));
        }
        // A full battery stays green.
      }, 765));
    }, 765));
    return () => timers.forEach(clearTimeout);
  }, [state, batteryLevel]);

  useEffect(() => {
    if (state === STATES.BATTERY || BLINK_PATTERNS[state]) return undefined;
    let timers = [];
    let blinkOn = false;

    if (state === STATES.TRANSITION) {
      // Block all LED animations during transition
      setRgbLedBlink(false);
      setRgbLedColor("transparent");
      return () => {};
    } else if (state === STATES.OFF) {
      setRgbLedBlink(false);
      setRgbLedColor("transparent");
    } else if (state === STATES.SELECTTHRESHOLD) {
      setRgbLedBlink(false);
      // Blink green LED with 200ms pauses, continuously
      const blink = () => {
        setRgbLedColor(blinkOn ? "green" : "transparent");
        blinkOn = !blinkOn;
        timers.push(setTimeout(blink, 103));
      };
      blink();
    } else if (state === STATES.SELECTMULTIPLICATOR) {
      setRgbLedBlink(false);
      // Blink orange LED with 200ms pauses, continuously
      const blink = () => {
        setRgbLedColor(blinkOn ? "orange" : "transparent");
        blinkOn = !blinkOn;
        timers.push(setTimeout(blink, 103));
      };
      blink();
    } else if (state === STATES.MANUAL) {
      setRgbLedColor("transparent");
      setRgbLedBlink(false);
    } else if (state === STATES.SLEEP) {
      setRgbLedColor("transparent");
      setRgbLedBlink(false);
      // Only blink 2x red if sleepByTimeout is true
      if (sleepByTimeout) {
        let blinkCount = 0;
        let blinkOn = false;
        const blink = () => {
          if (blinkCount < 4) { // 2 blinks (on/off)
            setRgbLedColor(blinkOn ? "red" : "transparent");
            blinkOn = !blinkOn;
            blinkCount++;
            timers.push(setTimeout(blink, 76));
          } else {
            setRgbLedColor("transparent");
          }
        };
        blink();
      }
    }
    return () => {
      timers.forEach(clearTimeout);
    };
  }, [state, sleepByTimeout]);

  // Reset timeout on any button press
  const resetTimeout = () => {
    setTimeoutCounter(TIMEOUT_SECONDS
    );
  };

  // Add timeout effect
  useEffect(() => {
    if (state !== STATES.SLEEP && state !== STATES.OFF) {
      if (timeoutRef.current) clearInterval(timeoutRef.current);
      timeoutRef.current = setInterval(() => {
        setTimeoutCounter(prev => {
          if (prev <= 1) {
            setSleepByTimeout(true); // Set flag for timeout-based sleep
            setState(STATES.SLEEP);
            return TIMEOUT_SECONDS;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setTimeoutCounter(TIMEOUT_SECONDS);
      if (timeoutRef.current) clearInterval(timeoutRef.current);
    }
    return () => {
      if (timeoutRef.current) clearInterval(timeoutRef.current);
    };
  }, [state]);

  // End manual watering just like a short press; each session gets a new timer.
  useEffect(() => {
    if (state !== STATES.MANUAL) return undefined;
    const timer = setTimeout(() => {
      setValveState("CLOSED");
      setState(STATES.SHOWSOILMOISTURE);
    }, MANUAL_WATERING_MS);
    return () => clearTimeout(timer);
  }, [state]);

  // Environmental changes affect automatic watering. OFF and manual watering
  // take precedence, including when moisture changes in those states.
  const previousEnvironment = React.useRef({ soilMoisture, soilLevel, state });
  useEffect(() => {
    const previous = previousEnvironment.current;
    previousEnvironment.current = { soilMoisture, soilLevel, state };
    if (state === STATES.OFF || state === STATES.ERRORSTATE) {
      setValveState("CLOSED");
    } else if (state === STATES.MANUAL) {
      setValveState("OPEN");
    } else if (state !== STATES.TRANSITION &&
      (previous.soilMoisture !== soilMoisture || previous.soilLevel !== soilLevel ||
       previous.state === STATES.OFF || previous.state === STATES.TRANSITION)) {
      // Stopping manual watering by button still closes the valve until the
      // next environmental change.
      setValveState(soilMoisture <= soilLevel ? "OPEN" : "CLOSED");
    }
  }, [soilMoisture, soilLevel, state]);

  // Print to console and show popup whenever valveState changes
  useEffect(() => {
    if (isFirstValveState.current) {
      isFirstValveState.current = false;
      return; // Skip popup on first render
    }
    console.log(`Valve state changed: ${valveState}`);
    if (valveState === "OPEN") {
      setPopupMessage(uiText.valveOpened);
      setShowPopup(true);
    } else if (valveState === "CLOSED") {
      setPopupMessage(uiText.valveClosed);
      setShowPopup(true);
    }
    if (valveState === "OPEN" || valveState === "CLOSED") {
      const timer = setTimeout(() => setShowPopup(false), 2200);
      return () => clearTimeout(timer);
    }
  }, [valveState]);

  const getPressType = (duration) => {
    if (duration < LONG_PRESS_MS / 1000) return PRESS_TYPES.SHORT;
    if (duration < VERY_LONG_PRESS_MS / 1000) return PRESS_TYPES.LONG;
    return PRESS_TYPES.VERY_LONG;
  };

  const getPressTypeLabel = (pressType) => {
    if (pressType === PRESS_TYPES.LONG) return uiText.pressTypeLong;
    if (pressType === PRESS_TYPES.VERY_LONG) return uiText.pressTypeVeryLong;
    return uiText.pressTypeShort;
  };

  const handleShortPress = () => {
    const currentState = stateRef.current;
    console.log("Short press in state:", currentState);
    if (currentState === STATES.BATTERY) {
      setState(STATES.SHOWSOILMOISTURE);
    } else if (currentState === STATES.SHOWSOILMOISTURE) {
      setState(STATES.BATTERY);
    } else if (currentState === STATES.MANUAL) {
      setState(STATES.SHOWSOILMOISTURE);
      setValveState("CLOSED"); // Close valve manually
    } else if (currentState === STATES.SLEEP) {
      setState(STATES.BATTERY);
    } else if (currentState === STATES.SELECTTHRESHOLD) {
      setState(STATES.SELECTMULTIPLICATOR);
    } else if (currentState === STATES.SELECTMULTIPLICATOR) {
      setState(STATES.SELECTTHRESHOLD);
    } else if (currentState === STATES.CHANGETHRESHOLD) {
      setSoilLevel(prev => prev === 8 ? 1 : prev + 1);
    } else if (currentState === STATES.CHANGEMULTIPLICATOR) {
      setMultiplicator(prev => prev === 5 ? 1 : prev + 1);
    } else {
      return false;
    }
    return true;
  };

  // Helper: double green blink, then callback
  const doubleGreenBlink = (cb) => {
    setState(STATES.TRANSITION); // Set to a special state to block other animations
    setRgbLedBlink(false);
    setRgbLedColor("transparent");
    let count = 0;
    let on = false;
    setTimeout(() => {
      const blink = () => {
        if (count < 4) {
          setRgbLedColor(on ? "green" : "transparent");
          on = !on;
          count++;
          setTimeout(blink, 76);
        } else {
          setRgbLedColor("transparent");
          setTimeout(() => { if (cb) cb(); }, 200);
        }
      };
      blink();
    }, 200);
  };

  const handleLongPress = () => {
    const currentState = stateRef.current;
    console.log("Long press in state:", currentState);
    if (currentState === STATES.BATTERY) {
      doubleGreenBlink(() => setState(STATES.SELECTTHRESHOLD));
      return { executed: true, stopSampling: false };
    } else if (currentState === STATES.SHOWSOILMOISTURE) {
      if (valveStateRef.current === "CLOSED") {
        setState(STATES.MANUAL); // Exception: no blink
        setValveState("OPEN"); // Open valve manually
        return { executed: true, stopSampling: false };
      }
    } else if (currentState === STATES.SELECTTHRESHOLD) {
      doubleGreenBlink(() => setState(STATES.CHANGETHRESHOLD));
      return { executed: true, stopSampling: false };
    } else if (currentState === STATES.SELECTMULTIPLICATOR) {
      doubleGreenBlink(() => setState(STATES.CHANGEMULTIPLICATOR));
      return { executed: true, stopSampling: false };
    } else if (currentState === STATES.CHANGETHRESHOLD || currentState === STATES.CHANGEMULTIPLICATOR) {
      setSleepByTimeout(false); // Set flag for button-based sleep
      doubleGreenBlink(() => setState(STATES.SLEEP));
      return { executed: true, stopSampling: true };
    }
    return { executed: false, stopSampling: false };
  };

  const blinkRedThreeTimes = (cb) => {
    setState(STATES.TRANSITION); // Block other animations
    setRgbLedBlink(false);
    setRgbLedColor("transparent");
    let count = 0;
    let on = false;
    const blink = () => {
      if (count < 6) { // 3 blinks (on/off)
        setRgbLedColor(on ? "red" : "transparent");
        on = !on;
        count++;
        setTimeout(blink, 300);
      } else {
        setRgbLedColor("transparent");
        setTimeout(() => { if (cb) cb(); }, 120);
      }
    };
    blink();
  };

  const handleVeryLongPress = (originState) => {
    console.log("Very long press from state:", originState);
    if(originState === STATES.OFF){
      setState(STATES.BATTERY);
      return true;
    } else if (
      originState === STATES.BATTERY ||
      originState === STATES.SHOWSOILMOISTURE ||
      originState === STATES.MANUAL ||
      originState === STATES.SELECTTHRESHOLD ||
      originState === STATES.SELECTMULTIPLICATOR
    ) {
      blinkRedThreeTimes(() => { setState(STATES.OFF); setValveState("CLOSED"); });
      return true;
    }
    return false;
  };

  const clearPressTimers = () => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    if (veryLongPressTimerRef.current) clearTimeout(veryLongPressTimerRef.current);
    progressTimerRef.current = null;
    longPressTimerRef.current = null;
    veryLongPressTimerRef.current = null;
  };

  const clearConfirmationTimers = () => {
    if (confirmationFadeTimerRef.current) clearTimeout(confirmationFadeTimerRef.current);
    if (confirmationClearTimerRef.current) clearTimeout(confirmationClearTimerRef.current);
    confirmationFadeTimerRef.current = null;
    confirmationClearTimerRef.current = null;
  };

  const clearPressConfirmation = () => {
    clearConfirmationTimers();
    pressConfirmationRef.current = null;
    setPressConfirmation(null);
  };

  const showPressConfirmation = (type, duration) => {
    clearConfirmationTimers();
    const confirmation = {
      id: ++confirmationSequenceRef.current,
      type,
      duration,
      fading: false
    };
    pressConfirmationRef.current = confirmation;
    setPressConfirmation(confirmation);
  };

  const scheduleConfirmationDismissal = () => {
    if (!pressConfirmationRef.current) return;
    clearConfirmationTimers();
    confirmationFadeTimerRef.current = setTimeout(() => {
      const fadingConfirmation = pressConfirmationRef.current
        ? { ...pressConfirmationRef.current, fading: true }
        : null;
      pressConfirmationRef.current = fadingConfirmation;
      setPressConfirmation(fadingConfirmation);
    }, CONFIRMATION_DISPLAY_MS);
    confirmationClearTimerRef.current = setTimeout(() => {
      pressConfirmationRef.current = null;
      setPressConfirmation(null);
      setPressDuration(0);
    }, CONFIRMATION_DISPLAY_MS + CONFIRMATION_FADE_MS);
  };

  const stopPressSampling = (duration, preserveConfirmation = true) => {
    clearPressTimers();
    pressStartRef.current = null;
    pressOriginStateRef.current = null;
    activePointerRef.current = null;
    setIsPressed(false);

    if (preserveConfirmation && pressConfirmationRef.current) {
      const retainedConfirmation = {
        ...pressConfirmationRef.current,
        duration
      };
      pressConfirmationRef.current = retainedConfirmation;
      setPressConfirmation(retainedConfirmation);
      setPressDuration(duration);
      scheduleConfirmationDismissal();
    } else {
      setPressDuration(0);
      clearPressConfirmation();
    }
  };

  const triggerLongPress = () => {
    if (longPressTriggeredRef.current) return;
    longPressTriggeredRef.current = true;
    setPressDuration(LONG_PRESS_MS / 1000);
    const result = handleLongPress();
    if (!result.executed) return;

    showPressConfirmation(PRESS_TYPES.LONG, LONG_PRESS_MS / 1000);
    if (result.stopSampling) {
      stopPressSampling(LONG_PRESS_MS / 1000, true);
    }
  };

  const triggerVeryLongPress = () => {
    if (veryLongPressTriggeredRef.current || pressStartRef.current === null) return;
    veryLongPressTriggeredRef.current = true;
    setPressDuration(VERY_LONG_PRESS_MS / 1000);
    if (handleVeryLongPress(pressOriginStateRef.current)) {
      showPressConfirmation(PRESS_TYPES.VERY_LONG, VERY_LONG_PRESS_MS / 1000);
    }
  };

  const handlePointerDown = (event) => {
    if (activePointerRef.current !== null) return;
    event.preventDefault();
    setButtonEverPressed(true);
    resetTimeout();
    clearPressConfirmation();

    const pointerId = event.pointerId ?? "primary";
    activePointerRef.current = pointerId;
    // Choose feedback from this gesture, including on devices with both touch and a mouse.
    // Retain the choice through confirmation until the next accepted press.
    setPressPointerType(event.pointerType || "mouse");
    longPressTriggeredRef.current = false;
    veryLongPressTriggeredRef.current = false;
    pressStartRef.current = Date.now();
    pressOriginStateRef.current = stateRef.current;
    setIsPressed(true);
    setPressDuration(0);

    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch (error) {
      // Pointer capture is an enhancement; timing still works without it.
    }

    progressTimerRef.current = setInterval(() => {
      if (pressStartRef.current !== null) {
        setPressDuration((Date.now() - pressStartRef.current) / 1000);
      }
    }, PRESS_PROGRESS_INTERVAL_MS);
    longPressTimerRef.current = setTimeout(triggerLongPress, LONG_PRESS_MS);
    veryLongPressTimerRef.current = setTimeout(triggerVeryLongPress, VERY_LONG_PRESS_MS);
  };

  const releasePointerCapture = (event) => {
    try {
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch (error) {
      // The browser releases capture automatically when the pointer ends.
    }
  };

  const handlePointerUp = (event) => {
    if (activePointerRef.current === null || activePointerRef.current !== (event.pointerId ?? "primary")) return;
    event.preventDefault();
    releasePointerCapture(event);
    resetTimeout();

    const duration = Math.max(0, (Date.now() - pressStartRef.current) / 1000);
    if (duration < LONG_PRESS_MS / 1000 && !longPressTriggeredRef.current) {
      if (handleShortPress()) {
        showPressConfirmation(PRESS_TYPES.SHORT, duration);
      }
    } else {
      triggerLongPress();
      if (pressStartRef.current !== null && duration >= VERY_LONG_PRESS_MS / 1000) {
        triggerVeryLongPress();
      }
    }

    if (pressStartRef.current !== null) {
      stopPressSampling(duration, true);
    }
  };

  const handlePointerCancel = (event) => {
    if (activePointerRef.current === null || activePointerRef.current !== (event.pointerId ?? "primary")) return;
    releasePointerCapture(event);
    const duration = pressStartRef.current === null
      ? 0
      : Math.max(0, (Date.now() - pressStartRef.current) / 1000);
    stopPressSampling(duration, Boolean(pressConfirmationRef.current));
  };

  useEffect(() => () => {
    clearPressTimers();
    clearConfirmationTimers();
  }, []);

  const displayedPressDuration = isPressed
    ? pressDuration
    : (pressConfirmation?.duration ?? 0);
  const displayedPressType = pressConfirmation?.type ?? getPressType(displayedPressDuration);
  const displayedPressLabel = getPressTypeLabel(displayedPressType);
  const showPressFeedback = isPressed || Boolean(pressConfirmation);
  const pressFeedbackConfirmed = Boolean(pressConfirmation);
  const useTouchProgress = pressPointerType === "touch";
  const pressProgress = Math.min(displayedPressDuration / (VERY_LONG_PRESS_MS / 1000), 1);

  return (
    <div
      className={[
        "App",
        blinkPattern && "counting-blinks",
        blinks.confirmed && "count-confirmed",
        blinks.pulse && "setting-pulse"
      ].filter(Boolean).join(" ")}
      data-state={state}
      style={{ '--press-color': PRESS_COLOR }}
    >
      <LogoTopLeft />
      <LanguageDropdown currentLang={lang} onChange={setLang} />
      <WaterBackground valveState={valveState} />
      {/* Valve state popup */}
      {showPopup && (
        <div className="valve-popup-message">
          {popupMessage}
        </div>
      )}
      <h1 className={!buttonEverPressed ? "main-heading-large" : "main-heading-small"}>{uiText.mainHeading}</h1>
      {/* Background image behind LEDs and button */}
      <div
        className="valve-bg-container"
        style={{ '--press-confirmation-pulse-duration': `${CONFIRMATION_PULSE_MS}ms` }}
      >
        <img
          src={deviceImage}
          alt="Valve background"
          className="valve-bg-img"
        />
        <img
          src={deviceImage}
          alt=""
          aria-hidden="true"
          draggable="false"
          className="valve-bg-img valve-button-detail"
        />
        {/* Use the artwork's coordinates so feedback follows its exact responsive scaling. */}
        <svg
          className={`valve-bg-img valve-button-indicator${isPressed ? ' pressed' : ''}${useTouchProgress ? ' touch-input' : ''}${showPressFeedback ? ' feedback-visible' : ''}`}
          viewBox="0 0 750 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <clipPath id="device-button-face-clip">
              <circle cx="366" cy="646" r="50" />
            </clipPath>
          </defs>
          {/* Highlight the original cap without moving or replacing its rendered shape. */}
          <g className="valve-button-face">
            <g clipPath="url(#device-button-face-clip)">
              <image href={deviceImage} width="750" height="1000" />
            </g>
          </g>
          {/* Scale strokes and dashes together; non-scaling strokes fill early after resizing. */}
          <circle
            className="valve-button-focus"
            cx="366" cy="646" r={PRESS_RING_RADIUS}
            stroke={PRESS_COLOR}
            strokeWidth={PRESS_RING_STROKE}
            fill="none"
          />
          {showPressFeedback && !useTouchProgress && (
            <circle
              key={pressConfirmation?.id ?? 'active-progress'}
              className={`press-progress${pressFeedbackConfirmed ? ' press-progress-confirmed' : ''}`}
              cx="366" cy="646" r={PRESS_RING_RADIUS}
              stroke={PRESS_COLOR}
              strokeWidth={PRESS_RING_STROKE}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * PRESS_RING_RADIUS}
              strokeDashoffset={2 * Math.PI * PRESS_RING_RADIUS * (1 - pressProgress)}
              style={{ color: PRESS_COLOR }}
            />
          )}
        </svg>
        <div className="valve-bg-foreground">
          {/* Show the message and arrow until the button is pressed at least once */}
          {!buttonEverPressed && (
            <div className="press-to-start-message">
              <span className="press-to-start-text">
                {uiText.pressToStart}
              </span>
              <svg className="press-to-start-arrow" width="48" height="48" viewBox="0 0 48 48">
                <g>
                  <path d="M24 6v28M24 34l-8-8M24 34l8-8" stroke="#2196f3" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                </g>
              </svg>
            </div>
          )}
          <div className="led-container">
            <div
              className={`led rgb-led ${rgbLedBlink ? "blink-rgb" : ""}`}
              style={{ backgroundColor: rgbLedBlink ? undefined : upperLedColor }}
            />
            {blinks.count > 0 && (
              <span className="led-counter" aria-hidden="true">
                {blinks.count}
              </span>
            )}
            <div
              className={`led blue-led ${blueLedBlink ? "blink-blue" : ""}`}
              style={{ backgroundColor: blueLedColor }}
            />
          </div>
          {/* Always reserve space for the press type label above the button */}
          <div
            className={`press-type-label${showPressFeedback ? ' visible' : ''}${pressConfirmation?.fading ? ' fading' : ''}`}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {showPressFeedback && useTouchProgress && (
              <span className="touch-press-progress" aria-hidden="true">
                <span
                  key={pressConfirmation?.id ?? 'active-touch-progress'}
                  className={`touch-press-progress-track${pressFeedbackConfirmed ? ' press-progress-confirmed' : ''}`}
                >
                  <span className="touch-press-progress-fill" style={{ transform: `scaleX(${pressProgress})` }} />
                </span>
              </span>
            )}
            {showPressFeedback && (
              <span
                key={pressConfirmation?.id ?? 'active-press'}
                className={`press-type-feedback${pressFeedbackConfirmed ? ' confirmed' : ''}`}
                aria-label={pressFeedbackConfirmed
                  ? `${displayedPressLabel}, ${uiText.pressConfirmed}`
                  : displayedPressLabel}
              >
                <span className="press-type-check" aria-hidden="true">✓ </span>
                <PressMarker type={displayedPressType} className="press-feedback-marker" />
                <span className="press-type-name">{displayedPressLabel}</span>
              </span>
            )}
          </div>
          <button
            ref={deviceButtonRef}
            className={`button${isPressed ? " pressed" : ""}`}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onContextMenu={e => e.preventDefault()} // Prevent context menu on long press
            aria-label={uiText.pressToStart}
          />
        </div>
      </div>
      <FloatingMoisture
        moisture={soilMoisture}
        pulseReading={state === STATES.SHOWSOILMOISTURE && blinks.pulse}
        threshold={soilLevel}
        onChange={setSoilMoisture}
        uiText={uiText}
        deviceButtonRef={deviceButtonRef}
        highlightRef={highlightSensorRef}
      />
      {/* State Info Card: description and possible transitions */}
      {state !== STATES.TRANSITION && (
        <div className="state-info-card">
          <div className="state-info-title">
            {state === STATES.CHANGETHRESHOLD ? (
              <>
                {stateDescriptions[state]?.uiLabel}
                <span className="state-threshold-soillevel">{soilLevel}</span>
              </>
            ) : state === STATES.CHANGEMULTIPLICATOR ? (
              <>
                {stateDescriptions[state]?.uiLabel}
                <span className={timeExample ? "state-multiplicator-value with-percent" : "state-multiplicator-value"}>
                  {timeExample ? timeSetting : multiplicator}
                </span>
              </>
            ) : (
              stateDescriptions[state]?.uiLabel || state
            )}
          </div>
          <div className="state-info-desc">
            {typeof description === 'function' ? description(
              <button
                type="button"
                className="sensor-hint"
                aria-controls="floating-moisture"
                onClick={() => highlightSensorRef.current?.()}
              >
                {uiText.moistureTitle}
              </button>
            ) : description}
            {timeExample?.({
              setting: timeSetting,
              baseMinutes: EXAMPLE_BASE_MINUTES,
              extraMinutes: EXAMPLE_BASE_MINUTES * extraPercent / 100
            })}
          </div>
          {stateDescriptions[state]?.detailed && stateDescriptions[state]?.detailed.trim() !== '' && (
            <DetailedDescription text={stateDescriptions[state].detailed} uiText={uiText} />
          )}
          <hr className="state-info-separator" />
          <div>
            {possibleActions[state] && possibleActions[state].map((action, idx) => {
              // Disable 'Open Valve manually' (Long Press to MANUAL) if valve is already open
              const isManualLongPress =
                state === "SHOWSOILMOISTURE" &&
                action.targetState === "MANUAL";
              const isDisabled = isManualLongPress && valveState === "OPEN";
              return (
                <div
                  key={idx}
                  className="state-action-row"
                  lang={["en", "de", "ro"].includes(lang) ? lang : "en"}
                  style={{ opacity: isDisabled ? 0.4 : 1, pointerEvents: isDisabled ? 'none' : undefined }}
                >
                  <PressMarker type={action.pressType} className="state-action-dot" />
                  <span className="state-action-label">{action.label}</span>
                  <span className="state-action-arrow">→</span>
                  <span className="state-action-desc">{action.desc}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* Optionally, add a way to change batteryLevel for demo/testing:
      <div>
        <label>Battery Level: </label>
        <select value={batteryLevel} onChange={e => setBatteryLevel(e.target.value)}>
          <option value="full">Full</option>
          <option value="moderate">Moderate</option>
          <option value="empty">Empty</option>
        </select>
      </div> */}
    </div>
  );
}

export default App;
