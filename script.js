import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
    getDatabase,
    ref,
    set
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

import {
    getAuth,
    signInAnonymously
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
    firebaseConfig
} from "./firebase-config.js";

// ==========================================
// FIREBASE VERBINDING
// ==========================================

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

const statusRef = ref(db, "demo/status");

let firebaseVerbonden = false;

signInAnonymously(auth)
    .then(() => {
        firebaseVerbonden = true;

        console.log("Verbonden met Firebase!");

        set(statusRef, {
            active: false,
            updatedAt: Date.now()
        });
    })
    .catch((error) => {
        console.error("Firebase fout:", error);
    });


// ==========================================
// BESTAAND KOMPAS
// ==========================================

const kleurCirkel = document.getElementById("kleurCirkel");
const kompas = document.getElementById("kompas");
const gradenTekst = document.getElementById("gradenTekst");
const richtingTekst = document.getElementById("richtingTekst");
const sensorBtn = document.getElementById("sensorBtn");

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

    const afstandTotNoord = Math.min(afgerond, 360 - afgerond);

    const kleurTint = Math.round(
        130 - (afstandTotNoord / 180) * 130
    );

    const licht = 55 - (afstandTotNoord / 180) * 15;

    const kleur = `hsl(${kleurTint}, 92%, ${licht}%)`;

    kleurCirkel.style.backgroundColor = kleur;

    kleurCirkel.style.boxShadow =
        `0 0 ${30 + (130 - kleurTint) * 0.25}px ${kleur}`;
}

function berekenHoek(x, y) {
    const rect = kompas.getBoundingClientRect();

    const rad = Math.atan2(
        y - (rect.top + rect.height / 2),
        x - (rect.left + rect.width / 2)
    );

    return ((rad * (180 / Math.PI) + 90) + 360) % 360;
}

kompas.addEventListener("pointerdown", (e) => {
    slepen = true;
    kompas.setPointerCapture(e.pointerId);

    updateKompas(berekenHoek(e.clientX, e.clientY));
});

kompas.addEventListener("pointermove", (e) => {
    if (slepen) {
        updateKompas(berekenHoek(e.clientX, e.clientY));
    }
});

kompas.addEventListener("pointerup", () => {
    slepen = false;
});

function handleOrientation(e) {
    const heading = e.webkitCompassHeading ?
        e.webkitCompassHeading :
        (typeof e.alpha === "number" ? 360 - e.alpha : null);

    if (heading !== null) {
        updateKompas(heading);
    }
}


// ==========================================
// ACCELEROMETER + FIREBASE
// ==========================================

const GRENSWAARDE = 5;
const RESET_TIJD = 700;

let bewegingActief = false;
let resetTimer = null;

function verstuurStatus(actief) {
    if (!firebaseVerbonden) return;

    if (bewegingActief === actief) return;

    bewegingActief = actief;

    set(statusRef, {
        active: actief,
        updatedAt: Date.now()
    }).catch((error) => {
        console.error("Versturen mislukt:", error);
    });

    console.log("Beweging:", actief);
}

function handleMotion(e) {
    const acc = e.acceleration;
    const accGravity = e.accelerationIncludingGravity;

    let kracht = 0;

    if (
        acc &&
        acc.x !== null &&
        acc.y !== null &&
        acc.z !== null
    ) {
        // Lineaire acceleratie, zonder zwaartekracht
        kracht = Math.sqrt(
            acc.x ** 2 +
            acc.y ** 2 +
            acc.z ** 2
        );

    } else if (
        accGravity &&
        accGravity.x !== null &&
        accGravity.y !== null &&
        accGravity.z !== null
    ) {
        // Terugvaloptie: afwijking van de zwaartekracht
        const totaal = Math.sqrt(
            accGravity.x ** 2 +
            accGravity.y ** 2 +
            accGravity.z ** 2
        );

        kracht = Math.abs(totaal - 9.81);
    } else {
        return;
    }

    console.log("Acceleratie:", kracht.toFixed(2), "m/s²");

    if (kracht > GRENSWAARDE) {
        verstuurStatus(true);

        clearTimeout(resetTimer);

        resetTimer = setTimeout(() => {
            verstuurStatus(false);
        }, RESET_TIJD);
    }
}


// ==========================================
// SENSORACTIVERING
// ==========================================

sensorBtn.addEventListener("click", async () => {
    try {
        // iPhone kan toestemming vragen voor bewegingssensoren
        if (
            typeof DeviceMotionEvent !== "undefined" &&
            typeof DeviceMotionEvent.requestPermission === "function"
        ) {
            const motionPermission =
                await DeviceMotionEvent.requestPermission();

            if (motionPermission !== "granted") {
                alert("Geen toestemming voor accelerometer.");
                return;
            }
        }

        if (
            typeof DeviceOrientationEvent !== "undefined" &&
            typeof DeviceOrientationEvent.requestPermission === "function"
        ) {
            const orientationPermission =
                await DeviceOrientationEvent.requestPermission();

            if (orientationPermission === "granted") {
                window.addEventListener(
                    "deviceorientation",
                    handleOrientation
                );
            }
        } else {
            window.addEventListener(
                "deviceorientationabsolute",
                handleOrientation
            );

            window.addEventListener(
                "deviceorientation",
                handleOrientation
            );
        }

        window.addEventListener("devicemotion", handleMotion);

        sensorBtn.textContent = "Sensoren actief";

    } catch (error) {
        console.error("Sensorfout:", error);
        alert("Sensoren konden niet worden geactiveerd.");
    }
});


// ==========================================
// START
// ==========================================

updateKompas(0);
