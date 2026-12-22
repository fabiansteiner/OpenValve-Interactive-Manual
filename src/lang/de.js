// German language pack (full, descriptive translation)
export const stateDescriptions = {
  OFF: {
    uiLabel: "Ausgeschaltet",
    desc: 'Das Gerät ist ausgeschaltet. Das Ventil ist geschlossen.'
  },
  BATTERY: {
    uiLabel: "Batteriestand anzeigen",
    desc: 'Die obere LED zeigt den Batteriestatus an: Grün für voll, Orange für mittel, Rot für niedrig, rot blinkend für sehr niedrig.',
    detailed: 'Die Batterieanzeige gibt Auskunft über die verbleibende Batterielaufzeit: Grün bedeutet mehr als 2 Monate Restlaufzeit, Orange mehr als 1 Monat, Rot weniger als 1 Monat und rot blinkend bedeutet, dass die Batterie fast leer ist. Bei längerer Abwesenheit sollte die Batterie gewechselt werden, wenn die Anzeige rot blinkt. Bei regelmäßiger Kontrolle kann der Wechsel bis zur vollständigen Entladung hinausgezögert werden (OpenValve hört auf zu arbeiten und wechselt in einen Fehlerzustand).'
  },
  MANUAL: {
    uiLabel: "Manuell geöffnet",
    desc: 'Das Ventil wurde manuell vom Benutzer geöffnet. Die blaue LED blinkt langsam. Es bleibt unabhängig von der aktuellen Bodenfeuchte geöffnet, bis entweder ein kurzer Tastendruck erfolgt oder 15 Minuten vergangen sind.',
    detailed: 'Der manuelle Modus ermöglicht eine sofortige Bewässerung, unabhängig von den aktuellen Bodenfeuchtewerten. Die manuelle Bewässerung kann für dringende Bewässerungen, Systemtests oder zur Überprüfung des Wasserflusses nützlich sein. Das Ventil schließt automatisch nach 15 Minuten oder wenn die Taste erneut gedrückt wird.'
  },
  SLEEP: {
    uiLabel: "Schlafmodus",
    desc: 'In diesem Zustand bewässert OpenValve normal gemäß den konfigurierten Benutzereinstellungen. Er heißt "Schlafmodus", weil OpenValve sehr langsam auf Änderungen der Bodenfeuchte reagiert, um die Batterie zu schonen. Jedes Mal, wenn OpenValve eine neue Bodenfeuchtemessung vom Sensor aufnimmt, blinkt die blaue LED kurz.',
    detailed: 'Wenn das Ventil geschlossen ist, führt OpenValve jede Stunde eine neue Bodenfeuchtemessung durch. Wenn das Ventil geöffnet ist, misst OpenValve in den ersten 3 Minuten alle 4 Sekunden, bis zu 10 Minuten alle 16 Sekunden und danach alle 60 Sekunden.'
  },
  SELECTTHRESHOLD: {
    uiLabel: "Öffnungsschwelle wählen",
    desc: 'Wählen Sie zwischen der Öffnungsschwelle und der Einstellung für Zusätzliche Zeit.'
  },
  SELECTMULTIPLICATOR: {
    uiLabel: "Zusätzliche Zeit wählen",
    desc: 'Wählen Sie zwischen der Öffnungsschwelle und der Einstellung für Zusätzliche Zeit.'
  },
  CHANGETHRESHOLD: {
    uiLabel: "Öffnungsschwelle ändern:",
    desc: (sensorButton) => (
      <>
        Die eingestellte Öffnungsschwelle erkennen Sie daran, wie oft die obere LED grün blinkt. Die Öffnungsschwelle bestimmt, wann die Bewässerung beginnt. Niedrigerer Wert = später (trockener), höherer Wert = früher (feuchter).
        <br /><br />
        Bewegen Sie den Regler{" "}
        <span className="sensor-hint-phrase">{sensorButton} und beobachten Sie, wie sich das Ventil an oder unterhalb der gestrichelten grünen Linie öffnet und oberhalb der Linie wieder schließt.</span>
      </>
    ),
    detailed: 'Die Öffnungsschwelle lässt sich von 1 bis 8 einstellen. Bei einem niedrigen Wert beginnt die Bewässerung erst, wenn der Boden trockener ist. Bei einem hohen Wert beginnt sie früher, also bei noch feuchterem Boden.\n\nBei einer Öffnungsschwelle von 4 öffnet das Ventil beispielsweise bei einer Bodenfeuchte von 4 oder weniger und schließt bei Werten über 4.\n\nÄnderungen werden sofort übernommen und müssen nicht zusätzlich gespeichert werden.'
  },
  CHANGEMULTIPLICATOR: {
    uiLabel: "Zusätzliche Zeit ändern:",
    desc: 'Die eingestellte zusätzliche Zeit erkennen Sie daran, wie oft die obere LED orange blinkt. Die zusätzliche Zeit bestimmt, wie lange das Ventil noch geöffnet bleibt, nachdem das Wasser den Sensor erreicht hat.',
    timeExample: ({ setting, baseMinutes, extraMinutes }) => (
      <>
        <div className="time-example" aria-live="polite" aria-atomic="true">
          <strong>Beispiel für Einstellung <span className="time-example-value">{setting}</span></strong>
          <p>
            Erreicht das Wasser den Sensor nach {baseMinutes}&nbsp;Minuten, {extraMinutes === 0
              ? 'schließt das Ventil sofort.'
              : <>bleibt das Ventil weitere <strong className="time-example-value">{extraMinutes} Minuten</strong> geöffnet.</>}
          </p>
          Gesamte Bewässerungszeit: <strong className="time-example-value">{baseMinutes + extraMinutes} Minuten</strong>
        </div>
        <em>Drücken Sie kurz die Taste, um zu sehen, wie sich das Beispiel verändert.</em>
      </>
    ),
    detailed: 'OpenValve misst die Zeit vom Öffnen des Ventils bis zum Überschreiten der Öffnungsschwelle durch die Bodenfeuchte. Die zusätzliche Zeit wird als Prozentsatz dieser Dauer berechnet.\n\nNiedrigere Werte führen zu kürzeren Bewässerungszyklen, höhere Werte ermöglichen eine längere und gründlichere Bewässerung.\n\nDiese Einstellung wirkt sich nur auf die automatische Bewässerung im Schlafmodus aus.'
  },
  SHOWSOILMOISTURE: {
    uiLabel: "Aktuelle Bodenfeuchte anzeigen",
    desc: (sensorButton) => (
      <>
        Um die aktuelle Bodenfeuchte abzulesen, zählen Sie, wie oft die obere LED grün blinkt. Die Skala reicht von 1 (sehr trocken) bis 9 (sehr nass).
        <br /><br />
        Verändern Sie die Bodenfeuchte mit dem Regler{" "}
        <span className="sensor-hint-phrase">{sensorButton} und beobachten Sie, wie OpenValve reagiert.</span>
      </>
    ),
    detailed: 'Das Ventil öffnet, sobald die aktuelle Bodenfeuchte die eingestellte Öffnungsschwelle erreicht oder unterschreitet.'
  },
  ERRORSTATE: {
    uiLabel: "Fehlerzustand",
    desc: 'Es ist ein Fehler aufgetreten. Bitte Gerät zurücksetzen.'
  },
  TRANSITION: {
    uiLabel: "",
    desc: ''
  },
};

