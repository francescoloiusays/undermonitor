/**
 * SISTEMA DI CONTROLLO ESP - VERSIONE DEFINITIVA
 * (LOOP TAB, SINCRONIZZAZIONE LAVAGNA E AUTO-SPLIT)
 */
(function() {
    'use strict';

    // --- CONFIGURAZIONE E STATO ---
    let lista_citta = []; 
    let lista_giornalisti = [];
    let currentMode = 'database';
    const esp_config = [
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

    const command_prefix = "/&MSG=";
    const command_suffix = "/&nocache=1"; 

    const SCHEDULE = [
        { days: [1,2,3,4,5,6,7], start: "06:00", end: "07:25", statusText: "BUONGIORNO ITALIA" },
        { days: [1,2,3,4,5,6,7], start: "07:26", end: "08:00", statusText: "BUONGIORNO REGIONE" }, 
        { days: [1,2,3,4,5,6], start: "11:00", end: "11:59", statusText: "CONTROLLA IL METEO" },
        { days: [1,2,3,4,5,6], start: "12:00", end: "12:30", statusText: "TG3" },
        { days: [1,2,3,4,5], start: "14:00", end: "14:20", statusText: "TGR" },
        { days: [1,2,3,4,5,6], start: "18:00", end: "18:59", statusText: "CONTROLLA IL METEO" },
        { days: [1,2,3,4,5], start: "19:00", end: "19:30", statusText: "TGR" }
    ];


    // --- FUNZIONE AGGIUNTA: AUTO-SPLIT TRATTINO ---
    window.handleAutoSplit = (num) => {
        const inputTxt = document.getElementById(`input_${num}`);
        const inputCitta = document.getElementById(`citta_${num}`);
        const inputGiorn = document.getElementById(`giornalista_${num}`);
        
        if (inputTxt && inputTxt.value.includes('-')) {
            const parti = inputTxt.value.split('-');
            const c = parti[0].trim().toUpperCase();
            const g = parti[1].trim();
            if (inputCitta) inputCitta.value = c;
            if (inputGiorn) inputGiorn.value = g;
        }
    };

    // --- FUNZIONI GLOBALI (WINDOW) ---

    window.setMode = (mode) => {
        const oldMode = currentMode;
        currentMode = mode;

        esp_config.forEach(esp => {
            const inputTxt = document.getElementById(`input_${esp.num}`);
            const inputCitta = document.getElementById(`citta_${esp.num}`);
            const inputGiorn = document.getElementById(`giornalista_${esp.num}`);

            if (inputTxt && inputCitta && inputGiorn) {
                if (oldMode === 'text' && mode === 'database') {
                    const val = inputTxt.value.trim();
                    if (val.includes(" - ")) {
                        const parti = val.split(" - ");
                        inputCitta.value = parti[0].toUpperCase();
                        inputGiorn.value = parti[1];
                    } else {
                        inputCitta.value = val.toUpperCase();
                        inputGiorn.value = "";
                    }
                } else if (oldMode === 'database' && mode === 'text') {
                    const c = inputCitta.value.trim().toUpperCase();
                    const g = inputGiorn.value.trim();
                    if (c && g) inputTxt.value = `${c} - ${g}`;
                    else inputTxt.value = c || g || "";
                }
            }
        });

        document.getElementById('modeText').className = mode === 'text' ? 'active' : '';
        document.getElementById('modeDatabase').className = mode === 'database' ? 'active' : '';
        document.getElementById('modeManagement').className = mode === 'management' ? 'active' : '';

        const grid = document.getElementById('espControlGrid');
        const dbView = document.getElementById('database-view');

        if (mode === 'management') {
            grid.style.display = 'none';
            dbView.style.display = 'flex';
            window.renderDatabaseView();
        } else {
            grid.style.display = 'grid';
            dbView.style.display = 'none';
            document.querySelectorAll('.mode-text-el').forEach(el => el.style.display = mode === 'text' ? 'block' : 'none');
            document.querySelectorAll('.mode-db-el').forEach(el => el.style.display = mode === 'database' ? 'flex' : 'none');
        }
    };

    window.handleKeyPress = (event, num) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            window.inviaSingolo(num);
        }
    };

    window.inviaSingolo = (num) => {
        const cField = document.getElementById(`citta_${num}`);
        const gField = document.getElementById(`giornalista_${num}`);
        

        const c = cField ? cField.value : "";
        const g = gField ? gField.value : "";

        if (currentMode === 'database') {
            verificaEaggiungiAlDatabase(c, g);
        }
        
        const msg = getMessage(num);
        const esp = esp_config.find(e => e.num === num);
    };

    window.resetSingolo = (num) => {
        const esp = esp_config.find(e => e.num === num);
        document.getElementById(`input_${num}`).value = '';
        if(document.getElementById(`citta_${num}`)) {
            document.getElementById(`citta_${num}`).value = '';
            document.getElementById(`giornalista_${num}`).value = '';
        }
    };

    window.inviaPersonalizzatoTutto = () => {
        esp_config.forEach(c => window.inviaSingolo(c.num));
    };

    window.resetTutto = () => {
        if(confirm("Vuoi resettare tutte le postazioni?")) {
            esp_config.forEach(c => window.resetSingolo(c.num));
        }
    };

    window.renderDatabaseView = () => {
        const renderList = (id, list, type) => {
            const ul = document.getElementById(id);
            if(!ul) return;
            ul.innerHTML = list.map((item, index) => `
                <li class="db-item" id="item-${type}-${index}">
                    <span class="db-item-text">${item}</span>
                    <div class="db-item-actions">
                        <button class="action-btn" onclick="window.abilitaModificaInLinea('${type}', ${index})">✏️</button>
                        <button class="action-btn" onclick="window.richiediEliminazione('${type}', ${index})" style="color:#dc3545;">🗑️</button>
                    </div>
                </li>
            `).join('');
        };
        renderList('list-view-citta', lista_citta, 'citta');
        renderList('list-view-giornalisti', lista_giornalisti, 'giornalista');
    };

    window.abilitaModificaInLinea = (type, index) => {
        const arrayTarget = type === 'citta' ? lista_citta : lista_giornalisti;
        const currentVal = arrayTarget[index];
        const li = document.getElementById(`item-${type}-${index}`);
        const inputAttr = type === 'citta' ? 'oninput="this.value = this.value.toUpperCase()"' : 'oninput="window.formatJournalistInput(this)"';
        li.innerHTML = `
            <div class="inline-edit-container" style="display:flex; gap:5px; width:100%;">
                <input type="text" class="inline-input" id="edit-input-${type}-${index}" value="${currentVal}" ${inputAttr} style="flex:1;">
                <button class="btn-card" style="width:35px; background:#28a745; color:white;" onclick="window.salvaModifica('${type}', ${index})">✓</button>
                <button class="btn-card" style="width:35px; background:#6c757d; color:white;" onclick="window.renderDatabaseView()">✕</button>
            </div>`;
        const input = document.getElementById(`edit-input-${type}-${index}`);
        input.focus(); input.select();
        input.addEventListener('keydown', (e) => {
            if(e.key === 'Enter') window.salvaModifica(type, index);
            if(e.key === 'Escape') window.renderDatabaseView();
        });
    };

    window.salvaModifica = (type, index) => {
        const arrayTarget = type === 'citta' ? lista_citta : lista_giornalisti;
        const oldVal = arrayTarget[index];
        const newVal = document.getElementById(`edit-input-${type}-${index}`).value.trim();
        if (newVal) {
            arrayTarget[index] = newVal;
            if(type === 'citta') arrayTarget.sort();
            const storageKey = type === 'citta' ? 'extra_citta' : 'extra_giornalisti';
            let extras = JSON.parse(localStorage.getItem(storageKey)) || [];
            extras = extras.filter(e => e !== oldVal);
            extras.push(newVal);
            localStorage.setItem(storageKey, JSON.stringify(extras));
            updateDatalists();
            window.renderDatabaseView();
            showToast("Modifica salvata!");
        } else {
            window.renderDatabaseView();
        }
    };

    window.richiediEliminazione = (type, index) => {
        if(confirm("Eliminare definitivamente?")) {
            let target = type === 'citta' ? lista_citta : lista_giornalisti;
            const item = target.splice(index, 1)[0];
            const key = type === 'citta' ? 'extra_citta' : 'extra_giornalisti';
            let extras = JSON.parse(localStorage.getItem(key)) || [];
            localStorage.setItem(key, JSON.stringify(extras.filter(e => e !== item)));
            updateDatalists();
            window.renderDatabaseView();
        }
    };

    window.aggiungiDaGestione = () => {
        const cIn = document.getElementById('manage_citta');
        const gIn = document.getElementById('manage_giornalista');
        if(cIn.value) verificaEaggiungiAlDatabase(cIn.value, null);
        if(gIn.value) verificaEaggiungiAlDatabase(null, gIn.value);
        cIn.value = ''; gIn.value = '';
        window.renderDatabaseView();
        showToast("Aggiunto!");
    };

    // --- LOGICA INTERNA ---

    function getMessage(num) {
        const conf = esp_config.find(e => e.num === num);
        if(currentMode === 'text') {
            const val = document.getElementById(`input_${num}`).value.trim();
            return val === "" ? conf.defaultText : val;
        } else {
            const c = document.getElementById(`citta_${num}`).value.trim().toUpperCase();
            const g = document.getElementById(`giornalista_${num}`).value.trim();
            if(c && g) return `${c} - ${g}`;
            return c || g || conf.defaultText;
        }
    }

    function verificaEaggiungiAlDatabase(citta, giornalista) {
        let storageKey, val, list;
        if (citta) { val = citta.toUpperCase().trim(); list = lista_citta; storageKey = 'extra_citta'; }
        else if (giornalista) { val = giornalista.trim(); list = lista_giornalisti; storageKey = 'extra_giornalisti'; }
        if (val && !list.includes(val)) {
            list.push(val); list.sort();
            let ex = JSON.parse(localStorage.getItem(storageKey)) || [];
            ex.push(val); localStorage.setItem(storageKey, JSON.stringify(ex));
            updateDatalists();
        }
    }

    function updateDatalists() {
        const createDL = (id, list) => {
            let dl = document.getElementById(id) || document.createElement('datalist');
            dl.id = id; document.body.appendChild(dl);
            dl.innerHTML = list.map(i => `<option value="${i}">`).join('');
        };
        createDL('cittaList', lista_citta);
        createDL('giornalistaList', lista_giornalisti);
    }

    function updateStatusBar() {
        const now = new Date();
        const currentTime = now.getHours() * 60 + now.getMinutes();
        const day = now.getDay();
        let statusText = "UNDERMONITOR TV4";
        for (const rule of SCHEDULE) {
            const [hS, mS] = rule.start.split(':').map(Number);
            const [hE, mE] = rule.end.split(':').map(Number);
            if (day >= 1 && day <= 6 && currentTime >= (hS*60+mS) && currentTime <= (hE*60+mE)) {
                statusText = `UNDERMONITOR TV4 - ${rule.statusText}`;
                break;
            }
        }
        document.getElementById('status').innerText = statusText;
    }

    window.formatJournalistInput = (el) => {
        let words = el.value.split(' ');
        el.value = words.map(w => w ? w[0].toUpperCase() + w.substring(1).toLowerCase() : '').join(' ');
    };

    function showToast(msg, type = 'success') {
        const toast = document.getElementById("toast-notification");
        if(!toast) return;
        toast.className = "show " + type;
        toast.innerText = msg;
        setTimeout(() => toast.className = "", 3000);
    }

    // --- INIZIALIZZAZIONE ---
    document.addEventListener('DOMContentLoaded', () => {
        const baseCitta = ["ROMA", "MILANO", "NAPOLI", "TORINO", "BOLOGNA"];
        const localCitta = JSON.parse(localStorage.getItem('extra_citta')) || [];
        lista_citta = [...new Set([...baseCitta, ...localCitta])].sort();
        const localGiorn = JSON.parse(localStorage.getItem('extra_giornalisti')) || [];
        lista_giornalisti = [...new Set([...localGiorn])].sort();

        const grid = document.getElementById('espControlGrid');
        const visualOrder = [9,10,11,12,5,6,7,8,1,2,3,4];
        grid.innerHTML = visualOrder.map(n => {
            const c = esp_config.find(e => e.num === n);
            return `
            <div class="esp-card">
                <label>ESTERNA <span>${c.num}</span></label>
                <input type="text" id="input_${c.num}" class="mode-text-el" placeholder="${c.defaultText}" 
                       oninput="window.handleAutoSplit(${c.num})" 
                       onkeydown="window.handleKeyPress(event, ${c.num})">
                <div class="db-inputs mode-db-el" style="display:none">
                    <input type="text" list="cittaList" id="citta_${c.num}" placeholder="CITTÀ" onkeydown="window.handleKeyPress(event, ${c.num})">
                    <input type="text" list="giornalistaList" id="giornalista_${c.num}" placeholder="GIORNALISTA" onkeydown="window.handleKeyPress(event, ${c.num})">
                </div>
                <div class="card-actions">
                    <button class="btn-card btn-card-send" onclick="window.inviaSingolo(${c.num})">INVIA</button>
                    <button class="btn-card btn-card-reset" onclick="window.resetSingolo(${c.num})">RESET</button>
                </div>
            </div>`;
        }).join('');

        // --- GESTIONE LOOP TAB GLOBALE ---
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Tab') {
                const visibleInputs = Array.from(grid.querySelectorAll('input[type="text"]'))
                    .filter(el => el.offsetParent !== null);
                if (visibleInputs.length === 0) return;
                const firstInput = visibleInputs[0];
                const lastInput = visibleInputs[visibleInputs.length - 1];
                if (e.shiftKey && document.activeElement === firstInput) {
                    lastInput.focus(); e.preventDefault();
                } 
                else if (!e.shiftKey && document.activeElement === lastInput) {
                    firstInput.focus(); e.preventDefault();
                }
            }
        });

        updateDatalists();
        window.setMode('database');
        setInterval(updateStatusBar, 10000);
        updateStatusBar();
    });
// ====== SALVA DATI NEL LOCALSTORAGE ======
window.salvaPerDashboard = () => {
    const stations = [];
    
    esp_config.forEach(esp => {
        const citta = document.getElementById(`citta_${esp.num}`)?.value?.trim() || '';
        const giornalista = document.getElementById(`giornalista_${esp.num}`)?.value?.trim() || '';
        
        if (citta || giornalista) {
            stations.push({
                num: esp.num,
                citta: citta,
                giornalista: giornalista
            });
        }
    });
    
    localStorage.setItem('dashboardStations', JSON.stringify(stations));
};

// Salva i dati ogni volta che scrivi nei campi
document.addEventListener('change', window.salvaPerDashboard);
document.addEventListener('input', window.salvaPerDashboard);

})();