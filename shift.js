/**
 * MODULO 4: SHIFT MANAGER (INSERISCI SPAZIO)
 * Sposta i contenuti in avanti (1->2, 4->5, 8->9, ecc.)
 * Layout dei tasti in linea.
 */
(function() {
    'use strict';

    // Ordine logico per lo spostamento (da 1 a 12)
    const logicalOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

    function copyCardValues(fromNum, toNum) {
        const fields = ['input_', 'citta_', 'giornalista_'];
        fields.forEach(prefix => {
            const src = document.getElementById(prefix + fromNum);
            const dst = document.getElementById(prefix + toNum);
            if (src && dst) dst.value = src.value;
        });
    }

    function clearCard(num) {
        const fields = [`input_${num}`, `citta_${num}`, `giornalista_${num}`];
        fields.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
    }

    window.performShift = (startNum) => {
        const startIndex = logicalOrder.indexOf(startNum);
        if (startIndex === -1) return;

        // Spostamento a cascata dall'ultimo verso il punto di inizio
        for (let i = logicalOrder.length - 1; i > startIndex; i--) {
            const currentNum = logicalOrder[i];
            const prevNum = logicalOrder[i - 1];

            copyCardValues(prevNum, currentNum);
            
            // Aggiorna il LED fisico se la funzione esiste
            if (window.inviaSingolo) window.inviaSingolo(currentNum);
        }

        // Svuota la card dove è stato premuto il tasto
        clearCard(startNum);
        if (window.inviaSingolo) window.inviaSingolo(startNum);

        showToastShift(`Spazio creato in ESTERNA ${startNum}`);
    };

    // Iniezione del tasto nel layout
    setTimeout(() => {
        const cards = document.querySelectorAll('.esp-card');
        
        cards.forEach(card => {
            const labelSpan = card.querySelector('label span');
            if (!labelSpan) return;
            const num = parseInt(labelSpan.innerText);

            const actionDiv = card.querySelector('.card-actions');
            if (actionDiv) {
                // Modifichiamo il CSS del contenitore per metterli in linea
                actionDiv.style.display = "flex";
                actionDiv.style.gap = "5px";
                actionDiv.style.justifyContent = "space-between";

                const btnShift = document.createElement('button');
                btnShift.innerText = "SHIFT";
                btnShift.className = "btn-card";
                btnShift.style.backgroundColor = "#ff9800";
                btnShift.style.flex = "1"; // Distribuisce lo spazio equamente
                btnShift.onclick = () => window.performShift(num);

                // Inseriamo il tasto SHIFT come primo della lista
                actionDiv.insertBefore(btnShift, actionDiv.thirdChild);
                
                // Uniformiamo gli altri tasti
                Array.from(actionDiv.children).forEach(btn => {
                    btn.style.flex = "1";
                    btn.style.padding = "5px 2px";
                    btn.style.fontSize = "11px";
                });
            }
        });
    }, 1000);

    function showToastShift(msg) {
        const toast = document.getElementById("toast-notification");
        if(toast) {
            toast.className = "show success";
            toast.innerText = msg;
            setTimeout(() => toast.className = "", 3000);
        }
    }
})();