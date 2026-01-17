/**
 * MODULO 3: GESTIONE TRIM PIXEL PERFECT
 * Gestisce il calcolo preciso dei pixel per matrice 96x8.
 * Regole: 
 * - Maiuscole: 5px (tranne I = 1px)
 * - Minuscole: 4px (tranne t = 3px, i, l = 1px)
 * - Spazio tra lettere: 1px
 */
(function() {
    'use strict';

    // Configurazione duplicata per poter gestire l'invio autonomamente
    const esp_config_ref = [
        { ip: "192.168.4.9", num: 9, defaultText: "ESTERNA 9 HD" }, 
        { ip: "192.168.4.10", num: 10, defaultText: "ESTERNA 10 HD" }, 
        { ip: "192.168.4.11", num: 11, defaultText: "ESTERNA 11 HD" }, 
        { ip: "192.168.4.12", num: 12, defaultText: "ESTERNA 12 HD" },
        { ip: "192.168.4.5", num: 5, defaultText: "ESTERNA 5 HD" }, 
        { ip: "192.168.4.6", num: 6, defaultText: "ESTERNA 6 HD" }, 
        { ip: "192.168.4.7", num: 7, defaultText: "ESTERNA 7 HD" }, 
        { ip: "192.168.4.8", num: 8, defaultText: "ESTERNA 8 HD" },
        { ip: "192.168.4.1", num: 1, defaultText: "ESTERNA 1 HD" }, 
        { ip: "192.168.4.2", num: 2, defaultText: "ESTERNA 2 HD" }, 
        { ip: "192.168.4.3", num: 3, defaultText: "ESTERNA 3 HD" }, 
        { ip: "192.168.4.4", num: 4, defaultText: "ESTERNA 4 HD" }
    ];

    // --- 1. MOTORE DI CALCOLO PIXEL ---
    
    function getCharWidth(char) {
        // MAIUSCOLE
        if (char === char.toUpperCase() && char !== char.toLowerCase()) {
            if (char === 'I') return 1;
            return 5;
        }
        
        // minuscole
        if (char === char.toLowerCase() && char !== char.toUpperCase()) {
            if (char === 'i' || char === 'l') return 1;
            if (char === 't') return 3;
            return 4;
        }

        // Simboli numerici o altro
        if (char === ' ') return 2; // Spazio vuoto
        if (!isNaN(char)) return 4; // Numeri
        
        return 4; // Default medio
    }

    function calculateStringWidth(text) {
        if (!text) return 0;
        let width = 0;
        const chars = text.split('');
        
        chars.forEach((c, index) => {
            width += getCharWidth(c);
            // Aggiungi 1px di spazio tra le lettere (tranne dopo l'ultima)
            if (index < chars.length - 1) {
                width += 1;
            }
        });
        return width;
    }


// --- 2. LOGICA DI TRIMMING AVANZATA (CORRETTA) ---

    function smartTrimMessage(citta, giornalista) {
        const MAX_PIXELS = 96;
        const SEPARATOR = " - ";
        
        // Pulizia e normalizzazione
        const cFinal = citta ? citta.trim().toUpperCase() : "";
        const gFinal = giornalista;

        // CASO 1: Manca uno dei due o entrambi
        if (!cFinal || !gFinal) {
            let soloTesto = cFinal || gFinal; // Prende quello che c'è
            // Trim se il singolo campo è comunque troppo lungo per i 96px
            while (soloTesto.length > 0 && calculateStringWidth(soloTesto) > MAX_PIXELS) {
                soloTesto = soloTesto.substring(0, soloTesto.length - 1);
            }
            return soloTesto;
        }

        // CASO 2: Sono presenti entrambi -> Applichiamo la logica del separatore
        const sepWidth = calculateStringWidth(SEPARATOR);
        const giornWidth = calculateStringWidth(gFinal);

        // Se il giornalista da solo è già troppo lungo, diamo priorità a lui e tagliamo
        if ((giornWidth + sepWidth) >= MAX_PIXELS) {
            let gResiduo = gFinal;
            while (gResiduo.length > 0 && calculateStringWidth(gResiduo) > MAX_PIXELS) {
                gResiduo = gResiduo.substring(0, gResiduo.length - 1);
            }
            return gResiduo;
        }

        // Calcoliamo quanto spazio resta per la città
        let spazioPerCitta = MAX_PIXELS - sepWidth - giornWidth;
        let cTagliata = cFinal;

        while (cTagliata.length > 0 && calculateStringWidth(cTagliata) > spazioPerCitta) {
            cTagliata = cTagliata.substring(0, cTagliata.length - 1);
        }

        // Se dopo il taglio la città è sparita, manda solo il giornalista senza trattino
        if (cTagliata.length === 0) return gFinal;
        
        return `${cTagliata}${SEPARATOR}${gFinal}`;
    }


    // --- 3. OVERRIDE DEL SISTEMA DI INVIO ---
    // Sovrascriviamo la funzione inviaSingolo originale per usare questo nuovo calcolo
    
    const originalInviaSingolo = window.inviaSingolo; // Salviamo riferimento se servisse (opzionale)

    window.inviaSingolo = (num) => {
        // Recuperiamo i dati dal DOM
        const inputTxt = document.getElementById(`input_${num}`);
        const inputCitta = document.getElementById(`citta_${num}`);
        const inputGiorn = document.getElementById(`giornalista_${num}`);
        
        // Verifica modalità Database (copiata logicamente per mantenere il salvataggio)
        const dbMode = document.getElementById('modeDatabase').classList.contains('active');

        // Logica salvataggio DB "Monkey Patch" (Simuliamo il salvataggio se siamo in mode DB)
        if (dbMode && inputCitta && inputGiorn) {
            const cVal = inputCitta.value.trim().toUpperCase();
            const gVal = inputGiorn.value.trim();
            if (cVal) updateLocalStorage('extra_citta', cVal);
            if (gVal) updateLocalStorage('extra_giornalisti', gVal);
        }

        // Generazione Messaggio con NUOVO CALCOLO
        let finalMsg = "";
        const conf = esp_config_ref.find(e => e.num === num);
        
        // Logica Speciale Esterna 1 (Orari) - Manteniamo la logica oraria se presente
        if (num === 1) {
            const now = new Date();
            const mins = now.getHours() * 60 + now.getMinutes();
            const day = now.getDay();
            if (day >= 1 && day <= 5) {
                if (mins >= 360 && mins <= 450) finalMsg = "NAPOLI";
                else if (mins >= 890 && mins <= 910) finalMsg = "BORSA";
            }
        }

        if (finalMsg === "") {
            if (!dbMode) {
                // Modalità Testo Libero
                const val = inputTxt.value.trim();
                if (!val) finalMsg = conf.defaultText;
                else if (val.includes(" - ")) {
                    const p = val.split(" - ");
                    finalMsg = smartTrimMessage(p[0], p[1]);
                } else {
                    finalMsg = val.toUpperCase();
                }
            } else {
                // Modalità Database
                const c = inputCitta.value.trim();
                const g = inputGiorn.value.trim();
                if (c || g) {
                    finalMsg = smartTrimMessage(c, g);
                } else {
                    finalMsg = conf.defaultText;
                }
            }
        }

        // Invio al LED
        const command_prefix = "/&MSG=";
        const command_suffix = "/&nocache=1";
        
        fetch(`http://${conf.ip}${command_prefix}${encodeURIComponent(finalMsg)}${command_suffix}`, {mode:'no-cors'})
            .then(() => showToastPixel(`Inviato (Smart Trim) a ESTERNA ${num}`))
            .catch(() => showToastPixel(`Errore ESTERNA ${num}`, 'error'));
    };

    // Helper per salvare nel local storage senza rompere il file originale
    function updateLocalStorage(key, value) {
        let list = JSON.parse(localStorage.getItem(key)) || [];
        if (!list.includes(value)) {
            list.push(value);
            localStorage.setItem(key, JSON.stringify(list));
            // Nota: Le datalist non si aggiorneranno visualmente finché non ricarichi o cambi tab,
            // ma il dato è salvato.
        }
    }

    function showToastPixel(msg, type = 'success') {
        const toast = document.getElementById("toast-notification");
        if(toast) {
            toast.className = "show " + type;
            toast.innerText = msg;
            setTimeout(() => toast.className = "", 3000);
        }
    }

})();