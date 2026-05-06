// ========== Konfiguration ==========
const HEIZSTAB_W     = 1500;
const PUFFER         = 100;
const DELAY_EIN_S    = 60;
const DELAY_AUS_S    = 30;
const GRID_INVERTIERT = false;  // true wenn negativ = Einspeisung
const GRID_OID       = 'mqtt.0.testvariable';
const HEIZSTAB_OID   = 'shelly.0.testvariable.Relay0.Switch';
// ====================================

var timerEin = null;
var timerAus = null;

on({ id: GRID_OID, change: 'any' }, function (obj) {
    // Vorzeichen umdrehen falls invertiert
    const grid = GRID_INVERTIERT ? obj.state.val * -1 : obj.state.val;
    const heizstabAn = getState(HEIZSTAB_OID).val;

    log('Grid: ' + grid + 'W | Heizstab: ' + (heizstabAn ? 'AN' : 'AUS'));

    // --- Einschalten ---
    if (!heizstabAn && grid > (HEIZSTAB_W + PUFFER)) {
        if (!timerEin) {
            log('Einschalten in ' + DELAY_EIN_S + 's geplant...');
            timerEin = setTimeout(function () {
                setState(HEIZSTAB_OID, true);
                log('Heizstab EINGESCHALTET');
                timerEin = null;
            }, DELAY_EIN_S * 1000);
        }
        if (timerAus) { clearTimeout(timerAus); timerAus = null; }

    // --- Ausschalten ---
    } else if (heizstabAn && grid < PUFFER) {
        if (!timerAus) {
            log('Ausschalten in ' + DELAY_AUS_S + 's geplant...');
            timerAus = setTimeout(function () {
                setState(HEIZSTAB_OID, false);
                log('Heizstab AUSGESCHALTET');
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
