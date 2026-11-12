import React from "react";
import soilSensorIcon from "./images/soilSensorIcon.PNG";
import "./FloatingMoisture.css";

const DESKTOP_QUERY = "(min-width: 1100px) and (min-height: 650px)";
const isWideDesktop = () => typeof window.matchMedia === "function" && window.matchMedia(DESKTOP_QUERY).matches;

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
        <svg className="floating-moisture-sensor" viewBox="5 0 14 32" aria-hidden="true">
          <path className="sensor-wire" d="M12 8V5c0-2 1.4-3 3.3-3H18" />
          <rect className="sensor-cap" x="7.5" y="8" width="9" height="10" rx="2.5" />
          <path className="sensor-probe" d="M9 18h6v9l-3 4-3-4z" />
        </svg>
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
          <span className="floating-moisture-panel-name">{uiText.moistureTitle}</span>
          <span className="floating-moisture-current">{moisture}<small>/9</small></span>
          <span className="floating-moisture-wet">{uiText.moistureWet} <b>9</b></span>
          <div className="floating-moisture-scale">
            <div className="floating-moisture-track" aria-hidden="true" />
            <div className="floating-moisture-threshold-mark" aria-hidden="true"><i /></div>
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
              aria-describedby="floating-moisture-threshold"
              className="floating-moisture-range"
            />
          </div>
          <span className="floating-moisture-dry">{uiText.moistureDry} <b>1</b></span>
          <p id="floating-moisture-threshold" className="floating-moisture-threshold-label"><i aria-hidden="true" />{uiText.moistureThreshold(threshold)}</p>
          <button ref={infoRef} type="button" className="floating-moisture-info-button" onClick={openInfo} aria-label={uiText.moistureMore} aria-haspopup="dialog">ⓘ</button>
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
            <p>{uiText.moistureIntro}</p>
          </div>
          <p>{uiText.moistureBody}</p>
        </section>
      )}
    </div>
  );
}
