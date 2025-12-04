// Konfigurasi Layer Komparator
const LAYERS = [
    [[0, 1], [2, 3], [4, 5]], 
    [[1, 2], [3, 4]],         
    [[0, 3], [1, 4], [2, 5]], 
    [[1, 2], [3, 4]],         
    [[0, 1], [2, 3], [4, 5]]  
];

class SortingNetwork {
    constructor() {
        this.svg = document.getElementById('network-svg');
        this.tokenLayer = document.getElementById('token-layer');
        this.statusDisplay = document.getElementById('status-display');
        this.logContent = document.getElementById('log-content');
        
        this.inputs = [6, 5, 4, 3, 2, 1];
        this.tokens = [];
        this.isRunning = false;
        
        this.rowHeight = 0;
        this.colWidth = 0;

        this.initLabels();
        this.drawNetwork();
        
        window.addEventListener('resize', () => {
            if(!this.isRunning) this.drawNetwork();
        });
    }

    getDelay() {
        return parseInt(document.getElementById('speed-slider').value);
    }

    initLabels() {
        const inLabels = document.getElementById('input-labels');
        const outLabels = document.getElementById('output-labels');
        inLabels.innerHTML = '';
        outLabels.innerHTML = '';
        for(let i=0; i<6; i++) {
            inLabels.innerHTML += `<div>IN ${i}</div>`;
            outLabels.innerHTML += `<div>OUT ${i}</div>`;
        }
    }

    drawNetwork() {
        this.svg.innerHTML = '';
        const width = this.svg.clientWidth;
        const height = this.svg.clientHeight;
        
        this.rowHeight = height / 6;
        this.colWidth = width / (LAYERS.length + 2); 
        
        for (let i = 0; i < 6; i++) {
            const y = this.getY(i);
            const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
            line.setAttribute("x1", 0); line.setAttribute("y1", y);
            line.setAttribute("x2", width); line.setAttribute("y2", y);
            line.setAttribute("class", "wire");
            this.svg.appendChild(line);
        }

        LAYERS.forEach((layer, lIndex) => {
            const x = this.getX(lIndex);
            layer.forEach(([top, bottom]) => {
                const y1 = this.getY(top);
                const y2 = this.getY(bottom);
                
                const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
                g.setAttribute("id", `comp-${lIndex}-${top}-${bottom}`);
                
                const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
                line.setAttribute("x1", x); line.setAttribute("y1", y1);
                line.setAttribute("x2", x); line.setAttribute("y2", y2);
                line.setAttribute("class", "connector");
                g.appendChild(line);

                [y1, y2].forEach(cy => {
                    const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
                    c.setAttribute("cx", x); c.setAttribute("cy", cy);
                    c.setAttribute("r", 4); c.setAttribute("class", "node");
                    g.appendChild(c);
                });

                this.svg.appendChild(g);
            });
        });
    }

    getY(index) { return (index * this.rowHeight) + (this.rowHeight / 2); }
    getX(layerIndex) { return (layerIndex + 1) * this.colWidth; }

    spawnTokens(values) {
        this.tokenLayer.innerHTML = '';
        this.tokens = [];
        
        values.forEach((val, index) => {
            const el = document.createElement('div');
            el.className = 'token';
            el.textContent = val;
            
            const y = this.getY(index) - 18; 
            el.style.transform = `translate(10px, ${y}px)`; 
            
            this.tokenLayer.appendChild(el);
            this.tokens.push(el);
        });
    }

    log(msg, type = 'pass') {
        const div = document.createElement('div');
        div.className = `log-entry log-${type}`;
        div.innerHTML = `> ${msg}`;
        this.logContent.prepend(div);
    }

    async start(inputArray) {
        if (this.isRunning) return;
        this.isRunning = true;
        
        document.getElementById('final-result').classList.add('hidden');
        document.getElementById('btn-start').disabled = true;
        this.logContent.innerHTML = '';
        this.statusDisplay.innerText = "STATUS: MENGURUTKAN...";

        this.drawNetwork(); 
        this.spawnTokens(inputArray);
        
        let wires = [...this.tokens]; 

        await this.wait(500);

        // --- LOOP LAYER ---
        for (let lIndex = 0; lIndex < LAYERS.length; lIndex++) {
            const layer = LAYERS[lIndex];
            const xPos = this.getX(lIndex) - 18; 
            const delay = this.getDelay();

            wires.forEach((token, idx) => {
                const yPos = this.getY(idx) - 18;
                token.style.transition = `transform ${delay * 0.6}ms ease-in-out`;
                token.style.transform = `translate(${xPos}px, ${yPos}px)`;
            });

            await this.wait(delay * 0.7);

            let swapPromises = [];
            
            for (let [top, bottom] of layer) {
                const compId = `comp-${lIndex}-${top}-${bottom}`;
                const connector = document.getElementById(compId).querySelector('.connector');
                connector.classList.add('active-connector');

                const tokenTop = wires[top];
                const tokenBottom = wires[bottom];
                const valTop = parseInt(tokenTop.textContent);
                const valBottom = parseInt(tokenBottom.textContent);

                tokenTop.classList.add('swapping');
                tokenBottom.classList.add('swapping');

                if (valTop > valBottom) {
                    this.log(`SWAP: ${valTop} ⇄ ${valBottom}`, 'swap');
                    connector.classList.add('swap-connector');

                    const yTopNew = this.getY(bottom) - 18;
                    const yBottomNew = this.getY(top) - 18;

                    tokenTop.style.transform = `translate(${xPos}px, ${yTopNew}px)`;
                    tokenBottom.style.transform = `translate(${xPos}px, ${yBottomNew}px)`;

                    wires[top] = tokenBottom;
                    wires[bottom] = tokenTop;
                } else {
                    this.log(`PASS: ${valTop} < ${valBottom}`, 'pass');
                }

                swapPromises.push(new Promise(resolve => {
                    setTimeout(() => {
                        tokenTop.classList.remove('swapping');
                        tokenBottom.classList.remove('swapping');
                        connector.classList.remove('active-connector');
                        connector.classList.remove('swap-connector');
                        resolve();
                    }, delay);
                }));
            }
            await Promise.all(swapPromises);
        }

        const finalX = this.svg.clientWidth - 50;
        let finalValues = [];

        wires.forEach((token, idx) => {
            const yPos = this.getY(idx) - 18;
            token.style.transform = `translate(${finalX}px, ${yPos}px)`;
            token.classList.add('sorted');
            finalValues.push(token.textContent);
        });

        this.statusDisplay.innerText = "STATUS: SELESAI";
        this.statusDisplay.style.color = "#00ff88";
        
        setTimeout(() => {
            showResultPopup(finalValues.join(', '));
        }, 500);

        document.getElementById('btn-start').disabled = false;
        this.isRunning = false;
    }

    wait(ms) { return new Promise(r => setTimeout(r, ms)); }
}

const visualizer = new SortingNetwork();

function startSimulation() {
    const inputVal = document.getElementById('input-data').value;
    const inputs = inputVal.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
    if (inputs.length !== 6) { alert("Masukkan 6 angka!"); return; }
    visualizer.start(inputs);
}

function resetSimulation() {
    location.reload();
}

function randomizeInput() {
    const r = Array.from({length:6}, () => Math.floor(Math.random()*50)+1);
    document.getElementById('input-data').value = r.join(', ');
}

function showResultPopup(resultText) {
    const popup = document.getElementById('final-result');
    const valDiv = document.getElementById('result-values');
    valDiv.textContent = resultText;
    popup.classList.remove('hidden');
}

function closeResult() {
    document.getElementById('final-result').classList.add('hidden');
}