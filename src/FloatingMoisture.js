import React from "react";
import soilSensorIcon from "./images/soilSensorIcon.PNG";
import "./FloatingMoisture.css";

const DESKTOP_QUERY = "(min-width: 1100px) and (min-height: 650px)";
const isWideDesktop = () => typeof window.matchMedia === "function" && window.matchMedia(DESKTOP_QUERY).matches;
const THUMB_GRAB_RADIUS = 24;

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

export default function FloatingMoisture({ moisture, threshold, onChange, uiText, deviceButtonRef, highlightRef, pulseReading = false }) {
  const [desktop, setDesktop] = React.useState(isWideDesktop);
  const [view, setView] = React.useState(() => isWideDesktop() ? "slider" : "button");
  const [deviceCutout, setDeviceCutout] = React.useState(null);
  const launcherRef = React.useRef(null);
  const panelRef = React.useRef(null);
  const trackRef = React.useRef(null);
  const sliderRef = React.useRef(null);
  const infoRef = React.useRef(null);
  const dragRef = React.useRef(null);
  const [pulseTarget, setPulseTarget] = React.useState(null);
  const previousPulse = React.useRef(false);
  const highlightAnimation = React.useRef(null);

  React.useImperativeHandle(highlightRef, () => () => {
    const target = panelRef.current || launcherRef.current;
    highlightAnimation.current?.cancel();
    const glow = { boxShadow: "var(--sensor-glow)" };
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    highlightAnimation.current = target.animate(
      reducedMotion ? [glow, glow] : [{ ...glow, offset: 0.15 }, { ...glow, offset: 0.4 }],
      { duration: 1500, easing: "ease-in-out" }
    );
  }, []);

  // Only animate the reading visible when the last flash ends. Switching
  // between the panel and launcher during the pause must not replay it.
  React.useLayoutEffect(() => {
    setPulseTarget(pulseReading && !previousPulse.current ? view : null);
    previousPulse.current = pulseReading;
  }, [pulseReading, view]);

  const stopDrag = React.useCallback(() => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag?.target.hasPointerCapture?.(drag.pointerId)) {
      drag.target.releasePointerCapture(drag.pointerId);
    }
  }, []);

  React.useEffect(() => {
    window.addEventListener("resize", stopDrag);
    return () => {
      window.removeEventListener("resize", stopDrag);
      stopDrag();
    };
  }, [view, desktop, stopDrag]);

  React.useEffect(() => {
    if (view === "button") return undefined;
    const panel = panelRef.current;
    const preventScroll = (event) => {
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
    };
    // Keep Safari's scrolling fallback local; the information dialog is a sibling.
    panel.addEventListener("touchmove", preventScroll, { passive: false });
    panel.addEventListener("wheel", preventScroll, { passive: false });
    return () => {
      panel.removeEventListener("touchmove", preventScroll);
      panel.removeEventListener("wheel", preventScroll);
    };
  }, [view]);

  const moveDrag = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const track = trackRef.current.getBoundingClientRect();
    if (track.height <= 0) return;
    const value = Math.max(1, Math.min(9,
      Math.round(9 - ((event.clientY - drag.offsetY - track.top) / track.height) * 8)));
    if (value !== drag.value) {
      drag.value = value;
      onChange(value);
    }
  };

  const startDrag = (event) => {
    if (dragRef.current || event.isPrimary === false || event.button !== 0) return;
    const track = trackRef.current.getBoundingClientRect();
    if (track.height <= 0) return;
    event.preventDefault();
    sliderRef.current.focus({ preventScroll: true });
    const thumbY = track.top + ((9 - moisture) / 8) * track.height;
    const nearThumb = Math.abs(event.clientX - (track.left + track.width / 2)) <= THUMB_GRAB_RADIUS &&
      Math.abs(event.clientY - thumbY) <= THUMB_GRAB_RADIUS;
    dragRef.current = {
      pointerId: event.pointerId,
      target: event.currentTarget,
      offsetY: nearThumb ? event.clientY - thumbY : 0,
      value: moisture,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    moveDrag(event);
  };

  const endDrag = (event) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    if (event.type === "pointerup") moveDrag(event);
    stopDrag();
  };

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

  // Keep the outside-tap layer below the inline hint but above the rest of the card.
  const sliderBackdrop = view === "slider" && !desktop && mobileBackdropParts.map((style, index) =>
    <div key={index} className="floating-moisture-backdrop" style={style} onPointerDown={close} aria-hidden="true" />);

  const sensor = (
    <div className="floating-moisture" id="floating-moisture">
      {view === "info" &&
        <div className="floating-moisture-backdrop covers-slider" style={{ inset: 0 }} onPointerDown={close} aria-hidden="true" />}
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
        <span className={`floating-moisture-number${pulseTarget === "button" ? " moisture-reading-pulse" : ""}`}>{moisture}</span>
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
          <div className="floating-moisture-reading">
            <span className="floating-moisture-current">
              <span className={pulseTarget === "slider" ? "moisture-reading-pulse" : undefined}>{moisture}</span>
              <small>/9</small>
            </span>
          </div>
          <div className="floating-moisture-scale">
            <span className="floating-moisture-wet">{uiText.moistureWet}</span>
            <span className="floating-moisture-dry">{uiText.moistureDry}</span>
            <div ref={trackRef} className="floating-moisture-track" aria-hidden="true" />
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
            <div
              className="floating-moisture-interaction"
              aria-hidden="true"
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onLostPointerCapture={endDrag}
              onContextMenu={event => event.preventDefault()}
            />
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

  return <>{sliderBackdrop}{sensor}</>;
}
