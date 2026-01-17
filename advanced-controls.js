/**
 * MODULO AGGIUNTIVO: DRAG & DROP E SHIFT A CASCATA
 * Caricare questo script DOPO il file script.js principale.
 */
(function() {
    'use strict';

    // Ordine visuale definito nel sistema principale
    const visualOrder = [9,10,11,12,5,6,7,8,1,2,3,4];
    let dragSrcNum = null;

    // --- FUNZIONI DI MANIPOLAZIONE DATI ---

    // Copia i valori (Testo e DB) da una card sorgente a una destinazione
    function copyCardData(fromNum, toNum) {
        const fields = ['input_', 'citta_', 'giornalista_'];
        fields.forEach(prefix => {
            const src = document.getElementById(prefix + fromNum);
            const dst = document.getElementById(prefix + toNum);
            if (src && dst) dst.value = src.value;
        });
    }

    // Pulisce i dati di una card
    function clearCardData(num) {
        const fields = ['input_', 'citta_', 'giornalista_'];
        fields.forEach(prefix => {
            const el = document.getElementById(prefix + num);
            if (el) el.value = '';
        });
    }

    // --- 1. FUNZIONE "INSERISCI SPAZIO" (SHIFT A CASCATA) ---
    // Sposta tutto in avanti di una posizione partendo da 'startNum'
    window.insertShiftSpace = (startNum) => {
        const startIndex = visualOrder.indexOf(startNum);
        if (startIndex === -1) return;

        // Itera al contrario dalla fine della lista fino alla card selezionata
        for (let i = visualOrder.length - 1; i > startIndex; i--) {
            const currentNum = visualOrder[i];
            const prevNum = visualOrder[i - 1];
            
            // Copia il contenuto della precedente nella corrente
            copyCardData(prevNum, currentNum);
            // Aggiorna il LED fisico
            if (window.inviaSingolo) window.inviaSingolo(currentNum);
        }

        // Svuota la card di partenza (dove abbiamo fatto spazio)
        clearCardData(startNum);
        if (window.inviaSingolo) window.inviaSingolo(startNum); // Resetta il LED fisico o invia vuoto

        showToastAdvanced(`Spazio inserito in ESTERNA ${startNum}`);
    };

    // --- 2. FUNZIONI DRAG & DROP (SCAMBIO) ---
    
    function handleDragStart(e) {
        this.style.opacity = '0.4';
        dragSrcNum = parseInt(this.getAttribute('data-num'));
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', this.innerHTML);
    }

    function handleDragOver(e) {
        if (e.preventDefault) e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        this.classList.add('drag-over');
        return false;
    }

    function handleDragLeave(e) {
        this.classList.remove('drag-over');
    }

    function handleDrop(e) {
        if (e.stopPropagation) e.stopPropagation();
        this.classList.remove('drag-over');
        this.style.opacity = '1';

        const targetNum = parseInt(this.getAttribute('data-num'));

        if (dragSrcNum !== null && dragSrcNum !== targetNum) {
            // Eseguiamo lo SCAMBIO (SWAP) dei dati
            // 1. Salviamo dati Target in temp
            const temp = {};
            ['input_', 'citta_', 'giornalista_'].forEach(k => {
                temp[k] = document.getElementById(k + targetNum).value;
            });

            // 2. Copiamo Source -> Target
            copyCardData(dragSrcNum, targetNum);

            // 3. Copiamo Temp -> Source
            ['input_', 'citta_', 'giornalista_'].forEach(k => {
                document.getElementById(k + dragSrcNum).value = temp[k];
            });

            // 4. Inviamo aggiornamento ai LED
            if (window.inviaSingolo) {
                window.inviaSingolo(dragSrcNum);
                window.inviaSingolo(targetNum);
            }
            showToastAdvanced(`Scambiato EST ${dragSrcNum} ↔ EST ${targetNum}`);
        }
        return false;
    }

    function handleDragEnd(e) {
        this.style.opacity = '1';
        document.querySelectorAll('.esp-card').forEach(card => {
            card.classList.remove('drag-over');
        });
    }

    // --- INIZIALIZZAZIONE ---
    // Attende che il DOM sia pronto e che lo script principale abbia generato le card
    setTimeout(() => {
        const cards = document.querySelectorAll('.esp-card');
        
        cards.forEach(card => {
            // Recupera il numero dell'esterna dallo span dentro la label
            const labelSpan = card.querySelector('label span');
            if (!labelSpan) return;
            const num = parseInt(labelSpan.innerText);
            
            // Imposta attributi per Drag & Drop
            card.setAttribute('draggable', 'true');
            card.setAttribute('data-num', num);
            
            // Event Listeners D&D
            card.addEventListener('dragstart', handleDragStart);
            card.addEventListener('dragover', handleDragOver);
            card.addEventListener('dragleave', handleDragLeave);
            card.addEventListener('drop', handleDrop);
            card.addEventListener('dragend', handleDragEnd);

            // Aggiunta Tasto "Insert Space" (+)
            const actionDiv = card.querySelector('.move-controls');
            if (actionDiv) {
                const btn = document.createElement('button');
                btn.className = 'btn-card btn-insert';
                btn.innerHTML = '+';
                btn.title = "Inserisci spazio vuoto (sposta tutto in avanti)";
                btn.onclick = () => window.insertShiftSpace(num);
                // Inserisce il tasto + al centro tra le frecce
                actionDiv.insertBefore(btn, actionDiv.children[1]);
            }
        });

        // Stile CSS dinamico per gli effetti grafici
        const style = document.createElement('style');
        style.innerHTML = `
            .esp-card[draggable="true"] { cursor: grab; transition: transform 0.2s; }
            .esp-card.drag-over { border: 2px dashed #007bff !important; transform: scale(1.02); background: #e9ecef; }
            .btn-insert { background: #17a2b8 !important; color: white !important; font-weight: bold; padding: 2px 8px !important; }
            .btn-insert:hover { background: #138496 !important; }
        `;
        document.head.appendChild(style);

    }, 1000); // Ritardo di 1 sec per assicurarsi che script.js abbia finito di creare la griglia

    function showToastAdvanced(msg) {
        const toast = document.getElementById("toast-notification");
        if(toast) {
            toast.innerText = msg;
            toast.className = "show success";
            setTimeout(() => toast.className = "", 3000);
        }
    }

})();