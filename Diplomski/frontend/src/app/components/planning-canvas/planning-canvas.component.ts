import { Component, ElementRef, ViewChild, AfterViewInit, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

interface Block {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  header: string;
  text: string;
  color: string;
  isSelected: boolean;
  shape: 'rectangle' | 'circle';
  isResizing: boolean;
  resizeHandle: string | null;
}

interface Connection {
  id: string;
  fromBlockId: string;
  fromDotId: string;
  toBlockId: string;
  toDotId: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  fromSide: string;
  toSide: string;
  isSelected: boolean;
}

interface ConnectionDot {
  id: string;
  x: number;
  y: number;
  side: string;
  blockId: string;
}

@Component({
  selector: 'app-planning-canvas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planning-canvas.component.html',
  styleUrls: ['./planning-canvas.component.css']
})
export class PlanningCanvasComponent implements OnInit, AfterViewInit {
  @ViewChild('canvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('canvasContainer', { static: false }) containerRef!: ElementRef<HTMLDivElement>;

  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  blocks: Block[] = [];
  connections: Connection[] = [];
  selectedBlock: Block | null = null;
  isDragging = false;
  private dragOffset = { x: 0, y: 0 };
  isConnecting = false;
  private connectionStart: Block | null = null;
  private connectionStartDot: ConnectionDot | null = null;
  mousePos = { x: 0, y: 0 };
  private canvasOffset = { x: 0, y: 0 };
  scale = 1;
  showContextMenu = false;
  contextMenuPos = { x: 0, y: 0 };
  connectionDots: ConnectionDot[] = [];
  
  // Multi-selection properties
  isMultiSelecting = false;
  selectionStart = { x: 0, y: 0 };
  selectionEnd = { x: 0, y: 0 };
  selectedConnections: string[] = [];
  isDraggingConnection = false;
  draggingConnectionId: string | null = null;

  // UI State
  showBlockForm = false;
  editingBlock: Block | null = null;
  newBlock = {
    header: '',
    text: '',
    color: '#3B82F6',
    shape: 'rectangle' as 'rectangle' | 'circle'
  };

  // Inline editing properties
  isInlineEditing = false;
  inlineEditingBlock: Block | null = null;
  inlineEditingField: 'header' | 'text' | null = null;
  inlineEditingText = '';
  inlineEditingCursorPosition = 0;

  constructor(private authService: AuthService) {}
  
  // Text selection properties
  isTextSelecting = false;
  textSelectionStart = 0;
  textSelectionEnd = 0;
  hasTextSelection = false;

  // Drag-to-connect properties
  dragConnectionStart: ConnectionDot | null = null;
  dragConnectionEnd: { x: number; y: number } | null = null;

  // Smart line drawing properties
  isSmartLineDrawing = false;
  smartLinePoints: { x: number; y: number }[] = [];
  smartLineCurrentPoint: { x: number; y: number } | null = null;

  // Available colors for blocks
  blockColors = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6B7280'
  ];

  // Math object for template access
  Math = Math;

  // Save/Load functionality
  showSaveModal = false;
  showLoadModal = false;
  showSaveOptionsModal = false;
  canvasName = '';
  saving = false;
  loading = false;
  savedCanvases: any[] = [];
  loadedCanvasId: string | null = null;
  loadedCanvasName: string = '';
  loadedCanvasOriginalState: any = null;

  // Message modal
  showMessageModal = false;
  messageModalTitle = '';
  messageModalText = '';
  messageModalType: 'success' | 'error' | 'info' = 'info';
  messageModalCallback: (() => void) | null = null;

  // Confirmation modal
  showConfirmModal = false;
  confirmModalTitle = '';
  confirmModalText = '';
  confirmModalCallback: (() => void) | null = null;

  // Getters for template
  get selectedBlocksCount(): number {
    return this.blocks.filter(b => b.isSelected).length;
  }

  get selectedConnectionsCount(): number {
    return this.connections.filter(c => c.isSelected).length;
  }

  ngOnInit(): void {
    // Initialize with empty state
    this.blocks = [];
    this.connections = [];
  }

  ngAfterViewInit(): void {
    this.initializeCanvas();
    this.setupEventListeners();
    this.updateConnectionDots();
    this.draw();
  }

  private initializeCanvas(): void {
    this.canvas = this.canvasRef.nativeElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.resizeCanvas();
  }

  private resizeCanvas(): void {
    const container = this.containerRef.nativeElement;
    this.canvas.width = container.clientWidth;
    this.canvas.height = container.clientHeight;
  }

  private setupEventListeners(): void {
    // Canvas mouse events
    this.canvas.addEventListener('mousedown', this.onMouseDown.bind(this));
    this.canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
    this.canvas.addEventListener('mouseup', this.onMouseUp.bind(this));
    this.canvas.addEventListener('dblclick', this.onDoubleClick.bind(this));
    this.canvas.addEventListener('wheel', this.onWheel.bind(this));
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Keyboard events
    document.addEventListener('keydown', this.onKeyDown.bind(this));

    // Window resize
    window.addEventListener('resize', () => {
      this.resizeCanvas();
      this.draw();
    });
  }


  private onMouseDown(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / this.scale - this.canvasOffset.x;
    const y = (event.clientY - rect.top) / this.scale - this.canvasOffset.y;

    // Handle inline editing mode
    if (this.isInlineEditing) {
      const clickedBlock = this.getBlockAt(x, y);
      if (clickedBlock && clickedBlock === this.inlineEditingBlock) {
        // Clicked on the same block - position cursor and start selection
        this.positionCursorInBlock(clickedBlock, x, y);
        // Start text selection immediately
        this.isTextSelecting = true;
        this.textSelectionStart = this.inlineEditingCursorPosition;
        this.textSelectionEnd = this.inlineEditingCursorPosition;
      } else {
        // Clicked outside - save current edits
        this.saveInlineEditing();
      }
      return;
    }

    // Check for connection dot click
    const clickedDot = this.getConnectionDotAt(x, y);
    if (clickedDot) {
      this.startDragConnection(clickedDot, x, y);
      return;
    }

    // Check for right-click
    if (event.button === 2) {
      event.preventDefault();
      const clickedBlock = this.getBlockAt(x, y);
      if (clickedBlock) {
        this.selectBlock(clickedBlock);
        this.showContextMenu = true;
        this.contextMenuPos = { x: event.clientX, y: event.clientY };
      } else {
        this.showContextMenu = false;
      }
      return;
    }

    // Check for connection click
    const clickedConnection = this.getConnectionAt(x, y);
    if (clickedConnection) {
      if (event.ctrlKey || event.metaKey) {
        // Multi-select connection
        this.toggleConnectionSelection(clickedConnection.id);
      } else {
        // Single select connection
        this.deselectAllConnections();
        this.selectConnection(clickedConnection.id);
      }
      this.deselectAllBlocks();
      this.draw();
      return;
    }

    // Check for resize handle
    const resizeHandle = this.getResizeHandleAt(x, y);
    if (resizeHandle) {
      this.selectedBlock = resizeHandle.block;
      this.selectedBlock.isResizing = true;
      this.selectedBlock.resizeHandle = resizeHandle.handle;
      this.isDragging = false;
      this.draw();
      return;
    }

    // Check for connection dot
    const connectionDot = this.getConnectionDotAt(x, y);
    if (connectionDot && this.isConnecting) {
      if (this.connectionStartDot) {
        this.createConnectionFromDots(this.connectionStartDot, connectionDot);
        this.isConnecting = false;
        this.connectionStartDot = null;
        this.updateConnectionDots();
      } else {
        this.connectionStartDot = connectionDot;
        this.connectionStart = this.blocks.find(b => b.id === connectionDot.blockId) || null;
      }
      this.draw();
      return;
    }

    const clickedBlock = this.getBlockAt(x, y);

    if (clickedBlock) {
      if (this.isConnecting && this.connectionStart && this.connectionStart.id !== clickedBlock.id) {
        // Create connection from block centers
        this.createConnection(this.connectionStart, clickedBlock);
        this.isConnecting = false;
        this.connectionStart = null;
        this.connectionStartDot = null;
        this.updateConnectionDots();
      } else {
        if (event.ctrlKey || event.metaKey) {
          // Multi-select block
          this.toggleBlockSelection(clickedBlock);
        } else {
          // Single select block
          this.selectBlock(clickedBlock);
        }
        this.isDragging = true;
        this.dragOffset = {
          x: x - clickedBlock.x,
          y: y - clickedBlock.y
        };
      }
    } else {
      // Start multi-selection rectangle
      this.isMultiSelecting = true;
      this.selectionStart = { x, y };
      this.selectionEnd = { x, y };
      this.deselectAllBlocks();
      this.deselectAllConnections();
      this.isConnecting = false;
      this.connectionStart = null;
      this.connectionStartDot = null;
      this.showContextMenu = false;
      this.updateConnectionDots();
    }

    this.draw();
  }

  private onMouseMove(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.mousePos = {
      x: (event.clientX - rect.left) / this.scale - this.canvasOffset.x,
      y: (event.clientY - rect.top) / this.scale - this.canvasOffset.y
    };

    if (this.isDraggingConnection) {
      this.updateDragConnection(this.mousePos.x, this.mousePos.y);
    } else if (this.isTextSelecting && this.isInlineEditing) {
      this.updateTextSelection(this.mousePos.x, this.mousePos.y);
    } else if (this.isMultiSelecting) {
      this.selectionEnd = { x: this.mousePos.x, y: this.mousePos.y };
      this.updateMultiSelection();
      this.draw();
    } else if (this.isDragging && this.selectedBlock && !this.selectedBlock.isResizing) {
      this.selectedBlock.x = this.mousePos.x - this.dragOffset.x;
      this.selectedBlock.y = this.mousePos.y - this.dragOffset.y;
      this.updateConnections();
      this.updateConnectionDots();
      this.draw();
    } else if (this.selectedBlock && this.selectedBlock.isResizing) {
      this.resizeBlock(this.selectedBlock, this.mousePos.x, this.mousePos.y);
      this.updateConnections();
      this.updateConnectionDots();
      this.draw();
    }
  }

  private onMouseUp(event: MouseEvent): void {
    this.isDragging = false;
    this.isMultiSelecting = false;
    if (this.isTextSelecting) {
      this.endTextSelection();
    }
    if (this.isDraggingConnection) {
      this.endDragConnection();
    }
    if (this.selectedBlock) {
      this.selectedBlock.isResizing = false;
      this.selectedBlock.resizeHandle = null;
    }
  }

  private onDoubleClick(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / this.scale - this.canvasOffset.x;
    const y = (event.clientY - rect.top) / this.scale - this.canvasOffset.y;

    const clickedBlock = this.getBlockAt(x, y);
    if (clickedBlock) {
      this.startInlineEditing(clickedBlock, x, y);
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (this.isInlineEditing) {
      this.handleInlineEditingKeyDown(event);
      return;
    }

    if (event.key === 'Delete' || event.key === 'Backspace') {
      this.deleteSelectedItems();
    } else if (event.key === 'Escape') {
      this.deselectAllBlocks();
      this.deselectAllConnections();
      this.isConnecting = false;
      this.connectionStart = null;
      this.connectionStartDot = null;
      this.updateConnectionDots();
      this.draw();
    }
  }

  private onWheel(event: WheelEvent): void {
    event.preventDefault();
    const delta = event.deltaY > 0 ? 0.9 : 1.1;
    this.scale = Math.max(0.1, Math.min(3, this.scale * delta));
    this.draw();
  }

  private getBlockAt(x: number, y: number): Block | null {
    for (let i = this.blocks.length - 1; i >= 0; i--) {
      const block = this.blocks[i];
      if (block.shape === 'circle') {
        const centerX = block.x + block.width / 2;
        const centerY = block.y + block.height / 2;
        const radius = Math.min(block.width, block.height) / 2;
        const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
        if (distance <= radius) {
          return block;
        }
      } else {
        if (x >= block.x && x <= block.x + block.width &&
            y >= block.y && y <= block.y + block.height) {
          return block;
        }
      }
    }
    return null;
  }

  private getResizeHandleAt(x: number, y: number): { block: Block; handle: string } | null {
    if (!this.selectedBlock) return null;

    const block = this.selectedBlock;
    const handleSize = 8;
    const handles = [
      { name: 'nw', x: block.x - handleSize/2, y: block.y - handleSize/2 },
      { name: 'ne', x: block.x + block.width - handleSize/2, y: block.y - handleSize/2 },
      { name: 'sw', x: block.x - handleSize/2, y: block.y + block.height - handleSize/2 },
      { name: 'se', x: block.x + block.width - handleSize/2, y: block.y + block.height - handleSize/2 }
    ];

    for (const handle of handles) {
      if (x >= handle.x && x <= handle.x + handleSize &&
          y >= handle.y && y <= handle.y + handleSize) {
        return { block, handle: handle.name };
      }
    }
    return null;
  }

  private getConnectionDotAt(x: number, y: number): ConnectionDot | null {
    for (const dot of this.connectionDots) {
      const distance = Math.sqrt((x - dot.x) ** 2 + (y - dot.y) ** 2);
      if (distance <= 10) {
        return dot;
      }
    }
    return null;
  }

  private updateConnectionDots(): void {
    this.connectionDots = [];
    
    this.blocks.forEach(block => {
      const dots = this.getBlockConnectionDots(block);
      this.connectionDots.push(...dots);
    });
  }

  private getBlockConnectionDots(block: Block): ConnectionDot[] {
    const dots: ConnectionDot[] = [];
    const centerX = block.x + block.width / 2;
    const centerY = block.y + block.height / 2;

    if (block.shape === 'circle') {
      const radius = Math.min(block.width, block.height) / 2;
      dots.push(
        { id: `${block.id}-top`, x: centerX, y: centerY - radius, side: 'top', blockId: block.id },
        { id: `${block.id}-right`, x: centerX + radius, y: centerY, side: 'right', blockId: block.id },
        { id: `${block.id}-bottom`, x: centerX, y: centerY + radius, side: 'bottom', blockId: block.id },
        { id: `${block.id}-left`, x: centerX - radius, y: centerY, side: 'left', blockId: block.id }
      );
    } else {
      dots.push(
        { id: `${block.id}-top`, x: centerX, y: block.y, side: 'top', blockId: block.id },
        { id: `${block.id}-right`, x: block.x + block.width, y: centerY, side: 'right', blockId: block.id },
        { id: `${block.id}-bottom`, x: centerX, y: block.y + block.height, side: 'bottom', blockId: block.id },
        { id: `${block.id}-left`, x: block.x, y: centerY, side: 'left', blockId: block.id }
      );
    }

    return dots;
  }

  private resizeBlock(block: Block, mouseX: number, mouseY: number): void {
    if (!block.resizeHandle) return;

    const minSize = 50;
    switch (block.resizeHandle) {
      case 'nw':
        const newWidth = block.width + (block.x - mouseX);
        const newHeight = block.height + (block.y - mouseY);
        if (newWidth >= minSize) {
          block.width = newWidth;
          block.x = mouseX;
        }
        if (newHeight >= minSize) {
          block.height = newHeight;
          block.y = mouseY;
        }
        break;
      case 'ne':
        block.width = Math.max(minSize, mouseX - block.x);
        const newHeightNE = block.height + (block.y - mouseY);
        if (newHeightNE >= minSize) {
          block.height = newHeightNE;
          block.y = mouseY;
        }
        break;
      case 'sw':
        const newWidthSW = block.width + (block.x - mouseX);
        if (newWidthSW >= minSize) {
          block.width = newWidthSW;
          block.x = mouseX;
        }
        block.height = Math.max(minSize, mouseY - block.y);
        break;
      case 'se':
        block.width = Math.max(minSize, mouseX - block.x);
        block.height = Math.max(minSize, mouseY - block.y);
        break;
    }
  }

  private selectBlock(block: Block): void {
    this.deselectAllBlocks();
    block.isSelected = true;
    this.selectedBlock = block;
  }

  private deselectAllBlocks(): void {
    this.blocks.forEach(block => block.isSelected = false);
    this.selectedBlock = null;
  }

  private createConnection(fromBlock: Block, toBlock: Block): void {
    const connection: Connection = {
      id: `conn_${Date.now()}`,
      fromBlockId: fromBlock.id,
      fromDotId: `${fromBlock.id}-center`,
      toBlockId: toBlock.id,
      toDotId: `${toBlock.id}-center`,
      fromX: fromBlock.x + fromBlock.width / 2,
      fromY: fromBlock.y + fromBlock.height / 2,
      toX: toBlock.x + toBlock.width / 2,
      toY: toBlock.y + toBlock.height / 2,
      fromSide: 'center',
      toSide: 'center',
      isSelected: false
    };
    this.connections.push(connection);
  }

  private createConnectionFromDots(fromDot: ConnectionDot, toDot: ConnectionDot): void {
    const connection: Connection = {
      id: `conn_${Date.now()}`,
      fromBlockId: fromDot.blockId,
      fromDotId: fromDot.id,
      toBlockId: toDot.blockId,
      toDotId: toDot.id,
      fromX: fromDot.x,
      fromY: fromDot.y,
      toX: toDot.x,
      toY: toDot.y,
      fromSide: fromDot.side,
      toSide: toDot.side,
      isSelected: false
    };
    this.connections.push(connection);
  }

  private getConnectionAt(x: number, y: number): Connection | null {
    const tolerance = 8;
    for (const conn of this.connections) {
      const distance = this.pointToLineDistance(x, y, conn.fromX, conn.fromY, conn.toX, conn.toY);
      if (distance <= tolerance) {
        return conn;
      }
    }
    return null;
  }

  private pointToLineDistance(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const A = px - x1;
    const B = py - y1;
    const C = x2 - x1;
    const D = y2 - y1;

    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    let param = -1;
    if (lenSq !== 0) {
      param = dot / lenSq;
    }

    let xx, yy;
    if (param < 0) {
      xx = x1;
      yy = y1;
    } else if (param > 1) {
      xx = x2;
      yy = y2;
    } else {
      xx = x1 + param * C;
      yy = y1 + param * D;
    }

    const dx = px - xx;
    const dy = py - yy;
    return Math.sqrt(dx * dx + dy * dy);
  }

  private selectConnection(connectionId: string): void {
    const connection = this.connections.find(c => c.id === connectionId);
    if (connection) {
      connection.isSelected = true;
    }
  }

  private deselectAllConnections(): void {
    this.connections.forEach(conn => conn.isSelected = false);
    this.selectedConnections = [];
  }

  private toggleConnectionSelection(connectionId: string): void {
    const connection = this.connections.find(c => c.id === connectionId);
    if (connection) {
      connection.isSelected = !connection.isSelected;
      if (connection.isSelected) {
        this.selectedConnections.push(connectionId);
      } else {
        this.selectedConnections = this.selectedConnections.filter(id => id !== connectionId);
      }
    }
  }

  private toggleBlockSelection(block: Block): void {
    block.isSelected = !block.isSelected;
  }

  private updateMultiSelection(): void {
    const minX = Math.min(this.selectionStart.x, this.selectionEnd.x);
    const maxX = Math.max(this.selectionStart.x, this.selectionEnd.x);
    const minY = Math.min(this.selectionStart.y, this.selectionEnd.y);
    const maxY = Math.max(this.selectionStart.y, this.selectionEnd.y);

    // Select blocks in selection rectangle
    this.blocks.forEach(block => {
      const blockCenterX = block.x + block.width / 2;
      const blockCenterY = block.y + block.height / 2;
      
      if (blockCenterX >= minX && blockCenterX <= maxX && 
          blockCenterY >= minY && blockCenterY <= maxY) {
        block.isSelected = true;
      }
    });

    // Select connections in selection rectangle
    this.connections.forEach(conn => {
      const connCenterX = (conn.fromX + conn.toX) / 2;
      const connCenterY = (conn.fromY + conn.toY) / 2;
      
      if (connCenterX >= minX && connCenterX <= maxX && 
          connCenterY >= minY && connCenterY <= maxY) {
        conn.isSelected = true;
        if (!this.selectedConnections.includes(conn.id)) {
          this.selectedConnections.push(conn.id);
        }
      }
    });
  }

  private deleteSelectedItems(): void {
    // Delete selected blocks
    const selectedBlockIds = this.blocks.filter(b => b.isSelected).map(b => b.id);
    this.blocks = this.blocks.filter(b => !b.isSelected);
    
    // Delete selected connections
    this.connections = this.connections.filter(c => !c.isSelected);
    
    // Delete connections connected to deleted blocks
    this.connections = this.connections.filter(c => 
      !selectedBlockIds.includes(c.fromBlockId) && !selectedBlockIds.includes(c.toBlockId)
    );

    this.selectedConnections = [];
    this.selectedBlock = null;
    this.updateConnectionDots();
    this.draw();
  }

  private updateConnections(): void {
    this.connections.forEach(conn => {
      const fromBlock = this.blocks.find(b => b.id === conn.fromBlockId);
      const toBlock = this.blocks.find(b => b.id === conn.toBlockId);
      if (fromBlock && toBlock) {
        // Update connection to maintain dot position
        const fromDots = this.getBlockConnectionDots(fromBlock);
        const fromDot = fromDots.find(d => d.id === conn.fromDotId);
        if (fromDot) {
          conn.fromX = fromDot.x;
          conn.fromY = fromDot.y;
        } else {
          // Fallback to block center
          conn.fromX = fromBlock.x + fromBlock.width / 2;
          conn.fromY = fromBlock.y + fromBlock.height / 2;
        }

        const toDots = this.getBlockConnectionDots(toBlock);
        const toDot = toDots.find(d => d.id === conn.toDotId);
        if (toDot) {
          conn.toX = toDot.x;
          conn.toY = toDot.y;
        } else {
          // Fallback to block center
          conn.toX = toBlock.x + toBlock.width / 2;
          conn.toY = toBlock.y + toBlock.height / 2;
        }
      }
    });
  }

  draw(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.save();
    this.ctx.scale(this.scale, this.scale);
    this.ctx.translate(this.canvasOffset.x, this.canvasOffset.y);

    // Draw grid
    this.drawGrid();

    // Draw connections
    this.drawConnections();

    // Draw blocks
    this.drawBlocks();

    // Draw connection dots
    this.drawConnectionDots();

    // Draw connection preview
    if (this.isConnecting && this.connectionStartDot) {
      this.drawConnectionPreview();
    }

    // Draw drag connection preview
    if (this.isDraggingConnection && this.dragConnectionStart && this.dragConnectionEnd) {
      this.drawDragConnectionPreview();
    }


    // Draw selection rectangle
    if (this.isMultiSelecting) {
      this.drawSelectionRectangle();
    }

    this.ctx.restore();

    // Schedule next redraw if inline editing (for blinking cursor)
    if (this.isInlineEditing) {
      requestAnimationFrame(() => this.draw());
    }
  }

  private drawGrid(): void {
    const gridSize = 20;
    this.ctx.strokeStyle = '#E5E7EB';
    this.ctx.lineWidth = 0.5;

    for (let x = 0; x < this.canvas.width / this.scale; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.canvas.height / this.scale);
      this.ctx.stroke();
    }

    for (let y = 0; y < this.canvas.height / this.scale; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.canvas.width / this.scale, y);
      this.ctx.stroke();
    }
  }

  private updateBlockHeight(block: Block): void {
    if (block.shape === 'circle') {
      // Circle blocks maintain fixed size
      return;
    }
    
    // Calculate required height for text content
    const textLines = this.wrapText(block.text, block.width - 24);
    const lineHeight = 18;
    const minHeight = 60; // Minimum height for header + some text
    const headerHeight = 30; // Space for header
    const padding = 16; // Top and bottom padding
    
    const requiredHeight = Math.max(minHeight, headerHeight + (textLines.length * lineHeight) + padding);
    block.height = requiredHeight;
  }

  private drawBlocks(): void {
    this.blocks.forEach(block => {
      // Update block height based on text content
      this.updateBlockHeight(block);
      
      this.ctx.save();

      if (block.shape === 'circle') {
        // Draw circular block
        const centerX = block.x + block.width / 2;
        const centerY = block.y + block.height / 2;
        const radius = Math.min(block.width, block.height) / 2;

        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        this.ctx.fillStyle = block.color;
        this.ctx.fill();

        // Border
        this.ctx.strokeStyle = block.isSelected ? '#1D4ED8' : '#D1D5DB';
        this.ctx.lineWidth = block.isSelected ? 3 : 1;
        this.ctx.stroke();

        // Text for circle
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = 'bold 14px Inter, sans-serif';
        this.ctx.textAlign = 'center';
        
        // Draw header
        if (this.isInlineEditing && this.inlineEditingBlock === block && this.inlineEditingField === 'header') {
          this.drawInlineEditingText(block, centerX, centerY - 8, 'header');
        } else {
          this.ctx.fillText(block.header, centerX, centerY - 8);
        }

        // Draw text with more spacing
        this.ctx.font = '11px Inter, sans-serif';
        
        if (this.isInlineEditing && this.inlineEditingBlock === block && this.inlineEditingField === 'text') {
          // Draw inline editing text with selection and cursor
          this.drawInlineEditingText(block, centerX, centerY + 15, 'text');
        } else {
          // Draw normal text
          const textLines = this.wrapText(block.text, radius * 1.5);
          textLines.forEach((line, index) => {
            this.ctx.fillText(line, centerX, centerY + 15 + (index * 14));
          });
        }
      } else {
        // Draw rectangular block with border radius
        const borderRadius = 8;
        this.ctx.beginPath();
        this.ctx.roundRect(block.x, block.y, block.width, block.height, borderRadius);
        this.ctx.fillStyle = block.color;
        this.ctx.fill();

        // Border
        this.ctx.strokeStyle = block.isSelected ? '#1D4ED8' : '#D1D5DB';
        this.ctx.lineWidth = block.isSelected ? 3 : 1;
        this.ctx.stroke();

        // Header
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = 'bold 16px Inter, sans-serif';
        this.ctx.textAlign = 'center';
        
        if (this.isInlineEditing && this.inlineEditingBlock === block && this.inlineEditingField === 'header') {
          this.drawInlineEditingText(block, block.x + block.width / 2, block.y + 28, 'header');
        } else {
          this.ctx.fillText(block.header, block.x + block.width / 2, block.y + 28);
        }

        // Text with more spacing
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '13px Inter, sans-serif';
        
        if (this.isInlineEditing && this.inlineEditingBlock === block && this.inlineEditingField === 'text') {
          // Draw inline editing text with selection and cursor
          this.drawInlineEditingText(block, block.x + block.width / 2, block.y + 52, 'text');
        } else {
          // Draw normal text
          const textLines = this.wrapText(block.text, block.width - 24);
          textLines.forEach((line, index) => {
            this.ctx.fillText(line, block.x + block.width / 2, block.y + 52 + (index * 18));
          });
        }
      }

      // Draw resize handles for selected blocks
      if (block.isSelected) {
        this.drawResizeHandles(block);
      }

      // Connection dots are drawn globally, not per block

      this.ctx.restore();
    });
  }

  private drawResizeHandles(block: Block): void {
    const handleSize = 8;
    this.ctx.fillStyle = '#1D4ED8';
    this.ctx.strokeStyle = '#FFFFFF';
    this.ctx.lineWidth = 2;

    const handles = [
      { x: block.x - handleSize/2, y: block.y - handleSize/2 },
      { x: block.x + block.width - handleSize/2, y: block.y - handleSize/2 },
      { x: block.x - handleSize/2, y: block.y + block.height - handleSize/2 },
      { x: block.x + block.width - handleSize/2, y: block.y + block.height - handleSize/2 }
    ];

    handles.forEach(handle => {
      this.ctx.fillRect(handle.x, handle.y, handleSize, handleSize);
      this.ctx.strokeRect(handle.x, handle.y, handleSize, handleSize);
    });
  }

  private drawConnections(): void {
    this.connections.forEach(conn => {
      // Set connection style based on selection
      if (conn.isSelected) {
        this.ctx.strokeStyle = '#3B82F6';
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([5, 5]);
      } else {
        this.ctx.strokeStyle = '#6B7280';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([]);
      }
      
      this.ctx.lineCap = 'round';

      this.ctx.beginPath();
      this.ctx.moveTo(conn.fromX, conn.fromY);
      this.ctx.lineTo(conn.toX, conn.toY);
      this.ctx.stroke();

      // Draw arrow
      const angle = Math.atan2(conn.toY - conn.fromY, conn.toX - conn.fromX);
      const arrowLength = 10;
      const arrowAngle = Math.PI / 6;

      this.ctx.beginPath();
      this.ctx.moveTo(conn.toX, conn.toY);
      this.ctx.lineTo(
        conn.toX - arrowLength * Math.cos(angle - arrowAngle),
        conn.toY - arrowLength * Math.sin(angle - arrowAngle)
      );
      this.ctx.moveTo(conn.toX, conn.toY);
      this.ctx.lineTo(
        conn.toX - arrowLength * Math.cos(angle + arrowAngle),
        conn.toY - arrowLength * Math.sin(angle + arrowAngle)
      );
      this.ctx.stroke();
    });
    
    // Reset line dash
    this.ctx.setLineDash([]);
  }

  private drawConnectionDots(): void {
    this.connectionDots.forEach(dot => {
      this.ctx.fillStyle = '#3B82F6';
      this.ctx.strokeStyle = '#FFFFFF';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.arc(dot.x, dot.y, 8, 0, 2 * Math.PI);
      this.ctx.fill();
      this.ctx.stroke();
    });
  }

  private drawConnectionPreview(): void {
    if (!this.connectionStartDot) return;

    this.ctx.strokeStyle = '#3B82F6';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([5, 5]);
    this.ctx.beginPath();
    this.ctx.moveTo(this.connectionStartDot.x, this.connectionStartDot.y);
    this.ctx.lineTo(this.mousePos.x, this.mousePos.y);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
  }

  private drawDragConnectionPreview(): void {
    if (!this.dragConnectionStart || !this.dragConnectionEnd) return;

    this.ctx.strokeStyle = '#3B82F6';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([5, 5]);
    this.ctx.beginPath();
    this.ctx.moveTo(this.dragConnectionStart.x, this.dragConnectionStart.y);
    this.ctx.lineTo(this.dragConnectionEnd.x, this.dragConnectionEnd.y);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
  }

  private drawSelectionRectangle(): void {
    const x = Math.min(this.selectionStart.x, this.selectionEnd.x);
    const y = Math.min(this.selectionStart.y, this.selectionEnd.y);
    const width = Math.abs(this.selectionEnd.x - this.selectionStart.x);
    const height = Math.abs(this.selectionEnd.y - this.selectionStart.y);

    this.ctx.strokeStyle = '#3B82F6';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([5, 5]);
    this.ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
    this.ctx.fillRect(x, y, width, height);
    this.ctx.strokeRect(x, y, width, height);
    this.ctx.setLineDash([]);
  }

  private wrapText(text: string, maxWidth: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    words.forEach(word => {
      // Check if the word itself is too long for the line
      const wordMetrics = this.ctx.measureText(word);
      if (wordMetrics.width > maxWidth) {
        // If current line has content, push it first
        if (currentLine) {
          lines.push(currentLine);
          currentLine = '';
        }
        // Break the long word into smaller parts
        const brokenWord = this.breakLongWord(word, maxWidth);
        lines.push(...brokenWord);
        return;
      }

      const testLine = currentLine + (currentLine ? ' ' : '') + word;
      const metrics = this.ctx.measureText(testLine);
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    });

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  }

  private breakLongWord(word: string, maxWidth: number): string[] {
    const lines: string[] = [];
    let currentLine = '';
    
    for (let i = 0; i < word.length; i++) {
      const testLine = currentLine + word[i];
      const metrics = this.ctx.measureText(testLine);
      
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word[i];
      } else {
        currentLine = testLine;
      }
    }
    
    if (currentLine) {
      lines.push(currentLine);
    }
    
    return lines;
  }

  // Public methods for UI
  addBlock(): void {
    this.editingBlock = null;
    this.newBlock = { header: '', text: '', color: '#3B82F6', shape: 'rectangle' };
    this.showBlockForm = true;
  }

  exportCanvas(): void {
    // Create a temporary canvas with higher resolution
    const exportCanvas = document.createElement('canvas');
    const exportCtx = exportCanvas.getContext('2d');
    
    if (!exportCtx) return;

    // Set higher resolution for better quality
    const scale = 2;
    exportCanvas.width = this.canvas.width * scale;
    exportCanvas.height = this.canvas.height * scale;
    
    // Scale the context
    exportCtx.scale(scale, scale);
    
    // Set white background
    exportCtx.fillStyle = '#FFFFFF';
    exportCtx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Draw grid
    this.drawGridOnContext(exportCtx);
    
    // Draw connections
    this.drawConnectionsOnContext(exportCtx);
    
    // Draw blocks
    this.drawBlocksOnContext(exportCtx);
    
    // Draw connection dots
    this.drawConnectionDotsOnContext(exportCtx);
    
    // Convert to blob and download
    exportCanvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `planning-canvas-${new Date().toISOString().split('T')[0]}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    }, 'image/png');
  }

  private drawGridOnContext(ctx: CanvasRenderingContext2D): void {
    const gridSize = 20;
    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 0.5;
    
    // Vertical lines
    for (let x = 0; x < this.canvas.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.canvas.height);
      ctx.stroke();
    }
    
    // Horizontal lines
    for (let y = 0; y < this.canvas.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.canvas.width, y);
      ctx.stroke();
    }
  }

  private drawConnectionsOnContext(ctx: CanvasRenderingContext2D): void {
    this.connections.forEach(conn => {
      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(conn.fromX, conn.fromY);
      ctx.lineTo(conn.toX, conn.toY);
      ctx.stroke();
      
      // Draw arrow
      const angle = Math.atan2(conn.toY - conn.fromY, conn.toX - conn.fromX);
      const arrowLength = 10;
      const arrowAngle = Math.PI / 6;
      
      ctx.beginPath();
      ctx.moveTo(conn.toX, conn.toY);
      ctx.lineTo(
        conn.toX - arrowLength * Math.cos(angle - arrowAngle),
        conn.toY - arrowLength * Math.sin(angle - arrowAngle)
      );
      ctx.moveTo(conn.toX, conn.toY);
      ctx.lineTo(
        conn.toX - arrowLength * Math.cos(angle + arrowAngle),
        conn.toY - arrowLength * Math.sin(angle + arrowAngle)
      );
      ctx.stroke();
    });
  }

  private drawBlocksOnContext(ctx: CanvasRenderingContext2D): void {
    this.blocks.forEach(block => {
      ctx.save();
      
      if (block.shape === 'circle') {
        // Draw circular block
        const centerX = block.x + block.width / 2;
        const centerY = block.y + block.height / 2;
        const radius = Math.min(block.width, block.height) / 2;

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = block.color;
        ctx.fill();
        ctx.strokeStyle = '#D1D5DB';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Text for circle
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(block.header, centerX, centerY - 8);

        ctx.font = '11px Inter, sans-serif';
        const textLines = this.wrapText(block.text, radius * 1.5);
        textLines.forEach((line, index) => {
          ctx.fillText(line, centerX, centerY + 15 + (index * 14));
        });
      } else {
        // Draw rectangular block
        const borderRadius = 8;
        ctx.beginPath();
        ctx.roundRect(block.x, block.y, block.width, block.height, borderRadius);
        ctx.fillStyle = block.color;
        ctx.fill();
        ctx.strokeStyle = '#D1D5DB';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Header
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 16px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(block.header, block.x + block.width / 2, block.y + 28);

        // Text
        ctx.font = '13px Inter, sans-serif';
        const textLines = this.wrapText(block.text, block.width - 24);
        textLines.forEach((line, index) => {
          ctx.fillText(line, block.x + block.width / 2, block.y + 52 + (index * 18));
        });
      }
      
      ctx.restore();
    });
  }

  private drawConnectionDotsOnContext(ctx: CanvasRenderingContext2D): void {
    this.connectionDots.forEach(dot => {
      ctx.fillStyle = '#3B82F6';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 8, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    });
  }

  editBlock(block: Block): void {
    this.editingBlock = block;
    this.newBlock = {
      header: block.header,
      text: block.text,
      color: block.color,
      shape: block.shape
    };
    this.showBlockForm = true;
  }

  saveBlock(): void {
    if (!this.newBlock.header.trim()) return;

    if (this.editingBlock) {
      // Edit existing block
      this.editingBlock.header = this.newBlock.header;
      this.editingBlock.text = this.newBlock.text;
      this.editingBlock.color = this.newBlock.color;
      this.editingBlock.shape = this.newBlock.shape;
    } else {
      // Create new block
      const newBlock: Block = {
        id: `block_${Date.now()}`,
        x: 100 + (this.blocks.length * 50),
        y: 100 + (this.blocks.length * 50),
        width: 200,
        height: 120,
        header: this.newBlock.header,
        text: this.newBlock.text,
        color: this.newBlock.color,
        isSelected: false,
        shape: this.newBlock.shape,
        isResizing: false,
        resizeHandle: null
      };
      this.blocks.push(newBlock);
    }

    this.showBlockForm = false;
    this.updateConnectionDots();
    this.draw();
  }

  deleteBlock(block: Block): void {
    this.blocks = this.blocks.filter(b => b.id !== block.id);
    this.connections = this.connections.filter(c => 
      c.fromBlockId !== block.id && c.toBlockId !== block.id
    );
    this.updateConnectionDots();
    this.draw();
  }

  startConnection(): void {
    this.isConnecting = true;
    this.updateConnectionDots();
    this.draw();
  }

  cancelConnection(): void {
    this.isConnecting = false;
    this.connectionStart = null;
    this.connectionStartDot = null;
    this.updateConnectionDots();
    this.draw();
  }

  closeContextMenu(): void {
    this.showContextMenu = false;
  }

  clearCanvas(): void {
    this.blocks = [];
    this.connections = [];
    this.selectedBlock = null;
    this.updateConnectionDots();
        // Clear loaded canvas tracking when clearing
        this.loadedCanvasId = null;
        this.loadedCanvasName = '';
        this.loadedCanvasOriginalState = null;
    this.draw();
  }


  // Inline editing methods
  private startInlineEditing(block: Block, x: number, y: number): void {
    this.isInlineEditing = true;
    this.inlineEditingBlock = block;
    
    // Determine which field to edit based on click position
    this.determineEditingField(block, y);
    
    // Calculate cursor position based on click position
    this.calculateCursorPosition(block, x, y);
    this.draw();
  }

  private switchEditingField(block: Block, x: number, y: number): void {
    // Save current edits before switching
    if (this.inlineEditingField === 'header') {
      block.header = this.inlineEditingText;
    } else if (this.inlineEditingField === 'text') {
      block.text = this.inlineEditingText;
    }
    
    // Determine which field to edit based on click position
    this.determineEditingField(block, y);
    
    // Calculate cursor position based on click position
    this.calculateCursorPosition(block, x, y);
    this.draw();
  }

  private determineEditingField(block: Block, y: number): void {
    if (block.shape === 'circle') {
      const centerY = block.y + block.height / 2;
      if (y < centerY) {
        this.inlineEditingField = 'header';
        this.inlineEditingText = block.header;
      } else {
        this.inlineEditingField = 'text';
        this.inlineEditingText = block.text;
      }
    } else {
      // For rectangular blocks, use more precise positioning with new spacing
      // Add some tolerance for easier clicking
      const headerY = block.y + 28;
      const textY = block.y + 52;
      
      if (y < textY - 5) { // Add 5px tolerance above text area
        this.inlineEditingField = 'header';
        this.inlineEditingText = block.header;
      } else {
        this.inlineEditingField = 'text';
        this.inlineEditingText = block.text;
      }
    }
  }

  private calculateCursorPosition(block: Block, x: number, y: number): void {
    if (!this.inlineEditingField) return;

    const text = this.inlineEditingText;
    const centerX = block.x + block.width / 2;
    const centerY = block.y + block.height / 2;
    
    // Set font for measurement
    this.ctx.font = this.inlineEditingField === 'header' ? 'bold 16px Inter, sans-serif' : '13px Inter, sans-serif';
    this.ctx.textAlign = 'center';
    
    if (this.inlineEditingField === 'header') {
      // Handle header text (single line)
      const textY = block.shape === 'circle' ? centerY - 8 : block.y + 28;
      this.calculateSingleLineCursorPosition(text, centerX, x);
    } else {
      // Handle text field (potentially multi-line)
      if (block.shape === 'circle') {
        this.calculateSingleLineCursorPosition(text, centerX, x);
      } else {
        this.calculateMultiLineCursorPosition(block, text, x, y);
      }
    }
  }

  private calculateSingleLineCursorPosition(text: string, textX: number, clickX: number): void {
    // Calculate the offset from the start of the text
    const textStartX = textX - this.ctx.measureText(text).width / 2;
    const clickOffset = clickX - textStartX;
    
    // Binary search to find the best character position
    let left = 0;
    let right = text.length;
    let bestPos = 0;
    let minDistance = Math.abs(clickOffset);
    
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const metrics = this.ctx.measureText(text.substring(0, mid));
      const charX = textStartX + metrics.width;
      const distance = Math.abs(clickX - charX);
      
      if (distance < minDistance) {
        minDistance = distance;
        bestPos = mid;
      }
      
      if (charX < clickX) {
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }
    
    this.inlineEditingCursorPosition = bestPos;
  }

  private calculateMultiLineCursorPosition(block: Block, text: string, clickX: number, clickY: number): void {
    const textX = block.x + block.width / 2;
    const textY = block.y + 52;
    const lineHeight = 18;
    
    // Wrap text to get lines
    const textLines = this.wrapText(text, block.width - 24);
    
    // Find which line was clicked
    let targetLineIndex = 0;
    let minLineDistance = Math.abs(clickY - textY);
    
    for (let i = 1; i <= textLines.length; i++) {
      const lineY = textY + (i - 1) * lineHeight;
      const distance = Math.abs(clickY - lineY);
      
      if (distance < minLineDistance) {
        minLineDistance = distance;
        targetLineIndex = i - 1;
      }
    }
    
    // Calculate cursor position within the target line using binary search
    const targetLine = textLines[targetLineIndex] || '';
    const lineStartX = textX - this.ctx.measureText(targetLine).width / 2;
    const clickOffset = clickX - lineStartX;
    
    let left = 0;
    let right = targetLine.length;
    let bestPos = 0;
    let minDistance = Math.abs(clickOffset);
    
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const metrics = this.ctx.measureText(targetLine.substring(0, mid));
      const charX = lineStartX + metrics.width;
      const distance = Math.abs(clickX - charX);
      
      if (distance < minDistance) {
        minDistance = distance;
        bestPos = mid;
      }
      
      if (charX < clickX) {
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }
    
    // Convert line position to overall text position
    let totalPos = 0;
    for (let i = 0; i < targetLineIndex; i++) {
      totalPos += textLines[i].length;
      if (i < targetLineIndex - 1) {
        totalPos += 1; // Add space between words
      }
    }
    totalPos += bestPos;
    
    this.inlineEditingCursorPosition = Math.min(totalPos, text.length);
  }

  private handleInlineEditingKeyDown(event: KeyboardEvent): void {
    if (!this.isInlineEditing || !this.inlineEditingBlock || !this.inlineEditingField) return;

    event.preventDefault();

    // Handle text selection first
    if (this.hasTextSelection) {
      this.handleTextSelectionKeyDown(event);
      return;
    }

    switch (event.key) {
      case 'Enter':
        this.saveInlineEditing();
        break;
      case 'Escape':
        this.cancelInlineEditing();
        break;
      case 'Backspace':
        if (this.inlineEditingCursorPosition > 0) {
          this.inlineEditingText = 
            this.inlineEditingText.substring(0, this.inlineEditingCursorPosition - 1) +
            this.inlineEditingText.substring(this.inlineEditingCursorPosition);
          this.inlineEditingCursorPosition--;
          this.updateBlockHeightInRealTime();
        }
        break;
      case 'Delete':
        if (this.inlineEditingCursorPosition < this.inlineEditingText.length) {
          this.inlineEditingText = 
            this.inlineEditingText.substring(0, this.inlineEditingCursorPosition) +
            this.inlineEditingText.substring(this.inlineEditingCursorPosition + 1);
          this.updateBlockHeightInRealTime();
        }
        break;
      case 'ArrowLeft':
        if (this.inlineEditingCursorPosition > 0) {
          this.inlineEditingCursorPosition--;
        }
        break;
      case 'ArrowRight':
        if (this.inlineEditingCursorPosition < this.inlineEditingText.length) {
          this.inlineEditingCursorPosition++;
        }
        break;
      case 'a':
        if (event.ctrlKey || event.metaKey) {
          // Select all text
          this.textSelectionStart = 0;
          this.textSelectionEnd = this.inlineEditingText.length;
          this.hasTextSelection = true;
          this.inlineEditingCursorPosition = this.inlineEditingText.length;
        } else {
          this.insertCharacter(event.key);
        }
        break;
      case 'c':
        if (event.ctrlKey || event.metaKey) {
          // Copy selected text
          if (this.hasTextSelection) {
            const startPos = Math.min(this.textSelectionStart, this.textSelectionEnd);
            const endPos = Math.max(this.textSelectionStart, this.textSelectionEnd);
            const selectedText = this.inlineEditingText.substring(startPos, endPos);
            navigator.clipboard.writeText(selectedText);
          }
        } else {
          this.insertCharacter(event.key);
        }
        break;
      default:
        if (event.key.length === 1) {
          this.insertCharacter(event.key);
        }
        break;
    }
    
    this.draw();
  }

  private handleTextSelectionKeyDown(event: KeyboardEvent): void {
    const startPos = Math.min(this.textSelectionStart, this.textSelectionEnd);
    const endPos = Math.max(this.textSelectionStart, this.textSelectionEnd);

    switch (event.key) {
      case 'Enter':
        this.saveInlineEditing();
        break;
      case 'Escape':
        this.cancelInlineEditing();
        break;
      case 'Backspace':
      case 'Delete':
        // Delete selected text
        this.inlineEditingText = 
          this.inlineEditingText.substring(0, startPos) +
          this.inlineEditingText.substring(endPos);
        this.inlineEditingCursorPosition = startPos;
        this.clearTextSelection();
        this.updateBlockHeightInRealTime();
        break;
      case 'ArrowLeft':
        this.inlineEditingCursorPosition = startPos;
        this.clearTextSelection();
        break;
      case 'ArrowRight':
        this.inlineEditingCursorPosition = endPos;
        this.clearTextSelection();
        break;
      default:
        if (event.key.length === 1) {
          // Replace selected text with new character
          this.inlineEditingText = 
            this.inlineEditingText.substring(0, startPos) +
            event.key +
            this.inlineEditingText.substring(endPos);
          this.inlineEditingCursorPosition = startPos + 1;
          this.clearTextSelection();
          this.updateBlockHeightInRealTime();
        }
        break;
    }
    
    this.draw();
  }

  private clearTextSelection(): void {
    this.hasTextSelection = false;
    this.textSelectionStart = 0;
    this.textSelectionEnd = 0;
  }

  // Drag-to-connect methods
  private startDragConnection(dot: ConnectionDot, x: number, y: number): void {
    this.isDraggingConnection = true;
    this.dragConnectionStart = dot;
    this.dragConnectionEnd = { x, y };
    this.draw();
  }

  private updateDragConnection(x: number, y: number): void {
    if (this.isDraggingConnection && this.dragConnectionEnd) {
      this.dragConnectionEnd = { x, y };
      this.draw();
    }
  }

  private endDragConnection(): void {
    if (!this.isDraggingConnection || !this.dragConnectionStart || !this.dragConnectionEnd) {
      this.cancelDragConnection();
      return;
    }

    // Check if we're over another connection dot
    const targetDot = this.getConnectionDotAt(this.dragConnectionEnd.x, this.dragConnectionEnd.y);
    if (targetDot && targetDot !== this.dragConnectionStart) {
      // Create connection
      const connection: Connection = {
        id: Date.now().toString(),
        fromBlockId: this.dragConnectionStart.blockId,
        fromDotId: this.dragConnectionStart.id,
        toBlockId: targetDot.blockId,
        toDotId: targetDot.id,
        fromX: this.dragConnectionStart.x,
        fromY: this.dragConnectionStart.y,
        toX: targetDot.x,
        toY: targetDot.y,
        fromSide: this.dragConnectionStart.side,
        toSide: targetDot.side,
        isSelected: false
      };
      this.connections.push(connection);
    }

    this.cancelDragConnection();
  }

  private cancelDragConnection(): void {
    this.isDraggingConnection = false;
    this.dragConnectionStart = null;
    this.dragConnectionEnd = null;
    this.draw();
  }

  // Smart line drawing methods
  private startSmartLineDrawing(dot: ConnectionDot, x: number, y: number): void {
    this.isSmartLineDrawing = true;
    this.smartLinePoints = [{ x: dot.x, y: dot.y }];
    this.smartLineCurrentPoint = { x, y };
    this.draw();
  }

  private updateSmartLineDrawing(x: number, y: number): void {
    if (this.isSmartLineDrawing) {
      this.smartLineCurrentPoint = { x, y };
      this.draw();
    }
  }

  private addSmartLinePoint(x: number, y: number): void {
    if (this.isSmartLineDrawing && this.smartLineCurrentPoint) {
      this.smartLinePoints.push({ x, y });
      this.smartLineCurrentPoint = { x, y };
      this.draw();
    }
  }

  private endSmartLineDrawing(): void {
    if (!this.isSmartLineDrawing || !this.smartLineCurrentPoint) {
      this.cancelSmartLineDrawing();
      return;
    }

    // Check if we're over another connection dot
    const targetDot = this.getConnectionDotAt(this.smartLineCurrentPoint.x, this.smartLineCurrentPoint.y);
    if (targetDot && this.smartLinePoints.length > 0) {
      // Create connection with all points
      this.createSmartConnection(this.smartLinePoints, targetDot);
    }

    this.cancelSmartLineDrawing();
  }

  private cancelSmartLineDrawing(): void {
    this.isSmartLineDrawing = false;
    this.smartLinePoints = [];
    this.smartLineCurrentPoint = null;
    this.draw();
  }

  private drawSmartLinePreview(): void {
    if (this.smartLinePoints.length === 0 || !this.smartLineCurrentPoint) return;

    this.ctx.strokeStyle = '#3B82F6';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([5, 5]);
    this.ctx.beginPath();

    // Draw the fixed points
    this.ctx.moveTo(this.smartLinePoints[0].x, this.smartLinePoints[0].y);
    for (let i = 1; i < this.smartLinePoints.length; i++) {
      this.ctx.lineTo(this.smartLinePoints[i].x, this.smartLinePoints[i].y);
    }

    // Draw to current mouse position
    this.ctx.lineTo(this.smartLineCurrentPoint.x, this.smartLineCurrentPoint.y);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    // Draw corner points
    this.ctx.fillStyle = '#3B82F6';
    this.ctx.strokeStyle = '#FFFFFF';
    this.ctx.lineWidth = 2;
    for (let i = 1; i < this.smartLinePoints.length; i++) {
      this.ctx.beginPath();
      this.ctx.arc(this.smartLinePoints[i].x, this.smartLinePoints[i].y, 4, 0, 2 * Math.PI);
      this.ctx.fill();
      this.ctx.stroke();
    }
  }

  private createSmartConnection(points: { x: number; y: number }[], targetDot: ConnectionDot): void {
    // For now, create a simple connection from first point to target
    // In the future, we could store the full path with corners
    const connection: Connection = {
      id: Date.now().toString(),
      fromBlockId: this.smartLinePoints[0].x === points[0].x && this.smartLinePoints[0].y === points[0].y ? 
        this.connectionDots.find(d => d.x === points[0].x && d.y === points[0].y)?.blockId || '' : '',
      fromDotId: this.connectionDots.find(d => d.x === points[0].x && d.y === points[0].y)?.id || '',
      toBlockId: targetDot.blockId,
      toDotId: targetDot.id,
      fromX: points[0].x,
      fromY: points[0].y,
      toX: targetDot.x,
      toY: targetDot.y,
      fromSide: this.connectionDots.find(d => d.x === points[0].x && d.y === points[0].y)?.side || 'center',
      toSide: targetDot.side,
      isSelected: false
    };
    this.connections.push(connection);
  }

  private insertCharacter(character: string): void {
    this.inlineEditingText = 
      this.inlineEditingText.substring(0, this.inlineEditingCursorPosition) +
      character +
      this.inlineEditingText.substring(this.inlineEditingCursorPosition);
    this.inlineEditingCursorPosition++;
    this.updateBlockHeightInRealTime();
  }

  private updateBlockHeightInRealTime(): void {
    if (this.inlineEditingBlock && this.inlineEditingField === 'text') {
      // Temporarily update the block's text to calculate height
      const originalText = this.inlineEditingBlock.text;
      this.inlineEditingBlock.text = this.inlineEditingText;
      this.updateBlockHeight(this.inlineEditingBlock);
      // Don't restore original text here - it will be saved when editing ends
    }
  }

  private saveInlineEditing(): void {
    if (!this.inlineEditingBlock || !this.inlineEditingField) return;

    if (this.inlineEditingField === 'header') {
      this.inlineEditingBlock.header = this.inlineEditingText;
    } else {
      this.inlineEditingBlock.text = this.inlineEditingText;
    }

    this.cancelInlineEditing();
  }

  private cancelInlineEditing(): void {
    this.isInlineEditing = false;
    this.inlineEditingBlock = null;
    this.inlineEditingField = null;
    this.inlineEditingText = '';
    this.inlineEditingCursorPosition = 0;
    this.isTextSelecting = false;
    this.textSelectionStart = 0;
    this.textSelectionEnd = 0;
    this.hasTextSelection = false;
    this.draw();
  }

  // Text editing methods
  private positionCursorInBlock(block: Block, x: number, y: number): void {
    // Save current edits before switching
    if (this.inlineEditingField === 'header') {
      block.header = this.inlineEditingText;
    } else if (this.inlineEditingField === 'text') {
      block.text = this.inlineEditingText;
    }
    
    // Determine which field to edit based on click position
    this.determineEditingField(block, y);
    
    // Calculate cursor position based on click position
    this.calculateCursorPosition(block, x, y);
    
    this.draw();
  }

  // Text selection methods
  private startTextSelection(block: Block, x: number, y: number): void {
    // Save current edits before switching
    if (this.inlineEditingField === 'header') {
      block.header = this.inlineEditingText;
    } else if (this.inlineEditingField === 'text') {
      block.text = this.inlineEditingText;
    }
    
    // Determine which field to edit based on click position
    this.determineEditingField(block, y);
    
    // Calculate cursor position based on click position
    this.calculateCursorPosition(block, x, y);
    
    // Start text selection
    this.isTextSelecting = true;
    this.textSelectionStart = this.inlineEditingCursorPosition;
    this.textSelectionEnd = this.inlineEditingCursorPosition;
    
    this.draw();
  }

  private updateTextSelection(x: number, y: number): void {
    if (!this.isTextSelecting || !this.inlineEditingBlock) return;
    
    // Calculate cursor position for the current field
    this.calculateCursorPosition(this.inlineEditingBlock, x, y);
    this.textSelectionEnd = this.inlineEditingCursorPosition;
    
    // Update selection state
    this.hasTextSelection = this.textSelectionStart !== this.textSelectionEnd;
    
    
    this.draw();
  }

  private endTextSelection(): void {
    this.isTextSelecting = false;
    // Update selection state
    this.hasTextSelection = this.textSelectionStart !== this.textSelectionEnd;
    // Keep the cursor at the end of selection
    this.inlineEditingCursorPosition = this.textSelectionEnd;
    this.draw();
  }

  private drawInlineEditingText(block: Block, x: number, y: number, field: 'header' | 'text'): void {
    const text = this.inlineEditingText;
    
    if (field === 'header' || block.shape === 'circle') {
      // Single line text
      this.drawTextWithSelection(text, x, y, field === 'header');
      this.drawCursor(x, y, text);
    } else {
      // Multi-line text for rectangular blocks
      this.drawMultiLineTextWithSelection(block, text, x, y);
    }
    
    // Reset fill style
    this.ctx.fillStyle = '#FFFFFF';
  }

  private drawMultiLineTextWithSelection(block: Block, text: string, x: number, y: number): void {
    const textLines = this.wrapText(text, block.width - 24);
    const lineHeight = 18;
    
    if (this.hasTextSelection) {
      // Draw text with selection for multi-line
      this.drawMultiLineTextWithSelectionHighlight(block, text, textLines, x, y, lineHeight);
    } else {
      // Draw normal multi-line text
      textLines.forEach((line, index) => {
        this.ctx.fillText(line, x, y + (index * lineHeight));
      });
    }
    
    // Draw cursor after text
    this.drawMultiLineCursor(block, text, x, y, textLines);
  }

  private drawMultiLineTextWithSelectionHighlight(block: Block, text: string, textLines: string[], x: number, y: number, lineHeight: number): void {
    const startPos = Math.min(this.textSelectionStart, this.textSelectionEnd);
    const endPos = Math.max(this.textSelectionStart, this.textSelectionEnd);
    
    // Calculate which lines contain the selection
    let currentPos = 0;
    let selectionStartLine = 0;
    let selectionEndLine = 0;
    let selectionStartInLine = 0;
    let selectionEndInLine = 0;
    
    for (let i = 0; i < textLines.length; i++) {
      const lineLength = textLines[i].length;
      if (currentPos <= startPos && startPos < currentPos + lineLength) {
        selectionStartLine = i;
        selectionStartInLine = startPos - currentPos;
      }
      if (currentPos <= endPos && endPos < currentPos + lineLength) {
        selectionEndLine = i;
        selectionEndInLine = endPos - currentPos;
        break;
      }
      currentPos += lineLength;
      if (i < textLines.length - 1) {
        currentPos += 1; // Add space between words
      }
    }
    
    // Draw each line with selection highlighting
    textLines.forEach((line, lineIndex) => {
      const lineY = y + (lineIndex * lineHeight);
      
      if (lineIndex >= selectionStartLine && lineIndex <= selectionEndLine) {
        // This line contains part of the selection
        this.drawLineWithSelection(line, x, lineY, lineIndex, selectionStartLine, selectionEndLine, selectionStartInLine, selectionEndInLine);
      } else {
        // Draw normal line
        this.ctx.fillText(line, x, lineY);
      }
    });
  }

  private drawLineWithSelection(line: string, x: number, y: number, lineIndex: number, selectionStartLine: number, selectionEndLine: number, selectionStartInLine: number, selectionEndInLine: number): void {
    const textStartX = x - this.ctx.measureText(line).width / 2;
    
    if (lineIndex === selectionStartLine && lineIndex === selectionEndLine) {
      // Selection is within this single line
      const beforeText = line.substring(0, selectionStartInLine);
      const selectionText = line.substring(selectionStartInLine, selectionEndInLine);
      const afterText = line.substring(selectionEndInLine);
      
      // Draw text before selection
      const beforeMetrics = this.ctx.measureText(beforeText);
      this.ctx.fillText(beforeText, textStartX + beforeMetrics.width / 2, y);
      
      // Draw selection highlight
      const selectionMetrics = this.ctx.measureText(selectionText);
      this.ctx.fillStyle = 'rgba(59, 130, 246, 0.6)';
      this.ctx.fillRect(
        textStartX + beforeMetrics.width,
        y - 14,
        selectionMetrics.width,
        18
      );
      
      // Add border to selection
      this.ctx.strokeStyle = 'rgba(59, 130, 246, 0.8)';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(
        textStartX + beforeMetrics.width,
        y - 14,
        selectionMetrics.width,
        18
      );
      
      // Draw selected text
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fillText(selectionText, textStartX + beforeMetrics.width + selectionMetrics.width / 2, y);
      
      // Draw text after selection
      const afterMetrics = this.ctx.measureText(afterText);
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fillText(afterText, textStartX + beforeMetrics.width + selectionMetrics.width + afterMetrics.width / 2, y);
    } else if (lineIndex === selectionStartLine) {
      // Selection starts in this line
      const beforeText = line.substring(0, selectionStartInLine);
      const selectionText = line.substring(selectionStartInLine);
      
      // Draw text before selection
      const beforeMetrics = this.ctx.measureText(beforeText);
      this.ctx.fillText(beforeText, textStartX + beforeMetrics.width / 2, y);
      
      // Draw selection highlight
      const selectionMetrics = this.ctx.measureText(selectionText);
      this.ctx.fillStyle = 'rgb(2, 9, 20)';
      this.ctx.fillRect(
        textStartX + beforeMetrics.width,
        y - 14,
        selectionMetrics.width,
        18
      );
      
      // Add border to selection
      this.ctx.strokeStyle = 'rgba(59, 130, 246, 0.8)';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(
        textStartX + beforeMetrics.width,
        y - 14,
        selectionMetrics.width,
        18
      );
      
      // Draw selected text
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fillText(selectionText, textStartX + beforeMetrics.width + selectionMetrics.width / 2, y);
    } else if (lineIndex === selectionEndLine) {
      // Selection ends in this line
      const selectionText = line.substring(0, selectionEndInLine);
      const afterText = line.substring(selectionEndInLine);
      
      // Draw selection highlight
      const selectionMetrics = this.ctx.measureText(selectionText);
      this.ctx.fillStyle = 'rgb(2, 9, 20)';
      this.ctx.fillRect(
        textStartX,
        y - 14,
        selectionMetrics.width,
        18
      );
      
      // Add border to selection
      this.ctx.strokeStyle = 'rgba(59, 130, 246, 0.8)';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(
        textStartX,
        y - 14,
        selectionMetrics.width,
        18
      );
      
      // Draw selected text
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fillText(selectionText, textStartX + selectionMetrics.width / 2, y);
      
      // Draw text after selection
      const afterMetrics = this.ctx.measureText(afterText);
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fillText(afterText, textStartX + selectionMetrics.width + afterMetrics.width / 2, y);
    } else {
      // Entire line is selected
      const lineMetrics = this.ctx.measureText(line);
      
      // Draw selection highlight
      this.ctx.fillStyle = 'rgb(2, 9, 20)';
      this.ctx.fillRect(
        textStartX,
        y - 14,
        lineMetrics.width,
        18
      );
      
      // Add border to selection
      this.ctx.strokeStyle = 'rgba(59, 130, 246, 0.8)';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(
        textStartX,
        y - 14,
        lineMetrics.width,
        18
      );
      
      // Draw selected text
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fillText(line, x, y);
    }
  }

  private drawTextWithSelection(text: string, x: number, y: number, isHeader: boolean): void {
    if (this.hasTextSelection) {
      
      // Draw text with selection highlight
      const textStartX = x - this.ctx.measureText(text).width / 2;
      const startPos = Math.min(this.textSelectionStart, this.textSelectionEnd);
      const endPos = Math.max(this.textSelectionStart, this.textSelectionEnd);
      
      // Draw text before selection
      const beforeText = text.substring(0, startPos);
      const beforeMetrics = this.ctx.measureText(beforeText);
      this.ctx.fillText(beforeText, textStartX + beforeMetrics.width / 2, y);
      
      // Draw selection highlight
      const selectionText = text.substring(startPos, endPos);
      const selectionMetrics = this.ctx.measureText(selectionText);
      
      // Make selection more visible with darker background
      this.ctx.fillStyle = 'rgba(59, 130, 246, 0.6)';
      this.ctx.fillRect(
        textStartX + beforeMetrics.width,
        y - 14,
        selectionMetrics.width,
        18
      );
      
      // Add border to selection for better visibility
      this.ctx.strokeStyle = 'rgba(59, 130, 246, 0.8)';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(
        textStartX + beforeMetrics.width,
        y - 14,
        selectionMetrics.width,
        18
      );
      
      // Draw selected text
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fillText(selectionText, textStartX + beforeMetrics.width + selectionMetrics.width / 2, y);
      
      // Draw text after selection
      const afterText = text.substring(endPos);
      const afterMetrics = this.ctx.measureText(afterText);
      this.ctx.fillText(afterText, textStartX + beforeMetrics.width + selectionMetrics.width + afterMetrics.width / 2, y);
    } else {
      // Draw normal text
      this.ctx.fillText(text, x, y);
    }
  }

  private drawCursor(textX: number, textY: number, text: string): void {
    const textBeforeCursor = text.substring(0, this.inlineEditingCursorPosition);
    const metrics = this.ctx.measureText(textBeforeCursor);
    const textStartX = textX - this.ctx.measureText(text).width / 2;
    const cursorX = textStartX + metrics.width;
    
    // Draw blinking cursor with proper alignment
    const time = Date.now();
    if (Math.floor(time / 500) % 2 === 0) {
      this.ctx.fillStyle = '#FFFFFF';
      // Adjust cursor height and position to match text baseline
      this.ctx.fillRect(cursorX, textY - 14, 1, 18);
    }
  }

  private drawMultiLineCursor(block: Block, text: string, textX: number, textY: number, textLines: string[]): void {
    const lineHeight = 18;
    const cursorPos = this.inlineEditingCursorPosition;
    
    // Find which line the cursor is on
    let currentPos = 0;
    let cursorLineIndex = 0;
    let cursorLinePos = 0;
    
    for (let i = 0; i < textLines.length; i++) {
      const lineLength = textLines[i].length;
      if (cursorPos <= currentPos + lineLength) {
        cursorLineIndex = i;
        cursorLinePos = cursorPos - currentPos;
        break;
      }
      currentPos += lineLength;
      if (i < textLines.length - 1) {
        currentPos += 1; // Add space between words
      }
    }
    
    // Draw cursor on the correct line
    const cursorLine = textLines[cursorLineIndex] || '';
    const textBeforeCursor = cursorLine.substring(0, cursorLinePos);
    const metrics = this.ctx.measureText(textBeforeCursor);
    const lineStartX = textX - this.ctx.measureText(cursorLine).width / 2;
    const cursorX = lineStartX + metrics.width;
    const cursorY = textY + (cursorLineIndex * lineHeight);
    
    // Draw blinking cursor
    const time = Date.now();
    if (Math.floor(time / 500) % 2 === 0) {
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fillRect(cursorX, cursorY - 14, 1, 18);
    }
  }

  // Save/Load methods
  closeSaveModal(): void {
    this.showSaveModal = false;
    this.canvasName = '';
  }

  closeSaveOptionsModal(): void {
    this.showSaveOptionsModal = false;
  }

  hasCanvasChanged(): boolean {
    if (!this.loadedCanvasId || !this.loadedCanvasOriginalState) {
      return false;
    }

    // Compare blocks
    const currentBlocks = JSON.stringify(this.blocks.map(b => ({
      id: b.id,
      x: b.x,
      y: b.y,
      width: b.width,
      height: b.height,
      header: b.header,
      text: b.text,
      color: b.color,
      shape: b.shape
    })));
    const originalBlocks = JSON.stringify(this.loadedCanvasOriginalState.blocks.map((b: any) => ({
      id: b.id,
      x: b.x,
      y: b.y,
      width: b.width,
      height: b.height,
      header: b.header,
      text: b.text,
      color: b.color,
      shape: b.shape
    })));

    // Compare connections
    const currentConnections = JSON.stringify(this.connections.map(c => ({
      id: c.id,
      fromBlockId: c.fromBlockId,
      fromDotId: c.fromDotId,
      toBlockId: c.toBlockId,
      toDotId: c.toDotId,
      fromX: c.fromX,
      fromY: c.fromY,
      toX: c.toX,
      toY: c.toY,
      fromSide: c.fromSide,
      toSide: c.toSide
    })));
    const originalConnections = JSON.stringify(this.loadedCanvasOriginalState.connections.map((c: any) => ({
      id: c.id,
      fromBlockId: c.fromBlockId,
      fromDotId: c.fromDotId,
      toBlockId: c.toBlockId,
      toDotId: c.toDotId,
      fromX: c.fromX,
      fromY: c.fromY,
      toX: c.toX,
      toY: c.toY,
      fromSide: c.fromSide,
      toSide: c.toSide
    })));

    // Compare canvas state
    const currentOffset = JSON.stringify(this.canvasOffset);
    const originalOffset = JSON.stringify(this.loadedCanvasOriginalState.canvasOffset);
    const currentScale = this.scale;
    const originalScale = this.loadedCanvasOriginalState.scale;

    return currentBlocks !== originalBlocks ||
           currentConnections !== originalConnections ||
           currentOffset !== originalOffset ||
           currentScale !== originalScale;
  }

  openSaveModal(): void {
    // Don't allow saving if there are no blocks
    if (this.blocks.length === 0) {
      this.showMessage('Cannot save an empty canvas. Please add at least one block.', 'info');
      return;
    }

    // If canvas was loaded from DB and has been edited, show options modal
    if (this.loadedCanvasId && this.hasCanvasChanged()) {
      this.showSaveOptionsModal = true;
    } else {
      // Otherwise, show regular save modal
      this.showSaveModal = true;
      // If loaded canvas exists, pre-fill the name
      if (this.loadedCanvasId) {
        const loadedCanvas = this.savedCanvases.find(c => c._id === this.loadedCanvasId);
        if (loadedCanvas) {
          this.canvasName = loadedCanvas.name;
        }
      } else {
        this.canvasName = '';
      }
    }
  }

  updateCanvas(): void {
    if (!this.loadedCanvasId) {
      return;
    }

    this.saving = true;
    this.closeSaveOptionsModal();
    
    // Use stored canvas name
    const canvasName = this.loadedCanvasName || 'Untitled Canvas';
    
    // Prepare canvas data (remove runtime-only properties)
    const blocksToSave = this.blocks.map(block => ({
      id: block.id,
      x: block.x,
      y: block.y,
      width: block.width,
      height: block.height,
      header: block.header,
      text: block.text,
      color: block.color,
      shape: block.shape
    }));

    const connectionsToSave = this.connections.map(conn => ({
      id: conn.id,
      fromBlockId: conn.fromBlockId,
      fromDotId: conn.fromDotId,
      toBlockId: conn.toBlockId,
      toDotId: conn.toDotId,
      fromX: conn.fromX,
      fromY: conn.fromY,
      toX: conn.toX,
      toY: conn.toY,
      fromSide: conn.fromSide,
      toSide: conn.toSide
    }));

    const canvasData = {
      name: canvasName,
      blocks: blocksToSave,
      connections: connectionsToSave,
      canvasOffset: { ...this.canvasOffset },
      scale: this.scale
    };

    this.authService.updateCanvas(this.loadedCanvasId, canvasData).subscribe({
      next: (response) => {
        if (response && response.success) {
          // Update the original state to reflect the saved state
          this.loadedCanvasOriginalState = {
            blocks: JSON.parse(JSON.stringify(this.blocks)),
            connections: JSON.parse(JSON.stringify(this.connections)),
            canvasOffset: { ...this.canvasOffset },
            scale: this.scale
          };
          this.saving = false;
          this.showMessage('Canvas updated successfully!', 'success');
          // Refresh the saved canvases list
          this.loadSavedCanvases();
        } else {
          this.saving = false;
          this.showMessage('Error updating canvas. Please try again.', 'error');
        }
      },
      error: (error) => {
        console.error('Error updating canvas:', error);
        this.saving = false;
        const errorMessage = error?.error?.message || 'Error updating canvas. Please try again.';
        this.showMessage(errorMessage, 'error');
      }
    });
  }

  saveAsNewCanvas(): void {
    this.closeSaveOptionsModal();
    this.showSaveModal = true;
    // Clear loaded canvas ID so it saves as new
    const previousLoadedName = this.loadedCanvasName;
    this.loadedCanvasId = null;
    this.loadedCanvasName = '';
    this.loadedCanvasOriginalState = null;
    
    // If there was a previous canvas, suggest a new name
    if (previousLoadedName) {
      this.canvasName = previousLoadedName + ' (Copy)';
    }
  }

  saveCanvas(): void {
    if (!this.canvasName.trim()) {
      return;
    }

    this.saving = true;
    
    // Prepare canvas data (remove runtime-only properties)
    const blocksToSave = this.blocks.map(block => ({
      id: block.id,
      x: block.x,
      y: block.y,
      width: block.width,
      height: block.height,
      header: block.header,
      text: block.text,
      color: block.color,
      shape: block.shape
    }));

    const connectionsToSave = this.connections.map(conn => ({
      id: conn.id,
      fromBlockId: conn.fromBlockId,
      fromDotId: conn.fromDotId,
      toBlockId: conn.toBlockId,
      toDotId: conn.toDotId,
      fromX: conn.fromX,
      fromY: conn.fromY,
      toX: conn.toX,
      toY: conn.toY,
      fromSide: conn.fromSide,
      toSide: conn.toSide
    }));

    const canvasData = {
      name: this.canvasName.trim(),
      blocks: blocksToSave,
      connections: connectionsToSave,
      canvasOffset: { ...this.canvasOffset },
      scale: this.scale
    };

    this.authService.saveCanvas(canvasData).subscribe({
      next: (response) => {
        if (response.success) {
          this.closeSaveModal();
          this.saving = false;
          // Clear loaded canvas tracking since this is a new save
          this.loadedCanvasId = null;
          this.loadedCanvasName = '';
          this.loadedCanvasOriginalState = null;
          this.showMessage('Canvas saved successfully!', 'success');
        }
      },
      error: (error) => {
        console.error('Error saving canvas:', error);
        this.saving = false;
        this.showMessage('Error saving canvas. Please try again.', 'error');
      }
    });
  }


  openLoadModal(): void {
    this.showLoadModal = true;
    this.loadSavedCanvases();
  }

  closeLoadModal(): void {
    this.showLoadModal = false;
  }

  loadSavedCanvases(): void {
    this.loading = true;
    this.authService.getCanvases().subscribe({
      next: (response) => {
        if (response.success) {
          this.savedCanvases = response.data.canvases || [];
          this.loading = false;
        } else {
          this.loading = false;
          this.showMessage('Failed to load canvases. Please try again.', 'error');
        }
      },
      error: (error) => {
        console.error('Error loading canvases:', error);
        this.loading = false;
        this.savedCanvases = [];
        this.showMessage('Error loading canvases. Please try again.', 'error');
      }
    });
  }

  loadCanvas(canvas: any): void {
    // Clear current canvas
    this.blocks = [];
    this.connections = [];

    // Load blocks
    if (canvas.blocks && Array.isArray(canvas.blocks)) {
      this.blocks = canvas.blocks.map((block: any) => ({
        ...block,
        isSelected: false,
        isResizing: false,
        resizeHandle: null
      }));
    }

    // Load connections
    if (canvas.connections && Array.isArray(canvas.connections)) {
      this.connections = canvas.connections.map((conn: any) => ({
        ...conn,
        isSelected: false
      }));
    }

    // Load canvas view state
    if (canvas.canvasOffset) {
      this.canvasOffset = { ...canvas.canvasOffset };
    }
    if (canvas.scale !== undefined) {
      this.scale = canvas.scale;
    }

    // Track loaded canvas ID, name, and original state
    this.loadedCanvasId = canvas._id || null;
    this.loadedCanvasName = canvas.name || '';
    this.loadedCanvasOriginalState = {
      blocks: JSON.parse(JSON.stringify(this.blocks)),
      connections: JSON.parse(JSON.stringify(this.connections)),
      canvasOffset: { ...this.canvasOffset },
      scale: this.scale
    };

    // Update connection dots and redraw
    this.updateConnectionDots();
    this.draw();
    this.closeLoadModal();
  }

  deleteSavedCanvas(canvasId: string, event: Event): void {
    event.stopPropagation(); // Prevent loading the canvas when clicking delete
    
    const canvas = this.savedCanvases.find(c => c._id === canvasId);
    const canvasName = canvas?.name || 'this canvas';
    
    this.showConfirm(
      'Delete Canvas',
      `Are you sure you want to delete "${canvasName}"? This action cannot be undone.`,
      () => {
        this.authService.deleteCanvas(canvasId).subscribe({
          next: (response) => {
            if (response.success) {
              // Remove from local list
              this.savedCanvases = this.savedCanvases.filter(c => c._id !== canvasId);
              this.showMessage('Canvas deleted successfully.', 'success');
            }
          },
          error: (error) => {
            console.error('Error deleting canvas:', error);
            this.showMessage('Error deleting canvas. Please try again.', 'error');
          }
        });
      }
    );
  }

  formatCanvasDate(date: string | Date): string {
    if (!date) return 'Unknown';
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  // Message modal methods
  showMessage(message: string, type: 'success' | 'error' | 'info' = 'info', callback?: () => void): void {
    this.messageModalTitle = type === 'success' ? 'Success' : type === 'error' ? 'Error' : 'Information';
    this.messageModalText = message;
    this.messageModalType = type;
    this.messageModalCallback = callback || null;
    this.showMessageModal = true;
  }

  closeMessageModal(): void {
    this.showMessageModal = false;
    this.messageModalTitle = '';
    this.messageModalText = '';
    this.messageModalType = 'info';
    if (this.messageModalCallback) {
      this.messageModalCallback();
      this.messageModalCallback = null;
    }
  }

  // Confirmation modal methods
  showConfirm(title: string, message: string, callback: () => void): void {
    this.confirmModalTitle = title;
    this.confirmModalText = message;
    this.confirmModalCallback = callback;
    this.showConfirmModal = true;
  }

  closeConfirmModal(): void {
    this.showConfirmModal = false;
    this.confirmModalTitle = '';
    this.confirmModalText = '';
    this.confirmModalCallback = null;
  }

  confirmAction(): void {
    if (this.confirmModalCallback) {
      this.confirmModalCallback();
    }
    this.closeConfirmModal();
  }
}