export const possibleActions = {
  OFF: [
    { label: 'Sehr langer Tastendruck', pressType: 'VERY_LONG', targetState: 'BATTERY', desc: 'Gerät einschalten' },
  ],
  BATTERY: [
    { label: 'Kurzer Tastendruck', pressType: 'SHORT', targetState: 'SHOWSOILMOISTURE', desc: 'Aktuelle Bodenfeuchte anzeigen' },
    { label: 'Langer Tastendruck', pressType: 'LONG', targetState: 'SELECTTHRESHOLD', desc: 'Bewässerungseinstellungen ändern' },
    { label: 'Sehr langer Tastendruck', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Ausschalten' },
  ],
  MANUAL: [
    { label: 'Kurzer Tastendruck', pressType: 'SHORT', targetState: 'SHOWSOILMOISTURE', desc: 'Ventil schließen und aktuelle Bodenfeuchte anzeigen' },
    { label: 'Sehr langer Tastendruck', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Ausschalten' },
  ],
  SLEEP: [
    { label: 'Kurzer Tastendruck', pressType: 'SHORT', targetState: 'BATTERY', desc: 'Batteriestand anzeigen' },
  ],
  SELECTTHRESHOLD: [
    { label: 'Kurzer Tastendruck', pressType: 'SHORT', targetState: 'SELECTMULTIPLICATOR', desc: 'Zusätzliche Zeit auswählen' },
    { label: 'Langer Tastendruck', pressType: 'LONG', targetState: 'CHANGETHRESHOLD', desc: 'Öffnungsschwelle ändern' },
    { label: 'Sehr langer Tastendruck', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Ausschalten' },
  ],
  SELECTMULTIPLICATOR: [
    { label: 'Kurzer Tastendruck', pressType: 'SHORT', targetState: 'SELECTTHRESHOLD', desc: 'Öffnungsschwelle auswählen' },
    { label: 'Langer Tastendruck', pressType: 'LONG', targetState: 'CHANGEMULTIPLICATOR', desc: 'Zusätzliche Zeit ändern' },
    { label: 'Sehr langer Tastendruck', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Ausschalten' },
  ],
  CHANGETHRESHOLD: [
    { label: 'Kurzer Tastendruck', pressType: 'SHORT', targetState: 'CHANGETHRESHOLD', desc: 'Öffnungsschwelle erhöhen' },
    { label: 'Langer Tastendruck', pressType: 'LONG', targetState: 'SLEEP', desc: 'Schlafmodus' },
  ],
  CHANGEMULTIPLICATOR: [
    { label: 'Kurzer Tastendruck', pressType: 'SHORT', targetState: 'CHANGEMULTIPLICATOR', desc: 'Zusätzliche Zeit erhöhen' },
    { label: 'Langer Tastendruck', pressType: 'LONG', targetState: 'SLEEP', desc: 'Schlafmodus' },
  ],
  SHOWSOILMOISTURE: [
    { label: 'Kurzer Tastendruck', pressType: 'SHORT', targetState: 'BATTERY', desc: 'Batteriestand anzeigen' },
    { label: 'Langer Tastendruck', pressType: 'LONG', targetState: 'MANUAL', desc: 'Ventil manuell öffnen' },
    { label: 'Sehr langer Tastendruck', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Ausschalten' },
  ],
  ERRORSTATE: [
    { label: 'Sehr langer Tastendruck', pressType: 'VERY_LONG', targetState: 'OFF', desc: 'Gerät zurücksetzen' },
  ],
  TRANSITION: [],
};

export const uiText = {
  mainHeading: "Interaktives Handbuch",
  pressToStart: "Zum Starten Taste drücken",
  moistureButton: (value) => `Messwert des Bodenfeuchtesensors simulieren, aktuell ${value} von 9`,
  moistureTitle: "Sensor simulieren",
  moistureTitleLines: ["Sensor", "simulieren"],
  moistureMore: "Informationen zur Simulation des Bodenfeuchtesensors",
  moistureClose: "Informationen schließen",
  moistureSensorAlt: "OpenValve-Bodenfeuchtesensor im Erdreich",
  moistureIntro: "Beim echten OpenValve steckt der Bodenfeuchtesensor in der Erde und misst, wie feucht der Boden in seiner unmittelbaren Umgebung ist. Mit dem Regler können Sie diese Messwerte simulieren und ausprobieren, wie OpenValve auf trockeneren oder feuchteren Boden reagiert.",
  moistureDisclaimer: "Den Regler gibt es nur in dieser digitalen Nachbildung von OpenValve. Damit verändern Sie die simulierte Bodenfeuchte, ohne ein echtes Gerät zu beeinflussen.",
  moistureDry: "Trocken",
  moistureWet: "Nass",
  moistureOpensAt: "öffnet bei",
  moistureThresholdDescription: (value) => `Die Bodenfeuchte reicht von 1, sehr trocken, bis 9, sehr nass. Öffnungsschwelle: ${value}. Im Automatikbetrieb öffnet das Ventil bei oder unter dieser Schwelle und schließt darüber. Bei OFF bleibt es geschlossen; manuelle Bewässerung läuft bis zum Beenden weiter.`,
  moistureInfoSections: [
    {"title": "Bodenfeuchte nachstellen", "body": "Am echten Gerät verändert sich der Messwert, wenn die Erde austrocknet oder Wasser aufnimmt. Mit dem Regler können Sie solche Veränderungen nachstellen: Bewegen Sie ihn in Richtung „Trocken“ oder „Nass“. 1 steht für sehr trockenen Boden, 9 für sehr nassen Boden."},
    {"title": "Die Öffnungsschwelle verstehen", "body": "Die grüne Raute zeigt die eingestellte Öffnungsschwelle. Das Ventil öffnet, wenn die Bodenfeuchte diesen Wert erreicht oder darunter liegt. Steigt sie darüber, schließt es wieder. Probieren Sie es aus: Schieben sie den Regler bis zur grünen Raute oder darunter, um die Bewässerung zu starten, und anschließend darüber um das Ventil wieder zu schließen. Die Öffnungsschwelle selbst ändern Sie mit der Gerätetaste."},
    {"title": "Mit der Gerätetaste üben", "body": "Ändern Sie die Öffnungsschwelle mit der Gerätetaste, genau wie am echten OpenValve. Bei einem niedrigeren Wert beginnt die Bewässerung erst, wenn der Boden trockener ist. Bei einem höheren Wert startet sie früher, also bei noch feuchterem Boden. Verändern Sie danach die Bodenfeuchte mit dem Regler und beobachten Sie, wie OpenValve auf Ihre neue Einstellung reagiert."},
    {"title": "Simulation und echtes Gerät", "body": "Die Simulation reagiert sofort auf Änderungen der Bodenfeuchte, damit Sie die Auswirkungen direkt sehen können. Das echte Gerät misst in zeitlichen Abständen, um die Batterie zu schonen. Ist OpenValve ausgeschaltet, bleibt das Ventil auch bei trockenem Boden geschlossen. Bei manueller Bewässerung bleibt es unabhängig von der Bodenfeuchte geöffnet. Mit einem kurzen Tastendruck beenden Sie die manuelle Bewässerung und schließen das Ventil."},
  ],
  detailedShowMore: "Mehr anzeigen",
  detailedShowLess: "Weniger anzeigen",
  valveOpened: "Ventil geöffnet",
  valveClosed: "Ventil geschlossen",
  pressTypeShort: "Kurzer Tastendruck",
  pressTypeLong: "Langer Tastendruck",
  pressTypeVeryLong: "Sehr langer Tastendruck",
  pressConfirmed: "bestätigt",
};
