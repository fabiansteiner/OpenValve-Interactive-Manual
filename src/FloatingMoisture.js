import React from "react";
import soilSensorIcon from "./images/soilSensorIcon.PNG";
import "./FloatingMoisture.css";

const DESKTOP_QUERY = "(min-width: 1100px) and (min-height: 650px)";
const isWideDesktop = () => typeof window.matchMedia === "function" && window.matchMedia(DESKTOP_QUERY).matches;

function SensorIcon() {
  return (
    <svg className="floating-moisture-sensor" viewBox="5 0 14 32" aria-hidden="true">
      <path className="sensor-wire" d="M12 8V5c0-2 1.4-3 3.3-3H18" />
      <rect className="sensor-cap" x="7.5" y="8" width="9" height="10" rx="2.5" />
      <path className="sensor-probe" d="M9 18h6v9l-3 4-3-4z" />
      <path className="sensor-soil" d="M5.5 22h3M15.5 22h3" />
      <g className="sensor-soil-dots"><circle cx="6.5" cy="25" r=".7" /><circle cx="17.5" cy="26" r=".7" /><circle cx="7.5" cy="28" r=".6" /></g>
    </svg>
  );
}

export default function FloatingMoisture({ moisture, threshold, onChange, uiText, deviceButtonRef }) {
  const [desktop, setDesktop] = React.useState(isWideDesktop);
  const [view, setView] = React.useState(() => isWideDesktop() ? "slider" : "button");
  const [deviceCutout, setDeviceCutout] = React.useState(null);
  const launcherRef = React.useRef(null);
  const panelRef = React.useRef(null);
  const sliderRef = React.useRef(null);
  const infoRef = React.useRef(null);

  React.useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const query = window.matchMedia(DESKTOP_QUERY);
    const onChange = (event) => {
      setDesktop(event.matches);
      setView(event.matches ? "slider" : "button");
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  React.useLayoutEffect(() => {
    if (view !== "slider" || desktop) return undefined;
    const button = deviceButtonRef?.current;
    if (!button) return undefined;

    const updateCutout = () => {
      const rect = button.getBoundingClientRect();
      const left = Math.max(0, Math.min(window.innerWidth, rect.left));
      const right = Math.max(0, Math.min(window.innerWidth, rect.right));
      const top = Math.max(0, Math.min(window.innerHeight, rect.top));
      const bottom = Math.max(0, Math.min(window.innerHeight, rect.bottom));
      setDeviceCutout(right > left && bottom > top ? { left, right, top, bottom } : null);
    };

    updateCutout();
    window.addEventListener("scroll", updateCutout, true);
    window.addEventListener("resize", updateCutout);
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(updateCutout) : null;
    observer?.observe(button);
    return () => {
      window.removeEventListener("scroll", updateCutout, true);
      window.removeEventListener("resize", updateCutout);
      observer?.disconnect();
    };
  }, [view, desktop, deviceButtonRef]);

  const close = React.useCallback(() => {
    if (view === "info") {
      setView("slider");
      requestAnimationFrame(() => infoRef.current?.focus());
    } else if (view === "slider" && !desktop) {
      setView("button");
      requestAnimationFrame(() => launcherRef.current?.focus());
    }
  }, [view, desktop]);

  React.useEffect(() => {
    if (view !== "slider" || desktop || !deviceCutout) return undefined;
    const onPointerDown = (event) => {
      const { clientX: x, clientY: y } = event;
      if (x < deviceCutout.left || x > deviceCutout.right || y < deviceCutout.top || y > deviceCutout.bottom) return;
      if (deviceButtonRef?.current?.contains(event.target) || panelRef.current?.contains(event.target)) return;
      close();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [view, desktop, deviceCutout, deviceButtonRef, close]);

  React.useEffect(() => {
    if (view === "button") return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (view === "info" && event.key === "Tab") {
        event.preventDefault();
        document.getElementById("moisture-info-close")?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [view, close]);

  const openSlider = () => {
    setView("slider");
    requestAnimationFrame(() => sliderRef.current?.focus());
  };
  const openInfo = () => {
    setView("info");
    requestAnimationFrame(() => document.getElementById("moisture-info-close")?.focus());
  };

  const thresholdFraction = (9 - threshold) / 8;
  const thresholdPosition = `calc(${thresholdFraction * 100}% + ${12 - 24 * thresholdFraction}px)`;
  const moisturePosition = `${((9 - moisture) / 8) * 100}%`;
  const mobileBackdropParts = deviceCutout ? [
    { top: 0, left: 0, right: 0, height: deviceCutout.top },
    { top: deviceCutout.top, left: 0, width: deviceCutout.left, height: deviceCutout.bottom - deviceCutout.top },
    { top: deviceCutout.top, left: deviceCutout.right, right: 0, height: deviceCutout.bottom - deviceCutout.top },
    { top: deviceCutout.bottom, left: 0, right: 0, bottom: 0 },
  ] : [{ inset: 0 }];

  return (
    <div className="floating-moisture">
      {view === "info" &&
        <div className="floating-moisture-backdrop covers-slider" style={{ inset: 0 }} onPointerDown={close} aria-hidden="true" />}
      {view === "slider" && !desktop && mobileBackdropParts.map((style, index) =>
        <div key={index} className="floating-moisture-backdrop" style={style} onPointerDown={close} aria-hidden="true" />)}
      <button
        ref={launcherRef}
        type="button"
        className={`floating-moisture-launcher${view !== "button" ? " is-hidden" : ""}`}
        onClick={openSlider}
        aria-label={uiText.moistureButton(moisture)}
        aria-expanded={view !== "button"}
        aria-controls="floating-moisture-slider"
        tabIndex={view === "button" ? 0 : -1}
      >
        <SensorIcon />
        <span className="floating-moisture-number">{moisture}</span>
        <span className="floating-moisture-mini-track" aria-hidden="true"><i style={{ top: moisturePosition }} /></span>
      </button>
      {view !== "button" && (
        <div
          ref={panelRef}
          id="floating-moisture-slider"
          className="floating-moisture-panel"
          style={{ "--threshold-position": thresholdPosition }}
        >
          <button
            ref={infoRef}
            type="button"
            className="floating-moisture-panel-header floating-moisture-info-button"
            onClick={openInfo}
            aria-label={uiText.moistureMore}
            aria-haspopup="dialog"
            aria-expanded={view === "info"}
          >
            <span className="floating-moisture-header-main">
              <SensorIcon />
              <span className="floating-moisture-panel-name">
                <span>{uiText.moistureTitleLines[0]}</span>{" "}
                <span>{uiText.moistureTitleLines[1]}</span>
              </span>
            </span>
            <span className="floating-moisture-info-glyph" aria-hidden="true" />
          </button>
          <div className="floating-moisture-scale">
            <span className="floating-moisture-wet">{uiText.moistureWet}</span>
            <span className="floating-moisture-dry">{uiText.moistureDry}</span>
            <div className="floating-moisture-track" aria-hidden="true" />
            <div id="floating-moisture-threshold" className="floating-moisture-threshold-mark floating-moisture-threshold-label" aria-hidden="true">
              <span className="floating-moisture-opening-label">{uiText.moistureOpensAt}</span>
              <i /><span className="floating-moisture-threshold-value">{threshold}</span>
            </div>
            <input
              ref={sliderRef}
              id="soilMoistureSlider"
              type="range"
              min="1"
              max="9"
              step="1"
              value={moisture}
              onChange={event => onChange(Number(event.target.value))}
              aria-label={uiText.moistureTitle}
              aria-describedby="floating-moisture-description"
              className="floating-moisture-range"
            />
          </div>
          <div className="floating-moisture-panel-footer">
            <span className="floating-moisture-current">{moisture}<small>/9</small></span>
          </div>
          <span id="floating-moisture-description" className="moisture-sr-only">{uiText.moistureThresholdDescription(threshold)}</span>
        </div>
      )}
      {view === "info" && (
        <section className="floating-moisture-info" role="dialog" aria-modal="true" aria-labelledby="moisture-info-title">
          <div className="floating-moisture-info-header">
            <h2 id="moisture-info-title">{uiText.moistureTitle}</h2>
            <button id="moisture-info-close" type="button" onClick={close} aria-label={uiText.moistureClose}>×</button>
          </div>
          <div className="floating-moisture-info-intro">
            <img src={soilSensorIcon} alt={uiText.moistureSensorAlt} />
            <div><p>{uiText.moistureIntro}</p><p className="floating-moisture-disclaimer">{uiText.moistureDisclaimer}</p></div>
          </div>
          <dl className="floating-moisture-explanation">
            {uiText.moistureInfoSections.map(section => (
              <div key={section.title}><dt>{section.title}</dt><dd>{section.body}</dd></div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
