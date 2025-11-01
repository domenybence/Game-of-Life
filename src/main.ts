import "./style.css";

class Canvas {
    canvasDom: HTMLCanvasElement | any;
    canvasCtx;
    width: number;
    height: number;
    defaultSquareSize: number;
    currentlySelectedSquare = { X: -1, Y: -1 };
    lastSelectedSquare = { X: -2, Y: -2 };
    activeSquares: [number, number][] = [];
    nextStepSquares: [number, number][] = [];
    deadSquares: [number, number][] = [];
    isRunning: boolean;

    constructor() {
        this.canvasDom = document.getElementById("canvas");
        this.canvasCtx = this.canvasDom.getContext("2d");
        this.width = this.canvasDom.getBoundingClientRect().width;
        this.height = this.canvasDom.getBoundingClientRect().height;
        
        this.canvasDom.width = this.width;
        this.canvasDom.height = this.height;
        this.canvasCtx.translate(0.5, 0.5);
        this.defaultSquareSize = 25;
        this.drawGrid();
        this.isRunning = false;
        this.canvasDom.tabIndex = 0;
        this.canvasDom.focus();
        
        this.canvasDom.addEventListener("click", (e: MouseEvent) => this.handleClick(e));
        this.canvasDom.addEventListener("mousemove", (e: MouseEvent) => this.handleMovement(e));
        this.canvasDom.addEventListener("keydown", (e: KeyboardEvent) => this.run(e));
    }

    run(e: KeyboardEvent) {
        if (e.key === " ") {
            this.isRunning = !this.isRunning;
            if (this.isRunning) this.loop();
        }
    }

    loop() {
        if (!this.isRunning) return;
        
        this.step();
        this.drawGrid();
        this.activeSquares.forEach(square => this.drawActiveSquare(square[0], square[1]));

        setTimeout(() => {
            requestAnimationFrame(() => this.loop());
        }, 50);
    }

    drawGrid() {
        this.canvasCtx.fillStyle = "#000000";
        this.canvasCtx.fillRect(0, 0, this.width, this.height);

        this.canvasCtx.lineWidth = 1;
        this.canvasCtx.strokeStyle = "#5a5a5a";
        this.canvasCtx.beginPath();

        for (let x = 0; x < this.width; x += this.defaultSquareSize) {
            this.canvasCtx.moveTo(x, 0);
            this.canvasCtx.lineTo(x, this.height);
        }

        for (let y = 0; y < this.height; y += this.defaultSquareSize) {
            this.canvasCtx.moveTo(0, y);
            this.canvasCtx.lineTo(this.width, y);
        }

        this.canvasCtx.stroke();
    }
    
    drawSquare(squareX: number, squareY: number, fillStyle: string, strokeStyle: string) {
        this.canvasCtx.fillStyle = fillStyle;
        this.canvasCtx.fillRect(squareX * this.defaultSquareSize, squareY * this.defaultSquareSize, this.defaultSquareSize, this.defaultSquareSize);
        this.canvasCtx.strokeStyle = strokeStyle;
        this.canvasCtx.strokeRect(squareX * this.defaultSquareSize, squareY * this.defaultSquareSize, this.defaultSquareSize, this.defaultSquareSize);
    }
    
    handleMovement(e: MouseEvent) {
        this.getCurrentlySelectedSquareCoordinates(e.clientX, e.clientY);

        if (this.currentlySelectedSquare.X != this.lastSelectedSquare.X || this.currentlySelectedSquare.Y != this.lastSelectedSquare.Y) {
            this.drawSelectedSquare();
            this.clearLastSelectedSquare();
            this.lastSelectedSquare.X = this.currentlySelectedSquare.X;
            this.lastSelectedSquare.Y = this.currentlySelectedSquare.Y;
        }
    }

    getCurrentlySelectedSquareCoordinates(mouseX: number, mouseY: number) {
        this.currentlySelectedSquare.X = Math.floor(mouseX / this.defaultSquareSize);
        this.currentlySelectedSquare.Y = Math.floor(mouseY / this.defaultSquareSize);
    }

    handleClick(e: MouseEvent) {
        let item = this.findItem(this.currentlySelectedSquare.X, this.currentlySelectedSquare.Y);
        
        if (item) {
            let index = this.activeSquares.findIndex(([activeX, activeY]) => activeX == this.currentlySelectedSquare.X && activeY == this.currentlySelectedSquare.Y);
            this.activeSquares.splice(index, 1);
        } else {
            this.activeSquares.push([this.currentlySelectedSquare.X, this.currentlySelectedSquare.Y]);
        }

        this.activeSquares.forEach(square => this.drawActiveSquare(square[0], square[1]));
    }

    drawSelectedSquare() {
        let item = this.findItem(this.currentlySelectedSquare.X, this.currentlySelectedSquare.Y);
        if (!item) this.drawSquare(this.currentlySelectedSquare.X, this.currentlySelectedSquare.Y, "#444444", "#5a5a5a");
    }

    clearLastSelectedSquare() {
        let isActive = this.findItem(this.lastSelectedSquare.X, this.lastSelectedSquare.Y);
        if (!isActive) this.clearSquare(this.lastSelectedSquare.X, this.lastSelectedSquare.Y);
    }

    findItem(x: number, y: number) {
        return this.activeSquares.find(([ax, ay]) => ax == x && ay == y);
    }

    clearSquare(x: number, y: number) {
        this.drawSquare(x, y, "#000000", "#5a5a5a");
    }

    drawActiveSquare(x: number, y: number) {
        this.drawSquare(x, y, "#ffffff", "#5a5a5a");
    }

    step() {
        this.deadSquares = [];
        this.nextStepSquares = [];

        const relevants: [number, number][] = [];

        for (let i = 0; i < this.activeSquares.length; i++) {
            const [x, y] = this.activeSquares[i];
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    const cx = x + dx;
                    const cy = y + dy;
                    if (!relevants.some(([rx, ry]) => rx === cx && ry === cy)) {
                        relevants.push([cx, cy]);
                    }
                }
            }
        }

        for (let i = 0; i < relevants.length; i++) {
            const [cx, cy] = relevants[i];
            let neighbours = 0;

            for (let j = 0; j < this.activeSquares.length; j++) {
                const [ax, ay] = this.activeSquares[j];
                if (Math.abs(ax - cx) <= 1 && Math.abs(ay - cy) <= 1 && !(ax === cx && ay === cy)) {
                    neighbours++;
                }
            }

            const isAlive = this.findItem(cx, cy);

            if ((isAlive && (neighbours === 2 || neighbours === 3)) || (!isAlive && neighbours === 3)) {
                this.nextStepSquares.push([cx, cy]);
            }
        }

        this.activeSquares = this.nextStepSquares;
    }
}

const canvas = new Canvas();
