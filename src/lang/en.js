// English language pack
export const stateDescriptions = {
  OFF: {
    uiLabel: "Off",
    desc: 'Device is off. Valve is closed.'
  },
  BATTERY: {
    uiLabel: "Display Battery Level",
    desc: 'The upper LED indicates the battery status: green for full, orange for medium, red for low, red blinking for very low.',
    detailed: 'The battery indicator provides info regarding the remaining battery life: green indicates more than 2 months of operation remaining, orange indicates more than 1 month, red indicates less than 1 month and red blinking indicates that the battery is almost depleted. Before longer absences, replace the battery when the indicator is blinking red. If regular monitoring is possible, replacement can be delayed until the battery is fully depleted (OpenValve stops working and switches to an error state).'
  },
  MANUAL: {
    uiLabel: "Manually Open",
    desc: 'The valve has been manually opened by the user. The blue LED is slowly blinking. It will remain open regardless of the current soil moisture until either a short button press occurs or 15 minutes have elapsed.',
    detailed: 'Manual mode allows immediate irrigation, independent of current soil moisture readings. This is useful for urgent watering needs, system testing, or verifying water flow. The valve will close automatically after 15 minutes or when the button is pressed again.'
  },
  SLEEP: {
    uiLabel: "Sleep",
    desc: 'In this state OpenValve waters normally following the configured user settings. It is called "sleep" state because it reacts very slowly to changes in the soil moisture to save battery. Every time OpenValve takes a new soil moisture measurement from the sensor, the blue LED briefly blinks.',
    detailed: 'When the valve is closed, OpenValve will take a new soil moisture measurement every hour. When the valve is openend, OpenValve will take measurements every 4 seconds the first 3 minutes, every 16 seconds until 10 minutes and every 60 seconds after that.'
  },
  SELECTTHRESHOLD: {
    uiLabel: "Select Opening Threshold",
    desc: 'Choose between the Opening Threshold or the Additional Time setting.'
  },
  SELECTMULTIPLICATOR: {
    uiLabel: "Select Additional Time",
    desc: 'Choose between the Opening Threshold or the Additional Time setting.'
  },
  CHANGETHRESHOLD: {
    uiLabel: "Change Opening Threshold:",
    desc: (sensorButton) => (
      <>
        The currently set Opening Threshold is shown by the number of green LED blinks on the upper LED. The Opening Threshold determines when watering starts: lower value = later (drier), higher value = earlier (wetter).
        <br /><br />
        Move the {sensorButton} slider to see the valve open at or below the dashed green line and close above it.
      </>
    ),
    detailed: 'Opening Threshold values run from 1 to 8 and define how early watering starts: low values water later (drier soil), high values water earlier (wetter soil). In practice, 1 waits until the soil is very dry, while 8 starts watering much earlier. Example: with threshold 4, the valve opens at soil moisture 4 or lower, and closes above 4. Changes are applied immediately, so no extra save step is needed.'
  },
  CHANGEMULTIPLICATOR: {
    uiLabel: "Change Additional Time:",
    desc: 'The currently set Additional Time is shown by the number of orange LED blinks on the upper LED. The Additional Time determines how much longer the valve stays open after water reaches the sensor.',
    timeExample: ({ setting, baseMinutes, extraMinutes }) => (
      <>
        <div className="time-example" aria-live="polite" aria-atomic="true">
          <strong>Example for setting <span className="time-example-value">{setting}</span></strong>
          <p>
            If water reaches the sensor after {baseMinutes}&nbsp;minutes, the valve {extraMinutes === 0
              ? 'closes immediately.'
              : <>stays open for another <strong className="time-example-value">{extraMinutes} minutes</strong>.</>}
          </p>
          Total watering time: <strong className="time-example-value">{baseMinutes + extraMinutes} minutes</strong>
        </div>
        <em>Short press the button to see how the example changes.</em>
      </>
    ),
    detailed: 'OpenValve measures how long it takes from opening the valve until the soil moisture rises above the Opening Threshold. The Additional Time is calculated as a percentage of this duration.\n\nLower values result in shorter watering cycles, while higher values allow for longer, more thorough watering.\n\nThis setting only affects automatic watering in the sleep state.'
  },
  SHOWSOILMOISTURE: {
    uiLabel: "Display Current Soil Moisture",
    desc: (sensorButton) => (
      <>
        Count the green flashes of the upper LED to read the current soil moisture. The scale ranges from 1 (very dry) to 9 (saturated).
        <br /><br />
        Try changing the moisture using the{" "}
        <span className="sensor-hint-phrase">{sensorButton} slider and watch how OpenValve responds.</span>
      </>
    ),
    detailed: 'The valve will open whenever the current soil moisture is less than or equal to the set "Opening Threshold".'
  },
  ERRORSTATE: {
    uiLabel: "Error State",
    desc: 'An error has occurred. Please reset Device.'
  },
  TRANSITION: {
    uiLabel: "",
    desc: ''
  },
};

