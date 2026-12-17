const kleurCirkel = document.getElementById('kleurCirkel');
const kompas = document.getElementById('kompas');
const gradenTekst = document.getElementById('gradenTekst');
const richtingTekst = document.getElementById('richtingTekst');
const sensorBtn = document.getElementById('sensorBtn');

let slepen = false;

function bepaalRichting(g) {
    if (g >= 337.5 || g < 22.5) return "Noord";
    if (g < 67.5) return "Noordoost";
    if (g < 112.5) return "Oost";
    if (g < 157.5) return "Zuidoost";
    if (g < 202.5) return "Zuid";
    if (g < 247.5) return "Zuidwest";
    if (g < 292.5) return "West";
    return "Noordwest";
}

function updateKompas(graden) {
    const afgerond = ((Math.round(graden) % 360) + 360) % 360;
    kompas.style.transform = `rotate(${-afgerond}deg)`;
    gradenTekst.textContent = `${afgerond}°`;
    richtingTekst.textContent = bepaalRichting(afgerond);

    // Afstand tot het Noorden (0° = exact bij de pijl, 180° = helemaal tegenovergesteld)
    const afstandTotNoord = Math.min(afgerond, 360 - afgerond);

    // Kleurwaarde (hue): 130 (groen) bij 0° afstand, oplopend tot 0 (rood) bij 180° afstand
    const kleurTint = Math.round(130 - (afstandTotNoord / 180) * 130);

    // Lichtsterkte: feller groen dicht bij het Noorden
    const licht = 55 - (afstandTotNoord / 180) * 15;
    const kleur = `hsl(${kleurTint}, 92%, ${licht}%)`;

    kleurCirkel.style.backgroundColor = kleur;
    kleurCirkel.style.boxShadow = `0 0 ${30 + (130 - kleurTint) * 0.25}px ${kleur}`;
}

function berekenHoek(x, y) {
    const rect = kompas.getBoundingClientRect();
    const rad = Math.atan2(y - (rect.top + rect.height / 2), x - (rect.left + rect.width / 2));
    return ((rad * (180 / Math.PI) + 90) + 360) % 360;
}

kompas.addEventListener('pointerdown', (e) => {
    slepen = true;
    kompas.setPointerCapture(e.pointerId);
    updateKompas(berekenHoek(e.clientX, e.clientY));
});

kompas.addEventListener('pointermove', (e) => {
    if (slepen) updateKompas(berekenHoek(e.clientX, e.clientY));
});

kompas.addEventListener('pointerup', () => {
    slepen = false;
});

function handleOrientation(e) {
    const heading = e.webkitCompassHeading ? e.webkitCompassHeading : (typeof e.alpha === 'number' ? 360 - e.alpha : null);
    if (heading !== null) updateKompas(heading);
}

sensorBtn.addEventListener('click', () => {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(s => {
            if (s === 'granted') window.addEventListener('deviceorientation', handleOrientation);
        });
    } else {
        window.addEventListener('deviceorientationabsolute', handleOrientation);
        window.addEventListener('deviceorientation', handleOrientation);
    }
});

updateKompas(0);
