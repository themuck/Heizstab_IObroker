// ========== Konfiguration ==========
const PUFFER          = 100;
const DELAY_EIN_S     = 60;
const DELAY_AUS_S     = 30;
const GRID_INVERTIERT = false;
const GRID_OID        = 'mqtt.0.testvariable';

const STUFEN = [
    { leistung: 1500, oid: 'shelly.0.geraet1.Relay0.Switch' },
    { leistung: 1500, oid: 'shelly.0.geraet2.Relay0.Switch' },
    { leistung: 1500, oid: 'shelly.0.geraet3.Relay0.Switch' },
];
// ====================================

var timerEin = null;
var timerAus = null;

// Gesamtleistung aller aktiven Stufen berechnen
function getAktiveLeistung() {
    return STUFEN.reduce((sum, s) => sum + (getState(s.oid).val ? s.leistung : 0), 0);
}

// Nächste ausgeschaltete Stufe finden
function naechsteStufeEin() {
    return STUFEN.find(s => !getState(s.oid).val) || null;
}

// Letzte eingeschaltete Stufe finden (LIFO – zuletzt ein = zuerst aus)
function naechsteStufeAus() {
    return [...STUFEN].reverse().find(s => getState(s.oid).val) || null;
}

on({ id: GRID_OID, change: 'any' }, function (obj) {
    const grid = GRID_INVERTIERT ? obj.state.val * -1 : obj.state.val;
    const aktiveLeistung = getAktiveLeistung();
    const naechsteEin   = naechsteStufeEin();
    const naechsteAus   = naechsteStufeAus();

    log('Grid: ' + grid + 'W | Aktive Leistung: ' + aktiveLeistung + 'W');

    // --- Einschalten: Überschuss > nächste Stufe + Puffer ---
    if (naechsteEin && grid > (aktiveLeistung + naechsteEin.leistung + PUFFER)) {
        if (!timerEin) {
            log('Stufe einschalten in ' + DELAY_EIN_S + 's (' + naechsteEin.oid + ')');
            timerEin = setTimeout(function () {
                setState(naechsteEin.oid, true);
                log('Stufe EINGESCHALTET: ' + naechsteEin.oid);
                timerEin = null;
            }, DELAY_EIN_S * 1000);
        }
        if (timerAus) { clearTimeout(timerAus); timerAus = null; }

    // --- Ausschalten: Überschuss reicht nicht mehr für aktive Leistung ---
    } else if (naechsteAus && grid < (aktiveLeistung - naechsteAus.leistung + PUFFER)) {
        if (!timerAus) {
            log('Stufe ausschalten in ' + DELAY_AUS_S + 's (' + naechsteAus.oid + ')');
            timerAus = setTimeout(function () {
                setState(naechsteAus.oid, false);
                log('Stufe AUSGESCHALTET: ' + naechsteAus.oid);
                timerAus = null;
            }, DELAY_AUS_S * 1000);
        }
        if (timerEin) { clearTimeout(timerEin); timerEin = null; }

    // --- Stabil ---
    } else {
        if (timerEin) { clearTimeout(timerEin); timerEin = null; log('Einschalttimer abgebrochen'); }
        if (timerAus) { clearTimeout(timerAus); timerAus = null; log('Ausschalttimer abgebrochen'); }
    }
});