export const possibleActions = {
  OFF: [
    { label: 'Very Long Press', pressType: 'VERY_LONG', targetState: 'BATTERY', desc: 'Turn on device' },
  ],
  BATTERY: [
    { label: 'Short Press', pressType: 'SHORT', targetState: 'SHOWSOILMOISTURE', desc: 'Display Current Soil Moisture' },
    { label: 'Long Press', pressType: 'LONG', targetState: 'SELECTTHRESHOLD', desc: 'Change Irrigation Settings' },
    { label: 'Very Long Press', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Turn Off' },
  ],
  MANUAL: [
    { label: 'Short Press', pressType: 'SHORT', targetState: 'SHOWSOILMOISTURE', desc: 'Close Valve and Display Current Soil Moisture' },
    { label: 'Very Long Press', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Turn Off' },
  ],
  SLEEP: [
    { label: 'Short Press', pressType: 'SHORT', targetState: 'BATTERY', desc: 'Display Battery Level' },
  ],
  SELECTTHRESHOLD: [
    { label: 'Short Press', pressType: 'SHORT', targetState: 'SELECTMULTIPLICATOR', desc: 'Select Additional Time' },
    { label: 'Long Press', pressType: 'LONG', targetState: 'CHANGETHRESHOLD', desc: 'Change Opening Threshold' },
    { label: 'Very Long Press', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Turn Off' },
  ],
  SELECTMULTIPLICATOR: [
    { label: 'Short Press', pressType: 'SHORT', targetState: 'SELECTTHRESHOLD', desc: 'Select Opening Threshold' },
    { label: 'Long Press', pressType: 'LONG', targetState: 'CHANGEMULTIPLICATOR', desc: 'Change Additional Time' },
    { label: 'Very Long Press', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Turn Off' },
  ],
  CHANGETHRESHOLD: [
    { label: 'Short Press', pressType: 'SHORT', targetState: 'CHANGETHRESHOLD', desc: 'Increase Opening Threshold' },
    { label: 'Long Press', pressType: 'LONG', targetState: 'SLEEP', desc: 'Sleep' },
  ],
  CHANGEMULTIPLICATOR: [
    { label: 'Short Press', pressType: 'SHORT', targetState: 'CHANGEMULTIPLICATOR', desc: 'Increase Additional Time' },
    { label: 'Long Press', pressType: 'LONG', targetState: 'SLEEP', desc: 'Sleep' },
  ],
  SHOWSOILMOISTURE: [
    { label: 'Short Press', pressType: 'SHORT', targetState: 'BATTERY', desc: 'Display Battery Level' },
    { label: 'Long Press', pressType: 'LONG', targetState: 'MANUAL', desc: 'Manually opens the valve' },
    { label: 'Very Long Press', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Turn Off' },
  ],
  ERRORSTATE: [
    { label: 'Very Long Press', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Reset Device' },
  ],
  TRANSITION: [],
};

export const uiText = {
  mainHeading: "Interactive Manual",
  pressToStart: "Press Button to get started",
  moistureButton: (value) => `Simulate moisture sensor reading, current ${value} of 9`,
  moistureTitle: "Simulate sensor",
  moistureTitleLines: ["Simulate", "sensor"],
  moistureMore: "About the moisture sensor simulation",
  moistureClose: "Close information",
  moistureSensorAlt: "OpenValve soil moisture sensor in soil",
  moistureIntro: "On the real OpenValve, the sensor is installed in the soil and measures the moisture around it. Here, the slider lets you explore how the device responds as the soil becomes wetter or drier.",
  moistureDisclaimer: "The slider belongs only to this digital twin. It changes the simulated soil moisture on this page, without affecting a real device.",
  moistureDry: "Dry",
  moistureWet: "Wet",
  moistureOpensAt: "opens at",
  moistureThresholdDescription: (value) => `Moisture ranges from 1, very dry, to 9, very wet. Opening threshold: ${value}. In automatic operation the valve opens at or below this threshold and closes above it. When off, the valve stays closed; manual watering continues until stopped.`,
  moistureInfoSections: [
    {"title": "Explore changing soil moisture", "body": "The real sensor reading changes as the soil dries out or absorbs water. You normally do not choose this value yourself. Move the slider toward Dry or Wet to try different conditions here: 1 means very dry soil, and 9 means very wet soil."},
    {"title": "Watch the opening threshold", "body": "The green diamond marks the Opening Threshold. The valve opens at or below this value and closes above it. For example, with an Opening Threshold of 3, move the slider to 3 or below to start watering, then up to 4 to close the valve again. The Opening Threshold can be changed using the device button."},
    {"title": "Practise using the device button", "body": "Change the Opening Threshold with the device button, just as you would on the real OpenValve. A lower threshold waits for drier soil; a higher one starts watering sooner. Try the slider again to see how your new setting changes the response."},
    {"title": "What to expect", "body": "This simulation responds immediately to moisture changes so you can see what happens. The real device takes measurements at intervals to save battery. When OpenValve is OFF, the valve stays closed even in dry soil. During manual watering, moisture changes do not stop watering; a short button press closes the valve."},
  ],
  detailedShowMore: "Show more",
  detailedShowLess: "Show less",
  valveOpened: "Valve opened",
  valveClosed: "Valve closed",
  pressTypeShort: "Short Press",
  pressTypeLong: "Long Press",
  pressTypeVeryLong: "Very Long Press",
  pressConfirmed: "confirmed",
};

