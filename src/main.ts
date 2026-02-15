interface Point { x: number; y: number; }

interface Port {
    id: string,
    label: string
}

interface Node {
    title: string
    inputs: Port[],
    outputs: Port[]
}

class NodeInstance {
    public element: HTMLElement;
    public position: Point;
    private isDragging: boolean = false;
    private offset: Point = { x: 0, y: 0 };
    private graph : Graph;

    constructor(id: string, title: string, initialPos: Point, parent: HTMLElement, graph : Graph) {
        this.position = initialPos;
        this.graph = graph;
        // Creates the Node as HTML element
        this.element = document.createElement('div');
        this.element.className = 'node';
        this.element.id = id;
        this.element.innerHTML = `
            <div class="node-header">${title}</div>
            <div class="node-content">Nodo ID: ${id}</div>
            <div class="port"></div>
        `;
        
        parent.appendChild(this.element);
        this.initEvents();
        this.render();
    }

    private initEvents() {
        this.element.addEventListener('mousedown', (e: MouseEvent) => {
            this.isDragging = true;

            const scale = this.graph.GetScale();
            const pan = this.graph.GetPan();

            // Mouse coords to world pos, this way node is moved from last mouse input:
            const worldMouseX = (e.clientX - pan.x) / scale;
            const worldMouseY = (e.clientY - pan.y) / scale;
            this.offset.x = worldMouseX - this.position.x;
            this.offset.y = worldMouseY - this.position.y;

            this.element.style.zIndex = "1000";
            e.stopPropagation();
        });

        window.addEventListener('mousemove', (e: MouseEvent) => {
            if (!this.isDragging) return;
            const scale = this.graph.GetScale();
            const pan = this.graph.GetPan();

            // Calculate new mouse position in world
            const worldMouseX = (e.clientX - pan.x) / scale;
            const worldMouseY = (e.clientY - pan.y) / scale;

            this.position.x = worldMouseX - this.offset.x;
            this.position.y = worldMouseY - this.offset.y;
            this.render();
        });

        window.addEventListener('mouseup', () => {
            if (this.isDragging) {
                this.isDragging = false;
                this.element.style.zIndex = "10";
            }
        });
    }

    private render() {
        this.element.style.transform = `translate(${this.position.x}px, ${this.position.y}px)`;
    }
}

// PS : Sceen Pos
// PW : World pos
// PS = (Pw * scale) + pan
class Graph {
    private nodes: NodeInstance[] = [];
    private container: HTMLElement;
    private graphLayer: HTMLElement;

    // Panning state
    private isPanning: boolean = false;
    private pan = { x: 0, y: 0 };
    private startPan = { x: 0, y: 0 };
    private scale = 1;
    private scaleFactor = 0.1;

    constructor(containerId: string) {
        this.container = document.getElementById(containerId) as HTMLElement;
        this.graphLayer = document.getElementById('graph-layer') as HTMLElement;
        this.initPanning();
    }

    public GetScale() {
        return this.scale;
    }

    public GetPan() {
        return this.pan;
    }

    private initPanning() {
        this.container.addEventListener('mousedown', (e) => {
            if (e.target === this.container || e.target === this.graphLayer) {
                this.isPanning = true;
                this.container.style.cursor = 'grabbing';
                
                // Store where was the pan and where is the mouse
                this.startPan.x = e.clientX - this.pan.x;
                this.startPan.y = e.clientY - this.pan.y;
            }
        });
        
        this.container.addEventListener('wheel', (e) => {
            e.preventDefault();
            
            const worldX = (e.clientX - this.pan.x) / this.scale;
            const worldY = (e.clientY - this.pan.y) / this.scale;
            
            // Smooth zoom:
            const zoomIntensity = 0.1;
            const delta = e.deltaY > 0 ? -zoomIntensity : zoomIntensity;
            this.scale *= (1 + delta);
            this.scale = Math.min(Math.max(this.scale, 0.1), 5);
            
            // Modify pan to make it relative to mouse position:
            this.pan.x = e.clientX - (worldX * this.scale);
            this.pan.y = e.clientY - (worldY * this.scale);

            this.applyTransform();
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.isPanning) return;

            // Compute displacement
            this.pan.x = e.clientX - this.startPan.x;
            this.pan.y = e.clientY - this.startPan.y;

            this.applyTransform();
        });

        window.addEventListener('mouseup', () => {
            this.isPanning = false;
            this.container.style.cursor = 'grab';
        });
    }

    private applyTransform() {
        // Move layer contains nodes and background to procuce movement effect on both
        this.graphLayer.style.transform = `translate(${this.pan.x}px, ${this.pan.y}px) scale(${this.scale})`;
        this.container.style.backgroundPosition = `${this.pan.x}px ${this.pan.y}px`;
    }

    public addNode(title: string, x: number, y: number) {
        const id = `node-${this.nodes.length + 1}`;
        const newNode = new NodeInstance(id, title, { x, y }, this.graphLayer, this);
        this.nodes.push(newNode);
    }
}

// Library init
window.addEventListener('DOMContentLoaded', () => {
    const myGraph = new Graph('canvas-container');

    myGraph.addNode("Processor", 100, 100);
    myGraph.addNode("Filter", 100, 200);
    myGraph.addNode("Add", 100, 300);
});