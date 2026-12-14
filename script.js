
    const kompas = document.getElementById('kompas');
const gradenTekst = document.getElementById('gradenTekst');
const richtingTekst = document.getElementById('richtingTekst');
const sensorBtn = document.getElementById('sensorBtn');
const statusTekst = document.getElementById('status');

let huidigeGraden = 0;
let isAanHetSlepen = false;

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
    huidigeGraden = ((Math.round(graden) % 360) + 360) % 360;

    // Draai de kompasroos tegenovergesteld aan de kijkrichting (zoals een echt kompas)
    kompas.style.transform = `rotate(${-huidigeGraden}deg)`;

    gradenTekst.textContent = `${huidigeGraden}°`;
    richtingTekst.textContent = bepaalRichting(huidigeGraden);

    // Licht en kleur koppelen aan graden
    const afstandTotNoord = Math.min(huidigeGraden, 360 - huidigeGraden);
    const helderheid = 58 - (afstandTotNoord / 180) * 34; // Feller licht bij Noord (0°)

    document.body.style.backgroundColor = `hsl(${huidigeGraden}, 82%, ${helderheid}%)`;
    kompas.style.boxShadow = `0 0 ${25 + (58 - helderheid)}px hsl(${huidigeGraden}, 100%, 75%)`;
}

// Draaien met muis of vinger direct op het kompas
function berekenHoek(clientX, clientY) {
    const rect = kompas.getBoundingClientRect();
    const middenX = rect.left + rect.width / 2;
    const middenY = rect.top + rect.height / 2;
    const rad = Math.atan2(clientY - middenY, clientX - middenX);
    let deg = rad * (180 / Math.PI) + 90;
    return (deg + 360) % 360;
}

kompas.addEventListener('pointerdown', (e) => {
    isAanHetSlepen = true;
    kompas.setPointerCapture(e.pointerId);
    updateKompas(berekenHoek(e.clientX, e.clientY));
});

kompas.addEventListener('pointermove', (e) => {
    if (!isAanHetSlepen) return;
    updateKompas(berekenHoek(e.clientX, e.clientY));
});

kompas.addEventListener('pointerup', () => {
    isAanHetSlepen = false;
});

// Telefoonsensor activeren (werkt via HTTPS)
function handleOrientation(event) {
    let heading = typeof event.webkitCompassHeading === 'number'
        ? event.webkitCompassHeading
        : (typeof event.alpha === 'number' ? 360 - event.alpha : null);
    if (heading !== null) {
        statusTekst.textContent = "Live kompassensor actief";
        updateKompas(heading);
    }
}

sensorBtn.addEventListener('click', () => {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission ===
        'function') {
        DeviceOrientationEvent.requestPermission().then(state => {
            if (state === 'granted') window.addEventListener('deviceorientation', handleOrientation);
        });
    } else {
        window.addEventListener('deviceorientationabsolute', handleOrientation);
        window.addEventListener('deviceorientation', handleOrientation);
        statusTekst.textContent = "Draai je telefoon (vereist HTTPS)";
    }
});

updateKompas(0);
